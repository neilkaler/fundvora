import { supabase } from '../lib/supabase';
import { Transaction, Goal, User, UserStats, AuthResponse } from '../types';

const mapSupabaseUser = (sbUser: any): User => ({
  id: sbUser.id,
  email: sbUser.email || '',
  username: sbUser.user_metadata?.username || sbUser.email?.split('@')[0] || 'user',
  display_name: sbUser.user_metadata?.display_name || sbUser.user_metadata?.username || sbUser.email?.split('@')[0] || 'User',
});

const handleSupabaseError = (error: any) => {
  if (!error) return;
  let msg = error.message || String(error);
  
  // Handle network errors
  if (msg.includes("Failed to fetch") || msg.includes("Load failed") || msg.includes("TypeError: fetch") || msg.includes("net::ERR")) {
    msg = "Network error. Could not connect to the server.";
  }
  
  // Handle specific Supabase/Auth errors
  if (msg.includes("Auth session missing") || msg.includes("JWT expired") || msg.includes("invalid claim") || msg.includes("session_not_found")) {
    msg = "Session expired. Please log in again.";
  }
  
  // Handle the 'Lock broken' error - throw it so we can catch and retry
  if (msg.includes("Lock broken by another request")) {
    const lockError = new Error(msg);
    (lockError as any).isLockError = true;
    throw lockError;
  }
  
  throw new Error(msg);
};

// Helper for retrying operations that might fail due to lock issues
const withRetry = async <T>(fn: () => Promise<T>, maxRetries = 3, delay = 500): Promise<T> => {
  let lastError: any;
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (err: any) {
      lastError = err;
      if (err.isLockError || (err.message && err.message.includes("Lock broken"))) {
        console.warn(`Supabase lock issue detected, retrying (${i + 1}/${maxRetries})...`);
        await new Promise(resolve => setTimeout(resolve, delay * (i + 1)));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
};

export const supabaseService = {
  auth: {
    signup: async (data: any): Promise<AuthResponse> => {
      return withRetry(async () => {
        // Check if username is already taken in the users table
        const { data: existingUser } = await supabase
          .from('users')
          .select('username')
          .eq('username', data.username)
          .single();
        
        if (existingUser) {
          throw new Error("This username is already taken.");
        }

        const { data: authData, error } = await supabase.auth.signUp({
          email: data.email,
          password: data.password,
          options: {
            data: {
              username: data.username,
              display_name: data.display_name || data.username,
              currency: data.currency || '$'
            }
          }
        });
        if (error) handleSupabaseError(error);
        if (!authData.user) throw new Error("Signup failed: No user returned");
        
        return {
          token: authData.session?.access_token || '',
          user: mapSupabaseUser(authData.user),
        };
      });
    },
    login: async (data: any): Promise<AuthResponse> => {
      return withRetry(async () => {
        const { data: authData, error } = await supabase.auth.signInWithPassword({
          email: data.email,
          password: data.password,
        });
        if (error) handleSupabaseError(error);
        if (!authData.user) throw new Error("Login failed: No user returned");
        
        return {
          token: authData.session?.access_token || '',
          user: mapSupabaseUser(authData.user),
        };
      });
    },
    me: async (): Promise<{ user: User }> => {
      return withRetry(async () => {
        const { data: { user }, error } = await supabase.auth.getUser();
        if (error) handleSupabaseError(error);
        if (!user) throw new Error("Session expired. Please log in again.");
        return { user: mapSupabaseUser(user) };
      });
    },
    updateProfile: async (data: { display_name: string }): Promise<void> => {
      return withRetry(async () => {
        const { error } = await supabase.auth.updateUser({
          data: { display_name: data.display_name }
        });
        if (error) handleSupabaseError(error);
      });
    },
    verifyOtp: async (email: string, token: string, type: 'signup' | 'login' = 'signup'): Promise<AuthResponse> => {
      return withRetry(async () => {
        const { data: authData, error } = await supabase.auth.verifyOtp({
          email,
          token,
          type,
        });
        if (error) handleSupabaseError(error);
        if (!authData.user) throw new Error("Verification failed: No user returned");
        
        return {
          token: authData.session?.access_token || '',
          user: mapSupabaseUser(authData.user),
        };
      });
    },
    changePassword: async (data: any): Promise<void> => {
      return withRetry(async () => {
        const { error } = await supabase.auth.updateUser({ password: data.new_password });
        if (error) handleSupabaseError(error);
      });
    }
  },
  transactions: {
    list: async (): Promise<Transaction[]> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired. Please log in again.");
        
        const { data, error } = await supabase
          .from('transactions')
          .select('*')
          .order('date', { ascending: false });
        if (error) handleSupabaseError(error);

        // Process subscriptions if needed
        await supabaseService.transactions.processSubscriptions(user.id);

        return data as Transaction[];
      });
    },
    processSubscriptions: async (userId: string): Promise<void> => {
      return withRetry(async () => {
        const now = new Date();
        const currentYear = now.getFullYear();
        const currentMonth = now.getMonth() + 1;
        const today = now.getDate();

        const { data: subs } = await supabase
          .from('subscriptions')
          .select('*')
          .eq('user_id', userId);

        if (!subs) return;

        for (const sub of subs) {
          const lastDayOfMonth = new Date(currentYear, currentMonth, 0).getDate();
          const actualChargeDay = Math.min(sub.billing_day, lastDayOfMonth);
          
          let shouldProcess = false;
          if (!sub.last_processed_date) {
            if (today >= actualChargeDay) shouldProcess = true;
          } else {
            const lastDate = new Date(sub.last_processed_date);
            if (currentYear > lastDate.getFullYear() || (currentYear === lastDate.getFullYear() && currentMonth > (lastDate.getMonth() + 1))) {
              if (today >= actualChargeDay) shouldProcess = true;
            }
          }

          if (shouldProcess) {
            const dateStr = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(actualChargeDay).padStart(2, '0')}`;
            await supabase.from('transactions').insert([{
              user_id: userId,
              type: 'expense',
              amount: sub.amount,
              category: sub.category,
              date: dateStr,
              note: `Subscription: ${sub.name}`
            }]);
            await supabase.from('subscriptions').update({ last_processed_date: dateStr }).eq('id', sub.id);
          }
        }
      });
    },
    update: async (id: string | number, data: Partial<Transaction>): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired. Please log in again.");
        
        const { error } = await supabase
          .from('transactions')
          .update(data)
          .eq('id', id);
        if (error) handleSupabaseError(error);
      });
    },
    create: async (transaction: Partial<Transaction>): Promise<Transaction> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired. Please log in again.");
        
        const { data, error } = await supabase
          .from('transactions')
          .insert([{ ...transaction, user_id: user?.id }])
          .select()
          .single();
        if (error) handleSupabaseError(error);
        return data as Transaction;
      });
    },
    delete: async (id: string | number): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired. Please log in again.");
        
        const { error } = await supabase
          .from('transactions')
          .delete()
          .eq('id', id);
        if (error) handleSupabaseError(error);
      });
    },
  },
  goals: {
    list: async (): Promise<Goal[]> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired. Please log in again.");
        
        const { data, error } = await supabase
          .from('goals')
          .select('*');
        if (error) handleSupabaseError(error);
        return data as Goal[];
      });
    },
    create: async (goal: Partial<Goal>): Promise<Goal> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired. Please log in again.");
        
        const { data, error } = await supabase
          .from('goals')
          .insert([{ ...goal, user_id: user?.id }])
          .select()
          .single();
        if (error) handleSupabaseError(error);
        return data as Goal;
      });
    },
    delete: async (id: string | number): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired. Please log in again.");
        
        const { error } = await supabase
          .from('goals')
          .delete()
          .eq('id', id);
        if (error) handleSupabaseError(error);
      });
    },
    updateProgress: async (id: string | number, current_amount: number): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired. Please log in again.");
        
        // Ensure id is treated as string if it looks like a UUID or as number if it's an integer
        const queryId = typeof id === 'string' && !isNaN(Number(id)) ? Number(id) : id;

        const { error } = await supabase
          .from('goals')
          .update({ current_amount })
          .eq('id', queryId);
        if (error) handleSupabaseError(error);
      });
    },
  },
  subscriptions: {
    list: async (): Promise<any[]> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired. Please log in again.");
        
        const { data, error } = await supabase
          .from('subscriptions')
          .select('*')
          .order('created_at', { ascending: false });
        if (error) handleSupabaseError(error);
        return data || [];
      });
    },
    create: async (sub: any): Promise<any> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired. Please log in again.");
        
        const { data, error } = await supabase
          .from('subscriptions')
          .insert([{ ...sub, user_id: user.id }])
          .select()
          .single();
        if (error) handleSupabaseError(error);
        return data;
      });
    },
    delete: async (id: string | number): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired. Please log in again.");
        
        const { error } = await supabase
          .from('subscriptions')
          .delete()
          .eq('id', id);
        if (error) handleSupabaseError(error);
      });
    },
  },
  userStats: {
    get: async (): Promise<UserStats> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired. Please log in again.");
        
        const { data, error } = await supabase
          .from('user_stats')
          .select('*')
          .eq('user_id', user.id)
          .single();
        
        if (error && error.code === 'PGRST116') {
          // Create stats if they don't exist
          const today = new Date().toISOString().split('T')[0];
          const currency = user.user_metadata?.currency || '$';
          const { data: newStats, error: insertError } = await supabase
            .from('user_stats')
            .upsert({ 
              user_id: user.id, 
              last_login_date: today, 
              streak_days: 1, 
              xp: 10,
              currency
            }, { onConflict: 'user_id' })
            .select()
            .single();
          
          if (insertError) throw insertError;
          return newStats as UserStats;
        }
        
        if (error) throw error;
        return data as UserStats;
      });
    },
    update: async (stats: Partial<UserStats>): Promise<UserStats> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired. Please log in again.");
        
        const performUpdate = async (payload: any) => {
          // Use upsert to handle both update and insert safely
          const { data, error } = await supabase
            .from('user_stats')
            .upsert({ ...payload, user_id: user.id }, { onConflict: 'user_id' })
            .select()
            .single();
          
          if (error) throw error;
          return data;
        };

        try {
          const data = await performUpdate(stats);
          return data as UserStats;
        } catch (error: any) {
          console.warn("Update user_stats failed:", error.message);
          
          // If it's a missing column error, filter out the problematic fields and retry
          if (error.message?.includes('column') || error.message?.includes('not found') || error.code === '42703') {
            const safeStats = { ...stats };
            const problematicFields = ['insights_viewed_count', 'tools_used_count', 'calculators_used_count', 'duel_initiations', 'daily_duels_count'];
            
            // If we know which column failed from the error message, we could be more surgical,
            // but for now let's just try a minimal set if it keeps failing.
            problematicFields.forEach(field => {
              if (error.message?.includes(field)) {
                delete (safeStats as any)[field];
              }
            });

            // If no specific field was identified but it's still a column error, 
            // remove all potentially problematic tracking fields
            if (Object.keys(safeStats).length === Object.keys(stats).length) {
              problematicFields.forEach(field => delete (safeStats as any)[field]);
            }

            try {
              const retryData = await performUpdate(safeStats);
              return retryData as UserStats;
            } catch (retryError: any) {
              // Last resort: only update XP and streak
              const minimalStats = { xp: stats.xp, streak_days: stats.streak_days };
              try {
                const finalData = await performUpdate(minimalStats);
                return finalData as UserStats;
              } catch (finalError) {
                handleSupabaseError(finalError);
              }
            }
          }
          handleSupabaseError(error);
        }
        return {} as UserStats; // Should not reach here
      });
    },
    trackTool: async (): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        const stats = await supabaseService.userStats.get();
        await supabaseService.userStats.update({ tools_used_count: (stats.tools_used_count || 0) + 1 });
      });
    },
    trackCalculator: async (): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        const stats = await supabaseService.userStats.get();
        await supabaseService.userStats.update({ calculators_used_count: (stats.calculators_used_count || 0) + 1 });
      });
    },
    trackInsights: async (): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        const stats = await supabaseService.userStats.get();
        await supabaseService.userStats.update({ insights_viewed_count: (stats.insights_viewed_count || 0) + 1 });
      });
    },
    upgradeToPremium: async (): Promise<void> => {
      return withRetry(async () => {
        await supabaseService.userStats.update({ is_premium: 1 });
      });
    },
    activateStreakSaver: async (): Promise<void> => {
      return withRetry(async () => {
        await supabaseService.userStats.update({ streak_saver_active: 1 });
      });
    },
    updateCurrency: async (currency: string): Promise<void> => {
      return withRetry(async () => {
        await supabaseService.userStats.update({ currency });
      });
    }
  },
  alerts: {
    list: async (): Promise<any[]> => {
      return withRetry(async () => {
        const { data, error } = await supabase.from('alerts').select('*').order('created_at', { ascending: false });
        if (error) handleSupabaseError(error);
        return data || [];
      });
    },
    create: async (alert: any): Promise<any> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        const { data, error } = await supabase.from('alerts').insert([{ ...alert, user_id: user?.id }]).select().single();
        if (error) handleSupabaseError(error);
        return data;
      });
    },
    delete: async (id: string | number): Promise<void> => {
      return withRetry(async () => {
        const { error } = await supabase.from('alerts').delete().eq('id', id);
        if (error) handleSupabaseError(error);
      });
    }
  },
  badges: {
    list: async (): Promise<any[]> => {
      return withRetry(async () => {
        const { data, error } = await supabase.from('badges').select('*').order('unlocked_at', { ascending: false });
        if (error) handleSupabaseError(error);
        return data || [];
      });
    },
    unlock: async (badge: any): Promise<any> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        const { data, error } = await supabase.from('badges').insert([{ ...badge, user_id: user?.id }]).select().single();
        if (error) handleSupabaseError(error);
        
        // Award XP for unlocking a badge
        try {
          const stats = await supabaseService.userStats.get();
          await supabaseService.userStats.update({ xp: (stats.xp || 0) + 100 });
        } catch (xpErr) {
          console.error('Failed to award XP for badge:', xpErr);
        }
        
        return data;
      });
    }
  },
  social: {
    searchUsers: async (query: string): Promise<User[]> => {
      return withRetry(async () => {
        const { data: { user: currentUser } } = await supabase.auth.getUser();
        const { data, error } = await supabase
          .from('users')
          .select('id, username, display_name')
          .or(`username.ilike.%${query}%,display_name.ilike.%${query}%`)
          .neq('id', currentUser?.id)
          .limit(20);
        if (error) handleSupabaseError(error);
        return (data || []).map(u => ({ id: u.id, username: u.username, display_name: u.display_name, email: '' }));
      });
    },
    getFriends: async (): Promise<User[]> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        const { data, error } = await supabase
          .from('friend_requests')
          .select(`
            sender:users!friend_requests_sender_id_fkey(id, username, display_name),
            receiver:users!friend_requests_receiver_id_fkey(id, username, display_name)
          `)
          .eq('status', 'accepted')
          .or(`sender_id.eq.${user?.id},receiver_id.eq.${user?.id}`);
        if (error) handleSupabaseError(error);
        return (data || []).map((f: any) => {
          const profile = f.sender.id === user?.id ? f.receiver : f.sender;
          return { id: profile.id, username: profile.username, display_name: profile.display_name, email: '' };
        });
      });
    },
    getRequests: async (): Promise<any[]> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        const { data, error } = await supabase
          .from('friend_requests')
          .select('*, sender:users!friend_requests_sender_id_fkey(username)')
          .eq('receiver_id', user?.id)
          .eq('status', 'pending');
        if (error) handleSupabaseError(error);
        return (data || []).map(r => ({ ...r, sender_username: r.sender.username }));
      });
    },
    getSentRequests: async (): Promise<any[]> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        const { data, error } = await supabase
          .from('friend_requests')
          .select('*, receiver:users!friend_requests_receiver_id_fkey(username)')
          .eq('sender_id', user?.id)
          .eq('status', 'pending');
        if (error) handleSupabaseError(error);
        return (data || []).map(r => ({ ...r, receiver_username: r.receiver.username }));
      });
    },
    sendRequest: async (receiver_id: string | number): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        const { error } = await supabase.from('friend_requests').insert([{ sender_id: user?.id, receiver_id, status: 'pending' }]);
        if (error) handleSupabaseError(error);
      });
    },
    respondToRequest: async (id: string | number, status: 'accepted' | 'rejected'): Promise<void> => {
      return withRetry(async () => {
        const { error } = await supabase.from('friend_requests').update({ status }).eq('id', id);
        if (error) handleSupabaseError(error);
      });
    },
    cancelRequest: async (id: string | number): Promise<void> => {
      return withRetry(async () => {
        const { error } = await supabase.from('friend_requests').delete().eq('id', id);
        if (error) handleSupabaseError(error);
      });
    }
  },
  challenges: {
    list: async (): Promise<any[]> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        const { data, error } = await supabase
          .from('challenges')
          .select('*, sender:users!challenges_sender_id_fkey(username), receiver:users!challenges_receiver_id_fkey(username)')
          .or(`sender_id.eq.${user?.id},receiver_id.eq.${user?.id}`)
          .order('created_at', { ascending: false });
        if (error) handleSupabaseError(error);
        return (data || []).map(c => ({
          ...c,
          sender_username: c.sender.username,
          receiver_username: c.receiver.username
        }));
      });
    },
    create: async (challenge: any): Promise<any> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        const { data, error } = await supabase.from('challenges').insert([{ ...challenge, sender_id: user?.id }]).select().single();
        if (error) handleSupabaseError(error);
        return data;
      });
    },
    complete: async (id: string | number, score: number): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        // Check if user is sender or receiver to update correct score
        const { data: challenge } = await supabase.from('challenges').select('*').eq('id', id).single();
        const updateData: any = { status: 'completed' };
        if (challenge.sender_id === user?.id) updateData.sender_score = score;
        else updateData.receiver_score = score;
        const { error } = await supabase.from('challenges').update(updateData).eq('id', id);
        if (error) handleSupabaseError(error);
      });
    },
    delete: async (id: string | number): Promise<void> => {
      return withRetry(async () => {
        const { error } = await supabase.from('challenges').delete().eq('id', id);
        if (error) handleSupabaseError(error);
      });
    }
  },
  shop: {
    listItems: async (): Promise<any[]> => {
      return withRetry(async () => {
        const { data, error } = await supabase.from('shop_items').select('*');
        if (error) handleSupabaseError(error);
        return data || [];
      });
    },
    getInventory: async (): Promise<any[]> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return [];
        
        const { data, error } = await supabase
          .from('user_inventory')
          .select('*, item:shop_items(*)')
          .eq('user_id', user.id);
        
        if (error) {
          handleSupabaseError(error);
          return [];
        }

        const inventory = (data || []).map(i => i.item).filter(Boolean);
        
        // Always include the starter avatar if it's not in inventory
        const hasStarter = inventory.some(i => i.name === 'Lion King' || i.name === 'Lion (Starter)');
        if (!hasStarter) {
          const { data: starterItem } = await supabase
            .from('shop_items')
            .select('*')
            .or('name.eq.Lion King,name.eq.Lion (Starter)')
            .single();
          
          if (starterItem) {
            inventory.unshift(starterItem);
          }
        }

        return inventory;
      });
    },
    purchase: async (item_id: string | number): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        const { error } = await supabase.from('user_inventory').insert([{ user_id: user?.id, item_id }]);
        if (error) handleSupabaseError(error);
      });
    },
    setAvatar: async (avatar_url: string): Promise<void> => {
      return withRetry(async () => {
        await supabaseService.userStats.update({ current_avatar: avatar_url });
      });
    },
    seedShop: async (): Promise<void> => {
      return withRetry(async () => {
        const { data: existingItems } = await supabase.from('shop_items').select('id').limit(1);
        if (existingItems && existingItems.length > 0) return;

        const items = [
          { name: 'Lion King', description: 'The king of the financial jungle.', price: 0, image_url: '🦁', category: 'avatar', min_xp_required: 0 },
          { name: 'Fox', description: 'Clever and quick with your savings.', price: 500, image_url: '🦊', category: 'avatar', min_xp_required: 100 },
          { name: 'Unicorn', description: 'Rare and magical financial growth.', price: 1000, image_url: '🦄', category: 'avatar', min_xp_required: 500 },
          { name: 'Dragon', description: 'Guard your hoard of gold.', price: 2500, image_url: '🐲', category: 'avatar', min_xp_required: 1000 },
          { name: 'Phoenix', description: 'Rise from the ashes of debt.', price: 5000, image_url: '🔥', category: 'avatar', min_xp_required: 2000 },
          { name: 'Streak Saver', description: 'Protects your daily streak if you miss a day.', price: 200, image_url: '🛡️', category: 'consumable', min_xp_required: 50 },
          { name: 'XP Doubler', description: 'Double XP earned for the next 24 hours.', price: 500, image_url: '⚡', category: 'consumable', min_xp_required: 200 }
        ];

        const { error } = await supabase.from('shop_items').insert(items);
        if (error) console.error('Error seeding shop:', error);
      });
    }
  }
};

import { supabase } from '../lib/supabase';
import { Transaction, Goal, User, UserStats, AuthResponse, ShopItem } from '../types';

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
  if (msg.includes("Failed to fetch") || 
      msg.includes("Load failed") || 
      msg.includes("TypeError: fetch") || 
      msg.includes("net::ERR") ||
      msg.includes("NetworkError") ||
      msg.includes("Aborted") ||
      msg.includes("connection") ||
      msg.includes("timeout") ||
      msg.includes("unreachable") ||
      msg.includes("dns") ||
      msg.includes("proxy")) {
    msg = "Network error. Could not connect to the server. Please check your internet connection.";
  }
  
  // Handle specific Supabase/Auth errors
  if (msg.includes("Auth session missing") || 
      msg.includes("JWT expired") || 
      msg.includes("invalid claim") || 
      msg.includes("session_not_found") ||
      msg.includes("Invalid Refresh Token")) {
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

// Helper for retrying operations that might fail due to lock issues or network blips
const withRetry = async <T>(fn: () => Promise<T>, maxRetries = 3, delay = 500): Promise<T> => {
  let lastError: any;
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (err: any) {
      lastError = err;
      const msg = err.message || String(err);
      const isLockError = err.isLockError || msg.includes("Lock broken") || msg.includes("lock");
      const isNetworkError = msg.includes("Failed to fetch") || 
                            msg.includes("Network error") || 
                            msg.includes("net::ERR") || 
                            msg.includes("TypeError: fetch") ||
                            msg.includes("Load failed") ||
                            msg.includes("Aborted") ||
                            msg.includes("connection") ||
                            msg.includes("timeout") ||
                            msg.includes("unreachable");
      
      if (isLockError || isNetworkError) {
        // Faster backoff for better perceived performance
        const backoffDelay = Math.min(delay * Math.pow(1.5, i), 5000);
        console.warn(`Supabase ${isLockError ? 'lock' : 'network'} issue detected, retrying in ${backoffDelay}ms (${i + 1}/${maxRetries})...`);
        await new Promise(resolve => setTimeout(resolve, backoffDelay));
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
        
        // Sync currency to localStorage on login
        const currency = authData.user.user_metadata?.currency;
        if (currency) {
          localStorage.setItem('fundvora_currency', currency);
        }

        return {
          token: authData.session?.access_token || '',
          user: mapSupabaseUser(authData.user),
        };
      });
    },
    me: async (): Promise<{ user: User }> => {
      return withRetry(async () => {
        // First check if we even have a session locally
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
          handleSupabaseError(sessionError);
        }

        if (!session) {
          // Check if we have a token in localStorage as a fallback
          const hasLocalToken = !!localStorage.getItem('fundvora-supabase-auth');
          if (hasLocalToken) {
            // If we have a local token but no session, it might be a transient loading issue
            console.warn("Local auth token found but no session in getSession. Retrying...");
            throw new Error("Network error. Session temporarily unavailable.");
          }
          throw new Error("Session expired. Please log in again.");
        }

        const { data: { user }, error } = await supabase.auth.getUser();
        if (error) {
          handleSupabaseError(error);
        }
        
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
    },
    logout: async (): Promise<void> => {
      return withRetry(async () => {
        const { error } = await supabase.auth.signOut();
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
          .eq('user_id', user.id)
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

        // Update streak and XP
        try {
          const stats = await supabaseService.userStats.get();
          const today = new Date().toISOString().split('T')[0];
          const lastActive = stats.last_active_date;
          
          let newStreak = stats.streak_days || 0;
          let newXP = (stats.xp || 0) + 10; // 10 XP per transaction

          if (!lastActive) {
            newStreak = 1;
          } else {
            const lastDate = new Date(lastActive);
            const todayDate = new Date(today);
            const diffTime = Math.abs(todayDate.getTime() - lastDate.getTime());
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

            if (diffDays === 1) {
              newStreak += 1;
            } else if (diffDays > 1) {
              if (stats.streak_saver_active === 1) {
                // Streak saver protects the streak
                await supabaseService.userStats.update({ streak_saver_active: 0 });
                console.log('Streak Saver used! Your streak was protected.');
              } else {
                newStreak = 1;
              }
            }
            // If diffDays === 0, streak stays the same
          }

          await supabaseService.userStats.update({ 
            streak_days: newStreak, 
            xp: newXP,
            last_active_date: today
          });

          // Check for referral reward
          const { data: transactions } = await supabase
            .from('transactions')
            .select('id')
            .eq('user_id', user.id);
          
          if (transactions && transactions.length === 1) {
            // This is the first transaction! Check if this user was referred
            const { data: referral } = await supabase
              .from('referrals')
              .select('referrer_id')
              .eq('invitee_id', user.id)
              .eq('rewarded', false)
              .single();
            
            if (referral) {
              // Reward the referrer
              const { data: referrerStats } = await supabase
                .from('user_stats')
                .select('xp')
                .eq('user_id', referral.referrer_id)
                .single();
              
              if (referrerStats) {
                await supabase
                  .from('user_stats')
                  .update({ xp: (referrerStats.xp || 0) + 200 })
                  .eq('user_id', referral.referrer_id);
                
                await supabase
                  .from('referrals')
                  .update({ rewarded: true })
                  .eq('invitee_id', user.id);
                
                // Add an alert for the referrer
                await supabase.from('alerts').insert([{
                  user_id: referral.referrer_id,
                  title: 'Referral Reward!',
                  message: 'Your friend logged their first transaction. You earned 200 XP!',
                  type: 'achievement'
                }]);
              }
            }
          }
        } catch (streakErr) {
          console.error('Failed to update streak/XP:', streakErr);
        }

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
          .select('*')
          .eq('user_id', user.id);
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
          .eq('user_id', user.id)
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
          
          const payload: any = { 
            user_id: user.id, 
            last_login_date: today, 
            streak_days: 1, 
            xp: 10
          };

          // Only add currency if we haven't detected it's missing
          if (!localStorage.getItem('fundvora_missing_currency')) {
            payload.currency = currency;
          }

          const { data: newStats, error: insertError } = await supabase
            .from('user_stats')
            .upsert(payload, { onConflict: 'user_id' })
            .select()
            .single();
          
          if (insertError) {
            if (insertError.message?.includes('currency')) {
              localStorage.setItem('fundvora_missing_currency', 'true');
              delete payload.currency;
              const { data: retryStats, error: retryError } = await supabase
                .from('user_stats')
                .upsert(payload, { onConflict: 'user_id' })
                .select()
                .single();
              if (retryError) throw retryError;
              return retryStats as UserStats;
            }
            throw insertError;
          }
          return newStats as UserStats;
        }
        
        if (error) throw error;
        
        // Merge currency from localStorage or user_metadata if missing in DB
        const stats = data as UserStats;
        if (!stats.currency) {
          stats.currency = localStorage.getItem('fundvora_currency') || user.user_metadata?.currency || '$';
        } else {
          // Sync localStorage if DB has it
          localStorage.setItem('fundvora_currency', stats.currency);
        }
        
        return stats;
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
            const problematicFields = ['insights_viewed_count', 'tools_used_count', 'calculators_used_count', 'duel_initiations', 'daily_duels_count', 'currency'];
            
            if (error.message?.includes('currency')) {
              localStorage.setItem('fundvora_missing_currency', 'true');
            }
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
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired");

        // 1. Save to localStorage immediately for instant feedback
        localStorage.setItem('fundvora_currency', currency);

        // 2. Try to update user_metadata (usually always works)
        await supabase.auth.updateUser({
          data: { currency }
        });

        // 3. Try to update user_stats table (might fail if column missing)
        try {
          await supabaseService.userStats.update({ currency });
        } catch (err) {
          console.warn("Could not update currency in user_stats table, using metadata/localStorage instead.");
        }
      });
    }
  },
  alerts: {
    list: async (): Promise<any[]> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return [];
        const { data, error } = await supabase.from('alerts').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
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
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return [];
        const { data, error } = await supabase.from('badges').select('*').eq('user_id', user.id).order('unlocked_at', { ascending: false });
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
    },
    getReferralCode: async (): Promise<string> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired");
        return user.id.substring(0, 8).toUpperCase();
      });
    },
    getWeeklyRecap: async (): Promise<any> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return null;
        
        const now = new Date();
        const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
        
        const [transactions, duels, stats] = await Promise.all([
          supabase.from('transactions').select('*').eq('user_id', user.id).gte('date', oneWeekAgo.split('T')[0]),
          supabase.from('challenges').select('*').or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`).eq('status', 'completed').gte('updated_at', oneWeekAgo),
          supabaseService.userStats.get()
        ]);
        
        const savings = (transactions.data || [])
          .filter(t => t.type === 'income')
          .reduce((acc, t) => acc + t.amount, 0) - 
          (transactions.data || [])
          .filter(t => t.type === 'expense')
          .reduce((acc, t) => acc + t.amount, 0);
          
        const duelsWon = (duels.data || []).filter(d => {
          const isSender = d.sender_id === user.id;
          return isSender ? (d.sender_score > d.receiver_score) : (d.receiver_score > d.sender_score);
        }).length;
        
        return {
          savings,
          duelsWon,
          xpEarned: 150, // Mocked for now
          rank: 2, // Mocked for now
          weekEnding: now.toLocaleDateString()
        };
      });
    },
    getPartnerships: async (): Promise<any[]> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return [];
        const { data, error } = await supabase
          .from('accountability_partnerships')
          .select('*, partner:users!partner_id(id, username, current_avatar)')
          .or(`user_id.eq.${user.id},partner_id.eq.${user.id}`);
        if (error) {
          if (error.code === 'PGRST204') return [];
          handleSupabaseError(error);
        }
        return data || [];
      });
    },
    createPartnership: async (partnerId: string, goalAmount: number): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired");
        const { error } = await supabase.from('accountability_partnerships').insert([{
          user_id: user.id,
          partner_id: partnerId,
          goal_amount: goalAmount,
          status: 'active'
        }]);
        if (error) handleSupabaseError(error);
      });
    },
    getCrews: async (): Promise<any[]> => {
      return withRetry(async () => {
        const { data, error } = await supabase
          .from('crews')
          .select('*, members:crew_members(user_id)');
        if (error) {
          if (error.code === 'PGRST204') return [];
          handleSupabaseError(error);
        }
        return data || [];
      });
    },
    createCrew: async (name: string): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired");
        const { data: crew, error: crewError } = await supabase
          .from('crews')
          .insert([{ name, creator_id: user.id }])
          .select()
          .single();
        if (crewError) handleSupabaseError(crewError);
        
        const { error: memberError } = await supabase
          .from('crew_members')
          .insert([{ crew_id: crew.id, user_id: user.id, role: 'leader' }]);
        if (memberError) handleSupabaseError(memberError);
      });
    },
    joinCrew: async (crewId: string): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired");
        const { error } = await supabase
          .from('crew_members')
          .insert([{ crew_id: crewId, user_id: user.id, role: 'member' }]);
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
        const { data, error } = await supabase
          .from('shop_items')
          .select('*')
          .order('price', { ascending: true });
        if (error) {
          if (error.code === 'PGRST204' || error.message?.includes('not found')) {
            console.warn("Shop table not found. Returning empty list.");
            return [];
          }
          handleSupabaseError(error);
        }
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
          if (error.code === 'PGRST204' || error.message?.includes('not found')) {
            console.warn("Inventory or Shop table not found.");
            return [];
          }
          handleSupabaseError(error);
          return [];
        }

        const inventory = (data || []).map(i => i.item).filter(Boolean);
        
        // Always include the starter avatar if it's not in inventory
        const hasStarter = inventory.some(i => i.name === 'Lion' || i.name === 'Lion King' || i.name === 'Lion (Starter)');
        if (!hasStarter) {
          const { data: starterItem } = await supabase
            .from('shop_items')
            .select('*')
            .or('name.eq.Lion,name.eq."Lion King",name.eq."Lion (Starter)"')
            .limit(1)
            .maybeSingle();
          
          if (starterItem) {
            inventory.unshift(starterItem);
          } else {
            // Fallback if not even in shop_items yet
            inventory.unshift({
              id: 1,
              name: 'Lion',
              price: 0,
              image_url: '🦁',
              type: 'avatar',
              min_xp_required: 0,
              description: 'The king of the financial jungle. Everyone starts here.'
            } as any);
          }
        }

        return inventory;
      });
    },
    purchase: async (item_id: string | number): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("User not authenticated");

        // Check if already owned
        const { data: existing } = await supabase
          .from('user_inventory')
          .select('id')
          .eq('user_id', user.id)
          .eq('item_id', item_id)
          .maybeSingle();

        if (existing) throw new Error("You already own this item");

        // Get item price
        const { data: item } = await supabase
          .from('shop_items')
          .select('price, min_xp_required')
          .eq('id', item_id)
          .single();

        if (!item) throw new Error("Item not found");

        // Get user XP
        const { data: stats } = await supabase
          .from('user_stats')
          .select('xp')
          .eq('user_id', user.id)
          .single();

        if (!stats || stats.xp < item.price) throw new Error("Not enough XP");
        if (stats.xp < (item.min_xp_required || 0)) throw new Error(`Requires ${item.min_xp_required} XP`);

        // Deduct XP and add to inventory
        const { error: updateError } = await supabase
          .from('user_stats')
          .update({ xp: stats.xp - item.price })
          .eq('user_id', user.id);

        if (updateError) throw updateError;

        const { error: insertError } = await supabase
          .from('user_inventory')
          .insert([{ user_id: user.id, item_id }]);

        if (insertError) {
          // Rollback XP if inventory insert fails
          await supabase.from('user_stats').update({ xp: stats.xp }).eq('user_id', user.id);
          throw insertError;
        }
      });
    },
    setAvatar: async (avatar_url: string): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        await supabase.from('user_stats').update({ current_avatar: avatar_url }).eq('user_id', user.id);
      });
    },
    seedShop: async (): Promise<void> => {
      return withRetry(async () => {
        const items = [
          { id: 1, name: 'Lion', price: 0, image_url: '🦁', type: 'avatar', min_xp_required: 0, description: 'The king of the financial jungle. Everyone starts here.' },
          { id: 2, name: 'Fox', price: 100, image_url: '🦊', type: 'avatar', min_xp_required: 100, description: 'Clever and quick. Perfect for those who spot opportunities.' },
          { id: 18, name: 'Streak Saver', price: 150, image_url: '🛡️', type: 'consumable', min_xp_required: 0, description: 'Protects your daily streak if you miss a day.' },
          { id: 3, name: 'Owl', price: 250, image_url: '🦉', type: 'avatar', min_xp_required: 250, description: 'Knowledge is power. For the strategic savers.' },
          { id: 19, name: 'XP Boost', price: 300, image_url: '⚡', type: 'consumable', min_xp_required: 0, description: 'Earn double XP for all activities for 24 hours.' },
          { id: 4, name: 'Whale', price: 500, image_url: '🐋', type: 'avatar', min_xp_required: 500, description: 'Making big splashes in the market.' },
          { id: 5, name: 'Eagle', price: 1000, image_url: '🦅', type: 'avatar', min_xp_required: 1000, description: 'Sharp vision for long-term growth.' },
          { id: 13, name: 'Squirrel', price: 1500, image_url: '🐿️', type: 'avatar', min_xp_required: 1500, description: 'Always preparing for the winter.' },
          { id: 20, name: 'XP Mega Boost', price: 1500, image_url: '🚀', type: 'consumable', min_xp_required: 0, description: 'Earn double XP for a whole week!' },
          { id: 14, name: 'Bear', price: 2000, image_url: '🐻', type: 'avatar', min_xp_required: 2000, description: 'Strong and steady budgeting power.' },
          { id: 6, name: 'Unicorn', price: 2500, image_url: '🦄', type: 'avatar', min_xp_required: 2500, description: 'Rare and magical financial success.' },
          { id: 16, name: 'Koala', price: 3000, image_url: '🐨', type: 'avatar', min_xp_required: 3000, description: 'Slow and steady wins the race.' },
          { id: 12, name: 'Monkey', price: 3500, image_url: '🐒', type: 'avatar', min_xp_required: 3500, description: 'Playful but serious about savings.' },
          { id: 15, name: 'Panda', price: 4000, image_url: '🐼', type: 'avatar', min_xp_required: 4000, description: 'Zen-like focus on your financial goals.' },
          { id: 7, name: 'Dragon', price: 5000, image_url: '🐲', type: 'avatar', min_xp_required: 5000, description: 'Hoarding wealth with fire and passion.' },
          { id: 11, name: 'Cat', price: 7500, image_url: '🐱‍💻', type: 'avatar', min_xp_required: 7500, description: 'Tech-savvy and future-ready.' },
          { id: 17, name: 'Tiger', price: 8000, image_url: '🐯', type: 'avatar', min_xp_required: 8000, description: 'Fierce and aggressive wealth building.' },
          { id: 8, name: 'Phoenix', price: 10000, image_url: '🔥', type: 'avatar', min_xp_required: 10000, description: 'Rising from financial challenges stronger than ever.' },
          { id: 10, name: 'Dog', price: 15000, image_url: '💎', type: 'avatar', min_xp_required: 15000, description: 'Diamond hands only. Pure luxury.' },
          { id: 9, name: 'Rocket', price: 25000, image_url: '🚀', type: 'avatar', min_xp_required: 25000, description: 'To the moon! For the ultimate high-flyers.' }
        ];

        try {
          const { data: existing, error: fetchError } = await supabase.from('shop_items').select('name');
          
          if (fetchError) {
            if (fetchError.code === 'PGRST204' || fetchError.message?.includes('not found')) {
              console.warn("Shop table not found in Supabase.");
              throw new Error("Shop table not found. Please run the SQL setup.");
            }
            throw fetchError;
          }

          const existingNames = new Set(existing?.map(i => i.name) || []);
          const newItems = items.filter(i => !existingNames.has(i.name));

          if (newItems.length > 0) {
            const { error: insertError } = await supabase.from('shop_items').insert(newItems);
            if (insertError) throw insertError;
          }
        } catch (err: any) {
          console.error('Error seeding shop:', err);
          throw err;
        }
      });
    }
  }
};

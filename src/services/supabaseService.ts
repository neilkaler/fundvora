import { differenceInCalendarDays, format, parseISO } from 'date-fns';
import { supabase } from '../lib/supabase';
import { Transaction, Goal, User, UserStats, AuthResponse, ShopItem } from '../types';

const mapSupabaseUser = (sbUser: any): User => ({
  id: sbUser.id,
  email: sbUser.email || '',
  username: sbUser.user_metadata?.username || sbUser.email?.split('@')[0] || 'neil',
  display_name: sbUser.user_metadata?.display_name || sbUser.user_metadata?.username || sbUser.email?.split('@')[0] || 'Neil',
});

const handleSupabaseError = (error: any) => {
  if (!error) return;
  let msg = error.message || String(error);
  const lowerMsg = msg.toLowerCase();
  
  // Handle network errors
  if (lowerMsg.includes("failed to fetch") || 
      lowerMsg.includes("load failed") || 
      lowerMsg.includes("typeerror: fetch") || 
      lowerMsg.includes("net::err") ||
      lowerMsg.includes("networkerror") ||
      lowerMsg.includes("aborted") ||
      lowerMsg.includes("connection") ||
      lowerMsg.includes("timeout") ||
      lowerMsg.includes("unreachable") ||
      lowerMsg.includes("dns") ||
      lowerMsg.includes("proxy") ||
      lowerMsg.includes("socket") ||
      lowerMsg.includes("econnrefused") ||
      lowerMsg.includes("econnreset") ||
      lowerMsg.includes("etimedout") ||
      lowerMsg.includes("enotfound")) {
    msg = "Network error. Could not connect to the server. Please check your internet connection.";
  }
  
  // Handle specific Supabase/Auth errors
  if (msg.includes("Auth session missing") || 
      msg.includes("JWT expired") || 
      msg.includes("invalid claim") || 
      msg.includes("session_not_found") ||
      msg.includes("Invalid Refresh Token") ||
      msg.includes("refresh_token_not_found") ||
      msg.includes("User not found") ||
      msg.includes("not_found")) {
    msg = "Session expired. Please log in again.";
  }

  // Ignore schema cache errors as they are often handled by fallbacks or are transient
  if (msg.includes("schema cache") || error.code === 'PGRST204' || error.code === '42P01') {
    console.warn("Supabase Schema/Table Error (handled):", msg);
    return;
  }

  // Handle unique constraint violations
  if (msg.includes("duplicate key value violates unique constraint") || 
      msg.includes("already exists")) {
    if (msg.includes("crews_tag_unique")) {
      msg = "This crew tag is already taken. Please choose another one.";
    } else if (msg.includes("crews_name_key")) {
      msg = "This crew name is already taken.";
    } else {
      msg = "This record already exists.";
    }
  }
  
  // Handle the 'Lock broken' error - throw it so we can catch and retry
  if (msg.includes("Lock broken by another request") || msg.includes("steal")) {
    const lockError = new Error(msg);
    (lockError as any).isLockError = true;
    (lockError as any).code = 'LOCK_BROKEN';
    throw lockError;
  }
  
  throw new Error(msg);
};

// Flag to prevent data saving during account deletion
export let isDeleting = false;

// Helper for retrying operations that might fail due to lock issues or network blips
const withRetry = async <T>(
  fn: () => Promise<T>, 
  maxRetries = 5, 
  delay = 1000,
  bypassDeletionCheck = false
): Promise<T> => {
  if (isDeleting && !bypassDeletionCheck) {
    throw new Error("Account deletion in progress. No data can be saved.");
  }
  let lastError: any;
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (err: any) {
      lastError = err;
      const msg = err.message || String(err);
      const lowerMsg = msg.toLowerCase();
      
      // 40P01: deadlock_detected
      // 55P03: lock_not_available
      // 23505: unique_violation
      const isRetryable = err.isLockError || 
                          err.code === 'LOCK_BROKEN' ||
                          lowerMsg.includes("lock broken") || 
                          lowerMsg.includes("steal") ||
                          lowerMsg.includes("lock") ||
                          err.code === '55P03' ||
                          err.code === '40P01' ||
                          err.code === '23505';

      const isNetworkError = lowerMsg.includes("failed to fetch") || 
                            lowerMsg.includes("network error") || 
                            lowerMsg.includes("net::err") || 
                            lowerMsg.includes("typeerror: fetch") ||
                            lowerMsg.includes("load failed") ||
                            lowerMsg.includes("aborted") ||
                            lowerMsg.includes("connection") ||
                            lowerMsg.includes("timeout") ||
                            lowerMsg.includes("unreachable") ||
                            lowerMsg.includes("dns") ||
                            lowerMsg.includes("proxy") ||
                            lowerMsg.includes("socket");
      
      if ((isRetryable || isNetworkError) && i < maxRetries - 1) {
        // Use a slightly longer backoff for lock errors
        const baseDelay = (isRetryable && !isNetworkError) ? delay * 2 : delay;
        const backoff = baseDelay * Math.pow(2, i);
        console.warn(`Supabase retryable error (${err.code || 'network'}), retrying (${i + 1}/${maxRetries}) in ${backoff}ms... Error: ${msg}`);
        await new Promise(resolve => setTimeout(resolve, backoff));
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
              currency: data.currency || '$',
              referral_code: data.referral_code || null
            }
          }
        });
        if (error) handleSupabaseError(error);
        if (!authData.user) throw new Error("Signup failed: No user returned");
        
        return {
          token: authData.session?.access_token || '',
          user: mapSupabaseUser(authData.user),
        };
      }, 3, 500, true);
    },
    login: async (data: any): Promise<AuthResponse> => {
      return withRetry(async () => {
        const { data: authData, error } = await supabase.auth.signInWithPassword({
          email: data.email,
          password: data.password,
        });
        if (error) {
          // Map "Invalid login credentials" to a more user-friendly message if needed
          // but usually Supabase's default is fine.
          handleSupabaseError(error);
        }
        if (!authData.user) throw new Error("Login failed: No user returned");
        
        // Check if the user exists in our public users table
        // If they don't, it means the account was deleted
        const { data: publicUser, error: publicUserError } = await supabase
          .from('users')
          .select('id')
          .eq('id', authData.user.id)
          .single();
        
        if (publicUserError || !publicUser) {
          // User is in Auth but not in our users table -> Account was deleted or sync failed
          // Try to recreate the record as a fallback
          try {
            const { error: insertError } = await supabase
              .from('users')
              .insert({
                id: authData.user.id,
                email: authData.user.email,
                username: authData.user.user_metadata?.username || authData.user.email?.split('@')[0] || 'neil',
                display_name: authData.user.user_metadata?.display_name || authData.user.user_metadata?.username || authData.user.email?.split('@')[0] || 'Neil',
              });
            
            if (!insertError) {
              console.log("Successfully recreated missing user record during login.");
            } else {
              await supabase.auth.signOut();
              throw new Error("Session expired. Please log in again.");
            }
          } catch (e) {
            await supabase.auth.signOut();
            throw new Error("Session expired. Please log in again.");
          }
        }

        // Sync currency to localStorage on login
        const currency = authData.user.user_metadata?.currency;
        if (currency) {
          localStorage.setItem('fundvora_currency', currency);
        }

        return {
          token: authData.session?.access_token || '',
          user: mapSupabaseUser(authData.user),
        };
      }, 3, 500, true);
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

        // Check if the user exists in our public users table
        const { data: publicUser, error: publicUserError } = await supabase
          .from('users')
          .select('id')
          .eq('id', user.id)
          .single();
        
        if (publicUserError || !publicUser) {
          // User is in Auth but not in our users table -> Account was deleted or sync failed
          // Try to recreate the record as a fallback
          try {
            const { error: insertError } = await supabase
              .from('users')
              .insert({
                id: user.id,
                email: user.email,
                username: user.user_metadata?.username || user.email?.split('@')[0] || 'neil',
                display_name: user.user_metadata?.display_name || user.user_metadata?.username || user.email?.split('@')[0] || 'Neil',
              });
            
            if (!insertError) {
              console.log("Successfully recreated missing user record during session check.");
              return { user: mapSupabaseUser(user) };
            }
          } catch (e) {
            console.error("Failed to recreate missing user record:", e);
          }

          await supabase.auth.signOut();
          throw new Error("Session expired. Please log in again.");
        }

        return { user: mapSupabaseUser(user) };
      }, 3, 500, true);
    },
    updateProfile: async (data: { display_name: string }): Promise<void> => {
      return withRetry(async () => {
        const { error } = await supabase.auth.updateUser({
          data: { display_name: data.display_name }
        });
        if (error) handleSupabaseError(error);
      });
    },
    deleteAccount: async (data: { password: string }): Promise<void> => {
      // Set flag immediately to block other operations
      isDeleting = true;
      
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) throw new Error("Session expired. Please log in again.");

        const response = await fetch('/api/user/delete-account', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`
          },
          body: JSON.stringify({ password: data.password })
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to delete account.");
        }

        // Sign out locally
        await supabase.auth.signOut();
        
        // Clear local storage
        localStorage.clear();
      } catch (err) {
        // Reset flag if deletion failed so user can try again
        isDeleting = false;
        throw err;
      }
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
      }, 3, 500, true);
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
      }, 3, 500, true);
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
        
        // Cleanup duplicates if any (e.g. from previous bugs)
        await supabaseService.transactions.cleanupDuplicateSubscriptions(user.id);

        return data as Transaction[];
      });
    },
    cleanupDuplicateSubscriptions: async (userId: string): Promise<void> => {
      return withRetry(async () => {
        // Find transactions that look like subscriptions
        const { data: transactions } = await supabase
          .from('transactions')
          .select('*')
          .eq('user_id', userId)
          .like('note', 'Subscription: %');
        
        if (!transactions || transactions.length === 0) return;
        
        // Group by note and date
        const groups: Record<string, Transaction[]> = {};
        for (const t of transactions) {
          const key = `${t.note}_${t.date}`;
          if (!groups[key]) groups[key] = [];
          groups[key].push(t);
        }
        
        // Find duplicates
        const toDelete: string[] = [];
        for (const key in groups) {
          if (groups[key].length > 1) {
            // Keep the first one, delete the rest
            const duplicates = groups[key].slice(1);
            toDelete.push(...duplicates.map(d => d.id as string));
          }
        }
        
        if (toDelete.length > 0) {
          await supabase.from('transactions').delete().in('id', toDelete);
          console.log(`Cleaned up ${toDelete.length} duplicate subscription transactions`);
        }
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
            const note = `Subscription: ${sub.name}`;
            
            // Check if transaction already exists for this sub and date to prevent duplicates
            const { data: existing } = await supabase
              .from('transactions')
              .select('id')
              .eq('user_id', userId)
              .eq('note', note)
              .eq('date', dateStr)
              .limit(1);
            
            if (!existing || existing.length === 0) {
              await supabase.from('transactions').insert([{
                user_id: userId,
                type: 'expense',
                amount: sub.amount,
                category: sub.category,
                date: dateStr,
                note: note
              }]);
            }
            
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
          const today = format(new Date(), 'yyyy-MM-dd');
          const lastActive = stats.last_login_date;
          
          let newStreak = stats.streak_days || 0;
          let newXP = (stats.xp || 0); // No extra XP for logging transactions

          if (!lastActive) {
            newStreak = 1;
          } else if (lastActive !== today) {
            const diffDays = differenceInCalendarDays(new Date(today), new Date(lastActive));

            if (diffDays === 1) {
              newStreak += 1;
            } else if (diffDays > 1) {
              if (stats.streak_saver_active === 1) {
                // Streak saver protects the streak
                await supabaseService.userStats.update({ streak_saver_active: 0 });
                newStreak += 1;
                console.log('Streak Saver used! Your streak was protected.');
              } else {
                newStreak = 1;
              }
            }
          }

          await supabaseService.userStats.update({ 
            streak_days: newStreak, 
            xp: newXP,
            last_login_date: today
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
          const today = format(new Date(), 'yyyy-MM-dd');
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
              if (retryError) handleSupabaseError(retryError);
              return retryStats as UserStats;
            }
            handleSupabaseError(insertError);
          }

          // Process referral if present in metadata
          const referralCode = user.user_metadata?.referral_code;
          if (referralCode) {
            try {
              // Find the referrer by their code (first 8 chars of their ID)
              const { data: referrer } = await supabase
                .from('users')
                .select('id')
                .filter('id', 'ilike', `${referralCode}%`)
                .single();
              
              if (referrer && referrer.id !== user.id) {
                // Check if referral already exists
                const { data: existingReferral } = await supabase
                  .from('referrals')
                  .select('id')
                  .eq('invitee_id', user.id)
                  .single();
                
                if (!existingReferral) {
                  await supabase.from('referrals').insert([{
                    referrer_id: referrer.id,
                    invitee_id: user.id,
                    rewarded: false
                  }]);
                  console.log('Referral recorded successfully for user:', user.id);
                }
              }
            } catch (referralErr) {
              console.error('Failed to process referral:', referralErr);
            }
          }

          return newStats as UserStats;
        }
        
        if (error) handleSupabaseError(error);
        
        // Merge currency from localStorage or user_metadata if missing in DB
        const stats = data as UserStats;
        if (!stats.currency) {
          stats.currency = localStorage.getItem('fundvora_currency') || user.user_metadata?.currency || '$';
        } else {
          // Sync localStorage if DB has it
          localStorage.setItem('fundvora_currency', stats.currency);
        }

        // Handle streak logic for "showing up" (daily check-in)
        const today = format(new Date(), 'yyyy-MM-dd');
        const lastActive = stats.last_login_date;
        
        if (lastActive !== today) {
          const todayDate = parseISO(today);
          const lastActiveDate = parseISO(lastActive || today);
          const diffDays = differenceInCalendarDays(todayDate, lastActiveDate);

          console.log(`Streak check: today=${today}, lastActive=${lastActive}, diffDays=${diffDays}`);

          let newStreak = stats.streak_days || 0;
          let newXP = (stats.xp || 0) + 50; // 50 XP for daily check-in

          if (!lastActive) {
            newStreak = 1;
          } else if (diffDays === 1) {
            newStreak += 1;
          } else if (diffDays > 1) {
            if (stats.streak_saver_active === 1) {
              // Streak saver protects the streak
              await supabase
                .from('user_stats')
                .update({ streak_saver_active: 0 })
                .eq('user_id', user.id);
              // We don't increment, we just don't reset. 
              // Or if we want to be generous, we can keep it as is.
              // Let's keep it as is (don't reset to 1).
              console.log('Streak Saver used! Your streak was protected.');
            } else {
              newStreak = 1;
            }
          }

          console.log(`Updating streak to: ${newStreak}`);

          const { data: updatedStats, error: updateError } = await supabase
            .from('user_stats')
            .update({ 
              streak_days: newStreak, 
              xp: newXP,
              last_login_date: today
            })
            .eq('user_id', user.id)
            .select()
            .single();
            
          if (updateError) {
            console.error('Failed to update streak/stats:', updateError);
            return stats;
          }

          if (updatedStats) {
            const mergedStats = { ...updatedStats as UserStats };
            if (!mergedStats.currency) {
              mergedStats.currency = localStorage.getItem('fundvora_currency') || user.user_metadata?.currency || '$';
            }
            return mergedStats;
          }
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
          
          if (error) handleSupabaseError(error);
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
          .ilike('username', `%${query}%`)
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
            sender:users!sender_id(id, username, display_name, user_stats(current_avatar)),
            receiver:users!receiver_id(id, username, display_name, user_stats(current_avatar))
          `)
          .eq('status', 'accepted')
          .or(`sender_id.eq.${user?.id},receiver_id.eq.${user?.id}`);
        if (error) handleSupabaseError(error);
        return (data || []).map((f: any) => {
          const profile = f.sender.id === user?.id ? f.receiver : f.sender;
          return { 
            id: profile.id, 
            username: profile.username, 
            display_name: profile.display_name, 
            email: '',
            current_avatar: profile.user_stats?.[0]?.current_avatar
          };
        });
      });
    },
    getRequests: async (): Promise<any[]> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        let { data, error } = await supabase
          .from('friend_requests')
          .select('*, sender:users!sender_id(username)')
          .eq('receiver_id', user?.id)
          .eq('status', 'pending');
        
        if (error && error.message?.includes("relationship")) {
          console.warn("Relationship error in getRequests, using fallback...");
          const { data: rawRequests, error: reqError } = await supabase
            .from('friend_requests')
            .select('*')
            .eq('receiver_id', user?.id)
            .eq('status', 'pending');
          
          if (reqError) handleSupabaseError(reqError);

          const senderIds = [...new Set((rawRequests || []).map(r => r.sender_id))];
          let senders: any[] = [];
          if (senderIds.length > 0) {
            const { data: userData } = await supabase.from('users').select('id, username').in('id', senderIds);
            senders = userData || [];
          }

          data = (rawRequests || []).map(r => ({
            ...r,
            sender: senders.find(u => u.id === r.sender_id)
          }));
        } else if (error) {
          handleSupabaseError(error);
        }
        
        return (data || []).map(r => ({ ...r, sender_username: r.sender?.username }));
      });
    },
    getSentRequests: async (): Promise<any[]> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        let { data, error } = await supabase
          .from('friend_requests')
          .select('*, receiver:users!receiver_id(username)')
          .eq('sender_id', user?.id)
          .eq('status', 'pending');
        
        if (error && error.message?.includes("relationship")) {
          console.warn("Relationship error in getSentRequests, using fallback...");
          const { data: rawRequests, error: reqError } = await supabase
            .from('friend_requests')
            .select('*')
            .eq('sender_id', user?.id)
            .eq('status', 'pending');
          
          if (reqError) handleSupabaseError(reqError);

          const receiverIds = [...new Set((rawRequests || []).map(r => r.receiver_id))];
          let receivers: any[] = [];
          if (receiverIds.length > 0) {
            const { data: userData } = await supabase.from('users').select('id, username').in('id', receiverIds);
            receivers = userData || [];
          }

          data = (rawRequests || []).map(r => ({
            ...r,
            receiver: receivers.find(u => u.id === r.receiver_id)
          }));
        } else if (error) {
          handleSupabaseError(error);
        }
        
        return (data || []).map(r => ({ ...r, receiver_username: r.receiver?.username }));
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
        // Get start of current week (Sunday)
        const day = now.getDay();
        const diff = now.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
        const startOfLastWeek = new Date(now.setDate(diff - 7));
        startOfLastWeek.setHours(0, 0, 0, 0);
        
        const endOfLastWeek = new Date(startOfLastWeek);
        endOfLastWeek.setDate(startOfLastWeek.getDate() + 6);
        endOfLastWeek.setHours(23, 59, 59, 999);
        
        const startIso = startOfLastWeek.toISOString();
        const endIso = endOfLastWeek.toISOString();
        const startDateStr = startIso.split('T')[0];
        const endDateStr = endIso.split('T')[0];
        
        const [transactions, contributions, duels, friends] = await Promise.all([
          supabase.from('transactions').select('type, amount').eq('user_id', user.id).gte('date', startDateStr).lte('date', endDateStr),
          supabase.from('savings_vault_contributions').select('amount').eq('user_id', user.id).gte('created_at', startIso).lte('created_at', endIso),
          supabase.from('challenges').select('*').or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`).eq('status', 'completed').gte('updated_at', startIso).lte('updated_at', endIso),
          supabaseService.social.getFriends()
        ]);
        
        const vaultSavings = (contributions.data || []).reduce((acc, c) => acc + (c.amount || 0), 0);
        const income = (transactions.data || []).filter(t => t.type === 'income').reduce((acc, t) => acc + (t.amount || 0), 0);
        const expenses = (transactions.data || []).filter(t => t.type === 'expense').reduce((acc, t) => acc + (t.amount || 0), 0);
        
        // If income is 0, we might want to look at "Budgeted" vs "Actual"
        // But since we don't have a budget table, we'll use income - expenses
        // If they have no income, we'll just show vault savings or 0
        const netSavings = Math.max(0, income - expenses);
        const savings = Math.max(vaultSavings, netSavings);
          
        const duelsWon = (duels.data || []).filter(d => {
          const isSender = d.sender_id === user.id;
          const won = isSender ? (d.sender_score > d.receiver_score) : (d.receiver_score > d.sender_score);
          return won;
        }).length;

        // Calculate rank among friends
        let rank = 1;
        if (friends && friends.length > 0) {
          const friendIds = friends.map(f => f.id).filter(id => id !== user.id);
          
          if (friendIds.length > 0) {
            const [friendTransactions, friendContributions] = await Promise.all([
              supabase.from('transactions').select('user_id, type, amount').in('user_id', friendIds).gte('date', startDateStr).lte('date', endDateStr),
              supabase.from('savings_vault_contributions').select('user_id, amount').in('user_id', friendIds).gte('created_at', startIso).lte('created_at', endIso)
            ]);
            
            const friendSavingsMap: Record<string, number> = {};
            friendIds.forEach(id => friendSavingsMap[id] = 0);
            
            const friendNetMap: Record<string, { income: number, expenses: number }> = {};
            friendIds.forEach(id => friendNetMap[id] = { income: 0, expenses: 0 });
            
            if (friendTransactions.data) {
              friendTransactions.data.forEach(t => {
                if (t.type === 'income') friendNetMap[t.user_id].income += t.amount;
                else friendNetMap[t.user_id].expenses += t.amount;
              });
            }
            
            const friendVaultMap: Record<string, number> = {};
            friendIds.forEach(id => friendVaultMap[id] = 0);
            
            if (friendContributions.data) {
              friendContributions.data.forEach(c => {
                friendVaultMap[c.user_id] += c.amount;
              });
            }
            
            friendIds.forEach(id => {
              const net = Math.max(0, friendNetMap[id].income - friendNetMap[id].expenses);
              const vault = friendVaultMap[id];
              friendSavingsMap[id] = Math.max(net, vault);
            });

            const betterFriends = Object.values(friendSavingsMap).filter(s => s > savings).length;
            rank = betterFriends + 1;
          }
        }

        const formatDate = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        const weekRange = `${formatDate(startOfLastWeek)} - ${formatDate(endOfLastWeek)}`;
        
        return {
          savings,
          duelsWon,
          xpEarned: (duelsWon * 50) + (savings > 0 ? 100 : 0),
          rank,
          weekRange
        };
      });
    },
    getCrews: async (): Promise<any[]> => {
      return withRetry(async () => {
        console.log('Fetching all crews...');
        // Try with join first
        let { data, error } = await supabase
          .from('crews')
          .select('*, members:crew_members!crew_id(role, status, user:users!user_id(id, username, display_name, user_stats(current_avatar)))');
        
        // Fallback if join fails due to relationship cache issues
        if (error && error.message?.includes("relationship")) {
          console.warn("Relationship error in getCrews, using fallback...");
          const { data: basicCrews, error: crewError } = await supabase
            .from('crews')
            .select('*');
          
          if (crewError) handleSupabaseError(crewError);

          const { data: allMembers, error: memberError } = await supabase
            .from('crew_members')
            .select('*, user:users!user_id(id, username, display_name, user_stats(current_avatar))')
            .eq('status', 'accepted');

          if (memberError) {
            // Even deeper fallback
            const { data: rawMembers } = await supabase.from('crew_members').select('*').eq('status', 'accepted');
            const userIds = [...new Set((rawMembers || []).map(m => m.user_id))];
            let users: any[] = [];
            if (userIds.length > 0) {
              const { data: userData } = await supabase.from('users').select('id, username, display_name, user_stats(current_avatar)').in('id', userIds);
              users = userData || [];
            }
            
            data = (basicCrews || []).map(crew => ({
              ...crew,
              members: (rawMembers || [])
                .filter(m => m.crew_id === crew.id)
                .map(m => {
                  const u = (users || []).find(user => user.id === m.user_id);
                  return {
                    ...m,
                    user: u ? {
                      ...u,
                      current_avatar: u.user_stats?.[0]?.current_avatar
                    } : null
                  };
                })
            }));
          } else {
            data = (basicCrews || []).map(crew => ({
              ...crew,
              members: (allMembers || [])
                .filter(m => m.crew_id === crew.id)
                .map((m: any) => ({
                  ...m,
                  user: m.user ? {
                    ...m.user,
                    current_avatar: m.user.user_stats?.[0]?.current_avatar
                  } : null
                }))
            }));
          }
        } else if (error) {
          console.error('Error in getCrews:', error);
          if (error.code === 'PGRST204' || error.code === '42P01') return [];
          handleSupabaseError(error);
        }
        
        console.log(`Fetched ${data?.length || 0} crews`);
        return (data || []).map(crew => ({
          ...crew,
          members: (crew.members || [])
            .filter((m: any) => m.status === 'accepted')
            .map((m: any) => ({
              ...m,
              user: m.user ? {
                ...m.user,
                current_avatar: m.user.current_avatar || m.user.user_stats?.[0]?.current_avatar
              } : null
            }))
        }));
      });
    },
    createCrew: async (name: string, tag: string, motto: string, badge_url?: string, banner_url?: string): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired");

        // 1. Check if user is already in a crew
        const { data: memberships, error: membershipError } = await supabase
          .from('crew_members')
          .select('id, crew_id, crews(name)')
          .eq('user_id', user.id);
        
        if (membershipError) handleSupabaseError(membershipError);
        
        if (memberships && memberships.length > 0) {
          const validMemberships = [];
          for (const m of memberships) {
            if (m.crews) {
              validMemberships.push(m);
            } else {
              await supabase.from('crew_members').delete().eq('id', m.id);
            }
          }

          if (validMemberships.length > 0) {
            const crewNames = validMemberships.map(m => (m.crews as any).name).join(", ");
            throw new Error(`You are already a member of the following crew(s): ${crewNames}. You must leave your current crew before creating a new one.`);
          }
        }

        // 2. Check XP
        const { data: stats, error: statsError } = await supabase
          .from('user_stats')
          .select('xp')
          .eq('user_id', user.id)
          .single();
        
        if (statsError) handleSupabaseError(statsError);
        if ((stats?.xp || 0) < 500) throw new Error("Creating a crew costs 500 XP. You don't have enough XP.");

        // 3. Create the crew
        const { data: crew, error: crewError } = await supabase
          .from('crews')
          .insert([{ 
            name, 
            tag, 
            motto, 
            founder_id: user.id, 
            badge_url: badge_url || '🛡️',
            banner_url: banner_url || ''
          }])
          .select()
          .single();
        
        if (crewError) handleSupabaseError(crewError);
        
        try {
          // 4. Add the founder as President
          const { error: memberError } = await supabase
            .from('crew_members')
            .insert([{ crew_id: crew.id, user_id: user.id, role: 'President', status: 'accepted' }]);
          
          if (memberError) {
            await supabase.from('crews').delete().eq('id', crew.id);
            handleSupabaseError(memberError);
          }

          // 5. Deduct XP
          const { error: updateError } = await supabase
            .from('user_stats')
            .update({ xp: (stats.xp || 0) - 500 })
            .eq('user_id', user.id);
          
          if (updateError) {
            console.error("Failed to deduct XP after crew creation:", updateError);
          }
        } catch (err) {
          throw err;
        }
      });
    },
    updateCrew: async (crewId: string | number, updates: { motto?: string; badge_url?: string; banner_url?: string }): Promise<void> => {
      return withRetry(async () => {
        const { error } = await supabase
          .from('crews')
          .update(updates)
          .eq('id', crewId);
        if (error) handleSupabaseError(error);
      });
    },
    updateMemberRole: async (crewId: string | number, userId: string | number, newRole: string): Promise<void> => {
      return withRetry(async () => {
        const { error } = await supabase
          .from('crew_members')
          .update({ role: newRole })
          .eq('crew_id', crewId)
          .eq('user_id', userId);
        if (error) handleSupabaseError(error);
      });
    },
    kickMember: async (crewId: string | number, userId: string | number): Promise<void> => {
      return withRetry(async () => {
        const { error } = await supabase
          .from('crew_members')
          .delete()
          .eq('crew_id', crewId)
          .eq('user_id', userId);
        if (error) handleSupabaseError(error);
      });
    },
    leaveCrew: async (crew_id: string): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired");
        const { error } = await supabase
          .from('crew_members')
          .delete()
          .eq('crew_id', crew_id)
          .eq('user_id', user.id);
        if (error) handleSupabaseError(error);
      });
    },
    deleteCrew: async (crew_id: string): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired");
        
        // Verify ownership
        const { data: crew, error: fetchError } = await supabase
          .from('crews')
          .select('founder_id')
          .eq('id', crew_id)
          .single();
        
        if (fetchError) handleSupabaseError(fetchError);
        if (crew?.founder_id !== user.id) throw new Error("Only the founder can delete the crew.");

        // 1. Delete members first
        const { error: memberError } = await supabase
          .from('crew_members')
          .delete()
          .eq('crew_id', crew_id);
        
        if (memberError) handleSupabaseError(memberError);

        // 2. Delete chats
        const { error: chatError } = await supabase
          .from('crew_chat')
          .delete()
          .eq('crew_id', crew_id);
        if (chatError && chatError.code !== '42P01') handleSupabaseError(chatError);

        // 3. Delete feed
        const { error: feedError } = await supabase
          .from('crew_feed')
          .delete()
          .eq('crew_id', crew_id);
        if (feedError && feedError.code !== '42P01') handleSupabaseError(feedError);

        // 4. Delete rivalries
        const { error: rivalryError } = await supabase
          .from('crew_rivalries')
          .delete()
          .or(`crew_id_1.eq.${crew_id},crew_id_2.eq.${crew_id}`);
        if (rivalryError && rivalryError.code !== '42P01') handleSupabaseError(rivalryError);

        // 5. Delete invitations (if table exists)
        const { error: inviteError } = await supabase
          .from('crew_invitations')
          .delete()
          .eq('crew_id', crew_id);
        if (inviteError && inviteError.code !== '42P01') handleSupabaseError(inviteError);

        // 6. Finally delete the crew
        const { error } = await supabase
          .from('crews')
          .delete()
          .eq('id', crew_id);
        
        if (error) handleSupabaseError(error);

        // 7. Reset user type
        await supabase.from('users').update({ user_type: 'regular' }).eq('id', user.id);
      });
    },
    getMyCrew: async (): Promise<any> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return null;

        console.log('Fetching my crew for user:', user.id);
        // Try with join first
        let { data: memberships, error: memberError } = await supabase
          .from('crew_members')
          .select('crew_id, role, status, crews:crews!crew_id(*, members:crew_members!crew_id(role, status, user:users!user_id(id, username, display_name, user_stats(current_avatar))))')
          .eq('user_id', user.id);
        
        // Fallback for relationship error
        if (memberError && memberError.message?.includes("relationship")) {
          console.warn("Relationship error in getMyCrew, using fallback...");
          const { data: basicMemberships, error: basicError } = await supabase
            .from('crew_members')
            .select('*')
            .eq('user_id', user.id);
          
          if (basicError) handleSupabaseError(basicError);
          
          if (!basicMemberships || basicMemberships.length === 0) return null;

          const results = [];
          for (const m of basicMemberships) {
            const { data: crew, error: crewError } = await supabase
              .from('crews')
              .select('*')
              .eq('id', m.crew_id)
              .single();
            
            if (crewError) continue;

            const { data: members, error: mError } = await supabase
              .from('crew_members')
              .select('*, user:users!user_id(id, username, display_name, user_stats(current_avatar))')
              .eq('crew_id', m.crew_id);
            
            if (mError) {
              // Deeper fallback
              const { data: rawMembers } = await supabase.from('crew_members').select('*').eq('crew_id', m.crew_id);
              const uIds = (rawMembers || []).map(rm => rm.user_id);
              const { data: users } = await supabase.from('users').select('id, username, display_name, user_stats(current_avatar)').in('id', uIds);
              
              crew.members = (rawMembers || []).map(rm => ({
                ...rm,
                user: (users || []).find(u => u.id === rm.user_id)
              }));
            } else {
              crew.members = members;
            }

            results.push({ ...m, crews: crew });
          }
          memberships = results;
        } else if (memberError) {
          console.error('Error in getMyCrew:', memberError);
          handleSupabaseError(memberError);
        }
        
        if (!memberships || memberships.length === 0) {
          return null;
        }

        console.log(`Found ${memberships.length} memberships`);

        // Find the first membership that points to a valid crew
        for (const m of memberships) {
          if (m.crews) {
            // Healing logic: If user is founder but status is pending, auto-accept
            if (m.role === 'founder' && m.status === 'pending') {
              console.log('Healing pending founder status for crew:', m.crew_id);
              await supabase.from('crew_members').update({ status: 'accepted' }).eq('user_id', user.id).eq('crew_id', m.crew_id);
              m.status = 'accepted';
            }

            if (m.status !== 'accepted') continue;

            // Transform the crew data to match the expected format
            const transformedCrew = {
              ...m.crews,
              userRole: m.role,
              members: (m.crews.members || [])
                .filter((mem: any) => mem.status === 'accepted')
                .map((mem: any) => ({
                  ...mem,
                  user: mem.user ? {
                    ...mem.user,
                    current_avatar: mem.user.current_avatar || mem.user.user_stats?.[0]?.current_avatar
                  } : null
                }))
            };
            console.log('Returning my crew:', transformedCrew.name);
            return transformedCrew;
          } else {
            // Orphaned - clean up
            console.warn("Cleaning up orphaned membership in getMyCrew:", m.crew_id);
            await supabase.from('crew_members').delete().eq('user_id', user.id).eq('crew_id', m.crew_id);
          }
        }

        return null;
      });
    },
    getCrewChat: async (crewId: string | number): Promise<any[]> => {
      return withRetry(async () => {
        let { data, error } = await supabase
          .from('crew_chat')
          .select('*, users:users!user_id(username, display_name, user_stats(current_avatar))')
          .eq('crew_id', crewId)
          .order('created_at', { ascending: true })
          .limit(50);
        
        if (error && error.message?.includes("relationship")) {
          console.warn("Relationship error in getCrewChat, using fallback...");
          const { data: rawMessages, error: chatError } = await supabase
            .from('crew_chat')
            .select('*')
            .eq('crew_id', crewId)
            .order('created_at', { ascending: true })
            .limit(50);
          
          if (chatError) handleSupabaseError(chatError);

          const userIds = [...new Set((rawMessages || []).map(m => m.user_id))];
          const { data: users } = await supabase
            .from('users')
            .select('id, username, display_name, user_stats(current_avatar)')
            .in('id', userIds);
          
          data = (rawMessages || []).map(m => ({
            ...m,
            users: (users || []).find(u => u.id === m.user_id)
          }));
        } else if (error) {
          if (error.code === 'PGRST204' || error.code === '42P01') return [];
          handleSupabaseError(error);
        }
        
        const { data: { user } } = await supabase.auth.getUser();
        
        return (data || []).map(c => {
          const isCurrentUser = user && c.user_id === user.id;
          return {
            ...c,
            username: c.users?.username || (isCurrentUser ? user.user_metadata?.username : 'Unknown'),
            display_name: c.users?.display_name || (isCurrentUser ? user.user_metadata?.display_name : 'Unknown'),
            current_avatar: c.users?.user_stats?.[0]?.current_avatar || (isCurrentUser ? user.user_metadata?.current_avatar : undefined)
          };
        });
      });
    },
    sendCrewChat: async (crewId: string | number, message: string): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired");
        const { error } = await supabase
          .from('crew_chat')
          .insert([{ crew_id: crewId, user_id: user.id, message }]);
        if (error) handleSupabaseError(error);
      });
    },
    getCrewFeed: async (crewId: string | number): Promise<any[]> => {
      return withRetry(async () => {
        let { data, error } = await supabase
          .from('crew_feed')
          .select('*, user:users!user_id(username, display_name, user_stats(current_avatar))')
          .eq('crew_id', crewId)
          .order('created_at', { ascending: false })
          .limit(20);
        
        if (error && error.message?.includes("relationship")) {
          console.warn("Relationship error in getCrewFeed, using fallback...");
          const { data: rawFeed, error: feedError } = await supabase
            .from('crew_feed')
            .select('*')
            .eq('crew_id', crewId)
            .order('created_at', { ascending: false })
            .limit(20);
          
          if (feedError) handleSupabaseError(feedError);

          const userIds = [...new Set((rawFeed || []).map(f => f.user_id))];
          let users: any[] = [];
          if (userIds.length > 0) {
            const { data: userData } = await supabase
              .from('users')
              .select('id, username, display_name, user_stats(current_avatar)')
              .in('id', userIds);
            users = userData || [];
          }
          
          data = (rawFeed || []).map(f => ({
            ...f,
            user: (users || []).find(u => u.id === f.user_id)
          }));
        } else if (error) {
          if (error.code === 'PGRST204') return [];
          handleSupabaseError(error);
        }
        
        const { data: { user } } = await supabase.auth.getUser();
        
        return (data || []).map(f => {
          const isCurrentUser = user && f.user_id === user.id;
          return {
            ...f,
            username: f.user?.username || (isCurrentUser ? user.user_metadata?.username : 'Unknown'),
            display_name: f.user?.display_name || (isCurrentUser ? user.user_metadata?.display_name : 'Unknown'),
            current_avatar: f.user?.user_stats?.[0]?.current_avatar || (isCurrentUser ? user.user_metadata?.current_avatar : undefined)
          };
        });
      });
    },
    forceDeleteCrew: async (tag: string): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired");

        // 1. Find the crew by tag
        const { data: crew, error: fetchError } = await supabase
          .from('crews')
          .select('id, founder_id')
          .eq('tag', tag)
          .maybeSingle();
        
        if (fetchError) handleSupabaseError(fetchError);
        if (!crew) {
          console.log(`Crew with tag [${tag}] not found, it might already be deleted.`);
          return;
        }
        
        // Only founder can force delete
        if (crew.founder_id !== user.id) {
          throw new Error("Only the crew founder can force delete the crew.");
        }

        console.log(`Force deleting crew ${tag} (ID: ${crew.id})...`);

        // 2. Delete ALL memberships (including the founder)
        const { error: membersError } = await supabase
          .from('crew_members')
          .delete()
          .eq('crew_id', crew.id);
        if (membersError) {
          console.warn("Error deleting memberships, continuing anyway:", membersError);
        }

        // 3. Delete all other dependencies with broad error catching
        const tables = ['crew_chat', 'crew_feed', 'crew_rivalries', 'crew_invitations', 'savings_pool_members'];
        for (const table of tables) {
          try {
            await supabase.from(table).delete().eq('crew_id', crew.id);
          } catch (e) {
            // Some tables might not have crew_id column exactly or might fail
            try {
              await supabase.from(table).delete().eq('id', crew.id);
            } catch (e2) {}
          }
        }

        // Special case for rivalries where crew_id might be in two columns
        try {
          await supabase.from('crew_rivalries').delete().or(`crew_id_1.eq.${crew.id},crew_id_2.eq.${crew.id}`);
        } catch (e) {}

        // 4. Finally delete the crew itself
        const { error: deleteError } = await supabase
          .from('crews')
          .delete()
          .eq('id', crew.id);
        
        if (deleteError) {
          console.error("CRITICAL: Failed to delete crew row:", deleteError);
          handleSupabaseError(deleteError);
        }

        // 5. Verification check
        const { data: verify } = await supabase.from('crews').select('id').eq('id', crew.id).maybeSingle();
        if (verify) {
          console.error("CRITICAL: Crew still exists after delete operation! This might be an RLS policy issue.");
          throw new Error("Database failed to remove the crew row. Please check if a DELETE policy exists for the 'crews' table.");
        }

        console.log(`Crew ${tag} (ID: ${crew.id}) permanently removed from database.`);
      });
    },
    getCrewInvites: async (): Promise<any[]> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return [];
        const { data, error } = await supabase
          .from('crew_members')
          .select('*, crew:crews!crew_id(*)')
          .eq('user_id', user.id)
          .eq('status', 'pending');
        if (error) {
          if (error.code === 'PGRST204' || error.code === '42P01') return [];
          handleSupabaseError(error);
        }
        return (data || []).map(i => ({
          ...i,
          crew_name: i.crew?.name || 'Unknown Crew',
          inviter_username: 'A Crew Leader'
        }));
      });
    },
    respondToCrewInvite: async (id: string | number, status: 'accepted' | 'rejected'): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired");

        if (status === 'rejected') {
          const { error } = await supabase
            .from('crew_members')
            .delete()
            .eq('id', id);
          if (error) handleSupabaseError(error);
        } else {
          const { error } = await supabase
            .from('crew_members')
            .update({ status: 'accepted' })
            .eq('id', id);
          if (error) handleSupabaseError(error);
        }
      });
    },
    inviteToCrew: async (crew_id: string | number, user_id: string | number): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired");
        const { error } = await supabase
          .from('crew_members')
          .insert([{ crew_id, user_id, status: 'pending', role: 'member' }]);
        if (error) handleSupabaseError(error);
      });
    },
    joinCrew: async (crew_id: string): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired");
        const { error } = await supabase
          .from('crew_members')
          .insert([{ crew_id, user_id: user.id, role: 'member', status: 'accepted' }]);
        if (error) {
          if (error.code === '23505') return; // Already a member
          handleSupabaseError(error);
        }
        // Update user type
        await supabase.from('users').update({ user_type: 'crew_user' }).eq('id', user.id);
      });
    },
    deleteCrewByTag: async (tag: string): Promise<void> => {
      return withRetry(async () => {
        // 1. Find the crew by tag
        const { data: crew, error: fetchError } = await supabase
          .from('crews')
          .select('id')
          .eq('tag', tag)
          .maybeSingle();
        
        if (fetchError) handleSupabaseError(fetchError);
        if (!crew) throw new Error(`Crew with tag [${tag}] not found.`);

        // 2. Delete dependencies (members, chats, feed)
        // Note: We do this manually in case ON DELETE CASCADE is not set
        const { error: membersError } = await supabase
          .from('crew_members')
          .delete()
          .eq('crew_id', crew.id);
        if (membersError) handleSupabaseError(membersError);

        const { error: chatsError } = await supabase
          .from('crew_chat')
          .delete()
          .eq('crew_id', crew.id);
        if (chatsError && chatsError.code !== '42P01' && chatsError.code !== 'PGRST204' && !chatsError.message?.includes('schema cache')) {
          handleSupabaseError(chatsError);
        }

        const { error: feedError } = await supabase
          .from('crew_feed')
          .delete()
          .eq('crew_id', crew.id);
        if (feedError && feedError.code !== '42P01' && feedError.code !== 'PGRST204' && !feedError.message?.includes('schema cache')) {
          handleSupabaseError(feedError);
        }

        // 4. Delete rivalries
        const { error: rivalriesError } = await supabase
          .from('crew_rivalries')
          .delete()
          .or(`crew_id_1.eq.${crew.id},crew_id_2.eq.${crew.id}`);
        if (rivalriesError && rivalriesError.code !== '42P01' && rivalriesError.code !== 'PGRST204' && !rivalriesError.message?.includes('schema cache')) {
          handleSupabaseError(rivalriesError);
        }

        // 5. Delete invitations
        const { error: invitesError } = await supabase
          .from('crew_invitations')
          .delete()
          .eq('crew_id', crew.id);
        if (invitesError && invitesError.code !== '42P01' && invitesError.code !== 'PGRST204' && !invitesError.message?.includes('schema cache')) {
          handleSupabaseError(invitesError);
        }

        // 6. Finally delete the crew itself
        const { error: deleteError } = await supabase
          .from('crews')
          .delete()
          .eq('id', crew.id);
        if (deleteError) handleSupabaseError(deleteError);

        // 7. Reset user type
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          await supabase.from('users').update({ user_type: 'regular' }).eq('id', user.id);
        }
      });
    }
  },
  challenges: {
    list: async (): Promise<any[]> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        let { data, error } = await supabase
          .from('challenges')
          .select('*, sender:users!sender_id(username, user_stats(current_avatar)), receiver:users!receiver_id(username, user_stats(current_avatar))')
          .or(`sender_id.eq.${user?.id},receiver_id.eq.${user?.id}`)
          .order('created_at', { ascending: false });
        
        if (error && error.message?.includes("relationship")) {
          console.warn("Relationship error in challenges.list, using fallback...");
          const { data: rawChallenges, error: chError } = await supabase
            .from('challenges')
            .select('*')
            .or(`sender_id.eq.${user?.id},receiver_id.eq.${user?.id}`)
            .order('created_at', { ascending: false });
          
          if (chError) handleSupabaseError(chError);

          const userIds = [...new Set([
            ...(rawChallenges || []).map(c => c.sender_id),
            ...(rawChallenges || []).map(c => c.receiver_id)
          ])];

          let users: any[] = [];
          if (userIds.length > 0) {
            const { data: userData } = await supabase
              .from('users')
              .select('id, username, user_stats(current_avatar)')
              .in('id', userIds);
            users = userData || [];
          }

          data = (rawChallenges || []).map(c => ({
            ...c,
            sender: users.find(u => u.id === c.sender_id),
            receiver: users.find(u => u.id === c.receiver_id)
          }));
        } else if (error) {
          handleSupabaseError(error);
        }

        return (data || []).map(c => ({
          ...c,
          sender: c.sender ? { ...c.sender, current_avatar: c.sender.user_stats?.[0]?.current_avatar } : null,
          receiver: c.receiver ? { ...c.receiver, current_avatar: c.receiver.user_stats?.[0]?.current_avatar } : null,
          sender_username: c.sender?.username,
          receiver_username: c.receiver?.username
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
    complete: async (id: string | number, score: number, taunt?: string): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Not authenticated");

        const { data: challenge, error: fetchError } = await supabase
          .from('challenges')
          .select('*')
          .eq('id', id)
          .single();
        
        if (fetchError) handleSupabaseError(fetchError);
        if (!challenge) throw new Error("Challenge not found");

        const updateData: any = {};
        if (challenge.sender_id === user.id) {
          updateData.sender_score = score;
          if (taunt) updateData.sender_taunt = taunt;
        } else if (challenge.receiver_id === user.id) {
          updateData.receiver_score = score;
          if (taunt) updateData.receiver_taunt = taunt;
        }

        const { data: updatedChallenge, error: updateError } = await supabase
          .from('challenges')
          .update(updateData)
          .eq('id', id)
          .select()
          .single();

        if (updateError) handleSupabaseError(updateError);

        // Check if both have finished
        if (updatedChallenge.sender_score !== null && updatedChallenge.receiver_score !== null) {
          const sScore = updatedChallenge.sender_score;
          const rScore = updatedChallenge.receiver_score;

          if (sScore > rScore) {
            // Winner is sender
            let winnerTaunt = updatedChallenge.sender_taunt;
            if (!winnerTaunt) {
              const { data: winnerStats } = await supabase
                .from("user_stats")
                .select("current_taunt")
                .eq("user_id", updatedChallenge.sender_id)
                .single();
              winnerTaunt = winnerStats?.current_taunt || null;
            }

            await supabase
              .from("challenges")
              .update({ 
                status: 'completed', 
                completed_at: new Date().toISOString(),
                winner_id: updatedChallenge.sender_id,
                winner_taunt: winnerTaunt
              })
              .eq("id", id);
          } else if (rScore > sScore) {
            // Winner is receiver
            let winnerTaunt = updatedChallenge.receiver_taunt;
            if (!winnerTaunt) {
              const { data: winnerStats } = await supabase
                .from("user_stats")
                .select("current_taunt")
                .eq("user_id", updatedChallenge.receiver_id)
                .single();
              winnerTaunt = winnerStats?.current_taunt || null;
            }

            await supabase
              .from("challenges")
              .update({ 
                status: 'completed', 
                completed_at: new Date().toISOString(),
                winner_id: updatedChallenge.receiver_id,
                winner_taunt: winnerTaunt
              })
              .eq("id", id);
          } else {
            // Draw
            await supabase
              .from("challenges")
              .update({ 
                status: 'completed', 
                completed_at: new Date().toISOString()
              })
              .eq("id", id);
          }
        }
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
        const hasStarter = inventory.some(i => i.name === 'Lion');
        if (!hasStarter) {
          const { data: starterItem } = await supabase
            .from('shop_items')
            .select('*')
            .eq('name', 'Lion')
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

        if (updateError) handleSupabaseError(updateError);

        const { error: insertError } = await supabase
          .from('user_inventory')
          .insert([{ user_id: user.id, item_id }]);

        if (insertError) {
          // Rollback XP if inventory insert fails
          await supabase.from('user_stats').update({ xp: stats.xp }).eq('user_id', user.id);
          handleSupabaseError(insertError);
        }

        // Automatically activate Streak Saver if purchased
        if (item.name === 'Streak Saver') {
          await supabase.from('user_stats').update({ streak_saver_active: 1 }).eq('user_id', user.id);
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
    setTaunt: async (taunt: string): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        await supabase.from('user_stats').update({ current_taunt: taunt }).eq('user_id', user.id);
      });
    },
    setTitle: async (title: string): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        await supabase.from('user_stats').update({ current_title: title }).eq('user_id', user.id);
      });
    },
    setCrewIdentity: async (type: 'banner' | 'badge', imageUrl: string): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        
        // Find the crew where the user is the founder
        const { data: crew } = await supabase
          .from('crews')
          .select('id')
          .eq('founder_id', user.id)
          .single();
          
        if (!crew) throw new Error('Only the crew founder can update identity items.');
        
        const updateData = type === 'banner' ? { banner_url: imageUrl } : { badge_url: imageUrl };
        await supabase.from('crews').update(updateData).eq('id', crew.id);
      });
    },
    seedShop: async (): Promise<void> => {
      return withRetry(async () => {
        const items = [
          { id: 1, name: 'Lion', price: 0, image_url: '🦁', type: 'avatar', min_xp_required: 0, description: 'The king of the financial jungle. Everyone starts here.' },
          { id: 2, name: 'Fox', price: 100, image_url: '🦊', type: 'avatar', min_xp_required: 100, description: 'Clever and quick. Perfect for those who spot opportunities.' },
          { id: 18, name: 'Streak Saver', price: 150, image_url: '🛡️', type: 'consumable', min_xp_required: 0, description: 'Protects your daily streak if you miss a day.' },
          { id: 3, name: 'Owl', price: 250, image_url: '🦉', type: 'avatar', min_xp_required: 250, description: 'Knowledge is power. For the strategic savers.' },
          { id: 4, name: 'Whale', price: 500, image_url: '🐋', type: 'avatar', min_xp_required: 500, description: 'Making big splashes in the market.' },
          { id: 5, name: 'Eagle', price: 1000, image_url: '🦅', type: 'avatar', min_xp_required: 1000, description: 'Sharp vision for long-term growth.' },
          { id: 13, name: 'Squirrel', price: 1500, image_url: '🐿️', type: 'avatar', min_xp_required: 1500, description: 'Always preparing for the winter.' },
          { id: 14, name: 'Bear', price: 2000, image_url: '🐻', type: 'avatar', min_xp_required: 2000, description: 'Strong and steady budgeting power.' },
          { id: 6, name: 'Unicorn', price: 2500, image_url: '🦄', type: 'avatar', min_xp_required: 2500, description: 'Rare and magical financial success.' },
          { id: 16, name: 'Koala', price: 3000, image_url: '🐨', type: 'avatar', min_xp_required: 3000, description: 'Slow and steady wins the race.' },
          { id: 12, name: 'Monkey', price: 3500, image_url: '🐒', type: 'avatar', min_xp_required: 3500, description: 'Playful but serious about savings.' },
          { id: 15, name: 'Panda', price: 4000, image_url: '🐼', type: 'avatar', min_xp_required: 4000, description: 'Zen-like focus on your financial goals.' },
          { id: 7, name: 'Dragon', price: 5000, image_url: '🐲', type: 'avatar', min_xp_required: 5000, description: 'Hoarding wealth with fire and passion.' },
          { id: 11, name: 'Cat', price: 7500, image_url: '🐱‍💻', type: 'avatar', min_xp_required: 7500, description: 'Tech-savvy and future-ready.' },
          { id: 17, name: 'Tiger', price: 8000, image_url: '🐯', type: 'avatar', min_xp_required: 8000, description: 'Fierce and aggressive wealth building.' },
          { id: 8, name: 'Phoenix', price: 10000, image_url: '🐦‍🔥', type: 'avatar', min_xp_required: 10000, description: 'Rising from financial challenges stronger than ever.' },
          { id: 9, name: 'Rocket', price: 25000, image_url: '🚀', type: 'avatar', min_xp_required: 25000, description: 'To the moon! For the ultimate high-flyers.' },
          
          // New Taunts
          { id: 21, name: 'Budget Master', price: 200, image_url: 'Check your budget next time.', type: 'taunt', min_xp_required: 100, description: 'A classic taunt for the disciplined saver.' },
          { id: 22, name: 'Not Even Close', price: 400, image_url: 'Not even close.', type: 'taunt', min_xp_required: 200, description: 'For when you dominate the duel.' },
          { id: 23, name: 'Savings Pro', price: 600, image_url: 'Savings are my superpower.', type: 'taunt', min_xp_required: 300, description: 'Show them who is the real pro.' },
          { id: 24, name: 'Wealth Whisperer', price: 1000, image_url: 'I speak the language of wealth.', type: 'taunt', min_xp_required: 500, description: 'A sophisticated taunt for the elite.' },

          // Title Badges
          { name: 'Savings Machine', price: 500, image_url: '💰', type: 'title', min_xp_required: 500, description: 'For those who never stop saving.' },
          { name: 'Duel King', price: 1000, image_url: '👑', type: 'title', min_xp_required: 1000, description: 'The undisputed champion of duels.' },
          { name: 'Budget Beast', price: 750, image_url: '👹', type: 'title', min_xp_required: 750, description: 'Crushing budgets daily.' },
          { name: 'Untouchable', price: 2000, image_url: '👻', type: 'title', min_xp_required: 2000, description: 'A streak that never dies.' },

          // Crew Identity Items
          { name: 'Elite Banner', price: 300, image_url: 'https://picsum.photos/seed/crew1/800/200', type: 'crew_banner', min_xp_required: 0, description: 'A premium banner for your crew.' },
          { name: 'Gold Badge', price: 500, image_url: '🏆', type: 'crew_badge', min_xp_required: 500, description: 'A prestigious badge for your crew.' }
        ];

        try {
          const { data: existing, error: fetchError } = await supabase.from('shop_items').select('name');
          
          if (fetchError) {
            if (fetchError.code === 'PGRST204' || fetchError.message?.includes('not found')) {
              console.warn("Shop table not found in Supabase.");
              throw new Error("Shop table not found. Please run the SQL setup.");
            }
            handleSupabaseError(fetchError);
          }

          const existingNames = new Set((existing || []).map(item => item.name));
          const newItems = items.filter(item => !existingNames.has(item.name))
                               .map(({ id, ...rest }) => rest); // Remove hardcoded IDs

          if (newItems.length > 0) {
            const { error: insertError } = await supabase.from('shop_items').insert(newItems);
            
            if (insertError) {
              if (insertError.code === '42501') {
                throw new Error("RLS policy prevents client-side seeding. Please run the SQL in your Supabase dashboard.");
              }
              handleSupabaseError(insertError);
            }
            console.log(`Successfully seeded ${newItems.length} new shop items.`);
          } else {
            console.log("No new shop items to seed.");
          }
        } catch (err: any) {
          if (err.code === '42501') return; // Silent return for RLS errors
          console.error('Error seeding shop:', err);
          throw err;
        }
      });
    }
  },
  vaults: {
    getSavingsVaults: async (): Promise<any[]> => {
      return withRetry(async () => {
        let { data, error } = await supabase
          .from('savings_vaults')
          .select('*, contributions:savings_vault_contributions!vault_id(amount, user_id, user:users!user_id(username, display_name, user_stats(current_avatar)))')
          .order('created_at', { ascending: false });
        
        if (error && error.message?.includes("relationship")) {
          console.warn("Relationship error in getSavingsVaults, using fallback...");
          const { data: rawVaults, error: vaultError } = await supabase
            .from('savings_vaults')
            .select('*')
            .order('created_at', { ascending: false });
          
          if (vaultError) handleSupabaseError(vaultError);

          const { data: rawContributions, error: contribError } = await supabase
            .from('savings_vault_contributions')
            .select('*, user:users!user_id(username, display_name, user_stats(current_avatar))');
          
          if (contribError) {
            const { data: basicContribs } = await supabase.from('savings_vault_contributions').select('*');
            const userIds = [...new Set((basicContribs || []).map(c => c.user_id))];
            let users: any[] = [];
            if (userIds.length > 0) {
              const { data: userData } = await supabase.from('users').select('id, username, display_name, user_stats(current_avatar)').in('id', userIds);
              users = userData || [];
            }
            
            data = (rawVaults || []).map(p => ({
              ...p,
              contributions: (basicContribs || [])
                .filter(c => c.vault_id === p.id)
                .map(c => ({
                  ...c,
                  user: (users || []).find(u => u.id === c.user_id)
                }))
            }));
          } else {
            data = (rawVaults || []).map(p => ({
              ...p,
              contributions: (rawContributions || []).filter(c => c.vault_id === p.id)
            }));
          }
        } else if (error) {
          if (error.code === 'PGRST204') return [];
          handleSupabaseError(error);
        }
        
        return (data || []).map(vault => {
          const memberMap: Record<string, any> = {};
          (vault.contributions || []).forEach((c: any) => {
            const userId = String(c.user_id);
            if (!memberMap[userId]) {
              memberMap[userId] = {
                vault_id: c.vault_id,
                user_id: c.user_id,
                contribution_amount: 0,
                username: c.user?.display_name || c.user?.username,
                avatar_url: c.user?.user_stats?.[0]?.current_avatar
              };
            }
            memberMap[userId].contribution_amount += c.amount;
          });

          return {
            ...vault,
            created_by: vault.creator_id,
            members: Object.values(memberMap)
          };
        });
      });
    },
    createSavingsVault: async (name: string, target_amount: number, type: string = 'Vault', deadline: string = ''): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired");
        
        const { data: vault, error } = await supabase
          .from('savings_vaults')
          .insert([{ 
            name, 
            target_amount, 
            creator_id: user.id, 
            current_amount: 0,
            type,
            deadline: deadline || null
          }])
          .select()
          .single();
          
        if (error) handleSupabaseError(error);
        
        if (vault) {
          const { error: memberError } = await supabase
            .from('savings_vault_contributions')
            .insert([{
              vault_id: vault.id,
              user_id: user.id,
              amount: 0
            }]);
          if (memberError) handleSupabaseError(memberError);
        }
      });
    },
    contributeToSavingsVault: async (vaultId: string | number, amount: number): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired");
        
        const { error: contribError } = await supabase
          .from('savings_vault_contributions')
          .insert([{ vault_id: vaultId, user_id: user.id, amount }]);
        if (contribError) handleSupabaseError(contribError);
 
        const { data: vault } = await supabase.from('savings_vaults').select('current_amount').eq('id', vaultId).single();
        const { error: updateError } = await supabase
          .from('savings_vaults')
          .update({ current_amount: (vault?.current_amount || 0) + amount })
          .eq('id', vaultId);
        if (updateError) handleSupabaseError(updateError);
      });
    }
  }
};

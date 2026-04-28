import { differenceInCalendarDays, format, parseISO, startOfWeek, endOfWeek, getWeek, getYear } from 'date-fns';
import { supabase } from '../lib/supabase';
import { Transaction, Goal, User, UserStats, AuthResponse, ShopItem, CrewDuel, CrewQuest, CrewQuestProgress } from '../types';
import { CREW_QUESTS } from '../constants/crewQuests';
import { safeFetch } from './fetchUtils';

const mapSupabaseUser = (sbUser: any, dbUser?: any): User => {
  const metadata = sbUser.user_metadata || {};
  
  // High priority: Data from users table (dbUser)
  // Medium priority: Data from Auth metadata (metadata)
  // Low priority: Fallbacks
  return {
    id: sbUser.id,
    email: sbUser.email || '',
    username: dbUser?.username || metadata.username || sbUser.email?.split('@')[0] || 'neil',
    display_name: dbUser?.display_name || metadata.display_name || metadata.username || sbUser.email?.split('@')[0] || 'Neil',
    current_avatar: dbUser?.current_avatar || metadata.current_avatar || '🦁',
    current_frame: dbUser?.current_frame || metadata.current_frame || 'Bronze Ring',
    current_title: dbUser?.current_title || metadata.current_title || '',
    streak_days: dbUser?.streak_days || metadata.streak_days || 0,
    xp: dbUser?.xp || metadata.xp || 0
  };
};

const MISSING_TABLE_CODES = ['PGRST100', 'PGRST101', 'PGRST204', '42P01'];
const isMissingTableError = (error: any) => {
  if (!error) return false;
  const msg = error.message || String(error);
  return MISSING_TABLE_CODES.includes(error.code) || 
         (msg.includes("schema cache") && msg.includes("Could not find the table")) ||
         (msg.includes("relation") && msg.includes("does not exist"));
};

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
  if (msg.includes("Invalid login credentials") ||
      msg.includes("Invalid email or password") ||
      msg.includes("User already registered") ||
      msg.includes("Email not confirmed") ||
      msg.includes("Signup disabled")) {
    msg = msg; // Keep the original message for these specific auth errors
  } else if (msg.includes("Auth session missing") || 
      msg.includes("JWT expired") || 
      msg.includes("invalid claim") || 
      msg.includes("session_not_found") ||
      msg.includes("Invalid Refresh Token") ||
      msg.includes("refresh_token_not_found") ||
      msg.includes("User not found") ||
      msg.includes("not_found")) {
    msg = "Session expired. Please log in again.";
  }

  // Handle lock issues
  if (msg.toLowerCase().includes("lock broken") || msg.toLowerCase().includes("steal")) {
    msg = "Database lock conflict. Please wait a moment and try again. If this persists, refresh the page.";
  }

  // Handle RLS errors
  if (error.code === '42501' || msg.toLowerCase().includes("permission denied") || msg.toLowerCase().includes("rls policy")) {
    msg = "Missing database permissions. Please run the SQL setup script provided in the chat to grant the necessary permissions.";
  }

  // Handle missing columns or tables
  if ((msg.includes("column") && msg.includes("does not exist")) || isMissingTableError(error)) {
    msg = `Database schema mismatch: ${msg}. Please run the SQL setup script provided in the chat to initialize your database tables.`;
  }

  // Ignore transient schema cache errors that aren't missing tables
  if (msg.includes("schema cache") && !msg.includes("does not exist") && !msg.includes("Could not find the table")) {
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

// Flag to prevent concurrent shop seeding
export let isSeeding = false;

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
        // Check if username is already taken
        const { data: userByUsername } = await supabase
          .from('users')
          .select('id')
          .ilike('username', data.username)
          .maybeSingle();
        
        if (userByUsername) {
          throw new Error("This username is already taken.");
        }

        // Check if email is already taken
        const { data: userByEmail } = await supabase
          .from('users')
          .select('id')
          .ilike('email', data.email)
          .maybeSingle();
        
        if (userByEmail) {
          throw new Error("This email is already registered.");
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

        // Explicitly insert into users table to ensure search works immediately
        const { error: insertError } = await supabase
          .from('users')
          .insert({
            id: authData.user.id,
            username: data.username,
            display_name: data.display_name || data.username,
            email: data.email
          });

        if (insertError && !insertError.message.includes('already exists')) {
          console.error('Error inserting user record on signup:', insertError);
        }

        // Initialize stats
        const { error: statsError } = await supabase
          .from('user_stats')
          .insert({
            user_id: authData.user.id,
            xp: 0,
            currency: data.currency || '$'
          });

        if (statsError && !statsError.message.includes('already exists')) {
          console.error('Error initializing user stats on signup:', statsError);
        }
        
        return {
          token: authData.session?.access_token || '',
          user: mapSupabaseUser(authData.user),
        };
      }, 3, 500, true);
    },
    checkEmailAvailability: async (email: string): Promise<boolean> => {
      try {
        const { data, error } = await supabase
          .from('users')
          .select('email')
          .ilike('email', email.trim())
          .maybeSingle();
        
        if (error) {
          // If we get a permission error (RLS), we can't be sure, 
          // but we'll return true to allow the signup attempt which will fail later if taken.
          // However, we log it for debugging.
          if (error.code === '42501') {
            console.warn('Email availability check blocked by RLS. Relying on backend check.');
          }
          return true; 
        }
        return !data;
      } catch (e) {
        return true;
      }
    },
    checkUsernameAvailability: async (username: string): Promise<boolean> => {
      try {
        const { data, error } = await supabase
          .from('users')
          .select('username')
          .ilike('username', username.trim())
          .maybeSingle();
        
        if (error) return true;
        return !data;
      } catch (e) {
        return true;
      }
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
          .select('id, username, display_name')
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
          user: mapSupabaseUser(authData.user, publicUser),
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
          .select('id, username, display_name')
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

        return { user: mapSupabaseUser(user, publicUser) };
      }, 3, 500, true);
    },
    updateProfile: async (data: { display_name: string }): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Not authenticated");

        // 1. Update Auth Metadata (redundant storage for faster client-side access)
        const { error: authError } = await supabase.auth.updateUser({
          data: { 
            display_name: data.display_name,
            updated_at: new Date().toISOString()
          }
        });
        if (authError) handleSupabaseError(authError);

        // 2. Update Users table (primary source of truth)
        const { error: dbError } = await supabase
          .from('users')
          .update({ display_name: data.display_name })
          .eq('id', user.id);
        
        if (dbError) {
          console.warn("Could not update users table directly:", dbError);
        }

        // 3. Optional: Sync to user_stats for consistency
        try {
          await supabase.from('user_stats').update({ updated_at: new Date().toISOString() }).eq('user_id', user.id);
        } catch (e) {}
      });
    },
    deleteAccount: async (data: { password: string }): Promise<void> => {
      // Set flag immediately to block other operations
      isDeleting = true;
      
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) throw new Error("Session expired. Please log in again.");

        const response = await safeFetch('/api/user/delete-account', {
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

        // Award XP for logging a transaction
        try {
          await supabaseService.userStats.incrementXP(10);
        } catch (xpErr) {
          console.warn('Failed to award XP for transaction:', xpErr);
        }

        // Update activity tracking
        try {
          await supabaseService.userStats.get(); // This will trigger check-in logic if needed
          
          await supabaseService.userStats.update({ 
            last_transaction_date: format(new Date(), 'yyyy-MM-dd')
          });
        } catch (e) {
          console.warn('Failed to update stats history:', e);
        }

        // Check for referral reward
        try {
          const { data: txList } = await supabase
            .from('transactions')
            .select('id')
            .eq('user_id', user.id);
          
          if (txList && txList.length === 1) {
            // This is the first transaction! Check if this user was referred
            const { data: referral } = await supabase
              .from('referrals')
              .select('*')
              .eq('invitee_id', user.id)
              .eq('rewarded', false)
              .maybeSingle();
            
            if (referral) {
              // Reward the referrer
              await supabaseService.userStats.incrementXP(200); // Atomic reward
              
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
        } catch (rewardErr) {
          console.error('Failed to process referral reward:', rewardErr);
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
        
        // Fetch stats without the problematic join
        let statsRes = await supabase
          .from('user_stats')
          .select('*')
          .eq('user_id', user.id)
          .single();
        
        if (statsRes.error && (statsRes.error.message?.includes('xp_boost_expires_at') || statsRes.error.code === '42703')) {
          // Retry without the boost column
          statsRes = await supabase
            .from('user_stats')
            .select('user_id, streak_days, xp, current_avatar, current_frame, current_title, last_login_date, is_premium, streak_saver_count, streak_saver_active, daily_duels_count, last_duel_date, duel_wins, duel_losses, spending_freeze_completed, transactions_logged, fastest_duel_response, biggest_savings_jump, duel_streak, duel_initiations, tools_used_count, calculators_used_count, insights_viewed_count, friends_count, last_transaction_date, currency, created_at')
            .eq('user_id', user.id)
            .single();
        }

        const data = statsRes.data;
        const error = statsRes.error;
        
        if (error && error.code === 'PGRST116') {
          console.log('[Supabase] User stats not found, creating default for:', user.id);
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
            .select('user_id, xp, last_login_date, streak_days')
            .single();
          
          if (insertError) {
            if (insertError.message?.includes('currency')) {
              localStorage.setItem('fundvora_missing_currency', 'true');
              delete payload.currency;
              const { data: retryStats, error: retryError } = await supabase
                .from('user_stats')
                .upsert(payload, { onConflict: 'user_id' })
                .select('user_id, xp, last_login_date, streak_days')
                .single();
              if (retryError) handleSupabaseError(retryError);
              console.log('[Supabase] Created user stats (retry):', retryStats);
              return retryStats as UserStats;
            }
            handleSupabaseError(insertError);
          }

          // Process referral if present in metadata
          const referralCode = user.user_metadata?.referral_code;
          if (referralCode) {
            try {
              // Find the referrer by their code (first 8 chars of their ID)
              // We use ilike for case-insensitive matching
              const { data: referrer } = await supabase
                .from('users')
                .select('id')
                .filter('id', 'ilike', `${referralCode}%`)
                .limit(1)
                .maybeSingle();
              
              if (referrer && referrer.id !== user.id) {
                // Check if referral already exists
                const { data: existingReferral } = await supabase
                  .from('referrals')
                  .select('id')
                  .eq('invitee_id', user.id)
                  .maybeSingle();
                
                if (!existingReferral) {
                  await supabase.from('referrals').insert([{
                    referrer_id: referrer.id,
                    invitee_id: user.id,
                    rewarded: false
                  }]);
                  console.log('Referral recorded successfully for user:', user.id, 'referred by:', referrer.id);
                }
              }
            } catch (referralErr) {
              console.error('Failed to process referral:', referralErr);
            }
          }

          console.log('[Supabase] Created user stats:', newStats);
          const stats = newStats as UserStats;
          // Exclusive access for the user
          if (user.email === 'kalerneil@gmail.com' && stats) {
            stats.is_premium = 1;
          }
          return stats;
        }
        
        if (error) {
          handleSupabaseError(error);
        }
        
        // Merge currency from localStorage or user_metadata if missing in DB
        const stats = {
          ...(data || {}),
          current_avatar: (data as any)?.user?.current_avatar || (data as any)?.current_avatar || '🦁',
          current_frame: (data as any)?.user?.current_frame || (data as any)?.current_frame || 'Bronze Ring',
          current_title: (data as any)?.user?.current_title || (data as any)?.current_title || ''
        } as UserStats;
        if (stats && !stats.currency) {
          stats.currency = localStorage.getItem('fundvora_currency') || user.user_metadata?.currency || '$';
        } else if (stats && stats.currency) {
          // Sync localStorage if DB has it
          localStorage.setItem('fundvora_currency', stats.currency);
        }

        // Handle streak logic for "showing up" (daily check-in)
        const today = format(new Date(), 'yyyy-MM-dd');
        const lastActive = stats?.last_login_date;
        
        if (stats && lastActive !== today) {
          const todayDate = parseISO(today);
          const lastActiveDate = parseISO(lastActive || today);
          const diffDays = differenceInCalendarDays(todayDate, lastActiveDate);

          let newStreak = stats.streak_days || 0;

          // RECOVERY: Check user_metadata if stats are missing or low
          if (newStreak <= 1 && user.user_metadata?.streak_days) {
            newStreak = parseInt(user.user_metadata.streak_days);
            console.log('Restored streak from metadata fallback:', newStreak);
          }

          // SPECIAL RECOVERY: Resetting streak to 1 if it was stuck at 30
          if (user.email === 'kalerneil@gmail.com' && (newStreak === 30)) {
             newStreak = 1;
             console.log('[STREAK RESET] Manually resetting streak from 30 to 1 for owner.');
          }

          if (!lastActive) {
            // BUG FIX: Don't reset if we have a streak already. 
            // This happens if last_login_date is newly added or user is migrated.
            if (newStreak === 0) {
              newStreak = 1;
            }
          } else if (diffDays === 1) {
            newStreak += 1;
          } else if (diffDays > 1) {
            if (stats.streak_saver_active === 1) {
              // Streak saver protects the streak
              await supabase
                .from('user_stats')
                .update({ streak_saver_active: 0 })
                .eq('user_id', user.id);
              console.log('Streak Saver used! Your streak was protected.');
            } else {
              newStreak = 1;
            }
          }

          console.log(`Updating streak to: ${newStreak}`);

          // RECOVERY: If XP is suspiciously low, try to fetch from metadata or users table backup
          let xpToSet = stats.xp;
          if (xpToSet <= 50) {
             const metadataXp = parseInt(user.user_metadata?.xp || '0');
             if (metadataXp > xpToSet) {
               xpToSet = metadataXp;
               console.log('Recovered XP from metadata fallback:', xpToSet);
             } else {
               // Fallback to users table Sync
               const { data: userData } = await supabase.from('users').select('xp').eq('id', user.id).single();
               if (userData && userData.xp > xpToSet) {
                 xpToSet = userData.xp;
                 console.log('Recovered XP from users table backup:', xpToSet);
               }
             }
          }

          const { data: updatedStats, error: updateError } = await supabase
            .from('user_stats')
            .update({ 
               streak_days: newStreak, 
               last_login_date: today,
               xp: xpToSet + 50 
            })
            .eq('user_id', user.id)
            .select('user_id, streak_days, last_login_date, xp')
            .single();
            
          if (updateError) {
            console.error('Failed to update streak/stats:', updateError);
            return stats;
          }

          if (updatedStats) {
            const mergedStats = { ...updatedStats as UserStats };
            if (mergedStats && !mergedStats.currency) {
              mergedStats.currency = localStorage.getItem('fundvora_currency') || user.user_metadata?.currency || '$';
            }
            return mergedStats;
          }
        }
        
        // Exclusive access for the user
        const finalStats = stats as UserStats;
        if (user.email === 'kalerneil@gmail.com' && finalStats) {
          finalStats.is_premium = 1;
        }
        return finalStats;
      });
    },
    incrementXP: async (amount: number): Promise<UserStats> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired. Please log in again.");
        
        // Fetch current stats with retry logic
        let statsRes = await supabase
          .from('user_stats')
          .select('xp, xp_boost_expires_at')
          .eq('user_id', user.id)
          .single();
        
        if (statsRes.error && (statsRes.error.message?.includes('xp_boost_expires_at') || statsRes.error.code === '42703')) {
          // Retry without the boost column if it doesn't exist yet
          statsRes = await supabase
            .from('user_stats')
            .select('xp')
            .eq('user_id', user.id)
            .single();
        }
        
        const stats = statsRes.data;
        const fetchError = statsRes.error;
        
        if (fetchError && fetchError.code !== 'PGRST116') handleSupabaseError(fetchError);
        
        let multiplier = 1;
        if (stats && (stats as any).xp_boost_expires_at && new Date((stats as any).xp_boost_expires_at) > new Date()) {
          multiplier = 2;
        }

        const finalAmount = amount * multiplier;
        const currentXp = Number(stats?.xp || 0);
        const newXp = Math.floor(currentXp + finalAmount);
        
        console.log(`[Supabase] Awarding ${finalAmount} XP to ${user.id}. Total: ${newXp}`);

        const { data, error } = await supabase
          .from('user_stats')
          .upsert({ 
            user_id: user.id, 
            xp: newXp, 
            updated_at: new Date().toISOString(),
            current_title: stats?.current_title || ''
          }, { onConflict: 'user_id' })
          .select('user_id, xp, updated_at')
          .single();
        
        if (error) handleSupabaseError(error);

        // SYNC: Also update the users table 
        try {
          await supabase.from('users').update({ xp: newXp }).eq('id', user.id);
        } catch (syncErr) {
          console.warn('[Supabase] Failed to sync XP to users table:', syncErr);
        }
        
        return data as UserStats;
      }, 5, 500);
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
          const finalData = data as UserStats;
          // Exclusive access for the user
          if (user.email === 'kalerneil@gmail.com' && finalData) {
            finalData.is_premium = 1;
          }
          return finalData;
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
              const finalRetryData = retryData as UserStats;
              // Exclusive access for the user
              if (user.email === 'kalerneil@gmail.com' && finalRetryData) {
                finalRetryData.is_premium = 1;
              }
              return finalRetryData;
            } catch (retryError: any) {
              // Last resort: only update XP and streak
              const minimalStats = { xp: stats.xp, streak_days: stats.streak_days };
              try {
                const finalData = await performUpdate(minimalStats);
                const finalResult = finalData as UserStats;
                // Exclusive access for the user
                if (user.email === 'kalerneil@gmail.com' && finalResult) {
                  finalResult.is_premium = 1;
                }
                return finalResult;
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
        await supabaseService.userStats.incrementXP(5);
        await supabaseService.userStats.update({ tools_used_count: (stats.tools_used_count || 0) + 1 });
      });
    },
    trackCalculator: async (): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        const stats = await supabaseService.userStats.get();
        await supabaseService.userStats.incrementXP(5);
        await supabaseService.userStats.update({ calculators_used_count: (stats.calculators_used_count || 0) + 1 });
      });
    },
    trackInsights: async (): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        const stats = await supabaseService.userStats.get();
        await supabaseService.userStats.incrementXP(5);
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
        const { data: { session } } = await supabase.auth.getSession();
        const user = session?.user;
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
          await supabaseService.userStats.incrementXP(100);
        } catch (xpErr) {
          console.error('Failed to award XP for badge:', xpErr);
        }
        
        return data;
      });
    }
  },
  social: {
    searchUsers: async (queryText: string): Promise<User[]> => {
      return withRetry(async () => {
        const { data: { session } } = await supabase.auth.getSession();
        const currentUser = session?.user;
        
        const q = queryText.trim();
        if (!q) return [];

        // Exact match
        const { data: exactRaw } = await supabase
          .from('users')
          .select('id, username, display_name, current_avatar, current_frame, current_title')
          .ilike('username', q)
          .neq('id', currentUser?.id)
          .maybeSingle();

        // General match
        const { data: generalRaw, error: searchError } = await supabase
          .from('users')
          .select('id, username, display_name, current_avatar, current_frame, current_title')
          .or(`username.ilike.%${q}%,display_name.ilike.%${q}%,email.ilike.%${q}%`)
          .neq('id', currentUser?.id)
          .limit(50);
        
        if (searchError) handleSupabaseError(searchError);
        
        let users = generalRaw || [];
        if (exactRaw) {
          users = [exactRaw, ...users.filter(u => u.id !== exactRaw.id)];
        }
        
        if (users.length === 0) return [];

        const userIds = users.map(u => u.id);
        if (userIds.length === 0) return [];

        // Fetch stats and crew memberships in parallel
        const [statsRes, membersRes] = await Promise.all([
          supabase.from('user_stats').select('user_id, xp, streak_days, duel_wins, current_avatar, current_frame, current_title').in('user_id', userIds),
          supabase.from('crew_members').select('user_id, crew_id, status, crews(name, tag, badge_url)').in('user_id', userIds)
        ]);
        
        const stats = statsRes.data || [];
        const memberships = membersRes.data || [];

        return users.map(u => {
          const uStats = stats.find(s => s.user_id === u.id);
          const membership = memberships.find(m => m.user_id === u.id && m.status === 'accepted');
          
          return { 
            id: u.id, 
            username: u.username, 
            display_name: u.display_name || u.username, 
            email: '',
            current_avatar: u.current_avatar || (uStats as any)?.current_avatar || '🦁',
            current_frame: u.current_frame || (uStats as any)?.current_frame || 'Bronze Ring',
            current_title: u.current_title || (uStats as any)?.current_title || '',
            streak_days: uStats?.streak_days || 0,
            duel_wins: uStats?.duel_wins || 0,
            xp: uStats?.xp || 0,
            crew: membership?.crews ? {
              name: (membership.crews as any).name,
              tag: (membership.crews as any).tag,
              badge_url: (membership.crews as any).badge_url
            } : null
          } as any;
        });
      });
    },
    getSuggestedUsers: async (): Promise<User[]> => {
      return withRetry(async () => {
        const { data: { session } } = await supabase.auth.getSession();
        const currentUser = session?.user;
        const { data: usersRaw, error: userError } = await supabase
          .from('users')
          .select('id, username, display_name, current_avatar, current_frame, current_title')
          .neq('id', currentUser?.id)
          .limit(10);
        
        if (userError) handleSupabaseError(userError);
        
        const users = usersRaw || [];
        if (users.length === 0) return [];
        
        const userIds = users.map(u => u.id);
        if (userIds.length === 0) return [];
        
        const [statsRes, membersRes] = await Promise.all([
          supabase.from('user_stats').select('user_id, xp, streak_days, duel_wins, current_avatar, current_frame, current_title').in('user_id', userIds),
          supabase.from('crew_members').select('user_id, crew_id, status, crews(name, tag, badge_url)').in('user_id', userIds)
        ]);
        
        const stats = statsRes.data || [];
        const memberships = membersRes.data || [];

        return users.map(u => {
          const uStats = stats.find(s => s.user_id === u.id);
          const membership = memberships.find(m => m.user_id === u.id && m.status === 'accepted');
          
          return { 
            id: u.id, 
            username: u.username, 
            display_name: u.display_name || u.username, 
            email: '',
            current_avatar: u.current_avatar || (uStats as any)?.current_avatar || '🦁',
            current_frame: u.current_frame || (uStats as any)?.current_frame || 'Bronze Ring',
            current_title: u.current_title || (uStats as any)?.current_title || '',
            streak_days: uStats?.streak_days || 0,
            duel_wins: uStats?.duel_wins || 0,
            xp: uStats?.xp || 0,
            crew: membership?.crews ? {
              name: (membership.crews as any).name,
              tag: (membership.crews as any).tag,
              badge_url: (membership.crews as any).badge_url
            } : null
          } as any;
        });
      });
    },
    getFriends: async (): Promise<User[]> => {
      return withRetry(async () => {
        const { data: { session } } = await supabase.auth.getSession();
        const user = session?.user;
        if (!user) return [];

        // Fetch raw friend requests
        const { data: rawFriends, error: frError } = await supabase
          .from('friend_requests')
          .select('*')
          .eq('status', 'accepted')
          .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`);
        
        if (frError) handleSupabaseError(frError);

        const friendIds = [...new Set((rawFriends || []).map(f => f.sender_id === user.id ? f.receiver_id : f.sender_id))];
        if (friendIds.length === 0) return [];

        // 1. Fetch users with embedded profile info
        const { data: userData, error: userError } = await supabase
          .from('users')
          .select('id, username, display_name, current_avatar, current_frame, current_title')
          .in('id', friendIds);
        
        if (userError) handleSupabaseError(userError);

        // 2. Fetch crew memberships
        const { data: crewMembersData } = await supabase
          .from('crew_members')
          .select('user_id, crew_id, status, crews(name, tag, badge_url)')
          .in('user_id', friendIds);

        // 3. Fetch user stats (limited to gameplay stats now)
        const { data: statsData } = await supabase
          .from('user_stats')
          .select('user_id, streak_days, duel_wins, xp, current_avatar, current_frame, current_title')
          .in('user_id', friendIds);
        
        const stats = statsData || [];
        const memberships = crewMembersData || [];

        return (userData || []).map(u => {
          const uStats = stats.find(s => s.user_id === u.id);
          const membership = memberships.find(m => m.user_id === u.id && m.status === 'accepted');

          return {
            id: u.id,
            username: u.username,
            display_name: u.display_name || u.username,
            email: '',
            current_avatar: u.current_avatar || (uStats as any)?.current_avatar || '🦁',
            current_frame: u.current_frame || (uStats as any)?.current_frame || 'Bronze Ring',
            current_title: u.current_title || (uStats as any)?.current_title || '',
            streak_days: uStats?.streak_days || 0,
            duel_wins: uStats?.duel_wins || 0,
            xp: uStats?.xp || 0,
            crew: membership?.crews ? {
              name: membership.crews.name,
              tag: membership.crews.tag,
              badge_url: membership.crews.badge_url
            } : null
          };
        });
      });
    },
    getRequests: async (): Promise<any[]> => {
      return withRetry(async () => {
        const { data: { session } } = await supabase.auth.getSession();
        const user = session?.user;
        if (!user) return [];

        const { data: rawRequests, error: reqError } = await supabase
          .from('friend_requests')
          .select('*')
          .eq('receiver_id', user.id)
          .eq('status', 'pending');
        
        if (reqError) handleSupabaseError(reqError);

        const senderIds = [...new Set((rawRequests || []).map(r => r.sender_id))];
        let senders: any[] = [];
        let stats: any[] = [];
        if (senderIds.length > 0) {
          const { data: userData } = await supabase.from('users').select('id, username, display_name, current_avatar, current_frame').in('id', senderIds);
          senders = userData || [];
        }

        return (rawRequests || []).map(r => {
          const sender = senders.find(u => u.id === r.sender_id);
          return {
            ...r,
            sender: sender ? { 
              ...sender, 
              display_name: sender.display_name || sender.username,
              current_avatar: sender.current_avatar || '🦁', 
              current_frame: sender.current_frame || 'Bronze Ring' 
            } : null,
            sender_username: sender?.username,
            sender_display_name: sender?.display_name || sender?.username
          };
        });
      });
    },
    getSentRequests: async (): Promise<any[]> => {
      return withRetry(async () => {
        const { data: { session } } = await supabase.auth.getSession();
        const user = session?.user;
        if (!user) return [];

        const { data: rawRequests, error: reqError } = await supabase
          .from('friend_requests')
          .select('*')
          .eq('sender_id', user.id)
          .eq('status', 'pending');
        
        if (reqError) handleSupabaseError(reqError);

        const receiverIds = [...new Set((rawRequests || []).map(r => r.receiver_id))];
        let receivers: any[] = [];
        let stats: any[] = [];
        if (receiverIds.length > 0) {
          const { data: userData } = await supabase.from('users').select('id, username, display_name, current_avatar, current_frame').in('id', receiverIds);
          receivers = userData || [];
        }

        return (rawRequests || []).map(r => {
          const receiver = receivers.find(u => u.id === r.receiver_id);
          return {
            ...r,
            receiver: receiver ? { 
              ...receiver, 
              display_name: receiver.display_name || receiver.username,
              current_avatar: receiver.current_avatar || '🦁', 
              current_frame: receiver.current_frame || 'Bronze Ring' 
            } : null,
            receiver_username: receiver?.username,
            receiver_display_name: receiver?.display_name || receiver?.username
          };
        });
      });
    },
    sendRequest: async (receiver_id: string | number): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Not authenticated");

        const { data: request, error } = await supabase.from('friend_requests').insert([{ sender_id: user.id, receiver_id, status: 'pending' }]).select().single();
        if (error) handleSupabaseError(error);

        // Automatically send notification
        try {
          const { data: sender } = await supabase.from('users').select('username').eq('id', user.id).single();
          await supabase.from('notifications').insert([{
            user_id: receiver_id,
            type: 'friend_request',
            category: 'social',
            title: 'New Friend Request',
            message: `${sender?.username || 'Someone'} wants to be your friend.`,
            data: { id: request.id, sender_id: user.id },
            is_read: false,
            created_at: new Date().toISOString()
          }]);
        } catch (err) {
          console.warn('Failed to send automatic notification:', err);
        }
      });
    },
    respondToRequest: async (id: string | number, status: 'accepted' | 'rejected'): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Not authenticated");

        // Get request details first to notify the sender
        const { data: request } = await supabase.from('friend_requests').select('*').eq('id', id).single();

        const { error } = await supabase.from('friend_requests').update({ status }).eq('id', id);
        if (error) handleSupabaseError(error);

        if (status === 'accepted' && request) {
          try {
            const { data: responder } = await supabase.from('users').select('username').eq('id', user.id).single();
            await supabase.from('notifications').insert([{
              user_id: request.sender_id,
              type: 'update',
              category: 'social',
              title: 'Friend Request Accepted',
              message: `${responder?.username || 'Someone'} accepted your friend request!`,
              data: { friend_id: user.id },
              is_read: false,
              created_at: new Date().toISOString()
            }]);
          } catch (err) {
            console.warn('Failed to send acceptance notification:', err);
          }
        }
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
    getWeeklyChallengeCompletions: async (): Promise<any[]> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return [];
        
        try {
          const { data, error } = await supabase
            .from('social_challenge_completions')
            .select('*')
            .eq('user_id', user.id);
          
          if (error) {
            console.warn('Supabase getWeeklyChallengeCompletions failed:', error.message);
            return [];
          }
          return data || [];
        } catch (e) {
          return [];
        }
      });
    },
    getGlobalLeaderboard: async (): Promise<any[]> => {
      return withRetry(async () => {
        // Fetch stats first
        const { data: statsData, error: statsError } = await supabase
          .from('user_stats')
          .select('user_id, duel_wins, xp')
          .order('duel_wins', { ascending: false })
          .limit(100);
        
        if (statsError) handleSupabaseError(statsError);
        if (!statsData || statsData.length === 0) return [];

        // Fetch user profiles separately to avoid relation errors
        const userIds = statsData.map(s => s.user_id);
        const { data: usersData } = await supabase
          .from('users')
          .select('id, username, display_name, current_title, current_avatar, current_frame')
          .in('id', userIds);
        
        const usersMap = (usersData || []).reduce((acc: any, user: any) => {
          acc[user.id] = user;
          return acc;
        }, {});

        return statsData.map((item: any) => {
          const user = usersMap[item.user_id];
          return {
            id: item.user_id,
            username: user?.username || 'user',
            display_name: user?.display_name,
            current_avatar: user?.current_avatar || '🦁',
            current_frame: user?.current_frame || 'Bronze Ring',
            current_title: user?.current_title || '',
            xp: item.xp || 0,
            duel_wins: item.duel_wins || 0
          };
        });
      });
    },
    claimWeeklyChallengeXP: async (challengeId: number, week: number, year: number, xp: number): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired");
        
        // 1. Award XP atomica-lly (with fetch-then-update logic in incrementXP)
        await supabaseService.userStats.incrementXP(xp);
        
        // 2. Record completion if table exists
        try {
          await supabase.from('social_challenge_completions').insert({
            user_id: user.id,
            challenge_id: challengeId,
            week_number: week,
            year: year,
            xp_claimed: true
          });
        } catch (e) {
          console.warn('Could not record completion in Supabase (table might be missing):', e);
        }
      });
    },
    getWeeklyRecap: async (dateStr?: string): Promise<any> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return null;
        
        const now = dateStr ? new Date(dateStr) : new Date();
        const startOfCurrentWeek = startOfWeek(now, { weekStartsOn: 1 });
        const endOfCurrentWeek = endOfWeek(now, { weekStartsOn: 1 });
        
        const startIso = startOfCurrentWeek.toISOString();
        const endIso = endOfCurrentWeek.toISOString();
        const startDateStr = format(startOfCurrentWeek, 'yyyy-MM-dd');
        const endDateStr = format(endOfCurrentWeek, 'yyyy-MM-dd');
        
        // Check cache first to avoid heavy queries if data is recent
        const cacheKey = `fundvora_weekly_recap_${startDateStr}_${user.id}`;
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
          const { data, timestamp } = JSON.parse(cached);
          // Cache for 1 hour
          if (Date.now() - timestamp < 3600000) {
            console.log('Using cached weekly recap data');
            return data;
          }
        }

        console.log('Fetching fresh weekly recap data...');
        // Fetch core data in parallel
        const [transactionsRes, duelsRes, friendsRes] = await Promise.all([
          supabase.from('transactions').select('type, amount').eq('user_id', user.id).gte('date', startDateStr).lte('date', endDateStr),
          supabase.from('challenges').select('sender_id, receiver_id, sender_score, receiver_score').or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`).eq('status', 'completed').gte('created_at', startIso).lte('created_at', endIso),
          supabase.from('friend_requests').select('sender_id, receiver_id').eq('status', 'accepted').or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        ]);
        
        const income = (transactionsRes.data || []).filter(t => t.type === 'income').reduce((acc, t) => acc + Number(t.amount || 0), 0);
        const expenses = (transactionsRes.data || []).filter(t => t.type === 'expense').reduce((acc, t) => acc + Number(t.amount || 0), 0);
        const savings = income - expenses; // Allow negative for "correct" display if that's what's meant
          
        const duelsWon = (duelsRes.data || []).filter(d => {
          const isSender = d.sender_id === user.id;
          const won = isSender ? (d.sender_score > d.receiver_score) : (d.receiver_score > d.sender_score);
          return won;
        }).length;

        // Calculate rank among friends based on duels won
        let rank = 1;
        const friendIds = [...new Set((friendsRes.data || []).map(f => f.sender_id === user.id ? f.receiver_id : f.sender_id))] as string[];
        
        if (friendIds.length > 0) {
          const { data: friendDuels } = await supabase
            .from('challenges')
            .select('sender_id, receiver_id, sender_score, receiver_score')
            .eq('status', 'completed')
            .gte('updated_at', startIso)
            .lte('updated_at', endIso)
            .or(`sender_id.in.(${friendIds.join(',')}),receiver_id.in.(${friendIds.join(',')})`);
          
          if (friendDuels) {
            const friendDuelsMap: Record<string, number> = {};
            friendIds.forEach(id => friendDuelsMap[id] = 0);
            
            friendDuels.forEach(d => {
              const senderId = d.sender_id as string;
              const receiverId = d.receiver_id as string;
              
              if (friendIds.includes(senderId)) {
                if (d.sender_score > d.receiver_score) friendDuelsMap[senderId]++;
              }
              if (friendIds.includes(receiverId)) {
                if (d.receiver_score > d.sender_score) friendDuelsMap[receiverId]++;
              }
            });

            const betterFriends = Object.values(friendDuelsMap).filter(d => d > duelsWon).length;
            rank = betterFriends + 1;
          }
        }

        const formatDate = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        const weekRange = `${formatDate(startOfCurrentWeek)} - ${formatDate(endOfCurrentWeek)}`;
        
        const recapData = {
          savings,
          totalIncome: income,
          totalExpenses: expenses,
          transactionCount: (transactionsRes.data || []).length,
          duelsWon,
          xpEarned: (duelsWon * 50) + (savings > 0 ? 100 : 0),
          rank,
          weekRange
        };

        // Save to cache
        localStorage.setItem(cacheKey, JSON.stringify({
          data: recapData,
          timestamp: Date.now()
        }));

        return recapData;
      });
    },
    getCrews: async (): Promise<any[]> => {
      return withRetry(async () => {
        console.log('Fetching top crews...');
        
        // Fetch top 50 crews by XP
        const { data: basicCrews, error: crewError } = await supabase
          .from('crews')
          .select('*')
          .order('xp', { ascending: false })
          .limit(50);
        
        if (crewError) handleSupabaseError(crewError);
        if (!basicCrews || basicCrews.length === 0) return [];

        const crewIds = basicCrews.map(c => c.id);

        // Optimization: Fetch ONLY counts for these crews instead of full member profiles
        const { data: memberCounts, error: countError } = await supabase
          .from('crew_members')
          .select('crew_id')
          .eq('status', 'accepted')
          .in('crew_id', crewIds);
        
        if (countError) handleSupabaseError(countError);

        const data = basicCrews.map(crew => {
          const count = (memberCounts || []).filter(m => m.crew_id === crew.id).length;
          return {
            ...crew,
            memberCount: count,
            members: [] // Members will be fetched on demand
          };
        });
        
        return data;
      });
    },
    getCrewMembers: async (crewId: string | number): Promise<any[]> => {
      return withRetry(async () => {
        console.log(`Fetching members for crew ${crewId}...`);
        
        const { data: rawMembers, error: memberError } = await supabase
          .from('crew_members')
          .select('*')
          .eq('crew_id', crewId);
        
        if (memberError) {
          console.error(`Error fetching members for crew ${crewId}:`, memberError);
          handleSupabaseError(memberError);
        }
        
        console.log(`Found ${rawMembers?.length || 0} total members for crew ${crewId}`);
        
        // Filter for accepted members on client side to be safe with potential status issues
        const acceptedMembers = (rawMembers || []).filter(m => m.status === 'accepted' || m.role === 'President');
        
        if (acceptedMembers.length === 0) {
          console.warn(`No accepted members found for crew ${crewId}. Checking for founder...`);
          // Fallback: If no members found, the crew must have at least a founder
          const { data: crew } = await supabase.from('crews').select('founder_id').eq('id', crewId).single();
          if (crew) {
            console.log(`Found founder ${crew.founder_id} for crew ${crewId}. Ensuring they are in members...`);
          }
        }

        const userIds = acceptedMembers.map(m => m.user_id);
        if (userIds.length === 0) return [];
        
        // Fetch users and their stats in parallel
        const [userRes, statsRes] = await Promise.all([
          supabase
            .from('users')
            .select('id, username, display_name, current_avatar, current_frame, current_title')
            .in('id', userIds),
          supabase
            .from('user_stats')
            .select('user_id, xp, streak_days, duel_wins, current_avatar, current_frame, current_title')
            .in('id', userIds)
        ]);
        
        if (userRes.error) handleSupabaseError(userRes.error);
        if (statsRes.error) handleSupabaseError(statsRes.error);

        const users = userRes.data || [];
        const stats = statsRes.data || [];
        
        return rawMembers.map(m => {
          const u = users.find(user => user.id === m.user_id);
          const s = stats.find(stat => stat.user_id === m.user_id);
          return {
            ...m,
            user: u ? {
              id: u.id,
              username: u.username,
              display_name: u.display_name,
              current_avatar: u.current_avatar || (s as any)?.current_avatar || '🦁',
              current_frame: u.current_frame || (s as any)?.current_frame || 'Bronze Ring',
              current_title: u.current_title || (s as any)?.current_title || '',
              xp: s?.xp || 0,
              streak_days: s?.streak_days || 0,
              duel_wins: s?.duel_wins || 0
            } : null,
            stats: s || null
          };
        });
      });
    },
    createCrew: async (name: string, tag: string, motto: string, badge_url?: string, banner_url?: string, is_private?: boolean): Promise<void> => {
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
            banner_url: banner_url || '',
            is_private: is_private || false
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
          await supabaseService.userStats.incrementXP(-500);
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
          .select(`
            crew_id, 
            role, 
            status, 
            crews:crews!crew_id(
              *, 
              members:crew_members!crew_id(
                role, 
                status, 
                user_id,
                username,
              user:users!user_id(
                id, 
                username, 
                display_name,
                current_avatar,
                current_frame,
                current_title
              )
              )
            )
          `)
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

            const { data: membersRaw } = await supabase
              .from('crew_members')
              .select('*')
              .eq('crew_id', m.crew_id);
            
            const rawMembers = membersRaw || [];
            const uIds = rawMembers.map(rm => rm.user_id);
            
            const [usersRes, statsRes] = await Promise.all([
              supabase.from('users').select('id, username, display_name, current_avatar, current_frame, current_title').in('id', uIds),
              supabase.from('user_stats').select('user_id, xp, duel_wins').in('user_id', uIds)
            ]);
            
            const users = usersRes.data || [];
            const stats = statsRes.data || [];
            
            crew.members = rawMembers.map(rm => {
              const u = users.find(u => u.id === rm.user_id);
              const s = stats.find(s => s.user_id === rm.user_id);
              return {
                ...rm,
                user: u ? {
                  ...u,
                  current_avatar: u.current_avatar || '🦁',
                  current_frame: u.current_frame || 'Bronze Ring',
                  current_title: u.current_title || ''
                } : null,
                stats: s
              };
            });

            results.push({ ...m, crews: crew });
          }
          memberships = results;
        } else if (memberError) {
          console.error('Error in getMyCrew:', memberError);
          handleSupabaseError(memberError);
        } else if (memberships) {
          // Success case - but we still need stats for all members in all crews
          for (const m of memberships) {
            if (m.crews?.members) {
              const uIds = m.crews.members.map((mem: any) => mem.user_id);
              
              const [usersRes, statsRes] = await Promise.all([
                supabase.from('users').select('id, username, display_name, current_avatar, current_frame, current_title').in('id', uIds),
                supabase.from('user_stats').select('user_id, duel_wins, xp').in('user_id', uIds)
              ]);
              
              const users = usersRes.data || [];
              const stats = statsRes.data || [];

              m.crews.members = m.crews.members.map((mem: any) => {
                const u = users.find(user => user.id === mem.user_id);
                const s = stats.find(stat => stat.user_id === mem.user_id);
                
                return {
                  ...mem,
                  user: u ? {
                    ...u,
                    current_avatar: u.current_avatar || '🦁',
                    current_frame: u.current_frame || 'Bronze Ring',
                    current_title: u.current_title || ''
                  } : null,
                  stats: s
                };
              });
            }
          }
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
            const { data: { user: currentUser } } = await supabase.auth.getUser();
            
            const transformedCrew = {
              ...m.crews,
              userRole: m.role,
              members: (m.crews.members || [])
                .filter((mem: any) => mem.status === 'accepted' || mem.status === 'pending')
                .map((mem: any) => {
                  const memStats = mem.stats;
                  const memUser = mem.user;
                  const isCurrentUser = currentUser && mem.user_id === currentUser.id;
                  
                  const finalUsername = memUser?.username || mem.username || (isCurrentUser ? currentUser.user_metadata?.username : 'user');
                  const finalDisplayName = memUser?.display_name || memUser?.username || mem.display_name || mem.username || (isCurrentUser ? currentUser.user_metadata?.display_name : 'User');
                  const finalAvatar = memUser?.current_avatar || (isCurrentUser ? currentUser.user_metadata?.current_avatar : '🦁');
                  const finalFrame = memUser?.current_frame || (isCurrentUser ? currentUser.user_metadata?.current_frame : 'Bronze Ring');
                  const finalTitle = memUser?.current_title || (isCurrentUser ? (currentUser.user_metadata?.current_title || '') : '');
                  const finalXp = memStats?.xp || 0;

                  return {
                    ...mem,
                    username: finalUsername,
                    display_name: finalDisplayName,
                    current_avatar: finalAvatar,
                    current_frame: finalFrame,
                    current_title: finalTitle,
                    xp: finalXp,
                    user: memUser ? {
                      ...memUser,
                      display_name: finalDisplayName,
                      current_avatar: finalAvatar,
                      current_frame: finalFrame,
                      current_title: finalTitle,
                      xp: finalXp
                    } : {
                      id: mem.user_id,
                      username: finalUsername,
                      display_name: finalDisplayName,
                      current_avatar: finalAvatar,
                      current_frame: finalFrame,
                      current_title: finalTitle,
                      xp: finalXp
                    }
                  };
                })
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
        // Use a more robust join syntax
        const { data: rawMessages, error: chatError } = await supabase
          .from('crew_chat')
          .select('*')
          .eq('crew_id', crewId)
          .order('created_at', { ascending: true })
          .limit(50);
        
        if (chatError) {
          if (isMissingTableError(chatError)) return [];
          handleSupabaseError(chatError);
        }

        const messages = rawMessages || [];
        if (messages.length === 0) return [];

        const userIds = [...new Set(messages.map(m => m.user_id))].filter(Boolean);
        if (userIds.length === 0) return messages.map(m => ({ ...m, username: 'Unknown' }));
        
        // Parallel fetch for speed
        const [usersRes, statsRes] = await Promise.all([
          supabase.from('users').select('id, username, display_name, current_avatar, current_frame, current_title').in('id', userIds),
          supabase.from('user_stats').select('user_id, xp').in('user_id', userIds)
        ]);

        const users = usersRes.data || [];
        const stats = statsRes.data || [];
        const { data: { user: currentUser } } = await supabase.auth.getUser();

        return messages.map(m => {
          const user = users.find(u => u.id === m.user_id);
          const userStats = stats.find(s => s.user_id === m.user_id);
          const isCurrentUser = currentUser && m.user_id === currentUser.id;

          const finalDisplayName = user?.display_name || (isCurrentUser ? currentUser.user_metadata?.display_name || currentUser.user_metadata?.username : 'Unknown');
          const finalAvatar = user?.current_avatar || (isCurrentUser ? currentUser.user_metadata?.current_avatar : '🦁');
          const finalFrame = user?.current_frame || (isCurrentUser ? currentUser.user_metadata?.current_frame : 'Bronze Ring');
          const finalTitle = user?.current_title || (isCurrentUser ? (currentUser.user_metadata?.current_title || '') : '');

          return {
            ...m,
            username: user?.username || (isCurrentUser ? currentUser.user_metadata?.username : 'Unknown'),
            display_name: finalDisplayName,
            current_avatar: finalAvatar,
            current_frame: finalFrame,
            current_title: finalTitle,
            xp: userStats?.xp || 0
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

        // Notify other crew members
        try {
          const { data: members } = await supabase
            .from('crew_members')
            .select('user_id')
            .eq('crew_id', crewId)
            .eq('status', 'accepted');
          
          if (members && members.length > 0) {
            const { data: sender } = await supabase.from('users').select('username').eq('id', user.id).single();
            const { data: crew } = await supabase.from('crews').select('name').eq('id', crewId).single();
            
            const notifications = members.map(m => ({
              user_id: m.user_id,
              type: 'update',
              category: 'crew',
              title: `New Message in ${crew?.name || 'Crew'}`,
              message: `${sender?.username || 'Someone'}: ${message.substring(0, 50)}${message.length > 50 ? '...' : ''}`,
              data: { crew_id: crewId }
            }));

            await supabase.from('notifications').insert(notifications);
          }
        } catch (err) {
          console.error('Failed to send crew chat notifications:', err);
        }
      });
    },
    getCrewFeed: async (crewId: string | number): Promise<any[]> => {
      return withRetry(async () => {
        const { data: rawFeed, error: feedError } = await supabase
          .from('crew_feed')
          .select('*')
          .eq('crew_id', crewId)
          .order('created_at', { ascending: false })
          .limit(20);
        
        if (feedError) {
          if (isMissingTableError(feedError)) return [];
          handleSupabaseError(feedError);
        }

        const feeds = rawFeed || [];
        if (feeds.length === 0) return [];

        const userIds = [...new Set(feeds.map(f => f.user_id))].filter(Boolean);
        if (userIds.length === 0) return feeds.map(f => ({ ...f, username: 'Unknown' }));
        
        // Parallel fetch for speed
        const [usersRes, statsRes] = await Promise.all([
          supabase.from('users').select('id, username, display_name, current_avatar, current_frame').in('id', userIds),
          supabase.from('user_stats').select('user_id, xp').in('user_id', userIds)
        ]);

        const users = usersRes.data || [];
        const stats = statsRes.data || [];
        const { data: { user: currentUser } } = await supabase.auth.getUser();

        return feeds.map(f => {
          const user = users.find(u => u.id === f.user_id);
          const userStats = stats.find(s => s.user_id === f.user_id);
          const isCurrentUser = currentUser && f.user_id === currentUser.id;

          const finalDisplayName = user?.display_name || (isCurrentUser ? currentUser.user_metadata?.display_name || currentUser.user_metadata?.username : 'Unknown');
          const finalAvatar = user?.current_avatar || (isCurrentUser ? currentUser.user_metadata?.current_avatar : '🦁');
          const finalFrame = user?.current_frame || (isCurrentUser ? currentUser.user_metadata?.current_frame : 'Bronze Ring');

          return {
            ...f,
            username: user?.username || (isCurrentUser ? currentUser.user_metadata?.username : 'Unknown'),
            display_name: finalDisplayName,
            current_avatar: finalAvatar,
            current_frame: finalFrame,
            xp: userStats?.xp || 0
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
        const tables = ['crew_chat', 'crew_feed', 'crew_rivalries', 'crew_invitations'];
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
        const { data: { session } } = await supabase.auth.getSession();
        const user = session?.user;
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

        // Get invite details to notify founder
        const { data: invite } = await supabase.from('crew_members').select('*, crew:crews(founder_id, name)').eq('id', id).single();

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

          if (invite?.crew) {
            try {
              const { data: member } = await supabase.from('users').select('username').eq('id', user.id).single();
              
              // Notify ALL crew members
              const { data: members } = await supabase
                .from('crew_members')
                .select('user_id')
                .eq('crew_id', invite.crew_id)
                .eq('status', 'accepted');

              if (members && members.length > 0) {
                const notifications = members.map(m => ({
                  user_id: m.user_id,
                  type: 'update',
                  category: 'crew',
                  title: 'New Crew Member',
                  message: `${member?.username || 'Someone'} joined your crew ${invite.crew.name}!`,
                  data: { crew_id: invite.crew_id, user_id: user.id },
                  is_read: false,
                  created_at: new Date().toISOString()
                }));
                await supabase.from('notifications').insert(notifications);
              }
            } catch (err) {
              console.warn('Failed to send crew join notifications:', err);
            }
          }
        }
      });
    },
    inviteToCrew: async (crew_id: string | number, user_id: string | number): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired");
        const { data: invite, error } = await supabase
          .from('crew_members')
          .insert([{ crew_id, user_id, status: 'pending', role: 'member' }])
          .select()
          .single();
        if (error) handleSupabaseError(error);

        // Automatically send notification
        try {
          const { data: crew } = await supabase.from('crews').select('name').eq('id', crew_id).single();
          await supabase.from('notifications').insert([{
            user_id: user_id,
            type: 'crew_invite',
            category: 'crew',
            title: 'Crew Invitation',
            message: `You've been invited to join ${crew?.name || 'a crew'}.`,
            data: { id: invite.id, crew_id },
            is_read: false,
            created_at: new Date().toISOString()
          }]);
        } catch (err) {
          console.warn('Failed to send crew invitation notification:', err);
        }
      });
    },
    acceptJoinRequest: async (crewId: string, userId: string): Promise<void> => {
      return withRetry(async () => {
        const { error } = await supabase
          .from('crew_members')
          .update({ status: 'accepted' })
          .eq('crew_id', crewId)
          .eq('user_id', userId);
        
        if (error) handleSupabaseError(error);
      });
    },
    declineJoinRequest: async (crewId: string, userId: string): Promise<void> => {
      return withRetry(async () => {
        const { error } = await supabase
          .from('crew_members')
          .delete()
          .eq('crew_id', crewId)
          .eq('user_id', userId);
        
        if (error) handleSupabaseError(error);
      });
    },
    joinCrew: async (crew_id: string): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expired");

        // Check if crew is private
        const { data: crew } = await supabase.from('crews').select('is_private').eq('id', crew_id).single();
        const status = crew?.is_private ? 'pending' : 'accepted';

        const { error } = await supabase
          .from('crew_members')
          .insert([{ crew_id, user_id: user.id, role: 'member', status }]);
        
        if (error) {
          if (error.code === '23505') return; // Already a member
          handleSupabaseError(error);
        }

        if (status === 'accepted') {
          // Joined successfully
        }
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
          // Crew deleted
        }
      });
    },
    crewDuels: {
      sendChallenge: async (receiverCrewId: string | number): Promise<void> => {
        return withRetry(async () => {
          const { data: { user } } = await supabase.auth.getUser();
          if (!user) throw new Error("Session expired");

          // Get my crew
          const myCrew = await supabaseService.social.getMyCrew();
          if (!myCrew) throw new Error("You must be in a crew to send a crew duel challenge.");
          if (String(myCrew.id) === String(receiverCrewId)) throw new Error("You cannot challenge your own crew.");
          if (myCrew.userRole !== 'President' && myCrew.userRole !== 'Vice President') {
            throw new Error("Only the President or Vice President can issue a crew duel challenge.");
          }

          // Check if receiver crew exists
          const { data: receiverCrew } = await supabase.from('crews').select('name, founder_id').eq('id', receiverCrewId).single();
          if (!receiverCrew) throw new Error("Target crew not found.");

          const endsAt = new Date();
          endsAt.setHours(endsAt.getHours() + 24); // Duels last 24 hours

          const { data: challenge, error } = await supabase
            .from('crew_duels')
            .insert([{
              sender_crew_id: myCrew.id,
              receiver_crew_id: receiverCrewId,
              status: 'pending',
              type: 'collective_xp',
              ends_at: endsAt.toISOString(),
              sender_total_score: 0,
              receiver_total_score: 0
            }])
            .select()
            .single();
          
          if (error) handleSupabaseError(error);

          // Notify receiver crew founder/president
          try {
            await supabase.from('notifications').insert([{
              user_id: receiverCrew.founder_id,
              type: 'crew_duel_challenge',
              category: 'crew',
              title: 'Crew Duel Challenge!',
              message: `The crew "${myCrew.name}" has challenged your crew "${receiverCrew.name}" to a duel!`,
              data: { challenge_id: challenge.id, crew_id: myCrew.id },
              is_read: false,
              created_at: new Date().toISOString()
            }]);
          } catch (err) {
            console.warn('Failed to send crew duel notification:', err);
          }
        });
      },
      respond: async (challengeId: string | number, status: 'active' | 'rejected'): Promise<void> => {
        return withRetry(async () => {
          const { data: { user } } = await supabase.auth.getUser();
          if (!user) throw new Error("Session expired");

          const { data: challenge } = await supabase.from('crew_duels').select('*').eq('id', challengeId).single();
          if (!challenge) throw new Error("Challenge not found.");

          const { error } = await supabase
            .from('crew_duels')
            .update({ status })
            .eq('id', challengeId);
          
          if (error) handleSupabaseError(error);

          if (status === 'active') {
            // Notify both crews
            try {
              const crews = [challenge.sender_crew_id, challenge.receiver_crew_id];
              for (const cId of crews) {
                const { data: members } = await supabase.from('crew_members').select('user_id').eq('crew_id', cId).eq('status', 'accepted');
                if (members) {
                  const notifications = members.map(m => ({
                    user_id: m.user_id,
                    type: 'update',
                    category: 'crew',
                    title: 'Crew Duel Started!',
                    message: `Your crew is now in an active duel! Every point counts!`,
                    data: { duel_id: challengeId },
                    is_read: false,
                    created_at: new Date().toISOString()
                  }));
                  await supabase.from('notifications').insert(notifications);
                }
              }
            } catch (err) {}
          }
        });
      },
      getActive: async (crewId: string | number): Promise<CrewDuel | null> => {
        return withRetry(async () => {
          const { data, error } = await supabase
            .from('crew_duels')
            .select('*, sender_crew:crews!sender_crew_id(*), receiver_crew:crews!receiver_crew_id(*)')
            .or(`sender_crew_id.eq.${crewId},receiver_crew_id.eq.${crewId}`)
            .eq('status', 'active')
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();
          
          if (error) return null;
          return data;
        });
      },
      getHistory: async (crewId: string | number): Promise<CrewDuel[]> => {
        return withRetry(async () => {
          const { data, error } = await supabase
            .from('crew_duels')
            .select('*, sender_crew:crews!sender_crew_id(*), receiver_crew:crews!receiver_crew_id(*)')
            .or(`sender_crew_id.eq.${crewId},receiver_crew_id.eq.${crewId}`)
            .eq('status', 'completed')
            .order('completed_at', { ascending: false })
            .limit(10);
          
          if (error) return [];
          return data || [];
        });
      },
      getInvitations: async (crewId: string | number): Promise<CrewDuel[]> => {
        return withRetry(async () => {
          const { data, error } = await supabase
            .from('crew_duels')
            .select('*, sender_crew:crews!sender_crew_id(*)')
            .eq('receiver_crew_id', crewId)
            .eq('status', 'pending');
          
          if (error) {
            if (isMissingTableError(error)) return [];
            handleSupabaseError(error);
          }
          return data || [];
        });
      },
      addScore: async (duelId: string | number, crewId: string | number, points: number): Promise<void> => {
        return withRetry(async () => {
          const { data: duel } = await supabase.from('crew_duels').select('*').eq('id', duelId).single();
          if (!duel || duel.status !== 'active') return;

          const isSender = String(duel.sender_crew_id) === String(crewId);
          const updateField = isSender ? 'sender_total_score' : 'receiver_total_score';
          const currentScore = isSender ? (duel.sender_total_score || 0) : (duel.receiver_total_score || 0);

          await supabase
            .from('crew_duels')
            .update({ [updateField]: currentScore + points })
            .eq('id', duelId);
        });
      }
    },
    crewQuests: {
      listWeekly: async (): Promise<CrewQuest[]> => {
        return CREW_QUESTS;
      },
      getProgress: async (crewId: string | number): Promise<CrewQuestProgress[]> => {
        return withRetry(async () => {
          const allQuests = await supabaseService.social.crewQuests.listWeekly();
          const now = new Date();
          const currentWeek = getWeek(now);
          const currentYear = getYear(now);
          
          const { data: members } = await supabase.from('crew_members').select('user_id').eq('crew_id', crewId).eq('status', 'accepted');
          const memberIds = members?.map(m => m.user_id) || [];

          const { data: history, error: fetchError } = await supabase
            .from('crew_quest_progress')
            .select('*')
            .eq('crew_id', crewId)
            .order('created_at', { ascending: false });
          
          if (fetchError) {
            if (isMissingTableError(fetchError)) return [];
            handleSupabaseError(fetchError);
          }

          const latestMap: Record<string, any> = {};
          (history || []).forEach(p => {
            if (!latestMap[p.quest_id]) latestMap[p.quest_id] = p;
          });

          // Check if ALL quests in the latest set are completed
          const activeIds = allQuests.map(q => q.id);
          const allFinished = activeIds.length > 0 && activeIds.every(id => latestMap[id]?.is_completed);
          
          // If all finished, we COULD reset, but the user says "dont reset until... finished all"
          // We will interpret this as: once all are finished, we can start a new "batch".
          // If allFinished is true, we ignore old completions for new calculations
          // effectively starting a new round.
          
          const progress: CrewQuestProgress[] = [];
          const startOfQuestPeriod = allFinished ? new Date().toISOString() : (history?.[0]?.created_at || startOfWeek(now, { weekStartsOn: 1 }).toISOString());

          for (const quest of allQuests) {
            const existing = latestMap[quest.id];
            
            // If completed in this round, keep it
            if (!allFinished && existing?.is_completed) {
              progress.push(existing);
              continue;
            }

            let calculatedValue = 0;
            try {
              if (quest.type === 'savings') {
                const { data: txs } = await supabase
                  .from('transactions')
                  .select('type, amount')
                  .in('user_id', memberIds)
                  .gte('created_at', startOfQuestPeriod);
                
                if (txs && txs.length > 0) {
                  const income = txs.filter(t => t.type === 'income').reduce((sum, t) => sum + Number(t.amount), 0);
                  const expenses = txs.filter(t => t.type === 'expense').reduce((sum, t) => sum + Number(t.amount), 0);
                  
                  if (quest.id === 'save_15_percent') {
                     calculatedValue = income > 0 ? ((income - expenses) / income) * 100 : 0;
                  } else if (quest.id === 'budget_discipline') {
                     calculatedValue = income > 0 ? (expenses / income) * 100 : 0;
                  } else if (quest.id === 'investor_mindset') {
                    const { data: goals } = await supabase.from('goals').select('target_amount, current_amount').in('user_id', memberIds);
                    if (goals && goals.length > 0) {
                      const totalTarget = goals.reduce((sum, g) => sum + Number(g.target_amount), 0);
                      const totalCurrent = goals.reduce((sum, g) => sum + Number(g.current_amount), 0);
                      calculatedValue = totalTarget > 0 ? (totalCurrent / totalTarget) * 100 : 0;
                    }
                  }
                }
              } else if (quest.type === 'xp') {
                if (quest.id === 'quiz_mastery') {
                  const { data: stats } = await supabase.from('user_stats').select('xp').in('user_id', memberIds);
                  const totalXp = stats?.reduce((sum, s) => sum + (s.xp || 0), 0) || 0;
                  calculatedValue = memberIds.length > 0 ? (totalXp / (memberIds.length * 5)) * 100 : 0;
                }
              } else if (quest.type === 'duels') {
                const { data: duels } = await supabase
                  .from('challenges')
                  .select('id')
                  .in('sender_id', memberIds)
                  .eq('status', 'completed')
                  .gte('completed_at', startOfQuestPeriod);
                
                const winCount = duels?.length || 0;
                calculatedValue = memberIds.length > 0 ? (winCount / memberIds.length) * 100 : 0;
              } else if (quest.type === 'consistency') {
                const { data: stats } = await supabase.from('user_stats').select('streak_days').in('user_id', memberIds);
                if (quest.id === 'streak_loyalty') {
                  const activeStreakers = stats?.filter(s => (s.streak_days || 0) >= 1).length || 0;
                  calculatedValue = memberIds.length > 0 ? (activeStreakers / memberIds.length) * 100 : 0;
                } else if (quest.id === 'social_butterfly') {
                  const { data: friends } = await supabase.from('user_relationships').select('id').in('user_id', memberIds).gte('created_at', startOfQuestPeriod);
                  calculatedValue = memberIds.length > 0 ? ((friends?.length || 0) / memberIds.length) * 100 : 0;
                }
              }
            } catch (e) {
              console.warn(`[CrewQuests] Error calculating for ${quest.id}:`, e);
            }

            calculatedValue = Math.max(0, Math.floor(calculatedValue));
            let isNowCompleted = calculatedValue >= quest.target_percentage;
            
            if (quest.id === 'budget_discipline') {
                isNowCompleted = calculatedValue > 0 && calculatedValue <= 75;
            }

            if (isNowCompleted && (!existing?.is_completed || allFinished)) {
              const { data: newP } = await supabase
                .from('crew_quest_progress')
                .upsert({
                  crew_id: Number(crewId),
                  quest_id: quest.id,
                  current_value: calculatedValue,
                  is_completed: true,
                  completed_at: new Date().toISOString(),
                  week_number: currentWeek,
                  year: currentYear
                })
                .select()
                .single();
              
              if (newP) {
                // Award XP to the crew
                try {
                  await supabase.rpc('increment_crew_xp', { 
                    crew_id: Number(crewId), 
                    amount: quest.reward_xp 
                  });
                } catch (rpcErr) {
                  // Fallback if RPC is missing
                  const { data: crew } = await supabase.from('crews').select('xp').eq('id', crewId).single();
                  await supabase.from('crews').update({ xp: (crew?.xp || 0) + quest.reward_xp }).eq('id', crewId);
                }
                progress.push(newP);
              }
            } else {
              progress.push({
                id: existing?.id || Math.random(),
                crew_id: Number(crewId),
                quest_id: quest.id,
                current_value: Math.max(existing?.current_value || 0, calculatedValue),
                is_completed: false,
                week_number: currentWeek,
                year: currentYear,
                updated_at: new Date().toISOString()
              } as CrewQuestProgress);
            }
          }
          
          return progress;
        });
      },
    },
  },
  storage: {
    uploadImage: async (bucket: string, path: string, file: File | Blob): Promise<string> => {
      return withRetry(async () => {
        const { error: uploadError } = await supabase.storage
          .from(bucket)
          .upload(path, file, {
            upsert: true,
            contentType: file.type || 'image/png'
          });

        if (uploadError) {
          if (uploadError.message.includes('bucket not found')) {
            throw new Error(`Storage bucket '${bucket}' not found. Please create it in your Supabase dashboard and set it to 'Public'.`);
          }
          handleSupabaseError(uploadError);
        }

        const { data: { publicUrl } } = supabase.storage
          .from(bucket)
          .getPublicUrl(path);

        return publicUrl;
      });
    },
    getPublicUrl: (bucket: string, path: string): string => {
      const { data: { publicUrl } } = supabase.storage
        .from(bucket)
        .getPublicUrl(path);
      return publicUrl;
    }
  },
  challenges: {
    list: async (): Promise<any[]> => {
      return withRetry(async () => {
        const { data: { session } } = await supabase.auth.getSession();
        const user = session?.user;
        if (!user) return [];

        const { data: rawChallenges, error: chError } = await supabase
          .from('challenges')
          .select('*')
          .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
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
            .select('id, username, display_name, current_avatar, current_frame')
            .in('id', userIds);
          users = userData || [];
        }

        return (rawChallenges || []).map(c => {
          const sender = users.find(u => u.id === c.sender_id);
          const receiver = users.find(u => u.id === c.receiver_id);
          
          return {
            ...c,
            sender: sender ? { 
              ...sender, 
              display_name: sender.display_name || sender.username,
              current_avatar: sender.current_avatar || '🦁', 
              current_frame: sender.current_frame || 'Bronze Ring' 
            } : null,
            receiver: receiver ? { 
              ...receiver, 
              display_name: receiver.display_name || receiver.username,
              current_avatar: receiver.current_avatar || '🦁', 
              current_frame: receiver.current_frame || 'Bronze Ring' 
            } : null,
            sender_username: sender?.username,
            receiver_username: receiver?.username,
            sender_display_name: sender?.display_name || sender?.username,
            receiver_display_name: receiver?.display_name || receiver?.username
          };
        });
      });
    },
    create: async (challenge: any): Promise<any> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Not authenticated");

        const { data, error } = await supabase.from('challenges').insert([{ ...challenge, sender_id: user.id }]).select().single();
        if (error) handleSupabaseError(error);

        // Automatically send notification
        try {
          const { data: sender } = await supabase.from('users').select('username').eq('id', user.id).single();
          await supabase.from('notifications').insert([{
            user_id: challenge.receiver_id,
            type: 'challenge',
            category: 'duels',
            title: 'New Duel Challenge',
            message: `${sender?.username || 'A friend'} challenged you to a ${challenge.type.replace('_', ' ')}!`,
            data: { challenge_id: data.id, sender_id: user.id },
            is_read: false,
            created_at: new Date().toISOString()
          }]);
        } catch (err) {
          console.warn('Failed to send challenge notification:', err);
        }

        return data;
      });
    },
    complete: async (id: string | number, score: number, taunt?: string): Promise<any> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Not authenticated");

        const challengeCols = 'id, sender_id, receiver_id, type, status, sender_score, receiver_score, quiz_data, winner_id, created_at, completed_at, bet_amount';
        const { data: challenge, error: fetchError } = await supabase
          .from('challenges')
          .select(challengeCols)
          .eq('id', id)
          .maybeSingle();
        
        if (fetchError) handleSupabaseError(fetchError);
        if (!challenge) {
          console.warn(`[Supabase] Challenge ${id} not found in complete() - it might have been concurrently processed.`);
          return null;
        }

        const updateData: any = {};
        const userIdStr = String(user.id);
        const senderIdStr = String(challenge.sender_id);
        const receiverIdStr = String(challenge.receiver_id);

        let myRole: 'sender' | 'receiver' | null = null;
        if (senderIdStr === userIdStr) {
          updateData.sender_score = score;
          myRole = 'sender';
        } else if (receiverIdStr === userIdStr) {
          updateData.receiver_score = score;
          myRole = 'receiver';
        }

        if (!myRole) {
          console.error("User ID check failed:", { userIdStr, senderIdStr, receiverIdStr });
          return null; // Return null instead of throwing to avoid crashing auto-finalize
        }

        // Send Taunt Notification immediately if provided
        if (taunt) {
          try {
            const otherPlayerId = senderIdStr === userIdStr ? challenge.receiver_id : challenge.sender_id;
            const { data: senderUser } = await supabase.from('users').select('username').eq('id', user.id).maybeSingle();
            if (senderUser) {
              await supabase.from('notifications').insert([{
                user_id: otherPlayerId,
                type: 'update',
                category: 'duels',
                title: 'Duel Taunt!',
                message: `${senderUser.username || 'Your opponent'} says: "${taunt}"`,
                data: { challenge_id: id },
                is_read: false,
                created_at: new Date().toISOString()
              }]);
            }
          } catch (nErr) {
            console.warn('Failed to send taunt notification:', nErr);
          }
        }

        const { data: updatedChallenge, error: updateError } = await supabase
          .from('challenges')
          .update(updateData)
          .eq('id', id)
          .select(challengeCols)
          .maybeSingle();

        if (updateError) handleSupabaseError(updateError);
        
        // If SELECT failed to return a row after update (often due to RLS timing), re-fetch it
        let finalChallenge = updatedChallenge;
        if (!finalChallenge) {
          const { data: refetched } = await supabase.from('challenges').select(challengeCols).eq('id', id).maybeSingle();
          finalChallenge = refetched;
        }

        if (!finalChallenge) return null;

        // Check if both have finished - handle status check to prevent race conditions
        if (finalChallenge.sender_score !== null && finalChallenge.receiver_score !== null && finalChallenge.status === 'active') {
          const sScore = Number(finalChallenge.sender_score);
          const rScore = Number(finalChallenge.receiver_score);

          // Notify the other player that the duel is finished
          const otherPlayerId = challenge.sender_id === user.id ? challenge.receiver_id : challenge.sender_id;
          try {
            const { data: senderUserInfo } = await supabase.from('users').select('username').eq('id', user.id).maybeSingle();
            // Logic for win/loss message
            let resultMessage = 'See who won!';
            if (sScore > rScore) resultMessage = finalChallenge.sender_id === user.id ? 'You won!' : 'They won!';
            else if (rScore > sScore) resultMessage = finalChallenge.receiver_id === user.id ? 'You won!' : 'They won!';
            else resultMessage = 'It was a draw!';

            // Notify BOTH players
            const playersToNotify = [otherPlayerId, user.id];
            for (const pid of playersToNotify) {
              await supabase.from('notifications').insert([{
                user_id: pid,
                type: 'update',
                category: 'duels',
                title: 'Duel Finished!',
                message: resultMessage,
                data: { challenge_id: id, finished: true },
                is_read: false,
                created_at: new Date().toISOString()
              }]);
            }
          } catch (nErr) {
            console.warn('Failed to send duel finish notification:', nErr);
          }

          let winnerId: string | number | null = null;
          let updateDataFinal: any = { 
            status: 'completed', 
            completed_at: new Date().toISOString() 
          };

          if (sScore > rScore) {
            winnerId = finalChallenge.sender_id;
            updateDataFinal.winner_id = winnerId;
          } else if (rScore > sScore) {
            winnerId = finalChallenge.receiver_id;
            updateDataFinal.winner_id = winnerId;
          } else {
            updateDataFinal.winner_id = null;
          }

          // ONLY update if it's not already completed to avoid race conditions
          if (finalChallenge.status !== 'completed') {
            await supabase.from("challenges").update(updateDataFinal).eq("id", id);
            
            // Re-fetch to get the final status correctly
            const { data: finalFetch } = await supabase.from('challenges').select(challengeCols).eq('id', id).maybeSingle();
            if (finalFetch) finalChallenge = finalFetch;
          }

          // Update XP for winner and crew if applicable
          if (winnerId) {
            const xpReward = 100; // Base XP reward for winning a duel
            
            // Update user XP atomically
            await supabaseService.userStats.incrementXP(xpReward);

            // Update crew XP if it's a crew duel
            const quizData = typeof finalChallenge?.quiz_data === 'string'
              ? JSON.parse(finalChallenge?.quiz_data || '{}')
              : (finalChallenge?.quiz_data || {});
            
            if (quizData.is_crew_duel) {
              // Find the winner's crew
              const { data: membership } = await supabase
                .from('crew_members')
                .select('crew_id')
                .eq('user_id', winnerId)
                .eq('status', 'accepted')
                .maybeSingle();

              if (membership) {
                // Update crew XP atomically using RPC
                try {
                  await supabase.rpc('increment_crew_xp', { 
                    crew_id: membership.crew_id, 
                    amount: xpReward 
                  });
                } catch (rpcErr) {
                  console.warn('Failed to increment crew XP via RPC, falling back to manual update:', rpcErr);
                  // Fallback to manual if RPC doesn't exist
                  const { data: crewData } = await supabase
                    .from('crews')
                    .select('xp, total_xp')
                    .eq('id', membership.crew_id)
                    .single();
                  
                  if (crewData) {
                    await supabase.from('crews')
                      .update({ 
                        xp: (crewData.xp || 0) + xpReward,
                        total_xp: (crewData.total_xp || 0) + xpReward
                      })
                      .eq('id', membership.crew_id);
                  }
                }
              }
            }
          }
        }

        return finalChallenge;
      });
    },
    updateChallengeData: async (id: string | number, quizData: any): Promise<void> => {
      return withRetry(async () => {
        const { error } = await supabase
          .from('challenges')
          .update({ quiz_data: quizData })
          .eq('id', id);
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

        // Deduct XP atomically
        await supabaseService.userStats.incrementXP(-item.price);

        const { error: insertError } = await supabase
          .from('user_inventory')
          .insert([{ user_id: user.id, item_id }]);

        if (insertError) {
          // Rollback XP if inventory insert fails
          await supabaseService.userStats.incrementXP(item.price);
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
        
        // 1. Sync to Auth metadata for current session
        await supabase.auth.updateUser({
          data: { current_avatar: avatar_url }
        });

        // 2. Sync to users table (Master source for joins)
        await supabase.from('users').update({ current_avatar: avatar_url }).eq('id', user.id);

        // 3. Sync to user_stats (Compatibility)
        const { error } = await supabase.from('user_stats').upsert({ 
          user_id: user.id, 
          current_avatar: avatar_url 
        }, { onConflict: 'user_id' });
        
        if (error) handleSupabaseError(error);
      });
    },
    setFrame: async (frame: string): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        
        // 1. Sync to Auth metadata
        await supabase.auth.updateUser({
          data: { current_frame: frame }
        });

        // 2. Sync to users table
        await supabase.from('users').update({ current_frame: frame }).eq('id', user.id);

        // 3. Sync to user_stats
        const { error } = await supabase.from('user_stats').upsert({ 
          user_id: user.id, 
          current_frame: frame 
        }, { onConflict: 'user_id' });
        
        if (error) handleSupabaseError(error);
      });
    },
    setTaunt: async (taunt: string): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        const { error } = await supabase.from('user_stats').update({ current_taunt: taunt }).eq('user_id', user.id);
        if (error) handleSupabaseError(error);
      });
    },
    setTitle: async (title: string): Promise<void> => {
      return withRetry(async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        // 1. Sync to Auth
        await supabase.auth.updateUser({
          data: { current_title: title }
        });

        // 2. Sync to users table
        await supabase.from('users').update({ current_title: title }).eq('id', user.id);

        // 3. Sync to user_stats
        const { error } = await supabase.from('user_stats').upsert({ 
          user_id: user.id, 
          current_title: title 
        }, { onConflict: 'user_id' });
        
        if (error) handleSupabaseError(error);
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
      if (isSeeding) {
        console.log('Seeding already in progress, skipping...');
        return;
      }
      isSeeding = true;
      try {
        console.log('Requesting shop seeding from backend...');
        const token = localStorage.getItem('fundvora-token');
        const response = await safeFetch('/api/shop/seed', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || 'Failed to seed shop from backend');
        }

        console.log('Shop seeding completed successfully via backend.');
      } catch (err: any) {
        console.error('Error seeding shop:', err.message || err);
        throw err;
      } finally {
        isSeeding = false;
      }
    }
  },
  notifications: {
    list: async (): Promise<any[]> => {
      return withRetry(async () => {
        const { data: { session } } = await supabase.auth.getSession();
        const user = session?.user;
        if (!user) return [];
        
        const { data, error } = await supabase
          .from('notifications')
          .select('*')
          .or(`user_id.eq.${user.id},user_id.is.null`)
          .order('created_at', { ascending: false });
          
        if (error) handleSupabaseError(error);
        return data || [];
      });
    },
    create: async (notification: any): Promise<any> => {
      return withRetry(async () => {
        const { data, error } = await supabase
          .from('notifications')
          .insert([{ ...notification, created_at: new Date().toISOString() }])
          .select()
          .single();
          
        if (error) handleSupabaseError(error);
        return data;
      });
    },
    markAsRead: async (id: string | number): Promise<void> => {
      return withRetry(async () => {
        const { error } = await supabase
          .from('notifications')
          .update({ is_read: true })
          .eq('id', id);
          
        if (error) handleSupabaseError(error);
      });
    },
    delete: async (id: string | number): Promise<void> => {
      return withRetry(async () => {
        const { error } = await supabase
          .from('notifications')
          .delete()
          .eq('id', id);
          
        if (error) handleSupabaseError(error);
      });
    },
  },
};

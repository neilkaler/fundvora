import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL || '';
const supabaseAnonKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || '';

// If URL is missing, we don't want to create a client that will just fail with "Failed to fetch"
// Instead, we'll return a proxy or a dummy client that throws a more descriptive error
export const supabase = (supabaseUrl && supabaseUrl.startsWith('http'))
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'fundvora-supabase-auth',
        storage: window.localStorage,
        lockType: 'null'
      } as any
    })
  : new Proxy({} as any, {
      get: () => {
        throw new Error("Supabase is not configured. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment variables.");
      }
    });

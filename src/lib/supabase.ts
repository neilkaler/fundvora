import { createClient } from '@supabase/supabase-js';
import { safeFetch } from '../services/fetchUtils';

const supabaseUrl = import.meta.env?.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env?.VITE_SUPABASE_ANON_KEY || '';

// If URL is missing, we don't want to create a client that will just fail with "Failed to fetch"
// Instead, we'll return a proxy or a dummy client that throws a more descriptive error
export const supabase = (supabaseUrl && supabaseUrl.startsWith('http'))
  ? createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        fetch: safeFetch as any
      },
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'fundvora-supabase-auth',
        storage: window.localStorage,
        // Disable Web Locks API in iframe environment to prevent "Lock broken" errors
        // We use a simple pass-through function to avoid lock conflicts in the preview iframe
        lock: async (...args: any[]) => {
          // Find the callback function in the arguments list
          // navigator.locks.request can be (name, callback) or (name, options, callback)
          const callback = args.find(arg => typeof arg === 'function');
          if (typeof callback === 'function') {
            try {
              return await callback();
            } catch (err) {
              console.error('Lock callback error:', err);
              throw err;
            }
          }
          // If no callback is found, we just return null to avoid crashing
          return null;
        }
      } as any
    })
  : new Proxy({} as any, {
      get: () => {
        throw new Error("Supabase is not configured. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment variables.");
      }
    });

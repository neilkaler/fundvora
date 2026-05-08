-- Fix missing relationship between users and user_stats for Supabase joins
-- This helps PostgREST identify the foreign key relationship correctly

DO $$
BEGIN
    -- Ensure user_stats.user_id references public.users(id) explicitly
    -- By default it might reference auth.users(id), which PostgREST doesn't always 
    -- treat as a joinable relationship between two public tables.
    
    IF EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'user_stats'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'users'
    ) THEN
        -- Drop existing constraint if it exists to avoid conflicts
        ALTER TABLE public.user_stats DROP CONSTRAINT IF EXISTS user_stats_user_id_fkey;
        
        -- Add explicit foreign key to public.users
        ALTER TABLE public.user_stats 
        ADD CONSTRAINT user_stats_user_id_fkey 
        FOREIGN KEY (user_id) 
        REFERENCES public.users(id) 
        ON DELETE CASCADE;
        
        RAISE NOTICE 'Established explicit foreign key between public.user_stats and public.users';
    END IF;

    -- Also check for user_goals as suggested by the error hint
    IF EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'user_goals'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'users'
    ) THEN
        ALTER TABLE public.user_goals DROP CONSTRAINT IF EXISTS user_goals_user_id_fkey;
        
        ALTER TABLE public.user_goals 
        ADD CONSTRAINT user_goals_user_id_fkey 
        FOREIGN KEY (user_id) 
        REFERENCES public.users(id) 
        ON DELETE CASCADE;
    END IF;
END $$;

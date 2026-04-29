-- FIX FOR XP AND PROFILE COLUMNS
-- This script adds missing columns to user_stats and users tables to fix XP awarding and profile customization.

-- 1. FIX USER_STATS TABLE
DO $$ 
BEGIN 
    -- current_title
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='user_stats' AND column_name='current_title') THEN
        ALTER TABLE public.user_stats ADD COLUMN current_title TEXT DEFAULT '';
    END IF;

    -- current_taunt
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='user_stats' AND column_name='current_taunt') THEN
        ALTER TABLE public.user_stats ADD COLUMN current_taunt TEXT DEFAULT '';
    END IF;

    -- current_frame (ensure it has a default)
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='user_stats' AND column_name='current_frame') THEN
        ALTER TABLE public.user_stats ALTER COLUMN current_frame SET DEFAULT 'Bronze Ring';
    END IF;

    -- current_avatar (ensure it has a default)
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='user_stats' AND column_name='current_avatar') THEN
        ALTER TABLE public.user_stats ALTER COLUMN current_avatar SET DEFAULT '🦁';
    END IF;
END $$;

-- 2. FIX USERS TABLE (Syncing columns)
DO $$ 
BEGIN 
    -- current_title
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='users' AND column_name='current_title') THEN
        ALTER TABLE public.users ADD COLUMN current_title TEXT DEFAULT '';
    END IF;

    -- current_avatar
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='users' AND column_name='current_avatar') THEN
        ALTER TABLE public.users ADD COLUMN current_avatar TEXT DEFAULT '🦁';
    END IF;

    -- current_frame
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='users' AND column_name='current_frame') THEN
        ALTER TABLE public.users ADD COLUMN current_frame TEXT DEFAULT 'Bronze Ring';
    END IF;

    -- xp (ensure it exists and synced)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='users' AND column_name='xp') THEN
        ALTER TABLE public.users ADD COLUMN xp INTEGER DEFAULT 0;
    END IF;
END $$;

-- 3. SYNC EXISTING DATA
UPDATE public.users u
SET 
  xp = COALESCE(s.xp, 0),
  current_title = COALESCE(s.current_title, ''),
  current_avatar = COALESCE(s.current_avatar, '🦁'),
  current_frame = COALESCE(s.current_frame, 'Bronze Ring')
FROM public.user_stats s
WHERE u.id = s.user_id;

-- 4. ENSURE PERMISSIONS
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- FIX FOR CREWS SCHEMA AND USER_STATS
-- Run this in the Supabase SQL Editor.

-- 1. Ensure crews table has is_private column and other potential missing ones
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='crews' AND column_name='is_private') THEN
        ALTER TABLE public.crews ADD COLUMN is_private BOOLEAN DEFAULT false;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='crews' AND column_name='badge_url') THEN
        ALTER TABLE public.crews ADD COLUMN badge_url TEXT DEFAULT '🛡️';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='crews' AND column_name='banner_url') THEN
        ALTER TABLE public.crews ADD COLUMN banner_url TEXT DEFAULT '';
    END IF;
END $$;

-- 2. Ensure user_stats has all necessary columns for social features
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='user_stats' AND column_name='current_avatar') THEN
        ALTER TABLE public.user_stats ADD COLUMN current_avatar TEXT DEFAULT '🦁';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='user_stats' AND column_name='current_frame') THEN
        ALTER TABLE public.user_stats ADD COLUMN current_frame TEXT DEFAULT 'Bronze Ring';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='user_stats' AND column_name='current_title') THEN
        ALTER TABLE public.user_stats ADD COLUMN current_title TEXT DEFAULT '';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='user_stats' AND column_name='duel_wins') THEN
        ALTER TABLE public.user_stats ADD COLUMN duel_wins INTEGER DEFAULT 0;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='user_stats' AND column_name='streak_days') THEN
        ALTER TABLE public.user_stats ADD COLUMN streak_days INTEGER DEFAULT 0;
    END IF;
END $$;

-- 3. Ensure users table has matching columns (some logic uses users table instead of stats)
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='users' AND column_name='current_avatar') THEN
        ALTER TABLE public.users ADD COLUMN current_avatar TEXT DEFAULT '🦁';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='users' AND column_name='current_frame') THEN
        ALTER TABLE public.users ADD COLUMN current_frame TEXT DEFAULT 'Bronze Ring';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='users' AND column_name='current_title') THEN
        ALTER TABLE public.users ADD COLUMN current_title TEXT DEFAULT '';
    END IF;
END $$;

-- 3. Fix user_relationships if it doesn't exist (referenced in some logic)
CREATE TABLE IF NOT EXISTS public.user_relationships (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    friend_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'accepted',
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(user_id, friend_id)
);

-- 4. Ensure RLS for crews is correct
ALTER TABLE public.crews ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view crews" ON public.crews;
CREATE POLICY "Anyone can view crews" ON public.crews FOR SELECT USING (true);

DROP POLICY IF EXISTS "Authenticated users can create crews" ON public.crews;
CREATE POLICY "Authenticated users can create crews" ON public.crews FOR INSERT WITH CHECK (auth.uid() = founder_id);

DROP POLICY IF EXISTS "Founders can update their crews" ON public.crews;
CREATE POLICY "Founders can update their crews" ON public.crews FOR UPDATE USING (auth.uid() = founder_id);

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
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    friend_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'accepted',
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(user_id, friend_id)
);

-- 5. Fix crew_invitations table and permissions
CREATE TABLE IF NOT EXISTS public.crew_invitations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    crew_id BIGINT REFERENCES public.crews(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    inviter_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'pending',
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(crew_id, user_id)
);

ALTER TABLE public.crew_invitations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own invitations" ON public.crew_invitations;
CREATE POLICY "Users can view their own invitations" ON public.crew_invitations 
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Crew members can view crew invitations" ON public.crew_invitations;
CREATE POLICY "Crew members can view crew invitations" ON public.crew_invitations 
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM public.crew_members WHERE crew_id = public.crew_invitations.crew_id AND user_id = auth.uid())
    );

DROP POLICY IF EXISTS "Presidents and VPs can invite" ON public.crew_invitations;
CREATE POLICY "Presidents and VPs can invite" ON public.crew_invitations 
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.crew_members 
            WHERE crew_id = public.crew_invitations.crew_id 
            AND user_id = auth.uid() 
            AND (role = 'President' OR role = 'Vice President')
        )
    );

-- 6. Fix crew_members management permissions (Presidents/VPs)
ALTER TABLE public.crew_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Managers can update members" ON public.crew_members;
CREATE POLICY "Managers can update members" ON public.crew_members 
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.crew_members m 
            WHERE m.crew_id = public.crew_members.crew_id 
            AND m.user_id = auth.uid() 
            AND (m.role = 'President' OR m.role = 'Vice President')
        )
    );

DROP POLICY IF EXISTS "Managers can remove members" ON public.crew_members;
CREATE POLICY "Managers can remove members" ON public.crew_members 
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.crew_members m 
            WHERE m.crew_id = public.crew_members.crew_id 
            AND m.user_id = auth.uid() 
            AND (m.role = 'President' OR m.role = 'Vice President')
        )
    );

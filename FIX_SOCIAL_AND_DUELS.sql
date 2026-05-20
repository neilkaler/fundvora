-- FINAL DATABASE FIX FOR SOCIAL, DUELS, XP, AND THEMES
-- Run this in the Supabase SQL Editor (SQL Tools > New Query) to resolve all schema and permission issues.

-- 1. FIX USER_STATS TABLE (Add missing columns)
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='user_stats' AND column_name='current_theme') THEN
        ALTER TABLE public.user_stats ADD COLUMN current_theme TEXT;
    END IF;
END $$;

-- 2. FIX BADGES TABLE
DO $$ 
BEGIN 
    -- Rename title to name if it exists
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='badges' AND column_name='title') THEN
        ALTER TABLE public.badges RENAME COLUMN title TO name;
    END IF;
    
    -- Ensure description and icon exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='badges' AND column_name='description') THEN
        ALTER TABLE public.badges ADD COLUMN description TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='badges' AND column_name='icon') THEN
        ALTER TABLE public.badges ADD COLUMN icon TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='badges' AND column_name='unlocked_at') THEN
        ALTER TABLE public.badges ADD COLUMN unlocked_at TIMESTAMPTZ DEFAULT now();
    END IF;
END $$;

-- 3. CREATE OR FIX CHALLENGES TABLE
CREATE TABLE IF NOT EXISTS public.challenges (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sender_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  receiver_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  sender_score INTEGER DEFAULT 0,
  receiver_score INTEGER DEFAULT 0,
  quiz_data JSONB,
  winner_id UUID REFERENCES public.users(id),
  bet_amount INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ
);

-- Ensure winner_id explicitly exists if table was already created
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='challenges' AND column_name='winner_id') THEN
        ALTER TABLE public.challenges ADD COLUMN winner_id UUID REFERENCES public.users(id);
    END IF;
END $$;

-- 4. FIX CREW_MEMBERS RLS
ALTER TABLE public.crew_members ENABLE ROW LEVEL SECURITY;

-- Select policy (readable by all)
DROP POLICY IF EXISTS "Crew members are readable by everyone" ON public.crew_members;
CREATE POLICY "Crew members are readable by everyone" ON public.crew_members FOR SELECT USING (true);

-- Insert policy (users can join)
DROP POLICY IF EXISTS "Users can join crews" ON public.crew_members;
CREATE POLICY "Users can join crews" ON public.crew_members FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Update policy (Management can promote/demote)
DROP POLICY IF EXISTS "Management can update members" ON public.crew_members;
CREATE POLICY "Management can update members" ON public.crew_members
  FOR UPDATE USING (
    auth.uid() = user_id OR 
    EXISTS (
      SELECT 1 FROM public.crew_members AS admins
      WHERE admins.crew_id = public.crew_members.crew_id
      AND admins.user_id = auth.uid()
      AND (LOWER(admins.role) = 'president' OR LOWER(admins.role) = 'vice president' OR LOWER(admins.role) = 'vp')
    )
  );

-- Delete policy (Management can kick)
DROP POLICY IF EXISTS "Management can kick members" ON public.crew_members;
CREATE POLICY "Management can kick members" ON public.crew_members
  FOR DELETE USING (
    auth.uid() = user_id OR 
    EXISTS (
      SELECT 1 FROM public.crew_members AS admins
      WHERE admins.crew_id = public.crew_members.crew_id
      AND admins.user_id = auth.uid()
      AND (LOWER(admins.role) = 'president' OR LOWER(admins.role) = 'vice president' OR LOWER(admins.role) = 'vp')
    )
  );

-- 5. CHALLENGE RLS
ALTER TABLE public.challenges ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view their own challenges" ON public.challenges;
CREATE POLICY "Users can view their own challenges" ON public.challenges FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = receiver_id);
DROP POLICY IF EXISTS "Users can create challenges" ON public.challenges;
CREATE POLICY "Users can create challenges" ON public.challenges FOR INSERT WITH CHECK (auth.uid() = sender_id);
DROP POLICY IF EXISTS "Users can update their challenges" ON public.challenges;
CREATE POLICY "Users can update their challenges" ON public.challenges FOR UPDATE USING (auth.uid() = sender_id OR auth.uid() = receiver_id);
DROP POLICY IF EXISTS "Users can delete their challenges" ON public.challenges;
CREATE POLICY "Users can delete their challenges" ON public.challenges FOR DELETE USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

-- 6. CREW RLS (Fix Motto Update)
ALTER TABLE public.crews ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Crews are readable by everyone" ON public.crews;
CREATE POLICY "Crews are readable by everyone" ON public.crews FOR SELECT USING (true);
DROP POLICY IF EXISTS "Authenticated users can create crews" ON public.crews;
CREATE POLICY "Authenticated users can create crews" ON public.crews FOR INSERT TO authenticated WITH CHECK (auth.uid() = founder_id);
DROP POLICY IF EXISTS "Founders and managers can update their crews" ON public.crews;
DROP POLICY IF EXISTS "Management can update their crews" ON public.crews;
CREATE POLICY "Management can update their crews" ON public.crews 
FOR UPDATE TO authenticated
USING (
  founder_id = auth.uid() OR 
  id IN (
    SELECT m.crew_id FROM public.crew_members m
    WHERE m.user_id = auth.uid() 
    AND m.status = 'accepted'
    AND (
      m.role ILIKE '%president%' OR 
      m.role ILIKE '%vice%' OR 
      m.role ILIKE '%vp%' OR 
      m.role ILIKE '%founder%' OR 
      m.role ILIKE '%executive%'
    )
  )
)
WITH CHECK (
  founder_id = auth.uid() OR 
  id IN (
    SELECT m.crew_id FROM public.crew_members m
    WHERE m.user_id = auth.uid() 
    AND m.status = 'accepted'
    AND (
      m.role ILIKE '%president%' OR 
      m.role ILIKE '%vice%' OR 
      m.role ILIKE '%vp%' OR 
      m.role ILIKE '%founder%' OR 
      m.role ILIKE '%executive%'
    )
  )
);

-- 7. CLEAN UP TITLES
ALTER TABLE public.users ALTER COLUMN current_title SET DEFAULT '';
UPDATE public.users SET current_title = '' WHERE current_title IN ('Newcomer', 'Member');
UPDATE public.user_stats SET current_title = '' WHERE current_title IN ('Newcomer', 'Member');

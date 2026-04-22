-- Fix incompatible types for crew_quest_progress
-- This script fixes the type mismatch between crews.id (BIGINT) and crew_quest_progress.crew_id (UUID)
-- It also ensures crew_duels uses BIGINT for crew references.

-- 1. FIX crew_quest_progress
DO $$ 
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'crew_quest_progress') THEN
        -- Check if it's already bigint
        IF (SELECT data_type FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'crew_quest_progress' AND column_name = 'crew_id') = 'uuid' THEN
            DROP TABLE public.crew_quest_progress;
        END IF;
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.crew_quest_progress (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  crew_id BIGINT REFERENCES public.crews(id) ON DELETE CASCADE,
  quest_id TEXT NOT NULL,
  current_progress BIGINT DEFAULT 0,
  is_completed BOOLEAN DEFAULT false,
  completed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(crew_id, quest_id)
);

-- 2. FIX crew_duels
DO $$ 
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'crew_duels') THEN
         IF (SELECT data_type FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'crew_duels' AND column_name = 'sender_crew_id') = 'uuid' THEN
            DROP TABLE public.crew_duels;
        END IF;
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.crew_duels (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sender_crew_id BIGINT REFERENCES public.crews(id) ON DELETE CASCADE,
  receiver_crew_id BIGINT REFERENCES public.crews(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending', -- pending, active, completed
  winner_crew_id BIGINT REFERENCES public.crews(id),
  sender_score INTEGER DEFAULT 0,
  receiver_score INTEGER DEFAULT 0,
  duel_type TEXT DEFAULT 'total_xp',
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ
);

-- 3. Ensure RLS is allowed for these tables if they were recreated
ALTER TABLE public.crew_quest_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crew_duels ENABLE ROW LEVEL SECURITY;

-- Basic RLS for crew_quest_progress (readable by all, writable via logic or admins)
DROP POLICY IF EXISTS "Public readable quests" ON public.crew_quest_progress;
CREATE POLICY "Public readable quests" ON public.crew_quest_progress 
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Crew members can update progress" ON public.crew_quest_progress;
CREATE POLICY "Crew members can update progress" ON public.crew_quest_progress
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.crew_members 
      WHERE crew_id = public.crew_quest_progress.crew_id 
      AND user_id = auth.uid()
    )
  );

-- Basic RLS for crew_duels
DROP POLICY IF EXISTS "Public readable duels" ON public.crew_duels;
CREATE POLICY "Public readable duels" ON public.crew_duels 
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Crew members can manage their duels" ON public.crew_duels;
CREATE POLICY "Crew members can manage their duels" ON public.crew_duels
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.crew_members 
      WHERE (crew_id = public.crew_duels.sender_crew_id OR crew_id = public.crew_duels.receiver_crew_id)
      AND user_id = auth.uid()
    )
  );

-- 4. Initial cleanup of user_stats just in case
-- This ensures all users have a display name if they don't have one in the users table
UPDATE public.users SET display_name = username WHERE display_name IS NULL;

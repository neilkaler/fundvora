-- FINAL DATABASE FIX FOR MISSING TABLES AND XP RULES
-- This script ensures all required tables exist and are properly configured.

-- 1. CREW_INVITATIONS TABLE
CREATE TABLE IF NOT EXISTS public.crew_invitations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    crew_id BIGINT REFERENCES public.crews(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    inviter_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'pending', -- 'pending', 'accepted', 'rejected'
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(crew_id, user_id)
);

-- 2. WEEKLY_CHALLENGE_COMPLETIONS TABLE
CREATE TABLE IF NOT EXISTS public.weekly_challenge_completions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    challenge_id INTEGER NOT NULL,
    week_number INTEGER NOT NULL,
    year INTEGER NOT NULL,
    xp_reward INTEGER DEFAULT 1000,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(user_id, challenge_id, week_number, year)
);

-- 3. CREW_DUELS TABLE (If missing)
CREATE TABLE IF NOT EXISTS public.crew_duels (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sender_crew_id BIGINT REFERENCES public.crews(id) ON DELETE CASCADE,
    receiver_crew_id BIGINT REFERENCES public.crews(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'pending', -- 'pending', 'active', 'completed', 'rejected'
    sender_total_score INTEGER DEFAULT 0,
    receiver_total_score INTEGER DEFAULT 0,
    winner_crew_id BIGINT REFERENCES public.crews(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    completed_at TIMESTAMPTZ
);

-- 4. ENABLE RLS
ALTER TABLE IF EXISTS public.crew_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.weekly_challenge_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.crew_duels ENABLE ROW LEVEL SECURITY;

-- 5. POLICIES FOR CREW_INVITATIONS
DROP POLICY IF EXISTS "Users can view their own invitations" ON public.crew_invitations;
CREATE POLICY "Users can view their own invitations" ON public.crew_invitations 
    FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Crew members can view crew invitations" ON public.crew_invitations;
CREATE POLICY "Crew members can view crew invitations" ON public.crew_invitations 
    FOR SELECT TO authenticated USING (
        EXISTS (SELECT 1 FROM public.crew_members WHERE crew_id = public.crew_invitations.crew_id AND user_id = auth.uid())
    );

DROP POLICY IF EXISTS "Presidents and VPs can invite" ON public.crew_invitations;
CREATE POLICY "Presidents and VPs can invite" ON public.crew_invitations 
    FOR INSERT TO authenticated WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.crew_members 
            WHERE crew_id = public.crew_invitations.crew_id 
            AND user_id = auth.uid() 
            AND (LOWER(role) = 'president' OR LOWER(role) = 'vice president' OR LOWER(role) = 'vp')
        )
    );

DROP POLICY IF EXISTS "Users can update their invitation status" ON public.crew_invitations;
CREATE POLICY "Users can update their invitation status" ON public.crew_invitations 
    FOR UPDATE TO authenticated USING (auth.uid() = user_id);

-- 6. POLICIES FOR WEEKLY_CHALLENGE_COMPLETIONS
DROP POLICY IF EXISTS "Users can view their completions" ON public.weekly_challenge_completions;
CREATE POLICY "Users can view their completions" ON public.weekly_challenge_completions 
    FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can record completions" ON public.weekly_challenge_completions;
CREATE POLICY "Users can record completions" ON public.weekly_challenge_completions 
    FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- 7. POLICIES FOR CREW_DUELS
DROP POLICY IF EXISTS "Anyone can view duels" ON public.crew_duels;
CREATE POLICY "Anyone can view duels" ON public.crew_duels 
    FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Crew members can start duels" ON public.crew_duels;
CREATE POLICY "Crew members can start duels" ON public.crew_duels 
    FOR INSERT TO authenticated WITH CHECK (
        EXISTS (SELECT 1 FROM public.crew_members WHERE crew_id = sender_crew_id AND user_id = auth.uid())
    );

DROP POLICY IF EXISTS "Crew members can respond to duels" ON public.crew_duels;
CREATE POLICY "Crew members can respond to duels" ON public.crew_duels 
    FOR UPDATE TO authenticated USING (
        EXISTS (SELECT 1 FROM public.crew_members WHERE crew_id = receiver_crew_id AND user_id = auth.uid())
    );

-- 8. GRANT PERMISSIONS
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon;

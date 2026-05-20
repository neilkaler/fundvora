-- ULTIMATE CREW ROLE AND PERMISSION FIX
-- Run this in the Supabase SQL Editor to ensure all roles (VP, President, etc.) work correctly.

-- 1. Consolidated Crew Update Policy
DROP POLICY IF EXISTS "Founders can update their crews" ON public.crews;
DROP POLICY IF EXISTS "Founders and managers can update their crews" ON public.crews;
DROP POLICY IF EXISTS "Management can update their crews" ON public.crews;
DROP POLICY IF EXISTS "VPs can update their crews" ON public.crews;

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

-- 2. Consolidated Crew Member Management Policy
DROP POLICY IF EXISTS "Management can update members" ON public.crew_members;
DROP POLICY IF EXISTS "Managers can update members" ON public.crew_members;

CREATE POLICY "Management can update members" ON public.crew_members
  FOR UPDATE USING (
    auth.uid() = user_id OR -- Users can update themselves (like for accepting invites if we used this)
    EXISTS (
      SELECT 1 FROM public.crew_members AS admins
      WHERE admins.crew_id = public.crew_members.crew_id
      AND admins.user_id = auth.uid()
      AND (LOWER(TRIM(admins.role)) = 'president' OR LOWER(TRIM(admins.role)) = 'vice president' OR LOWER(TRIM(admins.role)) = 'vp' OR LOWER(TRIM(admins.role)) = 'founder')
    )
  );

DROP POLICY IF EXISTS "Management can kick members" ON public.crew_members;
DROP POLICY IF EXISTS "Managers can remove members" ON public.crew_members;

CREATE POLICY "Management can kick members" ON public.crew_members
  FOR DELETE USING (
    auth.uid() = user_id OR -- Users can leave
    EXISTS (
      SELECT 1 FROM public.crew_members AS admins
      WHERE admins.crew_id = public.crew_members.crew_id
      AND admins.user_id = auth.uid()
      AND (LOWER(TRIM(admins.role)) = 'president' OR LOWER(TRIM(admins.role)) = 'vice president' OR LOWER(TRIM(admins.role)) = 'vp' OR LOWER(TRIM(admins.role)) = 'founder')
    )
  );

-- 3. Invitation Policy
DROP POLICY IF EXISTS "Presidents and VPs can invite" ON public.crew_invitations;
CREATE POLICY "Presidents and VPs can invite" ON public.crew_invitations 
    FOR INSERT TO authenticated WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.crew_members 
            WHERE crew_id = public.crew_invitations.crew_id 
            AND user_id = auth.uid() 
            AND (LOWER(TRIM(role)) = 'president' OR LOWER(TRIM(role)) = 'vice president' OR LOWER(TRIM(role)) = 'vp' OR LOWER(TRIM(role)) = 'founder')
        )
    );

-- 4. Grant full permissions just in case
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;

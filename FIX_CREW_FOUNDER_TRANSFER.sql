
-- FIX CREWS FOUNDER TRANSFER POLICY
-- The existing policy 'Founders can update their crews' likely uses USING (auth.uid() = founder_id).
-- When a founder tries to update the founder_id to someone else, the 'WITH CHECK' (which defaults to USING)
-- fails because auth.uid() no longer matches the NEW founder_id.

-- We need to separate USING and WITH CHECK, or simply allow the update if the OLD founder was the user.

DROP POLICY IF EXISTS "Founders can update their crews" ON public.crews;
CREATE POLICY "Founders can update their crews" ON public.crews 
    FOR UPDATE 
    USING (auth.uid() = founder_id)
    WITH CHECK (true); -- Allow the current founder to set any new valid crew state, including a different founder_id.

-- Also ensure members/admins can update roles technically if needed, 
-- but for transferring presidency, the founder must be able to relinquish it.

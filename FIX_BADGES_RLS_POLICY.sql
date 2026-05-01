-- FIX BADGES UPDATE POLICY
-- The upsert operation requires update permission if the row already exists.

DROP POLICY IF EXISTS "Users can update their own badges" ON public.badges;
CREATE POLICY "Users can update their own badges" ON public.badges 
    FOR UPDATE 
    USING (auth.uid() = user_id) 
    WITH CHECK (auth.uid() = user_id);

-- Ensure user_id column has the correct default or is always provided
-- Already handled in code, but good to have policies robust.

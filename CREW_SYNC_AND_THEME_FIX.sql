-- CONSOLIDATED FIX FOR THEMES AND CREW XP SYNC
-- Run this once in your Supabase SQL Editor to resolve theme issues and enable lifetime XP sync.

-- 1. Support function for granting crew XP (used by quests)
CREATE OR REPLACE FUNCTION public.increment_crew_xp(crew_id BIGINT, amount INTEGER)
RETURNS void AS $$
BEGIN
    UPDATE public.crews SET xp = COALESCE(xp, 0) + amount WHERE id = crew_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Trigger to sync user lifetime XP to crew XP
CREATE OR REPLACE FUNCTION public.sync_user_xp_to_crew()
RETURNS TRIGGER AS $$
DECLARE
    u_crew_id BIGINT;
BEGIN
    -- Only sync if XP increased
    IF (NEW.xp > COALESCE(OLD.xp, 0)) THEN
        -- Find the user's active crew
        SELECT crew_id INTO u_crew_id FROM public.crew_members 
        WHERE user_id = NEW.user_id AND status = 'accepted' 
        LIMIT 1;
        
        IF (u_crew_id IS NOT NULL) THEN
            UPDATE public.crews SET xp = COALESCE(xp, 0) + (NEW.xp - COALESCE(OLD.xp, 0)) 
            WHERE id = u_crew_id;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Drop then create trigger to avoid duplicates
DROP TRIGGER IF EXISTS user_xp_sync_to_crew_trigger ON public.user_stats;
CREATE TRIGGER user_xp_sync_to_crew_trigger
AFTER UPDATE OF xp ON public.user_stats
FOR EACH ROW
EXECUTE FUNCTION public.sync_user_xp_to_crew();

-- 4. Ensure theme column exists and refresh schema cache
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='user_stats' AND column_name='current_theme') THEN
        ALTER TABLE public.user_stats ADD COLUMN current_theme TEXT;
    END IF;
END $$;

-- Force a schema cache refresh by doing a harmless DDL
COMMENT ON COLUMN public.user_stats.current_theme IS 'Selected theme for the user interface.';

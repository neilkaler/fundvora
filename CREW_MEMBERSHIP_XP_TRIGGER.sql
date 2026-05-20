-- Trigger to add/remove user's total XP when they join/leave a crew
CREATE OR REPLACE FUNCTION public.handle_crew_membership_xp_sync()
RETURNS TRIGGER AS $$
DECLARE
    user_total_xp INTEGER;
BEGIN
    -- CASE: User joined (inserted as accepted) or status changed to 'accepted'
    IF (TG_OP = 'INSERT' AND NEW.status = 'accepted') OR 
       (TG_OP = 'UPDATE' AND (OLD.status IS NULL OR OLD.status != 'accepted') AND NEW.status = 'accepted') THEN
        
        SELECT xp INTO user_total_xp FROM public.user_stats WHERE user_id = NEW.user_id;
        
        IF (user_total_xp > 0) THEN
            UPDATE public.crews SET xp = COALESCE(xp, 0) + user_total_xp WHERE id = NEW.crew_id;
        END IF;

    -- CASE: User left or was kicked (record deleted)
    ELSIF (TG_OP = 'DELETE' AND OLD.status = 'accepted') THEN
        
        SELECT xp INTO user_total_xp FROM public.user_stats WHERE user_id = OLD.user_id;
        
        IF (user_total_xp > 0) THEN
            UPDATE public.crews SET xp = GREATEST(0, COALESCE(xp, 0) - user_total_xp) WHERE id = OLD.crew_id;
        END IF;

    -- CASE: Status changed from accepted to something else (unlikely but safe)
    ELSIF (TG_OP = 'UPDATE' AND OLD.status = 'accepted' AND NEW.status != 'accepted') THEN
        
        SELECT xp INTO user_total_xp FROM public.user_stats WHERE user_id = OLD.user_id;
        
        IF (user_total_xp > 0) THEN
            UPDATE public.crews SET xp = GREATEST(0, COALESCE(xp, 0) - user_total_xp) WHERE id = OLD.crew_id;
        END IF;
    END IF;
    
    IF (TG_OP = 'DELETE') THEN
        RETURN OLD;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS crew_membership_xp_sync_trigger ON public.crew_members;
CREATE TRIGGER crew_membership_xp_sync_trigger
AFTER INSERT OR UPDATE OR DELETE ON public.crew_members
FOR EACH ROW
EXECUTE FUNCTION public.handle_crew_membership_xp_sync();

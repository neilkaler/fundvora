-- Update crew_members to support new roles and kick limits
ALTER TABLE public.crew_members ADD COLUMN IF NOT EXISTS kicks_remaining INTEGER DEFAULT 3;
ALTER TABLE public.crew_members ADD COLUMN IF NOT EXISTS last_kick_date DATE DEFAULT CURRENT_DATE;

-- Add optimization tracking to user_stats
ALTER TABLE public.user_stats ADD COLUMN IF NOT EXISTS last_optimization_date DATE;
ALTER TABLE public.user_stats ADD COLUMN IF NOT EXISTS optimization_count INTEGER DEFAULT 0;
ALTER TABLE public.user_stats ADD COLUMN IF NOT EXISTS last_funds_snapshot DECIMAL DEFAULT 0;

-- Ensure RLS is updated if needed
ALTER TABLE public.crew_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_stats ENABLE ROW LEVEL SECURITY;

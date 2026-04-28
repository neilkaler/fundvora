-- FIX FOR CHALLENGES SCHEMA AND DUEL COMPLETION
-- Run this in the Supabase SQL Editor.

-- 1. Ensure challenges table has all necessary columns and correct defaults
DO $$ 
BEGIN 
    -- Add updated_at if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='challenges' AND column_name='updated_at') THEN
        ALTER TABLE public.challenges ADD COLUMN updated_at TIMESTAMPTZ DEFAULT now();
    END IF;

    -- Add sender_score if missing or change default to NULL
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='challenges' AND column_name='sender_score') THEN
        ALTER TABLE public.challenges ADD COLUMN sender_score INTEGER;
    ELSE
        ALTER TABLE public.challenges ALTER COLUMN sender_score DROP DEFAULT;
    END IF;

    -- Add receiver_score if missing or change default to NULL
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='challenges' AND column_name='receiver_score') THEN
        ALTER TABLE public.challenges ADD COLUMN receiver_score INTEGER;
    ELSE
        ALTER TABLE public.challenges ALTER COLUMN receiver_score DROP DEFAULT;
    END IF;

    -- Add winner_id if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='challenges' AND column_name='winner_id') THEN
        ALTER TABLE public.challenges ADD COLUMN winner_id UUID REFERENCES auth.users(id);
    END IF;
    
    -- Add completed_at if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='challenges' AND column_name='completed_at') THEN
        ALTER TABLE public.challenges ADD COLUMN completed_at TIMESTAMPTZ;
    END IF;

    -- Add bet_amount if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='challenges' AND column_name='bet_amount') THEN
        ALTER TABLE public.challenges ADD COLUMN bet_amount NUMERIC DEFAULT 0;
    END IF;
END $$;

-- 2. Update trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_challenges_updated_at ON public.challenges;
CREATE TRIGGER update_challenges_updated_at
    BEFORE UPDATE ON public.challenges
    FOR EACH ROW
    EXECUTE PROCEDURE update_updated_at_column();

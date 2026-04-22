-- Add profile customization columns to users table for better performance and consistency
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS current_avatar TEXT DEFAULT '🦁';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS current_frame TEXT DEFAULT 'Bronze Ring';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS current_title TEXT DEFAULT 'Member';

-- Sync existing data from user_stats to users table
UPDATE public.users u
SET 
  current_avatar = COALESCE(s.current_avatar, '🦁'),
  current_frame = COALESCE(s.current_frame, 'Bronze Ring'),
  current_title = COALESCE(s.current_title, 'Member')
FROM public.user_stats s
WHERE u.id = s.user_id;

-- Ensure display_name is not null
UPDATE public.users SET display_name = username WHERE display_name IS NULL;

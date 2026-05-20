-- MASTERY SETUP SCRIPT FOR FUNDVORA
-- Run this in the Supabase SQL Editor to set up all tables and permissions.

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. USERS TABLE
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  display_name TEXT,
  email TEXT UNIQUE NOT NULL,
  current_avatar TEXT DEFAULT '🦁',
  current_frame TEXT DEFAULT 'Bronze Ring',
  current_title TEXT DEFAULT 'Member',
  streak_days INTEGER DEFAULT 0,
  xp INTEGER DEFAULT 0,
  user_type TEXT DEFAULT 'regular',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. USER_STATS TABLE
CREATE TABLE IF NOT EXISTS public.user_stats (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  streak_days INTEGER DEFAULT 0,
  xp INTEGER DEFAULT 0,
  current_avatar TEXT DEFAULT '🦁',
  current_frame TEXT DEFAULT 'Bronze Ring',
  current_title TEXT DEFAULT '',
  current_taunt TEXT,
  last_login_date DATE DEFAULT CURRENT_DATE,
  is_premium INTEGER DEFAULT 0,
  current_theme TEXT,
  streak_saver_count INTEGER DEFAULT 0,
  streak_saver_active INTEGER DEFAULT 0,
  xp_boost_expires_at TIMESTAMPTZ,
  daily_duels_count INTEGER DEFAULT 0,
  last_duel_date DATE,
  duel_wins INTEGER DEFAULT 0,
  duel_losses INTEGER DEFAULT 0,
  transactions_logged INTEGER DEFAULT 0,
  friends_count INTEGER DEFAULT 0,
  currency TEXT DEFAULT '$',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. TRANSACTIONS TABLE
CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL, -- income, expense
  amount DECIMAL(12,2) NOT NULL,
  category TEXT NOT NULL,
  date DATE NOT NULL,
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. GOALS TABLE
CREATE TABLE IF NOT EXISTS public.goals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  target_amount DECIMAL(12,2) NOT NULL,
  current_amount DECIMAL(12,2) DEFAULT 0,
  target_date DATE,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. BADGES TABLE (CRITICAL FIX)
CREATE TABLE IF NOT EXISTS public.badges (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  icon TEXT,
  category TEXT,
  unlocked_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, item_id)
);

-- 6. ALERTS TABLE
CREATE TABLE IF NOT EXISTS public.alerts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  threshold DECIMAL(12,2),
  category TEXT,
  due_date DATE,
  is_active INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 7. CREWS TABLE
CREATE TABLE IF NOT EXISTS public.crews (
  id BIGSERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  tag TEXT UNIQUE NOT NULL,
  motto TEXT,
  banner_url TEXT,
  badge_url TEXT,
  founder_id UUID REFERENCES public.users(id),
  rank TEXT DEFAULT 'Bronze',
  xp INTEGER DEFAULT 0,
  streak INTEGER DEFAULT 0,
  is_private BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 8. CREW_MEMBERS TABLE
CREATE TABLE IF NOT EXISTS public.crew_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  crew_id BIGINT REFERENCES public.crews(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'Member', -- President, Vice President, Executive, Member
  status TEXT DEFAULT 'pending', -- pending, accepted
  joined_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(crew_id, user_id)
);

-- 9. CREW_QUEST_PROGRESS TABLE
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

-- 10. CREW_DUELS TABLE
CREATE TABLE IF NOT EXISTS public.crew_duels (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sender_crew_id BIGINT REFERENCES public.crews(id) ON DELETE CASCADE,
  receiver_crew_id BIGINT REFERENCES public.crews(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending',
  winner_crew_id BIGINT REFERENCES public.crews(id),
  sender_score INTEGER DEFAULT 0,
  receiver_score INTEGER DEFAULT 0,
  duel_type TEXT DEFAULT 'total_xp',
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ
);

-- 11. CREW_INVITATIONS TABLE
CREATE TABLE IF NOT EXISTS public.crew_invitations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    crew_id BIGINT REFERENCES public.crews(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    inviter_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'pending',
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(crew_id, user_id)
);

-- 12. USER_RELATIONSHIPS TABLE
CREATE TABLE IF NOT EXISTS public.user_relationships (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    friend_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'accepted',
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(user_id, friend_id)
);

-- ENABLE RLS ON ALL TABLES
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crew_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crew_quest_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crew_duels ENABLE ROW LEVEL SECURITY;

-- SET UP RLS POLICIES

-- Ensure RLS is enabled on all tables
DO $$ 
BEGIN
    ALTER TABLE IF EXISTS public.users ENABLE ROW LEVEL SECURITY;
    ALTER TABLE IF EXISTS public.user_stats ENABLE ROW LEVEL SECURITY;
    ALTER TABLE IF EXISTS public.transactions ENABLE ROW LEVEL SECURITY;
    ALTER TABLE IF EXISTS public.goals ENABLE ROW LEVEL SECURITY;
    ALTER TABLE IF EXISTS public.badges ENABLE ROW LEVEL SECURITY;
    ALTER TABLE IF EXISTS public.alerts ENABLE ROW LEVEL SECURITY;
    ALTER TABLE IF EXISTS public.crews ENABLE ROW LEVEL SECURITY;
    ALTER TABLE IF EXISTS public.crew_members ENABLE ROW LEVEL SECURITY;
    ALTER TABLE IF EXISTS public.crew_quest_progress ENABLE ROW LEVEL SECURITY;
    ALTER TABLE IF EXISTS public.crew_duels ENABLE ROW LEVEL SECURITY;
    ALTER TABLE IF EXISTS public.crew_invitations ENABLE ROW LEVEL SECURITY;
    ALTER TABLE IF EXISTS public.user_relationships ENABLE ROW LEVEL SECURITY;
    ALTER TABLE IF EXISTS public.referrals ENABLE ROW LEVEL SECURITY;
    ALTER TABLE IF EXISTS public.savings_vaults ENABLE ROW LEVEL SECURITY;
    ALTER TABLE IF EXISTS public.user_inventory ENABLE ROW LEVEL SECURITY;
    ALTER TABLE IF EXISTS public.shop_items ENABLE ROW LEVEL SECURITY;
    ALTER TABLE IF EXISTS public.crew_feed ENABLE ROW LEVEL SECURITY;
    ALTER TABLE IF EXISTS public.crew_chat ENABLE ROW LEVEL SECURITY;
EXCEPTION WHEN OTHERS THEN 
    NULL;
END $$;

-- Users
DROP POLICY IF EXISTS "Users can view all users" ON public.users;
CREATE POLICY "Users can view all users" ON public.users FOR SELECT USING (true);
DROP POLICY IF EXISTS "Users can update their own profile" ON public.users;
CREATE POLICY "Users can update their own profile" ON public.users FOR UPDATE USING (auth.uid() = id);
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.users;
CREATE POLICY "Users can insert their own profile" ON public.users FOR INSERT WITH CHECK (auth.uid() = id);

-- User Stats
DROP POLICY IF EXISTS "Users can view all stats" ON public.user_stats;
CREATE POLICY "Users can view all stats" ON public.user_stats FOR SELECT USING (true);
DROP POLICY IF EXISTS "Users can update their own stats" ON public.user_stats;
CREATE POLICY "Users can update their own stats" ON public.user_stats FOR UPDATE USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert their own stats" ON public.user_stats;
CREATE POLICY "Users can insert their own stats" ON public.user_stats FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Transactions
DROP POLICY IF EXISTS "Users can manage their own transactions" ON public.transactions;
CREATE POLICY "Users can manage their own transactions" ON public.transactions FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Goals
DROP POLICY IF EXISTS "Users can manage their own goals" ON public.goals;
CREATE POLICY "Users can manage their own goals" ON public.goals FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Badges (Fixing the unlock error)
DROP POLICY IF EXISTS "Users can view all badges" ON public.badges;
CREATE POLICY "Users can view all badges" ON public.badges FOR SELECT USING (true);
DROP POLICY IF EXISTS "Users can insert their own badges" ON public.badges;
CREATE POLICY "Users can insert their own badges" ON public.badges FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can delete their own badges" ON public.badges;
CREATE POLICY "Users can delete their own badges" ON public.badges FOR DELETE USING (auth.uid() = user_id);

-- Alerts
DROP POLICY IF EXISTS "Users can manage their own alerts" ON public.alerts;
CREATE POLICY "Users can manage their own alerts" ON public.alerts FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Crews
DROP POLICY IF EXISTS "Crews are readable by everyone" ON public.crews;
CREATE POLICY "Crews are readable by everyone" ON public.crews FOR SELECT USING (true);
DROP POLICY IF EXISTS "Authenticated users can create crews" ON public.crews;
CREATE POLICY "Authenticated users can create crews" ON public.crews FOR INSERT TO authenticated WITH CHECK (auth.uid() = founder_id);
DROP POLICY IF EXISTS "Founders can update their crews" ON public.crews;
DROP POLICY IF EXISTS "Founders and managers can update their crews" ON public.crews;
DROP POLICY IF EXISTS "Management can update their crews" ON public.crews;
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

-- Crew Members
DROP POLICY IF EXISTS "Crew members are readable by everyone" ON public.crew_members;
CREATE POLICY "Crew members are readable by everyone" ON public.crew_members FOR SELECT USING (true);
DROP POLICY IF EXISTS "Users can join crews" ON public.crew_members;
CREATE POLICY "Users can join crews" ON public.crew_members FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Members can update their own membership" ON public.crew_members;
CREATE POLICY "Members can update their own membership" ON public.crew_members FOR UPDATE USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Members can leave crews" ON public.crew_members;
CREATE POLICY "Members can leave crews" ON public.crew_members FOR DELETE USING (auth.uid() = user_id);

-- Management policies
DROP POLICY IF EXISTS "Managers can update members" ON public.crew_members;
CREATE POLICY "Managers can update members" ON public.crew_members 
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.crew_members m 
            WHERE m.crew_id = public.crew_members.crew_id 
            AND m.user_id = auth.uid() 
            AND (LOWER(m.role) = 'president' OR LOWER(m.role) = 'vice president' OR LOWER(m.role) = 'vp')
        )
    );

DROP POLICY IF EXISTS "Managers can remove members" ON public.crew_members;
CREATE POLICY "Managers can remove members" ON public.crew_members 
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.crew_members m 
            WHERE m.crew_id = public.crew_members.crew_id 
            AND m.user_id = auth.uid() 
            AND (LOWER(m.role) = 'president' OR LOWER(m.role) = 'vice president' OR LOWER(m.role) = 'vp')
        )
    );

-- Crew Quest Progress
DROP POLICY IF EXISTS "Public readable quests" ON public.crew_quest_progress;
CREATE POLICY "Public readable quests" ON public.crew_quest_progress FOR SELECT USING (true);
DROP POLICY IF EXISTS "Crew members can update progress" ON public.crew_quest_progress;
CREATE POLICY "Crew members can update progress" ON public.crew_quest_progress FOR ALL USING (
  EXISTS (SELECT 1 FROM public.crew_members WHERE crew_id = public.crew_quest_progress.crew_id AND user_id = auth.uid())
);

-- Crew Duels
DROP POLICY IF EXISTS "Public readable duels" ON public.crew_duels;
CREATE POLICY "Public readable duels" ON public.crew_duels FOR SELECT USING (true);
DROP POLICY IF EXISTS "Crew members can manage their duels" ON public.crew_duels;
CREATE POLICY "Crew members can manage their duels" ON public.crew_duels FOR ALL USING (
  EXISTS (SELECT 1 FROM public.crew_members WHERE (crew_id = public.crew_duels.sender_crew_id OR crew_id = public.crew_duels.receiver_crew_id) AND user_id = auth.uid())
);

-- Crew Invitations
DROP POLICY IF EXISTS "Users can view their own invitations" ON public.crew_invitations;
CREATE POLICY "Users can view their own invitations" ON public.crew_invitations 
    FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Crew members can view crew invitations" ON public.crew_invitations;
CREATE POLICY "Crew members can view crew invitations" ON public.crew_invitations 
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM public.crew_members WHERE crew_id = public.crew_invitations.crew_id AND user_id = auth.uid())
    );
DROP POLICY IF EXISTS "Presidents and VPs can invite" ON public.crew_invitations;
CREATE POLICY "Presidents and VPs can invite" ON public.crew_invitations 
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.crew_members 
            WHERE crew_id = public.crew_invitations.crew_id 
            AND user_id = auth.uid() 
            AND (LOWER(role) = 'president' OR LOWER(role) = 'vice president' OR LOWER(role) = 'vp')
        )
    );
DROP POLICY IF EXISTS "Users can update their invitation status" ON public.crew_invitations;
CREATE POLICY "Users can update their invitation status" ON public.crew_invitations 
    FOR UPDATE USING (auth.uid() = user_id);

-- User Relationships
DROP POLICY IF EXISTS "Users can view their own relationships" ON public.user_relationships;
CREATE POLICY "Users can view their own relationships" ON public.user_relationships FOR SELECT USING (auth.uid() = user_id OR auth.uid() = friend_id);
DROP POLICY IF EXISTS "Users can manage their own relationships" ON public.user_relationships;
CREATE POLICY "Users can manage their own relationships" ON public.user_relationships FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 11. REFERRALS TABLE
CREATE TABLE IF NOT EXISTS public.referrals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  referrer_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  invitee_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  rewarded BOOLEAN DEFAULT false,
  reward_amount INTEGER DEFAULT 200,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 12. SAVINGS_VAULTS TABLE
CREATE TABLE IF NOT EXISTS public.savings_vaults (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  creator_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  target_amount DECIMAL(12,2) NOT NULL,
  current_amount DECIMAL(12,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 13. USER_INVENTORY TABLE
CREATE TABLE IF NOT EXISTS public.user_inventory (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  item_id UUID, -- References shop_items.id if using uuid, or TEXT if using names
  item_name TEXT NOT NULL,
  item_type TEXT NOT NULL,
  quantity INTEGER DEFAULT 1,
  purchased_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, item_name)
);

-- 14. SHOP_ITEMS TABLE
CREATE TABLE IF NOT EXISTS public.shop_items (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  price INTEGER NOT NULL,
  image_url TEXT,
  type TEXT NOT NULL,
  description TEXT,
  min_xp_required INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 15. CREW_FEED TABLE
CREATE TABLE IF NOT EXISTS public.crew_feed (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  crew_id BIGINT REFERENCES public.crews(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 16. CREW_CHAT TABLE
CREATE TABLE IF NOT EXISTS public.crew_chat (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  crew_id BIGINT REFERENCES public.crews(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  username TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Referrals
DROP POLICY IF EXISTS "Users can manage their own referrals" ON public.referrals;
CREATE POLICY "Users can manage their own referrals" ON public.referrals FOR ALL USING (auth.uid() = referrer_id OR auth.uid() = invitee_id) WITH CHECK (auth.uid() = referrer_id OR auth.uid() = invitee_id);

-- Savings Vaults
DROP POLICY IF EXISTS "Users can manage their own vaults" ON public.savings_vaults;
CREATE POLICY "Users can manage their own vaults" ON public.savings_vaults FOR ALL USING (auth.uid() = creator_id) WITH CHECK (auth.uid() = creator_id);

-- User Inventory
DROP POLICY IF EXISTS "Users can manage their own inventory" ON public.user_inventory;
CREATE POLICY "Users can manage their own inventory" ON public.user_inventory FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Shop Items
DROP POLICY IF EXISTS "Shop items are readable by all" ON public.shop_items;
CREATE POLICY "Shop items are readable by all" ON public.shop_items FOR SELECT USING (true);

-- Crew Feed
DROP POLICY IF EXISTS "Crew feed readable by members" ON public.crew_feed;
CREATE POLICY "Crew feed readable by members" ON public.crew_feed FOR SELECT USING (EXISTS (SELECT 1 FROM public.crew_members WHERE crew_id = public.crew_feed.crew_id AND user_id = auth.uid()));
DROP POLICY IF EXISTS "Crew feed insert by members" ON public.crew_feed;
CREATE POLICY "Crew feed insert by members" ON public.crew_feed FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM public.crew_members WHERE crew_id = public.crew_feed.crew_id AND user_id = auth.uid()));

-- Crew Chat
DROP POLICY IF EXISTS "Crew chat readable by members" ON public.crew_chat;
CREATE POLICY "Crew chat readable by members" ON public.crew_chat FOR SELECT USING (EXISTS (SELECT 1 FROM public.crew_members WHERE crew_id = public.crew_chat.crew_id AND user_id = auth.uid()));
DROP POLICY IF EXISTS "Crew chat manage by members" ON public.crew_chat;
CREATE POLICY "Crew chat manage by members" ON public.crew_chat FOR INSERT WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.crew_members WHERE crew_id = public.crew_chat.crew_id AND user_id = auth.uid()));
DROP POLICY IF EXISTS "Users can delete their own chat messages" ON public.crew_chat;
CREATE POLICY "Users can delete their own chat messages" ON public.crew_chat FOR DELETE USING (auth.uid() = user_id);

-- 17. AUTOMATIC PROFILE CREATION TRIGGERS
-- Create a function to handle new user registration
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  -- Insert into public.users
  INSERT INTO public.users (id, username, email, display_name)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
    new.email,
    COALESCE(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;

  -- Insert into public.user_stats
  INSERT INTO public.user_stats (user_id)
  VALUES (new.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create the trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Grant Access to authenticated and anon users
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated;

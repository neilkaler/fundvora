export interface User {
  id: string | number;
  email: string;
  username: string;
  display_name?: string;
  current_avatar?: string;
  current_frame?: string;
  current_title?: string;
  streak_days?: number;
  xp?: number;
  crew?: { name: string; tag: string; badge_url?: string } | null;
  user_type?: 'regular' | 'crew_user';
  duel_wins?: number;
  rank?: number;
}

export interface Transaction {
  id: string | number;
  user_id: string | number;
  type: 'income' | 'expense';
  amount: number;
  category: string;
  date: string;
  note: string;
  created_at: string;
}

export interface Goal {
  id: string | number;
  user_id: string | number;
  name: string;
  target_amount: number;
  target_date?: string | null;
  current_amount: number;
  created_at: string;
}

export interface Alert {
  id: string | number;
  user_id: string | number;
  type: 'balance' | 'category_limit' | 'bill_due';
  threshold?: number;
  category?: string;
  due_date?: string;
  is_active: number;
  created_at: string;
}

export interface Badge {
  id: string | number;
  user_id: string | number;
  name: string;
  description: string;
  icon: string;
  unlocked_at: string;
}

export interface UserStats {
  user_id: string | number;
  streak_days: number;
  xp: number;
  current_avatar: string;
  current_frame?: string;
  current_title?: string;
  current_taunt?: string;
  last_login_date: string;
  is_premium: number;
  current_theme?: string;
  streak_saver_count: number;
  streak_saver_active: number;
  xp_boost_expires_at?: string;
  daily_duels_count?: number;
  last_duel_date?: string;
  duel_wins?: number;
  duel_losses?: number;
  spending_freeze_completed?: number;
  transactions_logged?: number;
  fastest_duel_response?: number;
  biggest_savings_jump?: number;
  duel_streak?: number;
  duel_initiations?: number;
  tools_used_count?: number;
  calculators_used_count?: number;
  insights_viewed_count?: number;
  friends_count?: number;
  last_transaction_date?: string;
  currency?: string;
  created_at?: string;
}

export interface ShopItem {
  id: string | number;
  name: string;
  price: number;
  image_url?: string;
  type: string;
  description?: string;
  min_xp_required?: number;
}

export interface FriendRequest {
  id: string | number;
  sender_id: string | number;
  receiver_id: string | number;
  status: 'pending' | 'accepted' | 'rejected';
  sender_username?: string;
  receiver_username?: string;
  sender?: User;
  receiver?: User;
  created_at: string;
}

export interface Challenge {
  id: string | number;
  sender_id: string | number;
  receiver_id: string | number;
  type: 'quiz' | 'budget_draft';
  status: 'pending' | 'completed' | 'active';
  quiz_data: string;
  sender_score?: number;
  receiver_score?: number;
  sender_username?: string;
  receiver_username?: string;
  sender?: User;
  receiver?: User;
  completed_at?: string;
  winner_id?: string;
  winner_taunt?: string;
  sender_taunt?: string;
  receiver_taunt?: string;
  created_at: string;
}

export interface Subscription {
  id: string | number;
  user_id: string | number;
  name: string;
  amount: number;
  category: string;
  billing_day: number;
  last_processed_date?: string;
  created_at: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Crew {
  id: string | number;
  name: string;
  tag: string;
  motto?: string;
  banner_url?: string;
  badge_url?: string;
  founder_id: string | number;
  rank: string;
  xp: number;
  streak: number;
  created_at: string;
  members?: CrewMember[];
}

export interface CrewMember {
  crew_id: string | number;
  user_id: string | number;
  role: 'President' | 'Vice President' | 'Executive' | 'Member';
  status: 'pending' | 'accepted';
  username?: string;
  current_avatar?: string;
  current_frame?: string;
  title?: string;
}

export interface CrewChat {
  id: string | number;
  crew_id: string | number;
  user_id: string | number;
  username: string;
  current_avatar?: string;
  current_frame?: string;
  message: string;
  created_at: string;
}

export interface CrewFeed {
  id: string | number;
  crew_id: string | number;
  user_id: string | number;
  username: string;
  current_avatar?: string;
  current_frame?: string;
  action: string;
  created_at: string;
}

export interface CrewDuel {
  id: string | number;
  sender_crew_id: string | number;
  receiver_crew_id: string | number;
  status: 'pending' | 'active' | 'completed';
  type: 'collective_xp' | 'quiz_battle';
  sender_total_score: number;
  receiver_total_score: number;
  winner_crew_id?: string | number;
  created_at: string;
  ends_at: string;
  completed_at?: string;
  sender_crew?: Crew;
  receiver_crew?: Crew;
}

export interface CrewQuest {
  id: string | number;
  name: string;
  description: string;
  target_percentage: number;
  type: 'savings' | 'xp' | 'duels' | 'consistency';
  reward_xp: number;
  is_global?: boolean;
}

export interface CrewQuestProgress {
  id: string | number;
  crew_id: string | number;
  quest_id: string | number;
  current_value: number; // Current percentage or absolute progress mapped to percentage
  is_completed: boolean;
  week_number: number;
  year: number;
  updated_at: string;
}

export interface CrewRivalry {
  id: string | number;
  crew_id_1: string | number;
  crew_id_2: string | number;
  status: 'active' | 'ended';
  created_at: string;
}

export interface User {
  id: string | number;
  email: string;
  username: string;
  display_name?: string;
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
  last_login_date: string;
  last_active_date?: string;
  is_premium: number;
  current_theme?: string;
  streak_saver_count: number;
  streak_saver_active: number;
  xp_boost_expires_at?: string;
  daily_duels_count?: number;
  last_duel_date?: string;
  duel_wins?: number;
  duel_losses?: number;
  duel_streak?: number;
  duel_initiations?: number;
  tools_used_count?: number;
  calculators_used_count?: number;
  insights_viewed_count?: number;
  friends_count?: number;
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
  created_at: string;
}

export interface Challenge {
  id: string | number;
  sender_id: string | number;
  receiver_id: string | number;
  type: 'quiz' | 'spending_audit' | 'budget_showdown' | 'survivor';
  status: 'pending' | 'completed';
  quiz_data: string;
  sender_score?: number;
  receiver_score?: number;
  sender_username?: string;
  receiver_username?: string;
  completed_at?: string;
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

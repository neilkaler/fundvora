import { useState, useEffect, useCallback } from 'react';
import { format, subDays, startOfDay, isSaturday, isSunday, differenceInDays } from 'date-fns';
import { toast } from 'sonner';
import { api } from '../services/api';
import { Badge, UserStats, Transaction, Goal } from '../types';
import { 
  Star, Zap, Target, Flame, Award, TrendingUp, ShieldCheck, PiggyBank, 
  CreditCard, Wallet, Briefcase, Gem, Rocket, Compass, Anchor, Coffee, 
  Cloud, Wind, ZapOff, Heart, Smile, Gift, Utensils, ShoppingBag, 
  Gamepad2, Music, Plane, Car, Home, Book, Smartphone, Tv, 
  Infinity as InfinityIcon, Zap as FastZap, Clock, CalendarDays, Moon, Sun, 
  Swords, Wrench, Calculator, BarChart3, UserPlus, Send, CheckCircle, Shield,
  Trophy, Crown, Scale, Search, Eye, Users, Palette, User, FileText, Sparkles
} from 'lucide-react';

export const ALL_BADGES: { name: string; description: string; icon: any; condition: (t: Transaction[], g: Goal[], s: UserStats | null, sub: any[]) => boolean }[] = [
  // Transaction Volume
  { name: 'First Step', description: 'Log your first transaction', icon: Star, condition: (t) => t.length >= 1 },
  { name: 'Getting Started', description: 'Log 5 transactions', icon: Star, condition: (t) => t.length >= 5 },
  { name: 'Double Digits', description: 'Log 10 transactions', icon: Star, condition: (t) => t.length >= 10 },
  { name: 'Frequent Logger', description: 'Log 50 transactions', icon: Star, condition: (t) => t.length >= 50 },
  { name: 'Century Club', description: 'Log 100 transactions', icon: Star, condition: (t) => t.length >= 100 },
  { name: 'Money Manager', description: 'Log 250 transactions', icon: Star, condition: (t) => t.length >= 250 },
  { name: 'Finance Veteran', description: 'Log 500 transactions', icon: Star, condition: (t) => t.length >= 500 },

  // Speed & Consistency
  { 
    name: 'Speed Logger', 
    description: 'Log 3 transactions in one day', 
    icon: FastZap, 
    condition: (t) => {
      const today = new Date().toDateString();
      return t.filter(tx => new Date(tx.date).toDateString() === today).length >= 3;
    }
  },
  { 
    name: 'Transaction Pro', 
    description: 'Log 10 transactions in one day', 
    icon: FastZap, 
    condition: (t) => {
      const today = new Date().toDateString();
      return t.filter(tx => new Date(tx.date).toDateString() === today).length >= 10;
    }
  },
  { name: 'Daily Tracker', description: 'Log transactions 7 days in a row', icon: Flame, condition: (t) => {
    const dates = new Set(t.map(tx => new Date(tx.date).toDateString()));
    for (let i = 0; i < 7; i++) {
      const d = subDays(new Date(), i).toDateString();
      if (!dates.has(d)) return false;
    }
    return true;
  }},

  // Income Milestones
  { name: 'First Paycheck', description: 'Log your first income', icon: Wallet, condition: (t) => t.some(tx => tx.type === 'income') },
  { name: 'Allowance Earner', description: 'Log allowance income', icon: Wallet, condition: (t) => t.some(tx => tx.type === 'income' && tx.category === 'Allowance') },
  { name: 'Side Hustler', description: 'Log side hustle income', icon: Wallet, condition: (t) => t.some(tx => tx.type === 'income' && tx.category === 'Side Hustle') },
  { name: 'Gift Receiver', description: 'Log gift income', icon: Wallet, condition: (t) => t.some(tx => tx.type === 'income' && tx.category === 'Gift') },
  { name: 'Working Pro', description: 'Log job income', icon: Wallet, condition: (t) => t.some(tx => tx.type === 'income' && tx.category === 'Job') },
  
  { 
    name: 'Income Explorer', 
    description: 'Use 3 income categories', 
    icon: Compass, 
    condition: (t) => {
      const categories = new Set(t.filter(tx => tx.type === 'income').map(tx => tx.category));
      return categories.size >= 3;
    }
  },
  { 
    name: 'Multiple Streams', 
    description: 'Use all income categories', 
    icon: Compass, 
    condition: (t) => {
      const categories = new Set(t.filter(tx => tx.type === 'income').map(tx => tx.category));
      return categories.size >= 5;
    }
  },

  { name: 'Income Boost', description: 'Log income over $500', icon: TrendingUp, condition: (t) => t.some(tx => tx.type === 'income' && tx.amount >= 500) },
  { name: 'Big Payday', description: 'Log income over $2000', icon: TrendingUp, condition: (t) => t.some(tx => tx.type === 'income' && tx.amount >= 2000) },
  { name: 'To The Moon', description: 'Log income over $5000', icon: Rocket, condition: (t) => t.some(tx => tx.type === 'income' && tx.amount >= 5000) },

  // Expense Milestones
  { name: 'First Expense', description: 'Log your first expense', icon: CreditCard, condition: (t) => t.some(tx => tx.type === 'expense') },
  { name: 'Expense Tracker', description: 'Log 10 expenses', icon: CreditCard, condition: (t) => t.filter(tx => tx.type === 'expense').length >= 10 },
  { name: 'Expense Expert', description: 'Log 100 expenses', icon: CreditCard, condition: (t) => t.filter(tx => tx.type === 'expense').length >= 100 },
  
  { 
    name: 'Category Explorer', 
    description: 'Use 10 different expense categories', 
    icon: Compass, 
    condition: (t) => {
      const categories = new Set(t.filter(tx => tx.type === 'expense').map(tx => tx.category));
      return categories.size >= 10;
    }
  },

  // Savings & Goals
  { 
    name: 'Budget Master', 
    description: 'Maintain a positive balance for 30 days', 
    icon: ShieldCheck, 
    condition: (t) => {
      const income = t.filter(tx => tx.type === 'income').reduce((acc, tx) => acc + tx.amount, 0);
      const expense = t.filter(tx => tx.type === 'expense').reduce((acc, tx) => acc + tx.amount, 0);
      return (income - expense) > 0;
    }
  },
  { name: 'Saving Starter', description: 'Save your first $100', icon: PiggyBank, condition: (t) => {
    const income = t.filter(tx => tx.type === 'income').reduce((acc, tx) => acc + tx.amount, 0);
    const expense = t.filter(tx => tx.type === 'expense').reduce((acc, tx) => acc + tx.amount, 0);
    return (income - expense) >= 100;
  }},
  { name: 'Goal Getter', description: 'Create your first financial goal', icon: Target, condition: (_, g) => g.length >= 1 },
  { name: 'Goal Crusher', description: 'Complete your first financial goal', icon: Target, condition: (_, g) => g.some(goal => goal.current_amount >= goal.target_amount) },

  // Wealth & Premium
  { name: 'Wealth Builder', description: 'Reach a net worth of $10,000', icon: Briefcase, condition: (t) => {
    const income = t.filter(tx => tx.type === 'income').reduce((acc, tx) => acc + tx.amount, 0);
    const expense = t.filter(tx => tx.type === 'expense').reduce((acc, tx) => acc + tx.amount, 0);
    return (income - expense) >= 10000;
  }},
  { name: 'Net Worth Milestone', description: 'Reach a net worth of $50,000', icon: Gem, condition: (t) => {
    const income = t.filter(tx => tx.type === 'income').reduce((acc, tx) => acc + tx.amount, 0);
    const expense = t.filter(tx => tx.type === 'expense').reduce((acc, tx) => acc + tx.amount, 0);
    return (income - expense) >= 50000;
  }},
  { name: 'Wealth Architect', description: 'Upgrade to Premium', icon: Crown, condition: (_: any, __: any, s: UserStats | null) => s?.is_premium === 1 },

  // XP & Leveling
  { name: 'Level Up', description: 'Reach 100 XP', icon: Zap, condition: (_, __, s) => (s?.xp || 0) >= 100 },
  { name: 'Rising Star', description: 'Reach 500 XP', icon: Zap, condition: (_, __, s) => (s?.xp || 0) >= 500 },
  { name: 'Power User', description: 'Reach 1000 XP', icon: Zap, condition: (_, __, s) => (s?.xp || 0) >= 1000 },
  { name: 'Elite Member', description: 'Reach 5000 XP', icon: Zap, condition: (_, __, s) => (s?.xp || 0) >= 5000 },
  { name: 'Grandmaster', description: 'Reach 10000 XP', icon: Zap, condition: (_, __, s) => (s?.xp || 0) >= 10000 },
  { name: 'Legendary', description: 'Reach 25000 XP', icon: Trophy, condition: (_, __, s) => (s?.xp || 0) >= 25000 },
  { name: 'Mythic Status', description: 'Reach 50000 XP', icon: Trophy, condition: (_, __, s) => (s?.xp || 0) >= 50000 },

  // Spending Habits - Food & Drink
  { name: 'Coffee Lover', description: 'Log 5 transactions in Coffee category', icon: Coffee, condition: (t) => t.filter(tx => tx.category === 'Coffee').length >= 5 },
  { name: 'Caffeine Addict', description: 'Log 20 transactions in Coffee category', icon: Coffee, condition: (t) => t.filter(tx => tx.category === 'Coffee').length >= 20 },
  { name: 'Foodie', description: 'Log 10 transactions in Dining category', icon: Utensils, condition: (t) => t.filter(tx => tx.category === 'Dining').length >= 10 },
  { name: 'Gourmet Explorer', description: 'Log 50 transactions in Dining category', icon: Utensils, condition: (t) => t.filter(tx => tx.category === 'Dining').length >= 50 },
  { name: 'Home Chef', description: 'Log 10 transactions in Groceries category', icon: ShoppingBag, condition: (t) => t.filter(tx => tx.category === 'Groceries').length >= 10 },
  { name: 'Pantry Master', description: 'Log 50 transactions in Groceries category', icon: ShoppingBag, condition: (t) => t.filter(tx => tx.category === 'Groceries').length >= 50 },

  // Spending Habits - Entertainment & Lifestyle
  { name: 'Gamer', description: 'Log 5 transactions in Gaming category', icon: Gamepad2, condition: (t) => t.filter(tx => tx.category === 'Gaming').length >= 5 },
  { name: 'Pro Gamer', description: 'Log 20 transactions in Gaming category', icon: Gamepad2, condition: (t) => t.filter(tx => tx.category === 'Gaming').length >= 20 },
  { name: 'Music Fan', description: 'Log 5 transactions in Music category', icon: Music, condition: (t) => t.filter(tx => tx.category === 'Music').length >= 5 },
  { name: 'Audiophile', description: 'Log 20 transactions in Music category', icon: Music, condition: (t) => t.filter(tx => tx.category === 'Music').length >= 20 },
  { name: 'Shopaholic', description: 'Log 10 transactions in Shopping category', icon: ShoppingBag, condition: (t) => t.filter(tx => tx.category === 'Shopping').length >= 10 },
  { name: 'Retail Therapy', description: 'Log 50 transactions in Shopping category', icon: ShoppingBag, condition: (t) => t.filter(tx => tx.category === 'Shopping').length >= 50 },
  { name: 'Tech Enthusiast', description: 'Log 5 transactions in Electronics category', icon: Smartphone, condition: (t) => t.filter(tx => tx.category === 'Electronics').length >= 5 },
  { name: 'Gadget Guru', description: 'Log 20 transactions in Electronics category', icon: Smartphone, condition: (t) => t.filter(tx => tx.category === 'Electronics').length >= 20 },

  // Spending Habits - Travel & Transport
  { name: 'Commuter', description: 'Log 10 transactions in Transport category', icon: Car, condition: (t) => t.filter(tx => tx.category === 'Transport').length >= 10 },
  { name: 'Road Warrior', description: 'Log 50 transactions in Transport category', icon: Car, condition: (t) => t.filter(tx => tx.category === 'Transport').length >= 50 },
  { name: 'Traveler', description: 'Log 3 transactions in Travel category', icon: Plane, condition: (t) => t.filter(tx => tx.category === 'Travel').length >= 3 },
  { name: 'Globetrotter', description: 'Log 10 transactions in Travel category', icon: Plane, condition: (t) => t.filter(tx => tx.category === 'Travel').length >= 10 },

  // Savings Milestones (Granular)
  { name: 'Nest Egg', description: 'Save $500', icon: PiggyBank, condition: (t) => {
    const income = t.filter(tx => tx.type === 'income').reduce((acc, tx) => acc + tx.amount, 0);
    const expense = t.filter(tx => tx.type === 'expense').reduce((acc, tx) => acc + tx.amount, 0);
    return (income - expense) >= 500;
  }},
  { name: 'Thousand Club', description: 'Save $1,000', icon: PiggyBank, condition: (t) => {
    const income = t.filter(tx => tx.type === 'income').reduce((acc, tx) => acc + tx.amount, 0);
    const expense = t.filter(tx => tx.type === 'expense').reduce((acc, tx) => acc + tx.amount, 0);
    return (income - expense) >= 1000;
  }},
  { name: 'Rainy Day Fund', description: 'Save $2,500', icon: Cloud, condition: (t) => {
    const income = t.filter(tx => tx.type === 'income').reduce((acc, tx) => acc + tx.amount, 0);
    const expense = t.filter(tx => tx.type === 'expense').reduce((acc, tx) => acc + tx.amount, 0);
    return (income - expense) >= 2500;
  }},
  { name: 'Safety Net', description: 'Save $5,000', icon: Shield, condition: (t) => {
    const income = t.filter(tx => tx.type === 'income').reduce((acc, tx) => acc + tx.amount, 0);
    const expense = t.filter(tx => tx.type === 'expense').reduce((acc, tx) => acc + tx.amount, 0);
    return (income - expense) >= 5000;
  }},

  // Tool Usage
  { name: 'Calculator Whiz', description: 'Use financial calculators 5 times', icon: Calculator, condition: (_, __, s) => (s?.calculators_used_count || 0) >= 5 },
  { name: 'Math Genius', description: 'Use financial calculators 20 times', icon: Calculator, condition: (_, __, s) => (s?.calculators_used_count || 0) >= 20 },
  { name: 'Tool Explorer', description: 'Use financial tools 10 times', icon: Wrench, condition: (_, __, s) => (s?.tools_used_count || 0) >= 10 },
  { name: 'Master Craftsman', description: 'Use financial tools 50 times', icon: Wrench, condition: (_, __, s) => (s?.tools_used_count || 0) >= 50 },
  { name: 'Insight Seeker', description: 'View AI insights 10 times', icon: Eye, condition: (_, __, s) => (s?.insights_viewed_count || 0) >= 10 },
  { name: 'Data Analyst', description: 'View AI insights 50 times', icon: BarChart3, condition: (_, __, s) => (s?.insights_viewed_count || 0) >= 50 },

  // Social & Duels
  { name: 'Social Butterfly', description: 'Add your first friend', icon: UserPlus, condition: (_, __, s) => (s?.friends_count || 0) >= 1 },
  { name: 'Networker', description: 'Add 5 friends', icon: Users, condition: (_, __, s) => (s?.friends_count || 0) >= 5 },
  { name: 'Community Leader', description: 'Add 20 friends', icon: Users, condition: (_, __, s) => (s?.friends_count || 0) >= 20 },
  { name: 'Duelist', description: 'Initiate your first duel', icon: Swords, condition: (_, __, s) => (s?.duel_initiations || 0) >= 1 },
  { name: 'Challenger', description: 'Initiate 10 duels', icon: Swords, condition: (_, __, s) => (s?.duel_initiations || 0) >= 10 },
  { name: 'Winner', description: 'Win your first duel', icon: Trophy, condition: (_, __, s) => (s?.duel_wins || 0) >= 1 },
  { name: 'Champion', description: 'Win 10 duels', icon: Trophy, condition: (_, __, s) => (s?.duel_wins || 0) >= 10 },
  { name: 'Unstoppable', description: 'Win 50 duels', icon: Trophy, condition: (_, __, s) => (s?.duel_wins || 0) >= 50 },
  { name: 'Duel Streak', description: 'Get a 3-win duel streak', icon: Flame, condition: (_, __, s) => (s?.duel_streak || 0) >= 3 },

  // Time-based
  { name: 'Early Bird', description: 'Log a transaction before 8 AM', icon: Sun, condition: (t) => t.some(tx => {
    const hour = new Date(tx.created_at || tx.date).getHours();
    return hour < 8;
  })},
  { name: 'Night Owl', description: 'Log a transaction after 10 PM', icon: Moon, condition: (t) => t.some(tx => {
    const hour = new Date(tx.created_at || tx.date).getHours();
    return hour >= 22;
  })},
  { name: 'Weekend Warrior', description: 'Log 5 transactions on a weekend', icon: CalendarDays, condition: (t) => {
    const weekendTxs = t.filter(tx => {
      const day = new Date(tx.date).getDay();
      return day === 0 || day === 6;
    });
    return weekendTxs.length >= 5;
  }},

  // Subscriptions
  { name: 'Subscriber', description: 'Add your first subscription', icon: CheckCircle, condition: (_, __, ___, sub) => sub.length >= 1 },
  { name: 'Subscription Manager', description: 'Add 5 subscriptions', icon: CheckCircle, condition: (_, __, ___, sub) => sub.length >= 5 },
  { name: 'Service Collector', description: 'Add 10 subscriptions', icon: CheckCircle, condition: (_, __, ___, sub) => sub.length >= 10 },

  // Miscellaneous
  { name: 'Streak Saver', description: 'Activate a Streak Saver', icon: ShieldCheck, condition: (_, __, s) => (s?.streak_saver_active || 0) === 1 },
  { name: 'XP Booster', description: 'Activate an XP Boost', icon: Zap, condition: (_, __, s) => !!s?.xp_boost_expires_at && new Date(s.xp_boost_expires_at) > new Date() },
  { name: 'Theme Master', description: 'Change your app theme', icon: Palette, condition: (_, __, s) => !!s?.current_theme && s.current_theme !== 'original' },
  { name: 'Avatar Collector', description: 'Change your avatar', icon: User, condition: (_, __, s) => !!s?.current_avatar && s.current_avatar !== '🦁' },
  { name: 'Millionaire Mindset', description: 'Reach a net worth of $1,000,000', icon: Gem, condition: (t) => {
    const income = t.filter(tx => tx.type === 'income').reduce((acc, tx) => acc + tx.amount, 0);
    const expense = t.filter(tx => tx.type === 'expense').reduce((acc, tx) => acc + tx.amount, 0);
    return (income - expense) >= 1000000;
  }},
  { name: 'Billionaire Dream', description: 'Reach a net worth of $1,000,000,000', icon: Rocket, condition: (t) => {
    const income = t.filter(tx => tx.type === 'income').reduce((acc, tx) => acc + tx.amount, 0);
    const expense = t.filter(tx => tx.type === 'expense').reduce((acc, tx) => acc + tx.amount, 0);
    return (income - expense) >= 1000000000;
  }},
  { name: 'Financial Freedom', description: 'Have no expenses for 7 days while having income', icon: Smile, condition: (t) => {
    const last7Days = subDays(new Date(), 7);
    const recentExpenses = t.filter(tx => tx.type === 'expense' && new Date(tx.date) >= last7Days);
    const recentIncome = t.filter(tx => tx.type === 'income' && new Date(tx.date) >= last7Days);
    return recentExpenses.length === 0 && recentIncome.length > 0;
  }},
  { name: 'Generous Heart', description: 'Log 5 transactions in Gifts category', icon: Heart, condition: (t) => t.filter(tx => tx.category === 'Gifts').length >= 5 },
  { name: 'Philanthropist', description: 'Log 5 transactions in Charity category', icon: Heart, condition: (t) => t.filter(tx => tx.category === 'Charity').length >= 5 },
  { name: 'Bookworm', description: 'Log 5 transactions in Books category', icon: Book, condition: (t) => t.filter(tx => tx.category === 'Books').length >= 5 },
  { name: 'Health Nut', description: 'Log 5 transactions in Health category', icon: Heart, condition: (t) => t.filter(tx => tx.category === 'Health').length >= 5 },
  { name: 'Fitness Buff', description: 'Log 5 transactions in Fitness category', icon: Zap, condition: (t) => t.filter(tx => tx.category === 'Fitness').length >= 5 },
  { name: 'Home Owner', description: 'Log 5 transactions in Rent/Mortgage category', icon: Home, condition: (t) => t.filter(tx => tx.category === 'Rent' || tx.category === 'Mortgage').length >= 5 },
  { name: 'Utility Manager', description: 'Log 5 transactions in Utilities category', icon: ZapOff, condition: (t) => t.filter(tx => tx.category === 'Utilities').length >= 5 },
  { name: 'Entertainment Guru', description: 'Log 20 transactions in Entertainment category', icon: Tv, condition: (t) => t.filter(tx => tx.category === 'Entertainment').length >= 20 },
  { name: 'Savvy Saver', description: 'Log 50 transactions in Savings category', icon: PiggyBank, condition: (t) => t.filter(tx => tx.category === 'Savings').length >= 50 },
  { name: 'Investment Pro', description: 'Log 10 transactions in Investments category', icon: TrendingUp, condition: (t) => t.filter(tx => tx.category === 'Investments').length >= 10 },
  { name: 'Diversified Portfolio', description: 'Log 50 transactions in Investments category', icon: TrendingUp, condition: (t) => t.filter(tx => tx.category === 'Investments').length >= 50 },
  { name: 'Debt Crusher', description: 'Log 10 transactions in Debt category', icon: Scale, condition: (t) => t.filter(tx => tx.category === 'Debt').length >= 10 },
  { name: 'Debt Free', description: 'Log 50 transactions in Debt category', icon: Scale, condition: (t) => t.filter(tx => tx.category === 'Debt').length >= 50 },
  { name: 'Tax Payer', description: 'Log 5 transactions in Taxes category', icon: FileText, condition: (t) => t.filter(tx => tx.category === 'Taxes').length >= 5 },
  { name: 'Insurance Protected', description: 'Log 5 transactions in Insurance category', icon: Shield, condition: (t) => t.filter(tx => tx.category === 'Insurance').length >= 5 },
  { name: 'Education Focused', description: 'Log 5 transactions in Education category', icon: Book, condition: (t) => t.filter(tx => tx.category === 'Education').length >= 5 },
  { name: 'Pet Lover', description: 'Log 5 transactions in Pets category', icon: Heart, condition: (t) => t.filter(tx => tx.category === 'Pets').length >= 5 },
  { name: 'Beauty Enthusiast', description: 'Log 5 transactions in Beauty category', icon: Sparkles, condition: (t) => t.filter(tx => tx.category === 'Beauty').length >= 5 },
  { name: 'Fashionista', description: 'Log 5 transactions in Clothing category', icon: ShoppingBag, condition: (t) => t.filter(tx => tx.category === 'Clothing').length >= 5 },
  { name: 'Gift Giver', description: 'Log 10 transactions in Gifts category', icon: Gift, condition: (t) => t.filter(tx => tx.category === 'Gifts').length >= 10 },
  { name: 'Holiday Planner', description: 'Log 10 transactions in Travel category', icon: Plane, condition: (t) => t.filter(tx => tx.category === 'Travel').length >= 10 },
  { name: 'Auto Expert', description: 'Log 10 transactions in Car category', icon: Car, condition: (t) => t.filter(tx => tx.category === 'Car').length >= 10 },
  { name: 'Maintenance Pro', description: 'Log 10 transactions in Maintenance category', icon: Wrench, condition: (t) => t.filter(tx => tx.category === 'Maintenance').length >= 10 },
  { name: 'Subscription King', description: 'Log 20 transactions in Subscriptions category', icon: CheckCircle, condition: (t) => t.filter(tx => tx.category === 'Subscriptions').length >= 20 },
  { name: 'Misc Master', description: 'Log 50 transactions in Other category', icon: InfinityIcon, condition: (t) => t.filter(tx => tx.category === 'Other').length >= 50 },
];

export function useAchievements(transactions: Transaction[], goals: Goal[], userStats: UserStats | null, subscriptions: any[], onRefresh: () => void) {
  const [isChecking, setIsChecking] = useState(false);
  const currency = userStats?.currency || '$';

  const getBadgesWithCurrency = useCallback(() => {
    return ALL_BADGES.map(badge => {
      // Only replace $ if it's actually in the name/description
      const hasCurrencyPlaceholder = badge.name.includes('$') || badge.description.includes('$');
      
      return {
        ...badge,
        name: hasCurrencyPlaceholder ? badge.name.replace('$', currency) : badge.name,
        description: hasCurrencyPlaceholder ? badge.description.replace('$', currency) : badge.description,
        // Store the original name to check against ALL_BADGES if needed
        originalName: badge.name
      };
    });
  }, [currency]);

  const checkBadges = useCallback(async () => {
    if (isChecking || !userStats) return;
    setIsChecking(true);
    try {
      const unlocked = await api.badges.list();
      const newUnlocks = [];
      const badgesWithCurrency = getBadgesWithCurrency();
      
      for (let i = 0; i < ALL_BADGES.length; i++) {
        const badgeDef = ALL_BADGES[i];
        const badgeWithCurrency = badgesWithCurrency[i];

        // Check if this specific currency-version of the badge is already unlocked
        if (!unlocked.some(b => b.name === badgeWithCurrency.name)) {
          if (badgeDef.condition(transactions, goals, userStats, subscriptions)) {
            newUnlocks.push(badgeWithCurrency);
          }
        }
      }

      if (newUnlocks.length > 0) {
        for (const badge of newUnlocks) {
          try {
            await api.badges.unlock({
              name: badge.name,
              description: badge.description,
              icon: badge.name.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '')
            });
            toast.success(`New Badge Unlocked: ${badge.name}!`, {
              description: badge.description,
              icon: <badge.icon className="text-gold animate-bounce" size={24} />,
              duration: 6000,
              className: "glass-premium border-gold/50 text-main-text shadow-[0_0_30px_rgba(212,175,55,0.3)]",
            });
          } catch (err: any) {
            if (!err.message?.includes('Lock broken')) {
              console.error(`Failed to unlock badge ${badge.name}:`, err);
            }
          }
        }
        onRefresh();
      }
    } catch (err: any) {
      if (!err.message?.includes('Lock broken')) {
        console.error('Error checking badges:', err);
      }
    } finally {
      setIsChecking(false);
    }
  }, [transactions, goals, userStats, onRefresh, isChecking, getBadgesWithCurrency]);

  useEffect(() => {
    const timer = setTimeout(() => {
      checkBadges();
    }, 500); // Reduced delay for faster background processing
    return () => clearTimeout(timer);
  }, [transactions.length, goals.length, userStats?.xp, userStats?.is_premium, subscriptions.length]);

  return { checkBadges };
}

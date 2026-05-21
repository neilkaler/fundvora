import { useState, useEffect, useCallback, useRef } from 'react';
import { format, subDays, startOfDay, isSaturday, isSunday, differenceInDays } from 'date-fns';
import { toast } from 'sonner';
import { api } from '../services/api';
import { Badge, UserStats, Transaction, Goal, User } from '../types';
import { 
  Star, Zap, Target, Flame, Award, TrendingUp, ShieldCheck, PiggyBank, 
  CreditCard, Wallet, Briefcase, Gem, Rocket, Compass, Anchor, Coffee, 
  Cloud, Wind, ZapOff, Heart, Smile, Gift, Utensils, ShoppingBag, 
  Gamepad2, Music, Plane, Car, Home, Book, Smartphone, Tv, 
  Infinity as InfinityIcon, Zap as FastZap, Clock, CalendarDays, Moon, Sun, 
  Swords, Wrench, Calculator, BarChart3, UserPlus, Send, CheckCircle, Shield,
  Trophy, Crown, Scale, Search, Eye, Users, Palette, User as UserIcon, FileText, Sparkles
} from 'lucide-react';

export const BADGE_GROUPS: { name: string; badges: any[] }[] = [
  {
    name: 'Activity',
    badges: [
      { name: 'First Step', description: 'Log your first transaction', icon: Star, condition: (t: Transaction[]) => t.length >= 1 },
      { name: 'Getting Started', description: 'Log 5 transactions', icon: Star, condition: (t: Transaction[]) => t.length >= 5 },
      { name: 'Double Digits', description: 'Log 10 transactions', icon: Star, condition: (t: Transaction[]) => t.length >= 10 },
      { name: 'Frequent Logger', description: 'Log 50 transactions', icon: Star, condition: (t: Transaction[]) => t.length >= 50 },
      { name: 'Century Club', description: 'Log 100 transactions', icon: Star, condition: (t: Transaction[]) => t.length >= 100 },
      { name: 'Money Manager', description: 'Log 250 transactions', icon: Star, condition: (t: Transaction[]) => t.length >= 250 },
      { name: 'Finance Veteran', description: 'Log 500 transactions', icon: Star, condition: (t: Transaction[]) => t.length >= 500 },
    ]
  },
  {
    name: 'Speed & Consistency',
    badges: [
      { 
        name: 'Speed Logger', 
        description: 'Log 3 transactions in one day', 
        icon: FastZap, 
        condition: (t: Transaction[]) => {
          const today = new Date().toDateString();
          return t.filter(tx => new Date(tx.date).toDateString() === today).length >= 3;
        }
      },
      { 
        name: 'Transaction Pro', 
        description: 'Log 10 transactions in one day', 
        icon: FastZap, 
        condition: (t: Transaction[]) => {
          const today = new Date().toDateString();
          return t.filter(tx => new Date(tx.date).toDateString() === today).length >= 10;
        }
      },
      { name: 'Daily Tracker', description: 'Log transactions 7 days in a row', icon: Flame, condition: (t: Transaction[]) => {
        const dates = new Set(t.map(tx => new Date(tx.date).toDateString()));
        for (let i = 0; i < 7; i++) {
          const d = subDays(new Date(), i).toDateString();
          if (!dates.has(d)) return false;
        }
        return true;
      }},
    ]
  },
  {
    name: 'Income Milestones',
    badges: [
      { name: 'First Paycheck', description: 'Log your first income', icon: Wallet, condition: (t: Transaction[]) => t.some(tx => tx.type === 'income') },
      { name: 'Allowance Earner', description: 'Log allowance income', icon: Wallet, condition: (t: Transaction[]) => t.some(tx => tx.type === 'income' && tx.category === 'Allowance') },
      { name: 'Side Hustler', description: 'Log side hustle income', icon: Wallet, condition: (t: Transaction[]) => t.some(tx => tx.type === 'income' && tx.category === 'Side Hustle') },
      { name: 'Gift Receiver', description: 'Log gift income', icon: Wallet, condition: (t: Transaction[]) => t.some(tx => tx.type === 'income' && tx.category === 'Gift') },
      { name: 'Working Pro', description: 'Log job income', icon: Wallet, condition: (t: Transaction[]) => t.some(tx => tx.type === 'income' && tx.category === 'Job') },
      { 
        name: 'Income Explorer', 
        description: 'Use 3 income categories', 
        icon: Compass, 
        condition: (t: Transaction[]) => {
          const categories = new Set(t.filter(tx => tx.type === 'income').map(tx => tx.category));
          return categories.size >= 3;
        }
      },
      { name: 'Income Boost', description: 'Log income over $500', icon: TrendingUp, condition: (t: Transaction[]) => t.some(tx => tx.type === 'income' && tx.amount >= 500) },
      { name: 'Big Payday', description: 'Log income over $2000', icon: TrendingUp, condition: (t: Transaction[]) => t.some(tx => tx.type === 'income' && tx.amount >= 2000) },
      { name: 'To The Moon', description: 'Log income over $5000', icon: Rocket, condition: (t: Transaction[]) => t.some(tx => tx.type === 'income' && tx.amount >= 5000) },
    ]
  },
  {
    name: 'Expense Milestones',
    badges: [
      { name: 'First Expense', description: 'Log your first expense', icon: CreditCard, condition: (t: Transaction[]) => t.some(tx => tx.type === 'expense') },
      { name: 'Expense Tracker', description: 'Log 10 expenses', icon: CreditCard, condition: (t: Transaction[]) => t.filter(tx => tx.type === 'expense').length >= 10 },
      { name: 'Expense Expert', description: 'Log 100 expenses', icon: CreditCard, condition: (t: Transaction[]) => t.filter(tx => tx.type === 'expense').length >= 100 },
      { name: 'Foodie', description: 'Log 10 transactions in Food category', icon: Utensils, condition: (t: Transaction[]) => t.filter(tx => tx.category === 'Food').length >= 10 },
      { name: 'Entertainment Guru', description: 'Log 10 transactions in Entertainment category', icon: Tv, condition: (t: Transaction[]) => t.filter(tx => tx.category === 'Entertainment').length >= 10 },
      { name: 'Commuter', description: 'Log 10 transactions in Transport category', icon: Car, condition: (t: Transaction[]) => t.filter(tx => tx.category === 'Transport').length >= 10 },
      { name: 'Shopping Fan', description: 'Log 10 transactions in Shopping category', icon: ShoppingBag, condition: (t: Transaction[]) => t.filter(tx => tx.category === 'Shopping').length >= 10 },
      { name: 'Education Focused', description: 'Log 10 transactions in Education category', icon: Book, condition: (t: Transaction[]) => t.filter(tx => tx.category === 'Education').length >= 10 },
    ]
  },
  {
    name: 'Savings & Goals',
    badges: [
      { 
        name: 'Budget Master', 
        description: 'Maintain a positive balance', 
        icon: ShieldCheck, 
        condition: (t: Transaction[]) => {
          const income = t.filter(tx => tx.type === 'income').reduce((acc, tx) => acc + tx.amount, 0);
          const expense = t.filter(tx => tx.type === 'expense').reduce((acc, tx) => acc + tx.amount, 0);
          return (income - expense) > 0;
        }
      },
      { name: 'Saving Starter', description: 'Save your first $100', icon: PiggyBank, condition: (t: Transaction[]) => {
        const income = t.filter(tx => tx.type === 'income').reduce((acc, tx) => acc + tx.amount, 0);
        const expense = t.filter(tx => tx.type === 'expense').reduce((acc, tx) => acc + tx.amount, 0);
        return (income - expense) >= 100;
      }},
      { name: 'Nest Egg', description: 'Save $500', icon: PiggyBank, condition: (t: Transaction[]) => {
        const income = t.filter(tx => tx.type === 'income').reduce((acc, tx) => acc + tx.amount, 0);
        const expense = t.filter(tx => tx.type === 'expense').reduce((acc, tx) => acc + tx.amount, 0);
        return (income - expense) >= 500;
      }},
      { name: 'Thousand Club', description: 'Save $1,000', icon: PiggyBank, condition: (t: Transaction[]) => {
        const income = t.filter(tx => tx.type === 'income').reduce((acc, tx) => acc + tx.amount, 0);
        const expense = t.filter(tx => tx.type === 'expense').reduce((acc, tx) => acc + tx.amount, 0);
        return (income - expense) >= 1000;
      }},
      { name: 'Goal Getter', description: 'Create your first financial goal', icon: Target, condition: (_: any, g: Goal[]) => g.length >= 1 },
      { name: 'Goal Crusher', description: 'Complete your first financial goal', icon: Target, condition: (_: any, g: Goal[]) => g.some(goal => goal.current_amount >= goal.target_amount) },
    ]
  },
  {
    name: 'Wealth & Status',
    badges: [
      { name: 'Wealth Builder', description: 'Reach a net worth of $10,000', icon: Briefcase, condition: (t: Transaction[]) => {
        const income = t.filter(tx => tx.type === 'income').reduce((acc, tx) => acc + tx.amount, 0);
        const expense = t.filter(tx => tx.type === 'expense').reduce((acc, tx) => acc + tx.amount, 0);
        return (income - expense) >= 10000;
      }},
      { name: 'Wealth Architect', description: 'Upgrade to Premium', icon: Crown, condition: (_: any, __: any, s: UserStats | null) => s?.is_premium === 1 },
    ]
  },
  {
    name: 'XP & Leveling',
    badges: [
      { name: 'Level Up', description: 'Reach 100 XP', icon: Zap, condition: (_: any, __: any, s: UserStats | null) => (s?.xp || 0) >= 100 },
      { name: 'Rising Star', description: 'Reach 500 XP', icon: Zap, condition: (_: any, __: any, s: UserStats | null) => (s?.xp || 0) >= 500 },
      { name: 'Power User', description: 'Reach 1000 XP', icon: Zap, condition: (_: any, __: any, s: UserStats | null) => (s?.xp || 0) >= 1000 },
      { name: 'Elite Member', description: 'Reach 5000 XP', icon: Zap, condition: (_: any, __: any, s: UserStats | null) => (s?.xp || 0) >= 5000 },
      { name: 'Grandmaster', description: 'Reach 10000 XP', icon: Zap, condition: (_: any, __: any, s: UserStats | null) => (s?.xp || 0) >= 10000 },
      { name: 'Legendary', description: 'Reach 25000 XP', icon: Trophy, condition: (_: any, __: any, s: UserStats | null) => (s?.xp || 0) >= 25000 },
    ]
  },
  {
    name: 'Social & Duels',
    badges: [
      { name: 'Social Butterfly', description: 'Add your first friend', icon: UserPlus, condition: (_: any, __: any, s: UserStats | null) => (s?.friends_count || 0) >= 1 },
      { name: 'Networker', description: 'Add 5 friends', icon: Users, condition: (_: any, __: any, s: UserStats | null) => (s?.friends_count || 0) >= 5 },
      { name: 'Duelist', description: 'Initiate your first duel', icon: Swords, condition: (_: any, __: any, s: UserStats | null) => (s?.duel_initiations || 0) >= 1 },
      { name: 'Winner', description: 'Win your first duel', icon: Trophy, condition: (_: any, __: any, s: UserStats | null) => (s?.duel_wins || 0) >= 1 },
      { name: 'Champion', description: 'Win 10 duels', icon: Trophy, condition: (_: any, __: any, s: UserStats | null) => (s?.duel_wins || 0) >= 10 },
    ]
  }
];

export const ALL_BADGES: { name: string; description: string; icon: any; condition: (t: Transaction[], g: Goal[], s: UserStats | null, sub: any[]) => boolean }[] = BADGE_GROUPS.flatMap(group => group.badges.map(badge => ({
  ...badge,
  condition: (t: Transaction[], g: Goal[], s: UserStats | null, sub: any[]) => badge.condition(t, g, s, sub)
})));

export function useAchievements(user: User | null, transactions: Transaction[], goals: Goal[], userStats: UserStats | null, subscriptions: any[], onRefresh: () => void) {
  const [isCheckingState, setIsCheckingState] = useState(false);
  const isCheckingRef = useRef(false);
  const lastCheckTimeRef = useRef(0);
  const recentlyUnlocked = useRef<Set<string>>(new Set());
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
    // Strictly guard against missing user, stats, or storage tokens
    const hasToken = !!localStorage.getItem('fundvora_token') || !!localStorage.getItem('fundvora-supabase-auth');
    if (isCheckingRef.current || !user || !userStats || !hasToken) return;
    
    // Throttle checks to once every 10 seconds to prevent loops
    const now = Date.now();
    if (now - lastCheckTimeRef.current < 10000) return;
    lastCheckTimeRef.current = now;

    isCheckingRef.current = true;
    setIsCheckingState(true);
    
    try {
      const unlocked = await api.badges.list();
      
      // If unauthorized, return early
      if (!unlocked) {
        return;
      }

      const newUnlocks = [];
      const badgesWithCurrency = getBadgesWithCurrency();
      
      for (let i = 0; i < ALL_BADGES.length; i++) {
        const badgeDef = ALL_BADGES[i];
        const badgeWithCurrency = badgesWithCurrency[i];

        // Check if this specific currency-version of the badge is already unlocked
        if (!unlocked.some((b: any) => b.name === badgeWithCurrency.name) && !recentlyUnlocked.current.has(badgeWithCurrency.name)) {
          if (badgeDef.condition(transactions, goals, userStats, subscriptions)) {
            newUnlocks.push(badgeWithCurrency);
          }
        }
      }

      if (newUnlocks.length > 0) {
        let actualUnlocks = 0;
        for (const badge of newUnlocks) {
          try {
            recentlyUnlocked.current.add(badge.name);
            const result = await api.badges.unlock({
              name: badge.name,
              description: badge.description,
              icon: badge.name.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '')
            });
            
            if (result) {
              actualUnlocks++;
              toast.success(`New Badge Unlocked: ${badge.name}!`, {
                description: `${badge.description} • +100 XP Earned!`,
                icon: <badge.icon className="text-gold animate-bounce" size={24} />,
                duration: 6000,
                className: "glass-premium border-gold/50 text-main-text shadow-[0_0_30px_rgba(212,175,55,0.3)]",
              });
            }
          } catch (err: any) {
            const msg = err.message?.toLowerCase() || '';
            if (!msg.includes('lock broken') && !msg.includes('authenticated') && !msg.includes('sign in')) {
              console.error(`Failed to unlock badge ${badge.name}:`, err);
            }
          }
        }
        if (actualUnlocks > 0) {
          onRefresh();
        }
      }
    } catch (err: any) {
      const msg = err.message?.toLowerCase() || '';
      if (!msg.includes('lock broken') && !msg.includes('authenticated') && !msg.includes('sign in')) {
        console.error('Error checking badges:', err);
      }
    } finally {
      isCheckingRef.current = false;
      setIsCheckingState(false);
    }
  }, [user, transactions, goals, userStats, onRefresh, getBadgesWithCurrency, subscriptions]);

  useEffect(() => {
    if (!user || userStats === null) return;
    
    // De-bounce badge checking to avoid spam
    const timer = setTimeout(() => {
      checkBadges();
    }, 1500); 
    
    return () => clearTimeout(timer);
    // Remove checkBadges from dependency if we want it to be truly stable, 
    // but useCallback handles it better if we fix isChecking dependency.
  }, [user?.id, transactions.length, goals.length, userStats?.xp, userStats?.is_premium, subscriptions.length, checkBadges]);

  return { checkBadges };
}

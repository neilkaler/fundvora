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
  Trophy, Crown, Scale, Search, Eye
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
  { name: 'Daily Tracker', description: 'Log transactions 7 days in a row', icon: Flame, condition: (_, __, s) => (s?.streak_days || 0) >= 7 },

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
];

export function useAchievements(transactions: Transaction[], goals: Goal[], userStats: UserStats | null, subscriptions: any[], onRefresh: () => void) {
  const [isChecking, setIsChecking] = useState(false);

  const checkBadges = useCallback(async () => {
    if (isChecking || !userStats) return;
    setIsChecking(true);
    try {
      const unlocked = await api.badges.list();
      const newUnlocks = [];
      
      for (const badgeDef of ALL_BADGES) {
        if (!unlocked.some(b => b.name === badgeDef.name)) {
          if (badgeDef.condition(transactions, goals, userStats, subscriptions)) {
            newUnlocks.push(badgeDef);
          }
        }
      }

      if (newUnlocks.length > 0) {
        for (const badge of newUnlocks) {
          try {
            await api.badges.unlock({
              name: badge.name,
              description: badge.description,
              icon: badge.name.toLowerCase().replace(/\s+/g, '_')
            });
            toast.success(`New Badge Unlocked: ${badge.name}!`, {
              description: badge.description,
              icon: <badge.icon className="text-gold" size={20} />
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
  }, [transactions, goals, userStats, onRefresh, isChecking]);

  useEffect(() => {
    const timer = setTimeout(() => {
      checkBadges();
    }, 2000); // Debounce check
    return () => clearTimeout(timer);
  }, [transactions.length, goals.length, userStats?.xp, userStats?.is_premium]);

  return { checkBadges };
}

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Crown,
  Trophy, 
  Star, 
  Zap, 
  Target, 
  Flame, 
  Award,
  CheckCircle2,
  Lock,
  TrendingUp,
  ShieldCheck,
  PiggyBank,
  Wallet,
  CreditCard,
  Briefcase,
  Gem,
  Rocket,
  Compass,
  Anchor,
  Coffee,
  Sun,
  Moon,
  Cloud,
  Wind,
  ZapOff,
  Heart,
  Smile,
  Gift,
  Utensils,
  ShoppingBag,
  Gamepad2,
  Music,
  Plane,
  Car,
  Home,
  Book,
  Smartphone,
  Tv,
  Infinity as InfinityIcon,
  Zap as FastZap,
  Clock,
  CalendarDays,
  Swords,
  Wrench,
  Calculator,
  BarChart3,
  UserPlus,
  Send,
  CheckCircle,
  Shield
} from 'lucide-react';
import { Badge, UserStats, Transaction, Goal } from '../types';
import { api } from '../services/api';
import { format, isSaturday, isSunday, subDays, startOfDay } from 'date-fns';

interface GamificationPageProps {
  transactions: Transaction[];
  goals: Goal[];
  userStats: UserStats | null;
}

const ALL_BADGES = [
  { name: 'First Step', description: 'Log your first transaction', icon: Star, condition: (t: Transaction[]) => t.length >= 1 },
  { name: 'Saver Pro', description: 'Save $1,000 total', icon: Zap, condition: (t: Transaction[]) => {
    const income = t.filter(x => x.type === 'income').reduce((acc, x) => acc + x.amount, 0);
    const expense = t.filter(x => x.type === 'expense').reduce((acc, x) => acc + x.amount, 0);
    return (income - expense) >= 1000;
  }},
  { name: 'Goal Crusher', description: 'Complete your first goal', icon: Target, condition: (_: any, g: Goal[]) => g.some(x => x.current_amount >= x.target_amount) },
  { name: 'Consistent King', description: '3 months of consistent saving', icon: Flame, condition: (t: Transaction[]) => {
    const months = new Set(t.map(x => format(new Date(x.date), 'yyyy-MM')));
    return months.size >= 3;
  }},
  { name: 'Budget Master', description: 'Keep expenses below 50% of income for a month', icon: Award, condition: (t: Transaction[]) => {
    const income = t.filter(x => x.type === 'income').reduce((acc, x) => acc + x.amount, 0);
    const expense = t.filter(x => x.type === 'expense').reduce((acc, x) => acc + x.amount, 0);
    return income > 0 && expense <= (income * 0.5);
  }},
  { name: 'Double Digits', description: 'Log 10 transactions', icon: TrendingUp, condition: (t: Transaction[]) => t.length >= 10 },
  { name: 'Safety First', description: 'Create an emergency fund goal', icon: ShieldCheck, condition: (_: any, g: Goal[]) => g.some(x => x.name.toLowerCase().includes('emergency')) },
  { name: 'Penny Pincher', description: 'Log an expense under $5', icon: PiggyBank, condition: (t: Transaction[]) => t.some(x => x.type === 'expense' && x.amount < 5) },
  { name: 'Big Spender', description: 'Log an expense over $500', icon: CreditCard, condition: (t: Transaction[]) => t.some(x => x.type === 'expense' && x.amount > 500) },
  { name: 'Income Boost', description: 'Log your first income', icon: Wallet, condition: (t: Transaction[]) => t.some(x => x.type === 'income') },
  { name: 'Professional', description: 'Log 5 business-related expenses', icon: Briefcase, condition: (t: Transaction[]) => t.filter(x => x.category.toLowerCase().includes('business') || x.category.toLowerCase().includes('work')).length >= 5 },
  { name: 'Diamond Hands', description: 'Reach a balance of $10,000', icon: Gem, condition: (t: Transaction[]) => {
    const income = t.filter(x => x.type === 'income').reduce((acc, x) => acc + x.amount, 0);
    const expense = t.filter(x => x.type === 'expense').reduce((acc, x) => acc + x.amount, 0);
    return (income - expense) >= 10000;
  }},
  { name: 'To The Moon', description: 'Log an income over $5,000', icon: Rocket, condition: (t: Transaction[]) => t.some(x => x.type === 'income' && x.amount > 5000) },
  { name: 'Explorer', description: 'Use 5 different categories', icon: Compass, condition: (t: Transaction[]) => new Set(t.map(x => x.category)).size >= 5 },
  { name: 'Steady Ship', description: 'No expenses for 3 days in a row', icon: Anchor, condition: (t: Transaction[]) => {
    if (t.length < 2) return false;
    // Simplified check
    return false; // Placeholder for complex logic
  }},
  { name: 'Caffeine Addict', description: 'Log 3 coffee expenses', icon: Coffee, condition: (t: Transaction[]) => t.filter(x => x.note.toLowerCase().includes('coffee') || x.category.toLowerCase().includes('coffee')).length >= 3 },
  { name: 'Rainy Day', description: 'Log an expense on a rainy day', icon: Cloud, condition: () => false }, // Fun placeholder
  { name: 'Windfall', description: 'Log an unexpected income', icon: Wind, condition: (t: Transaction[]) => t.some(x => x.type === 'income' && x.note.toLowerCase().includes('unexpected')) },
  { name: 'Frugal Hero', description: 'Spend $0 on a weekend', icon: ZapOff, condition: () => false },
  { name: 'Philanthropist', description: 'Log a donation', icon: Heart, condition: (t: Transaction[]) => t.some(x => x.category.toLowerCase().includes('charity') || x.category.toLowerCase().includes('donation')) },
  { name: 'Happy Saver', description: 'Reach 50% of a goal', icon: Smile, condition: (_: any, g: Goal[]) => g.some(x => x.current_amount >= (x.target_amount * 0.5)) },
  { name: 'Gift Giver', description: 'Log a gift expense', icon: Gift, condition: (t: Transaction[]) => t.some(x => x.category.toLowerCase().includes('gift')) },
  { name: 'Foodie', description: 'Log 10 food-related expenses', icon: Utensils, condition: (t: Transaction[]) => t.filter(x => x.category.toLowerCase().includes('food') || x.category.toLowerCase().includes('dining')).length >= 10 },
  { name: 'Shopaholic', description: 'Log 5 shopping expenses in a week', icon: ShoppingBag, condition: (t: Transaction[]) => {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    return t.filter(x => x.type === 'expense' && (x.category.toLowerCase().includes('shop') || x.category.toLowerCase().includes('retail')) && new Date(x.date) > oneWeekAgo).length >= 5;
  }},
  { name: 'Gamer', description: 'Log a gaming-related expense', icon: Gamepad2, condition: (t: Transaction[]) => t.some(x => x.category.toLowerCase().includes('game') || x.note.toLowerCase().includes('steam') || x.note.toLowerCase().includes('xbox')) },
  { name: 'Melomaniac', description: 'Log a music subscription or purchase', icon: Music, condition: (t: Transaction[]) => t.some(x => x.category.toLowerCase().includes('music') || x.note.toLowerCase().includes('spotify') || x.note.toLowerCase().includes('apple music')) },
  { name: 'Jetsetter', description: 'Log a travel-related expense', icon: Plane, condition: (t: Transaction[]) => t.some(x => x.category.toLowerCase().includes('travel') || x.category.toLowerCase().includes('flight')) },
  { name: 'Road Tripper', description: 'Log a transport or fuel expense', icon: Car, condition: (t: Transaction[]) => t.some(x => x.category.toLowerCase().includes('transport') || x.category.toLowerCase().includes('fuel') || x.category.toLowerCase().includes('uber')) },
  { name: 'Homebody', description: 'Log a household expense', icon: Home, condition: (t: Transaction[]) => t.some(x => x.category.toLowerCase().includes('home') || x.category.toLowerCase().includes('rent') || x.category.toLowerCase().includes('utility')) },
  { name: 'Scholar', description: 'Log an education-related expense', icon: Book, condition: (t: Transaction[]) => t.some(x => x.category.toLowerCase().includes('education') || x.category.toLowerCase().includes('book') || x.category.toLowerCase().includes('course')) },
  { name: 'Techie', description: 'Log a gadget or software purchase', icon: Smartphone, condition: (t: Transaction[]) => t.some(x => x.category.toLowerCase().includes('tech') || x.category.toLowerCase().includes('software') || x.category.toLowerCase().includes('app')) },
  { name: 'Binge Watcher', description: 'Log a streaming service expense', icon: Tv, condition: (t: Transaction[]) => t.some(x => x.note.toLowerCase().includes('netflix') || x.note.toLowerCase().includes('hulu') || x.note.toLowerCase().includes('disney+')) },
  { name: 'Infinite Wealth', description: 'Reach a balance of $100,000', icon: InfinityIcon, condition: (t: Transaction[]) => {
    const income = t.filter(x => x.type === 'income').reduce((acc, x) => acc + x.amount, 0);
    const expense = t.filter(x => x.type === 'expense').reduce((acc, x) => acc + x.amount, 0);
    return (income - expense) >= 100000;
  }},
  { name: 'Speed Logger', description: 'Log 3 transactions in one day', icon: FastZap, condition: (t: Transaction[]) => {
    const dates = t.map(x => format(new Date(x.date), 'yyyy-MM-dd'));
    const counts: any = {};
    dates.forEach(d => counts[d] = (counts[d] || 0) + 1);
    return Object.values(counts).some((c: any) => c >= 3);
  }},
  { name: 'Early Adopter', description: 'Be a member for 24 hours', icon: Clock, condition: (_: any, __: any, s: UserStats | null) => {
    if (!s?.created_at) return false;
    const created = new Date(s.created_at);
    const now = new Date();
    return (now.getTime() - created.getTime()) >= (24 * 60 * 60 * 1000);
  }},
  { name: 'Weekend Warrior', description: 'Log a transaction on a Saturday or Sunday', icon: CalendarDays, condition: (t: Transaction[]) => t.some(x => {
    const day = new Date(x.date).getDay();
    return day === 0 || day === 6;
  })},
  { name: 'Night Owl', description: 'Log a transaction after 10 PM', icon: Moon, condition: (t: Transaction[]) => t.some(x => {
    const date = new Date(x.created_at);
    return date.getHours() >= 22;
  })},
  { name: 'Early Bird', description: 'Log a transaction before 8 AM', icon: Sun, condition: (t: Transaction[]) => t.some(x => {
    const date = new Date(x.created_at);
    return date.getHours() < 8;
  })},
  { name: 'Subscription King', description: 'Log 5 different subscription services', icon: Tv, condition: (t: Transaction[]) => {
    const subs = ['netflix', 'spotify', 'hulu', 'disney', 'amazon', 'apple', 'youtube', 'hbo', 'paramount'];
    return t.filter(x => subs.some(s => x.note.toLowerCase().includes(s))).length >= 5;
  }},
  { name: 'Investor', description: 'Log an investment-related transaction', icon: TrendingUp, condition: (t: Transaction[]) => t.some(x => x.category.toLowerCase().includes('invest') || x.category.toLowerCase().includes('stock') || x.category.toLowerCase().includes('crypto')) },
  { name: 'Debt Destroyer', description: 'Log a debt repayment', icon: ShieldCheck, condition: (t: Transaction[]) => t.some(x => x.category.toLowerCase().includes('debt') || x.category.toLowerCase().includes('loan') || x.category.toLowerCase().includes('credit card')) },
  { name: 'Century Club', description: 'Log 100 transactions', icon: Trophy, condition: (t: Transaction[]) => t.length >= 100 },
  { name: 'Halfway There', description: 'Save $5,000 total', icon: TrendingUp, condition: (t: Transaction[]) => {
    const income = t.filter(x => x.type === 'income').reduce((acc, x) => acc + x.amount, 0);
    const expense = t.filter(x => x.type === 'expense').reduce((acc, x) => acc + x.amount, 0);
    return (income - expense) >= 5000;
  }},
  { name: 'Goal Master', description: 'Complete 5 goals', icon: Target, condition: (_: any, g: Goal[]) => g.filter(x => x.current_amount >= x.target_amount).length >= 5 },
  { name: 'Wealth Architect', description: 'Unlock the exclusive Wealth Architect status', icon: Crown, condition: (_: any, __: any, s: UserStats | null) => s?.is_premium === 1 },
  { name: 'Goal Setter', description: 'Have at least 3 active financial goals', icon: Target, condition: (_: any, g: Goal[]) => g.length >= 3 },
  { name: 'Frequent Logger', description: 'Log 50 transactions to show your dedication', icon: Zap, condition: (t: Transaction[]) => t.length >= 50 },
  { name: 'Half-Year Veteran', description: 'Maintain your financial tracking for 6 months', icon: Award, condition: (t: Transaction[]) => new Set(t.map(x => format(new Date(x.date), 'yyyy-MM'))).size >= 6 },
  { name: 'Financial Freedom', description: 'Reach a total balance of $50,000', icon: Rocket, condition: (t: Transaction[]) => {
    const income = t.filter(x => x.type === 'income').reduce((acc, x) => acc + x.amount, 0);
    const expense = t.filter(x => x.type === 'expense').reduce((acc, x) => acc + x.amount, 0);
    return (income - expense) >= 50000;
  }},
  { name: 'First Duel', description: 'Complete your first financial duel', icon: Swords, condition: (_: any, __: any, s: UserStats | null) => (s?.duel_wins || 0) + (s?.duel_losses || 0) >= 1 },
  { name: 'Duel Winner', description: 'Win your first financial duel', icon: Trophy, condition: (_: any, __: any, s: UserStats | null) => (s?.duel_wins || 0) >= 1 },
  { name: 'Duel Streak', description: 'Win 3 duels in a row', icon: Flame, condition: (_: any, __: any, s: UserStats | null) => (s?.duel_streak || 0) >= 3 },
  { name: 'Duel Champion', description: 'Win 10 financial duels', icon: Crown, condition: (_: any, __: any, s: UserStats | null) => (s?.duel_wins || 0) >= 10 },
  { name: 'Tool Explorer', description: 'Use 3 different financial tools', icon: Wrench, condition: (_: any, __: any, s: UserStats | null) => (s?.tools_used_count || 0) >= 3 },
  { name: 'Calculator Wizard', description: 'Use all available calculators', icon: Calculator, condition: (_: any, __: any, s: UserStats | null) => (s?.calculators_used_count || 0) >= 5 },
  { name: 'Insight Reader', description: 'View your financial analytics page', icon: BarChart3, condition: (_: any, __: any, s: UserStats | null) => (s?.insights_viewed_count || 0) >= 1 },
  { name: 'Social Starter', description: 'Add your first friend', icon: UserPlus, condition: (_: any, __: any, s: UserStats | null) => (s?.friends_count || 0) >= 1 },
  { name: 'Duel Initiator', description: 'Start 5 financial duels', icon: Send, condition: (_: any, __: any, s: UserStats | null) => (s?.duel_initiations || 0) >= 5 },
  { name: 'Midnight Investor', description: 'Log a transaction after midnight (00:00 - 04:00)', icon: Moon, condition: (t: Transaction[]) => t.some(x => {
    const date = new Date(x.created_at);
    return date.getHours() >= 0 && date.getHours() < 4;
  })},
  { name: 'Weekend Strategist', description: 'Log transactions on both Saturday and Sunday in one weekend', icon: CalendarDays, condition: (t: Transaction[]) => {
    const dates = t.map(x => format(new Date(x.date), 'yyyy-MM-dd'));
    const uniqueDates = Array.from(new Set(dates)).map(d => new Date(d));
    const weekends = uniqueDates.filter(d => isSaturday(d) || isSunday(d));
    // Check if we have both Sat and Sun for the same weekend
    return weekends.some(d => {
      if (isSaturday(d)) {
        const sun = format(new Date(d.getTime() + 24 * 60 * 60 * 1000), 'yyyy-MM-dd');
        return dates.includes(sun);
      }
      return false;
    });
  }},
  { name: 'Perfect Week', description: 'No overspending for 7 consecutive days', icon: CheckCircle, condition: (t: Transaction[]) => {
    // Check if there's any 7-day period where daily expenses < daily income or some budget
    // For simplicity, let's check if total expenses in last 7 days < total income
    const last7Days = t.filter(x => new Date(x.date) > subDays(new Date(), 7));
    const income = last7Days.filter(x => x.type === 'income').reduce((acc, x) => acc + x.amount, 0);
    const expense = last7Days.filter(x => x.type === 'expense').reduce((acc, x) => acc + x.amount, 0);
    return income > 0 && expense < income;
  }},
  { name: 'Silent Saver', description: 'No expenses logged for 5 consecutive days', icon: Shield, condition: (t: Transaction[]) => {
    const expenseDates = t.filter(x => x.type === 'expense').map(x => startOfDay(new Date(x.date)).getTime());
    const uniqueDates = Array.from(new Set(expenseDates)).sort();
    if (uniqueDates.length < 2) return false;
    for (let i = 0; i < uniqueDates.length - 1; i++) {
        if (uniqueDates[i+1] - uniqueDates[i] >= 5 * 24 * 60 * 60 * 1000) return true;
    }
    return false;
  }},
  { name: 'Duel Master', description: 'Win 50 financial duels', icon: FastZap, condition: (_: any, __: any, s: UserStats | null) => (s?.duel_wins || 0) >= 50 },
  { name: 'Undefeated', description: 'Win 5 duels without losing', icon: ShieldCheck, condition: (_: any, __: any, s: UserStats | null) => (s?.duel_streak || 0) >= 5 },
];

export default function GamificationPage({ transactions, goals, userStats }: GamificationPageProps) {
  const [unlockedBadges, setUnlockedBadges] = useState<Badge[]>([]);

  useEffect(() => {
    fetchBadges();
  }, []);

  const fetchBadges = async () => {
    try {
      const data = await api.badges.list();
      setUnlockedBadges(data);
      
      // Check for new unlocks
      for (const badgeDef of ALL_BADGES) {
        if (!data.some(b => b.name === badgeDef.name)) {
          if (badgeDef.condition(transactions, goals, userStats)) {
            await api.badges.unlock({
              name: badgeDef.name,
              description: badgeDef.description,
              icon: badgeDef.name.toLowerCase().replace(' ', '_')
            });
          }
        }
      }
      // Re-fetch once after loop if needed
      const updatedData = await api.badges.list();
      setUnlockedBadges(updatedData);
    } catch (err) {
      console.error(err);
    }
  };

  const getBalance = () => {
    const income = transactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
    const expense = transactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);
    return income - expense;
  };

  return (
    <div className="space-y-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-display font-bold text-main-text">Achievements</h2>
          <p className="text-muted-text">Unlock badges and reach new financial heights.</p>
        </div>
        <div className="flex items-center space-x-6">
          <div className="flex items-center space-x-4 glass rounded-2xl px-6 py-3 border border-gold/20">
            <Zap className="text-gold" size={24} />
            <div>
              <p className="text-xs text-muted-text uppercase font-bold tracking-wider">XP</p>
              <p className="text-xl font-display font-bold text-gold">{userStats?.xp || 0}</p>
            </div>
          </div>
          <div className="flex items-center space-x-4 glass rounded-2xl px-6 py-3">
            <Flame className="text-orange-accent" size={24} />
            <div>
              <p className="text-xs text-muted-text uppercase font-bold">Streak</p>
              <p className="text-xl font-display font-bold text-main-text">{userStats?.streak_days || 0}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Badges Grid */}
      <section className="space-y-6">
        <h3 className="text-xl font-display font-bold flex items-center space-x-2 text-main-text">
          <Award className="text-teal-accent" size={24} />
          <span>Badges ({unlockedBadges.length} / {ALL_BADGES.length})</span>
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
          {ALL_BADGES.map((badgeDef) => {
            const isUnlocked = unlockedBadges.some(b => b.name === badgeDef.name);
            return (
              <div 
                key={badgeDef.name}
                className={`glass rounded-3xl p-6 flex flex-col items-center text-center transition-all ${
                  isUnlocked ? 'border-gold/30 bg-gold/5' : 'opacity-40 grayscale'
                }`}
              >
                <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 ${
                  isUnlocked ? 'bg-gold/20 text-gold' : 'bg-main-text/5 text-muted-text/20'
                }`}>
                  {isUnlocked ? <badgeDef.icon size={32} /> : <Lock size={32} />}
                </div>
                <h4 className="font-display font-bold text-sm mb-1 text-main-text">{badgeDef.name}</h4>
                <p className="text-[10px] text-muted-text leading-tight">{badgeDef.description}</p>
                {isUnlocked && (
                  <div className="mt-4 flex items-center space-x-1 text-[10px] text-teal-accent font-bold uppercase">
                    <CheckCircle2 size={10} />
                    <span>Unlocked</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

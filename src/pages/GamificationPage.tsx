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
  Shield,
  Scale,
  Search,
  Eye
} from 'lucide-react';
import { Badge, UserStats, Transaction, Goal } from '../types';
import { api } from '../services/api';
import { ALL_BADGES } from '../hooks/useAchievements';

interface GamificationPageProps {
  transactions: Transaction[];
  goals: Goal[];
  userStats: UserStats | null;
  onRefresh: () => void;
}

export default function GamificationPage({ transactions, goals, userStats, onRefresh }: GamificationPageProps) {
  const [unlockedBadges, setUnlockedBadges] = useState<Badge[]>([]);
  const [loading, setLoading] = useState(true);
  const currency = userStats?.currency || '$';

  useEffect(() => {
    fetchBadges();
  }, []);

  const getBadgesWithCurrency = () => {
    return ALL_BADGES.map(badge => ({
      ...badge,
      name: badge.name.replace('$', currency),
      description: badge.description.replace('$', currency)
    }));
  };

  const fetchBadges = async () => {
    try {
      setLoading(true);
      const data = await api.badges.list();
      setUnlockedBadges(data);
    } catch (err: any) {
      const msg = err.message || String(err);
      const isNetwork = msg.includes('Network') || msg.includes('fetch') || msg.includes('connection');
      
      if (!err.message?.includes('Lock broken') && !isNetwork) {
        console.error('Error fetching badges:', err);
      }
    } finally {
      setLoading(false);
    }
  };

  const getBalance = () => {
    const income = transactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
    const expense = transactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);
    return income - expense;
  };

  const badgesWithCurrency = getBadgesWithCurrency();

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
          {badgesWithCurrency.filter((badge, index, self) => 
            index === self.findIndex((b) => b.name === badge.name)
          ).map((badgeDef, index) => {
            const isUnlocked = unlockedBadges.some(b => b.name === badgeDef.name);
            return (
              <div 
                key={`${badgeDef.name}-${index}`}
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

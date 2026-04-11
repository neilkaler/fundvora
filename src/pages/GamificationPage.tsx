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
  const [unlockedBadges, setUnlockedBadges] = useState<Badge[]>(() => {
    const cached = localStorage.getItem('fundvora_unlocked_badges');
    return cached ? JSON.parse(cached) : [];
  });
  const [loading, setLoading] = useState(true);
  const currency = userStats?.currency || '$';

  const badgesWithCurrency = React.useMemo(() => {
    return ALL_BADGES.map(badge => ({
      ...badge,
      name: badge.name.replace('$', currency),
      description: badge.description.replace('$', currency)
    }));
  }, [currency]);

  const uniqueBadges = React.useMemo(() => {
    return badgesWithCurrency.filter((badge, index, self) => 
      index === self.findIndex((b) => b.name === badge.name)
    );
  }, [badgesWithCurrency]);

  useEffect(() => {
    fetchBadges();
  }, []);

  const fetchBadges = async () => {
    try {
      // Don't set loading to true if we already have cached data to prevent flash
      if (unlockedBadges.length === 0) setLoading(true);
      const data = await api.badges.list();
      setUnlockedBadges(data);
      localStorage.setItem('fundvora_unlocked_badges', JSON.stringify(data));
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

  return (
    <div className="space-y-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-display font-bold text-main-text">Achievements</h2>
          <p className="text-muted-text">Unlock badges and reach new financial heights.</p>
        </div>
      </div>

      {/* Badges Grid */}
      <section className="space-y-6">
        <h3 className="text-xl font-display font-bold flex items-center space-x-2 text-main-text">
          <Award className="text-teal-accent" size={24} />
          <span>Badges ({unlockedBadges.length} / {uniqueBadges.length})</span>
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
          {uniqueBadges.map((badgeDef, index) => {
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

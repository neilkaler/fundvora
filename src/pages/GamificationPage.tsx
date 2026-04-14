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
  Eye,
  Sparkles
} from 'lucide-react';
import { Badge, UserStats, Transaction, Goal } from '../types';
import { api } from '../services/api';
import { BADGE_GROUPS } from '../hooks/useAchievements';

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

  const groupsWithCurrency = React.useMemo(() => {
    return BADGE_GROUPS.map(group => ({
      ...group,
      badges: group.badges.map(badge => ({
        ...badge,
        name: badge.name.replace('$', currency),
        description: badge.description.replace('$', currency)
      }))
    }));
  }, [currency]);

  const totalBadges = React.useMemo(() => {
    return groupsWithCurrency.reduce((acc, group) => acc + group.badges.length, 0);
  }, [groupsWithCurrency]);

  useEffect(() => {
    fetchBadges();
  }, []);

  const fetchBadges = async () => {
    try {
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

  return (
    <div className="space-y-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-display font-bold text-main-text">Achievements</h2>
          <p className="text-muted-text">Unlock badges and reach new financial heights.</p>
        </div>
        <div className="glass px-6 py-3 rounded-2xl border border-gold/20 flex items-center space-x-3">
          <Trophy className="text-gold" size={20} />
          <span className="text-main-text font-bold">{unlockedBadges.length} / {totalBadges} Badges Unlocked</span>
        </div>
      </div>

      {/* Badges by Group */}
      <div className="space-y-16">
        {groupsWithCurrency.map((group, groupIndex) => (
          <section key={groupIndex} className="space-y-8">
            <div className="flex items-center space-x-4">
              <div className="h-px flex-1 bg-white/10" />
              <h3 className="text-xl font-display font-bold text-main-text uppercase tracking-widest px-4">
                {group.name}
              </h3>
              <div className="h-px flex-1 bg-white/10" />
            </div>

            <div className="flex flex-col space-y-4">
              {group.badges.map((badgeDef, index) => {
                const isUnlocked = unlockedBadges.some(b => b.name === badgeDef.name);
                return (
                  <motion.div 
                    key={`${badgeDef.name}-${index}`}
                    whileHover="hover"
                    initial="initial"
                    className={`glass rounded-3xl p-6 flex items-center gap-6 transition-all relative overflow-hidden group ${
                      isUnlocked ? 'border-gold/30 bg-gold/5 shadow-[0_0_20px_rgba(212,175,55,0.05)]' : 'opacity-40 grayscale'
                    }`}
                  >
                    {/* Intense Shiny Flash Effect */}
                    <motion.div
                      variants={{
                        initial: { x: '-150%', skewX: -30 },
                        hover: { x: '250%', skewX: -30 }
                      }}
                      transition={{ duration: 0.8, ease: "easeInOut" }}
                      className="absolute inset-0 bg-gradient-to-r from-transparent via-white/50 to-transparent pointer-events-none z-10"
                    />

                    <div className="relative shrink-0">
                      {isUnlocked && (
                        <div className="absolute -top-2 -right-2 z-20">
                          <div className="bg-gold rounded-full p-1 shadow-lg shadow-gold/20">
                            <CheckCircle2 className="text-navy-900" size={12} />
                          </div>
                        </div>
                      )}
                      
                      <motion.div 
                        variants={{
                          initial: { scale: 1, rotate: 0 },
                          hover: index >= 4 ? { rotate: 360, scale: 1.2 } : { scale: 1.1, rotate: 5 }
                        }}
                        transition={index >= 4 ? { duration: 0.6, ease: "backOut" } : {}}
                        animate={isUnlocked ? (
                          index < 2 ? {} : // Novice: No extra animation
                          index < 4 ? { // Pro: Active pulse + slight sway
                            scale: [1, 1.08, 1],
                            rotate: [0, -2, 2, -2, 0],
                            transition: { 
                              scale: { duration: 2, repeat: Infinity, ease: "easeInOut" },
                              rotate: { duration: 3, repeat: Infinity, ease: "easeInOut" }
                            }
                          } : { // Elite: Intense effects
                            scale: [1, 1.15, 1],
                            filter: [
                              "drop-shadow(0 0 8px rgba(212,175,55,0.3))",
                              "drop-shadow(0 0 20px rgba(212,175,55,0.8))",
                              "drop-shadow(0 0 8px rgba(212,175,55,0.3))"
                            ],
                            transition: { 
                              scale: { duration: 1.5, repeat: Infinity, ease: "easeInOut" },
                              filter: { duration: 1.5, repeat: Infinity, ease: "easeInOut" }
                            }
                          }
                        ) : {}}
                        className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-all relative ${
                          isUnlocked ? 'bg-gold/20 text-gold shadow-[0_0_20px_rgba(212,175,55,0.3)]' : 'bg-main-text/5 text-muted-text/20'
                        }`}
                      >
                        {isUnlocked ? (
                          <>
                            {/* Pro & Elite Background Designs */}
                            {index >= 2 && (
                              <motion.div
                                animate={{ rotate: 360 }}
                                transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                                className={`absolute inset-[-4px] border-2 border-dashed rounded-[1.4rem] opacity-20 ${
                                  index >= 4 ? 'border-gold' : 'border-gold/50'
                                }`}
                              />
                            )}
                            
                            {index >= 4 && (
                              <>
                                <motion.div
                                  animate={{ rotate: -360 }}
                                  transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
                                  className="absolute inset-[-8px] border border-gold/10 rounded-[1.6rem]"
                                />
                                <motion.div
                                  animate={{ 
                                    scale: [1, 1.4, 1],
                                    opacity: [0.2, 0.5, 0.2]
                                  }}
                                  transition={{ duration: 2, repeat: Infinity }}
                                  className="absolute inset-0 bg-gold/10 rounded-2xl blur-md"
                                />
                                {/* Floating particles for Elite */}
                                {[...Array(4)].map((_, i) => (
                                  <motion.div
                                    key={i}
                                    animate={{
                                      y: [-10, 10, -10],
                                      x: [-5, 5, -5],
                                      opacity: [0, 1, 0]
                                    }}
                                    transition={{
                                      duration: 2 + i,
                                      repeat: Infinity,
                                      delay: i * 0.5
                                    }}
                                    className="absolute w-1 h-1 bg-gold rounded-full"
                                    style={{
                                      top: `${20 + i * 20}%`,
                                      left: `${20 + i * 20}%`
                                    }}
                                  />
                                ))}
                              </>
                            )}

                            <badgeDef.icon size={32} className="relative z-10" />
                            
                            {index >= 4 && (
                              <motion.div
                                animate={{ 
                                  scale: [1, 1.6],
                                  opacity: [0.4, 0]
                                }}
                                transition={{ duration: 1, repeat: Infinity }}
                                className="absolute inset-0 bg-gold/40 rounded-2xl z-0"
                              />
                            )}
                          </>
                        ) : <Lock size={32} />}
                      </motion.div>
                    </div>
                    
                    <div className="flex-1 text-left">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-display font-bold text-lg text-main-text leading-tight">{badgeDef.name}</h4>
                        {isUnlocked && (
                          <span className="text-[10px] font-black text-gold uppercase tracking-[0.2em] bg-gold/10 px-2 py-0.5 rounded">Unlocked</span>
                        )}
                      </div>
                      <p className="text-sm text-muted-text leading-relaxed">{badgeDef.description}</p>
                      
                      {isUnlocked && (
                        <div className="mt-3 w-32 h-1 bg-gold/20 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: '100%' }}
                            className="h-full bg-gold" 
                          />
                        </div>
                      )}
                    </div>

                    {/* Difficulty Indicator */}
                    <div className="hidden md:flex flex-col items-end gap-1 opacity-40 group-hover:opacity-100 transition-opacity">
                      <div className="flex gap-1">
                        {[1, 2, 3].map((star) => {
                          const level = index < 2 ? 'Novice' : index < 4 ? 'Pro' : 'Elite';
                          const isActive = index >= (star * 2);
                          
                          return (
                            <Star 
                              key={star} 
                              size={10} 
                              className={isActive ? 
                                (level === 'Novice' ? 'text-muted-text fill-muted-text/30' : 'text-gold fill-gold') 
                                : 'text-muted-text/20'} 
                            />
                          );
                        })}
                      </div>
                      <span className={`text-[8px] font-black uppercase tracking-[0.2em] ${
                        index < 2 ? 'text-muted-text/60' : 
                        index < 4 ? 'text-gold' : 
                        'text-gold'
                      }`}>
                        {index < 2 ? 'Novice' : index < 4 ? 'Pro' : 'Elite'}
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

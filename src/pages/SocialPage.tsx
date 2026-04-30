import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { clsx } from 'clsx';
import { cn } from '../lib/utils';
import { toPng, toBlob } from 'html-to-image';
import { supabase } from '../lib/supabase';
import { api } from '../services/api';
const fundvoraLogo = 'https://humdpngflnkhmcnbhtvg.supabase.co/storage/v1/object/public/public-assets/fundvora.png';
import { User, FriendRequest, Challenge, UserStats, Transaction, Goal } from '../types';
import { SOCIAL_CHALLENGES, SocialChallenge } from '../constants/socialChallenges';
import { UserPlus, Check, X, Search, Trophy, Medal, Swords, Loader2, RefreshCw, RefreshCcw, MessageSquare, Sparkles, Brain, Zap, Target, Shield, BarChart3, Clock, Activity, Share2, ArrowUpRight, Copy, Download, Image as ImageIcon, Gift, MessageCircle, Send, Camera, LogOut, Home, Users, Layout, Plus, ShoppingBag, Plane, ShieldAlert, Coins, Lock, Pencil, Settings, Flame, Star, ChevronDown, ChevronUp, Crown, TrendingUp, TrendingDown, ChevronRight, ChevronLeft, ArrowUpCircle, ArrowDownCircle, UserX } from 'lucide-react';
import { DUEL_QUESTIONS } from '../constants/duelQuestions';
import { calculateFinancialMetrics } from '../utils/metrics';
import UserAvatar from '../components/Social/UserAvatar';
import { CrewDuelsModal } from '../components/CrewFeatures';
import { supabaseService } from '../services/supabaseService';
import { CrewDuel } from '../types';

const CREW_ICONS = ['🛡️', '⚔️', '💰', '⚡', '🧠', '👑', '🪙', '🌕', '🔥', '🔒', '💎', '🧱', '🌐', '♾️'];
const CREW_COLORS = [
  "bg-blue-500", "bg-red-500", "bg-green-500", "bg-purple-500",
  "bg-orange-500", "bg-pink-500", "bg-emerald-500", "bg-indigo-500",
  "bg-black", "bg-white"
];

const COLOR_MAP: Record<string, { border: string, shadow: string, text: string, bg: string, glow: string }> = {
  'bg-blue-500': { border: 'border-blue-400/20', shadow: 'shadow-blue-400/10', text: 'text-blue-400', bg: 'bg-blue-400/20', glow: 'bg-blue-400/5' },
  'bg-emerald-500': { border: 'border-emerald-400/20', shadow: 'shadow-emerald-400/10', text: 'text-emerald-400', bg: 'bg-emerald-400/20', glow: 'bg-emerald-400/5' },
  'bg-purple-500': { border: 'border-purple-400/20', shadow: 'shadow-purple-400/10', text: 'text-purple-400', bg: 'bg-purple-400/20', glow: 'bg-purple-400/5' },
  'bg-amber-500': { border: 'border-amber-400/20', shadow: 'shadow-amber-400/10', text: 'text-amber-400', bg: 'bg-amber-400/20', glow: 'bg-amber-400/5' },
  'bg-red-500': { border: 'border-red-400/20', shadow: 'shadow-red-400/10', text: 'text-red-400', bg: 'bg-red-400/20', glow: 'bg-red-400/5' },
  'bg-pink-500': { border: 'border-pink-400/20', shadow: 'shadow-pink-400/10', text: 'text-pink-400', bg: 'bg-pink-400/20', glow: 'bg-pink-400/5' },
  'bg-indigo-500': { border: 'border-indigo-400/20', shadow: 'shadow-indigo-400/10', text: 'text-indigo-400', bg: 'bg-indigo-400/20', glow: 'bg-indigo-400/5' },
  'bg-slate-500': { border: 'border-slate-400/20', shadow: 'shadow-slate-400/10', text: 'text-slate-400', bg: 'bg-slate-400/20', glow: 'bg-slate-400/5' },
  'bg-green-500': { border: 'border-green-400/20', shadow: 'shadow-green-400/10', text: 'text-green-400', bg: 'bg-green-400/20', glow: 'bg-green-400/5' },
  'bg-orange-500': { border: 'border-orange-400/20', shadow: 'shadow-orange-400/10', text: 'text-orange-400', bg: 'bg-orange-400/20', glow: 'bg-orange-400/5' },
  'bg-black': { border: 'border-white/20', shadow: 'shadow-white/10', text: 'text-white', bg: 'bg-black/40', glow: 'bg-white/5' },
  'bg-white': { border: 'border-white/40', shadow: 'shadow-white/20', text: 'text-white', bg: 'bg-white/20', glow: 'bg-white/10' }
};

const getCrewRank = (xp: number) => {
  if (xp < 1000) return { name: 'Penny', color: 'text-slate-400', bg: 'bg-slate-400/10', border: 'border-slate-400/20' };
  if (xp < 2000) return { name: 'Coin', color: 'text-orange-600', bg: 'bg-orange-600/10', border: 'border-orange-600/20' };
  if (xp < 4000) return { name: 'Bronze', color: 'text-amber-700', bg: 'bg-amber-700/10', border: 'border-amber-700/20' };
  if (xp < 6000) return { name: 'Bill', color: 'text-green-600', bg: 'bg-green-600/10', border: 'border-green-600/20' };
  if (xp < 8000) return { name: 'Stacker', color: 'text-teal-500', bg: 'bg-teal-500/10', border: 'border-teal-500/20' };
  if (xp < 10000) return { name: 'Vaulted', color: 'text-slate-300', bg: 'bg-gradient-to-r from-slate-600 to-slate-400', border: 'border-slate-500/30' };
  if (xp < 15000) return { name: 'Elite', color: 'text-purple-400', bg: 'bg-purple-400/10', border: 'border-purple-400/20' };
  if (xp < 20000) return { name: 'Ghost', color: 'text-slate-200', bg: 'bg-slate-200/10', border: 'border-slate-200/20 shadow-[0_0_10px_rgba(255,255,255,0.2)]' };
  if (xp < 30000) return { name: 'Wired', color: 'text-amber-500', bg: 'bg-amber-500/10', border: 'border-amber-500/20 shadow-[0_0_10px_rgba(245,158,11,0.3)]' };
  if (xp < 40000) return { name: 'Mythic 1', color: 'text-gold', bg: 'bg-gold/10', border: 'border-gold/30 shadow-[0_0_15px_rgba(255,215,0,0.4)]' };
  if (xp < 50000) return { name: 'Mythic 2', color: 'text-gold', bg: 'bg-gold/20 shadow-[0_0_20px_rgba(0,0,0,0.8)]', border: 'border-gold/40' };
  if (xp < 60000) return { name: 'Mythic 3', color: 'text-gold', bg: 'bg-gold/30 border-red-500/40', border: 'border-red-500/40' };
  return { name: 'Ascended', color: 'text-white', bg: 'bg-gradient-to-r from-white via-gold to-white animate-gradient-x shadow-[0_0_30px_rgba(255,255,255,0.8)]', border: 'border-white' };
};

const WeeklyRecapCard = ({ recap, onClose, currency = '$' }: { recap: any, onClose: () => void, currency?: string }) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const captureRef = useRef<HTMLDivElement>(null);

  const weeklySavings = (recap.totalIncome || 0) - (recap.totalExpenses || 0);
  const rank = recap.rank || 1;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateXValue = (centerY - y) / 10;
    const rotateYValue = (x - centerX) / 10;
    setRotateX(rotateXValue);
    setRotateY(rotateYValue);
  };

  const handleMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
  };

  const [showCopyToast, setShowCopyToast] = useState(false);
  const [shareStatus, setShareStatus] = useState<'idle' | 'downloading' | 'copying'>('idle');

  const getShareText = () => `I saved ${currency}${recap.savings} and ranked #${recap.rank} among my friends this week on Fundvora!`;

  const handleDownload = async () => {
    if (!captureRef.current || shareStatus !== 'idle') return;
    setShareStatus('downloading');

    try {
      const dataUrl = await toPng(captureRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#050505',
      });
      const link = document.createElement('a');
      link.download = `fundvora-recap-${recap.weekEnding}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Error downloading image:', err);
    } finally {
      setShareStatus('idle');
    }
  };

  const handleCopyImage = async () => {
    if (!captureRef.current || shareStatus !== 'idle') return;
    setShareStatus('copying');

    try {
      const blob = await toBlob(captureRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#050505',
      });
      if (blob) {
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': blob })
        ]);
        setShowCopyToast(true);
        setTimeout(() => setShowCopyToast(false), 3000);
      }
    } catch (err) {
      console.error('Error copying image:', err);
      // Fallback to text copy if image copy fails
      const text = getShareText();
      await navigator.clipboard.writeText(text);
      setShowCopyToast(true);
      setTimeout(() => setShowCopyToast(false), 3000);
    } finally {
      setShareStatus('idle');
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-main-bg/90 backdrop-blur-md">
      <div className="relative w-full max-w-sm" style={{ perspective: '1000px' }}>
        <motion.div
          className="relative w-full aspect-[3/4] cursor-pointer"
          style={{ transformStyle: 'preserve-3d' }}
          animate={{ 
            rotateY: isFlipped ? 180 + rotateY : rotateY, 
            rotateX
          }}
          transition={{ type: 'spring', stiffness: 260, damping: 20 }}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          onClick={() => setIsFlipped(!isFlipped)}
        >
          {/* Front Side */}
            <div 
              className="absolute inset-0 glass rounded-[3rem] p-8 border-[3px] border-gold/50 bg-gradient-to-br from-navy-950 via-navy-800 to-navy-950 flex flex-col items-center justify-center text-center shadow-[0_0_50px_rgba(212,175,55,0.2)] overflow-hidden"
              style={{ backfaceVisibility: 'hidden' }}
            >
              <div className="absolute -top-20 -left-20 w-40 h-40 bg-gold/20 rounded-full blur-3xl" />
              <div className="absolute -bottom-20 -right-20 w-40 h-40 bg-emerald-400/20 rounded-full blur-3xl" />
              
              <Trophy className="text-gold mb-6 relative z-10 drop-shadow-[0_0_15px_rgba(212,175,55,0.5)]" size={64} />
              <h3 className="text-3xl font-display font-bold text-main-text mb-2 relative z-10">Weekly Recap</h3>
              <p className="text-muted-text text-[10px] mb-8 relative z-10 font-bold tracking-widest uppercase">{recap.weekRange}</p>

            <div className="w-full space-y-6 relative z-10">
              <div className="flex flex-col items-center">
                <span className="text-[10px] font-bold text-gold uppercase tracking-[0.2em] mb-1">Weekly Savings</span>
                <span className="text-5xl font-display font-bold text-main-text drop-shadow-sm">
                  {currency}{weeklySavings.toLocaleString()}
                </span>
                {weeklySavings === 0 && (
                  <p className="text-[10px] text-muted-text mt-1">Log transactions to see your progress!</p>
                )}
              </div>
              <div className="flex justify-around w-full">
                <div className="text-center">
                  <span className="block text-[10px] font-bold text-muted-text uppercase tracking-widest mb-1">Duels</span>
                  <span className="text-xl font-display font-bold text-gold">{recap.duelsWon}</span>
                </div>
                <div className="text-center">
                  <span className="block text-[10px] font-bold text-muted-text uppercase tracking-widest mb-1">Rank</span>
                  <span className="text-xl font-display font-bold text-blue-400">#{rank}</span>
                </div>
              </div>
            </div>

            <div className="mt-12 p-4 bg-white/5 rounded-2xl border border-white/10 relative z-10">
              <p className="text-[10px] text-muted-text italic">"Consistency is the key to wealth. You're crushing it!"</p>
            </div>
          </div>

          {/* Back Side */}
          <div 
            className="absolute inset-0 glass rounded-[3rem] p-8 border-2 border-gold/30 bg-navy-950 flex flex-col items-center justify-center text-center shadow-2xl overflow-hidden"
            style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
          >
            <div className="mb-6 relative group">
              <div className="absolute inset-0 bg-gold/20 blur-2xl rounded-full scale-150 opacity-50" />
              <img 
                src={fundvoraLogo} 
                alt="Logo" 
                className="w-32 h-32 object-contain relative z-10 drop-shadow-[0_0_15px_rgba(212,175,55,0.3)]" 
                referrerPolicy="no-referrer" 
              />
            </div>
            <h3 className="text-4xl font-display font-bold text-gold mb-2">Fundvora</h3>
            <p className="text-muted-text font-bold tracking-[0.2em] uppercase text-[10px]">{recap.weekRange}</p>
            
            <div className="absolute bottom-12 left-0 w-full flex flex-col items-center">
              <div className="w-12 h-1 bg-gold/30 rounded-full mb-2" />
              <p className="text-[8px] text-muted-text uppercase tracking-widest">Official Weekly Achievement</p>
            </div>
          </div>
        </motion.div>

        <div className="flex flex-col gap-4 mt-8">
          <div className="flex gap-4">
            <button 
              onClick={handleDownload}
              disabled={shareStatus !== 'idle'}
              className="flex-1 py-4 rounded-2xl bg-gold text-navy-900 font-bold hover:opacity-90 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {shareStatus === 'downloading' ? <Loader2 className="animate-spin" size={18} /> : <Download size={18} />}
              PNG
            </button>
            <button 
              onClick={handleCopyImage}
              disabled={shareStatus !== 'idle'}
              className="flex-1 py-4 rounded-2xl bg-emerald-500 text-white font-bold hover:opacity-90 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {shareStatus === 'copying' ? <Loader2 className="animate-spin" size={18} /> : <ImageIcon size={18} />}
              Copy Image
            </button>
          </div>
          <div className="flex gap-4">
            <button 
              onClick={onClose}
              className="w-full py-4 rounded-2xl bg-main-text/5 text-muted-text font-bold hover:bg-main-text/10 transition-all"
            >
              Close
            </button>
          </div>
        </div>

        {/* Hidden Capture Container */}
        <div className="fixed -left-[9999px] top-0">
          <div 
            ref={captureRef}
            className="w-[400px] p-10 bg-navy-950 flex flex-col items-center justify-center text-center overflow-hidden"
          >
            <div className="w-full glass rounded-[3rem] p-8 border-[3px] border-gold/50 bg-gradient-to-br from-navy-950 via-navy-800 to-navy-950 flex flex-col items-center justify-center text-center shadow-2xl relative overflow-hidden">
              <div className="absolute -top-20 -left-20 w-40 h-40 bg-gold/20 rounded-full blur-3xl" />
              <div className="absolute -bottom-20 -right-20 w-40 h-40 bg-emerald-400/20 rounded-full blur-3xl" />
              
              <Trophy className="text-gold mb-6 relative z-10 drop-shadow-[0_0_15px_rgba(212,175,55,0.5)]" size={64} />
              <h3 className="text-3xl font-display font-bold text-main-text mb-2 relative z-10">Weekly Recap</h3>
              <p className="text-muted-text text-[10px] mb-8 relative z-10 font-bold tracking-widest uppercase">{recap.weekRange}</p>

              <div className="w-full space-y-6 relative z-10">
                <div className="flex flex-col items-center">
                  <span className="text-[10px] font-bold text-gold uppercase tracking-[0.2em] mb-1">Weekly Savings</span>
                  <span className="text-5xl font-display font-bold text-main-text drop-shadow-sm">
                    {currency}{weeklySavings.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-around w-full">
                  <div className="text-center">
                    <span className="block text-[10px] font-bold text-muted-text uppercase tracking-widest mb-1">Duels</span>
                    <span className="text-xl font-display font-bold text-gold">{recap.duelsWon}</span>
                  </div>
                  <div className="text-center">
                    <span className="block text-[10px] font-bold text-muted-text uppercase tracking-widest mb-1">Rank</span>
                    <span className="text-xl font-display font-bold text-blue-400">#{rank}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <AnimatePresence>
          {showCopyToast && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="absolute bottom-24 left-1/2 -translate-x-1/2 bg-emerald-400 text-navy-900 px-6 py-3 rounded-2xl font-bold shadow-xl z-[110] flex items-center gap-2"
            >
              <Check size={18} />
              Copied to clipboard!
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

const FriendItem = React.memo(({ friend, onChallenge, onViewProfile }: { friend: User, onChallenge: (id: string, name: string) => void, onViewProfile: (user: User) => void }) => (
  <div className="p-4 bg-main-text/5 rounded-2xl border border-main-text/5 flex items-center justify-between">
    <div 
      className="flex items-center gap-4 cursor-pointer group"
      onClick={() => onViewProfile(friend)}
    >
      <UserAvatar user={friend} />
      <div>
        <p className="text-main-text font-medium group-hover:text-gold transition-colors">{friend.display_name || friend.username}</p>
        {friend.display_name && (
          <p className="text-[10px] text-muted-text font-mono">@{friend.username}</p>
        )}
      </div>
    </div>
    <button
      onClick={() => onChallenge(friend.id as string, friend.username)}
      className="flex items-center gap-2 text-xs font-bold bg-gold/20 text-gold hover:bg-gold hover:text-navy-900 px-4 py-2 rounded-lg transition-all"
    >
      <Swords size={14} />
      Challenge
    </button>
  </div>
));

FriendItem.displayName = 'FriendItem';

const CrewItem = React.memo(({ 
  crew, 
  userId, 
  onSelect,
  onChallenge 
}: { 
  crew: any, 
  userId: string | number, 
  onSelect: (crew: any) => void,
  onChallenge?: (crewId: string | number) => void
}) => {
  const isMember = crew.members?.some((m: any) => m.user_id === userId);
  const isFounder = crew.founder_id === userId;
  const theme = COLOR_MAP[crew.banner_url || 'bg-blue-500'] || COLOR_MAP['bg-blue-500'];

  return (
    <motion.div
      whileHover={{ y: -4, scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={() => onSelect(crew)}
      className={clsx(
        "group relative p-5 rounded-2xl border transition-all duration-300 cursor-pointer overflow-hidden",
        isMember 
          ? cn(
              "bg-opacity-10 shadow-lg",
              theme.bg,
              theme.border,
              theme.shadow
            )
          : cn(
              "bg-navy-900/40 border-white/5 hover:bg-navy-800/60",
              "hover:" + theme.border
            )
      )}
    >
      {/* Background Accent */}
      <div className={clsx(
        "absolute -right-4 -top-4 w-24 h-24 blur-3xl opacity-20 transition-opacity group-hover:opacity-40",
        theme.bg?.replace('/20', '') || "bg-blue-400"
      )} />

      <div className="flex items-center justify-between gap-4 relative z-10">
        <div className="flex items-center gap-4">
          <div className={clsx(
            "w-14 h-14 rounded-xl flex items-center justify-center text-2xl shadow-inner border transition-transform group-hover:scale-110 overflow-hidden",
            cn(
              theme.bg || 'bg-blue-400/20',
              theme.text || 'text-blue-400',
              theme.border || 'border-blue-400/30'
            )
          )}>
            <span>{crew.badge_url || crew.badge || "🛡️"}</span>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h4 className={clsx(
                "font-bold text-main-text transition-colors",
                "group-hover:" + theme.text
              )}>
                {crew.name}
              </h4>
              {crew.tag && (
                <span className={clsx(
                  "text-[10px] font-black px-1.5 py-0.5 rounded uppercase tracking-tighter",
                  theme.bg || "bg-blue-400/20",
                  theme.text || "text-blue-400"
                )}>
                  {crew.tag}
                </span>
              )}
            </div>
              <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 text-xs text-muted-text">
                <Users size={12} className={theme.text || "text-blue-400"} />
                <span>{crew.memberCount || crew.members?.length || 0}</span>
              </div>
              <div className="flex items-center gap-1 text-xs text-muted-text">
                <Trophy size={12} className="text-amber-400" />
                <span>{crew.xp?.toLocaleString() || 0} XP</span>
              </div>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {!isMember && onChallenge && (
            <button 
              onClick={(e) => {
                e.stopPropagation();
                onChallenge(crew.id);
              }}
              className="p-2 rounded-xl bg-gold/10 text-gold hover:bg-gold hover:text-navy-900 transition-all opacity-0 group-hover:opacity-100"
              title="Challenge Crew"
            >
              <Swords size={18} />
            </button>
          )}
          {isMember ? (
            <div className="flex flex-col items-end gap-1">
              <span className={clsx(
                "text-[10px] font-bold flex items-center gap-1 px-3 py-1 rounded-full border",
                theme.text,
                theme.bg,
                theme.border
              )}>
                <Check size={10} />
                YOUR CREW
              </span>
              {isFounder && (
                <span className="text-[9px] font-bold text-amber-400/80 uppercase tracking-widest">Founder</span>
              )}
            </div>
          ) : (
            <div className={clsx(
              "w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-muted-text transition-all",
              "group-hover:" + theme.bg?.replace('/20', ''),
              "group-hover:text-navy-950"
            )}>
              <ArrowUpRight size={16} />
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
});

CrewItem.displayName = 'CrewItem';


export default function SocialPage({ user, userStats, onRefresh, transactions = [] }: { user: User, userStats: UserStats | null, onRefresh: () => void, transactions?: Transaction[] }) {
  const [friends, setFriends] = useState<User[]>([]);
  const [friendsInCrews, setFriendsInCrews] = useState<Set<string>>(new Set());
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [sentRequests, setSentRequests] = useState<FriendRequest[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [suggestedUsers, setSuggestedUsers] = useState<User[]>([]);
  const [suggestedOpen, setSuggestedOpen] = useState(false);
  const [refreshingSuggested, setRefreshingSuggested] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searching, setSearching] = useState(false);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({});
  const [currency, setCurrency] = useState(() => localStorage.getItem('fundvora_currency') || '$');
  const [referralCode, setReferralCode] = useState(() => {
    if (user && user.id) {
      return String(user.id).substring(0, 8).toUpperCase();
    }
    return '';
  });
  const [weeklyRecap, setWeeklyRecap] = useState<any>({
    savings: 0,
    totalIncome: 0,
    totalExpenses: 0,
    duelsWon: 0,
    rank: '-',
    weekRange: '-'
  });
  const [hasViewedRecap, setHasViewedRecap] = useState(() => {
    const saved = localStorage.getItem('fundvora_recap_viewed');
    const savedDate = localStorage.getItem('fundvora_recap_viewed_date');
    if (savedDate) {
      const lastViewed = new Date(savedDate);
      const now = new Date();
      // Reset if it's a new week (more than 6 days ago)
      if (now.getTime() - lastViewed.getTime() > 6 * 24 * 60 * 60 * 1000) {
        return false;
      }
    }
    return saved === 'true';
  });

  const incomingChallenges = challenges.filter(c => c.status === 'pending' && String(c.receiver_id) === String(user?.id));
  const outgoingChallenges = challenges.filter(c => c.status === 'pending' && String(c.sender_id) === String(user?.id));
  const pendingChallenges = incomingChallenges; // Keep this for notification count logic
  const allPendingChallenges = [...incomingChallenges, ...outgoingChallenges];
  const pendingRequests = requests.filter(r => r.status === 'pending');
  const socialNotificationCount = pendingChallenges.length + pendingRequests.length;

  const duelToday = new Date().toISOString().split('T')[0];
  const isUserPremium = userStats?.is_premium === 1;
  const dailyDuelLimit = isUserPremium ? 20 : 5;
  const dailyDuelsCount = userStats?.last_duel_date === duelToday ? (userStats?.daily_duels_count || 0) : 0;

  const [crews, setCrews] = useState<any[]>([]);
  const [loadingCrews, setLoadingCrews] = useState(false);
  const [hasFetchedCrews, setHasFetchedCrews] = useState(false);
  const [myCrew, setMyCrew] = useState<any>(null);
  const myRole = myCrew?.members?.find((m: any) => m.user_id === user?.id)?.role;
  const isPresidentOrVP = myRole === 'President' || myRole === 'Vice President';
  const [crewInvites, setCrewInvites] = useState<any[]>([]);
  const [crewSearchQuery, setCrewSearchQuery] = useState('');
  const [showRecap, setShowRecap] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showCrewModal, setShowCrewModal] = useState(false);
  const [showEditCrewModal, setShowEditCrewModal] = useState(false);
  const [activeDraftGame, setActiveDraftGame] = useState<any>(null);
  const [activeQuiz, setActiveQuiz] = useState<{
    challengeId: string | number;
    questions: any[];
    currentIndex: number;
    score: number;
    isSender: boolean;
  } | null>(null);
  const [selectedUserProfile, setSelectedUserProfile] = useState<User | null>(null);
  const [duelResult, setDuelResult] = useState<any>(null);
  const [editCrewMotto, setEditCrewMotto] = useState('');
  const [editCrewIcon, setEditCrewIcon] = useState('🛡️');
  const [editCrewColor, setEditCrewColor] = useState('bg-blue-500');
  const [selectedMemberForAction, setSelectedMemberForAction] = useState<any>(null);
  const [showMemberActionMenu, setShowMemberActionMenu] = useState(false);
  const [showTransferConfirmation, setShowTransferConfirmation] = useState(false);
  
  const [activeCrewDuel, setActiveCrewDuel] = useState<CrewDuel | null>(null);
  const [loadingCrewFeatures, setLoadingCrewFeatures] = useState(false);
  const [showCrewDuelModal, setShowCrewDuelModal] = useState(false);
  const [crewDuelInvites, setCrewDuelInvites] = useState<CrewDuel[]>([]);
  const [loadingDuelHistory, setLoadingDuelHistory] = useState(false);
  const [crewDuelHistory, setCrewDuelHistory] = useState<CrewDuel[]>([]);

  const fetchCrewFeatures = async () => {
    if (!myCrew?.id) return;
    setLoadingCrewFeatures(true);
    try {
      const [activeDuel, invites, history] = await Promise.all([
        api.social.crewDuels.getActive(myCrew.id),
        api.social.crewDuels.getInvitations(myCrew.id),
        api.social.crewDuels.getHistory(myCrew.id)
      ]);
      setActiveCrewDuel(activeDuel);
      setCrewDuelInvites(invites || []);
      setCrewDuelHistory(history || []);
    } catch (err) {
      console.error('Error fetching crew features:', err);
    } finally {
      setLoadingCrewFeatures(false);
    }
  };

  useEffect(() => {
    if (myCrew?.id) {
      fetchCrewFeatures();
    }
  }, [myCrew?.id]);

  useEffect(() => {
    if (challenges.length > 0) {
      const ghostDuels = challenges.filter(c => 
        c.status !== 'completed' && 
        c.sender_score !== null && 
        c.receiver_score !== null
      );
      
      if (ghostDuels.length > 0) {
        console.log(`Found ${ghostDuels.length} ghost duels to finalize.`);
        ghostDuels.forEach(async (duel) => {
          try {
            // Re-trigger completion logic through the API
            await api.challenges.complete(duel.id as any, (String(duel.sender_id) === String(user.id) ? duel.sender_score : duel.receiver_score) || 0);
            fetchCoreSocialData(true);
          } catch (e) {
            console.error('Failed to auto-finalize duel:', duel.id, e);
          }
        });
      }
    }
  }, [challenges, user?.id]);

  const [weeklyChallengeCompletions, setWeeklyChallengeCompletions] = useState<any[]>([]);
  const [currentWeeklyChallenge, setCurrentWeeklyChallenge] = useState<SocialChallenge | null>(null);
  const [isWeeklyChallengeCompleted, setIsWeeklyChallengeCompleted] = useState(false);
  const [isClaimingXP, setIsClaimingXP] = useState(false);

  const getWeekNumber = (d: Date) => {
    const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    date.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7));
    const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
    return [date.getUTCFullYear(), weekNo];
  };

  useEffect(() => {
    const [year, week] = getWeekNumber(new Date());
    const challengeIndex = week % SOCIAL_CHALLENGES.length;
    setCurrentWeeklyChallenge(SOCIAL_CHALLENGES[challengeIndex]);
  }, []);

  useEffect(() => {
    if (currentWeeklyChallenge) {
      const [year, week] = getWeekNumber(new Date());
      setIsWeeklyChallengeCompleted(weeklyChallengeCompletions.some(c => 
        c.challenge_id === currentWeeklyChallenge.id && 
        c.week_number === week && 
        c.year === year
      ));
    }
  }, [currentWeeklyChallenge, weeklyChallengeCompletions]);

  // Updating the reward in SOCIAL_CHALLENGES if needed, but the user wants 1000 for THIS week.
  // The most robust way is to edit the constant file.

  useEffect(() => {
    if (!activeDraftGame || !activeDraftGame.challengeId) return;
    
    const channel = supabase
      .channel(`draft-${activeDraftGame.challengeId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'challenges',
          filter: `id=eq.${activeDraftGame.challengeId}`
        },
        (payload) => {
          const updated = payload.new;
          const freshData = typeof updated.quiz_data === 'string' 
            ? JSON.parse(updated.quiz_data || '{}') 
            : (updated.quiz_data || {});
          
          if (Object.keys(freshData).length === 0) return;
          
          setActiveDraftGame((prev: any) => {
            if (!prev) return null;
            // Removed strict lastUpdate check as it caused turn-sync issues for some users
            return {
              ...prev,
              ...freshData,
              challenge: updated
            };
          });
          
          // If status changed to completed, refresh social data
          if (updated.status === 'completed') {
            fetchSocialData();
            onRefresh();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeDraftGame?.challengeId]);

  useEffect(() => {
    // Redundant notification listener removed and moved to App.tsx for global visibility
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel('user-challenges-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'challenges',
        },
        async (payload: any) => {
          const { eventType, new: newRecord, old: oldRecord } = payload;
          const challenge = newRecord || oldRecord;
          if (!challenge) return;

          const isSender = String(challenge.sender_id) === String(user.id);
          const isReceiver = String(challenge.receiver_id) === String(user.id);

          if (!isSender && !isReceiver) return;

          // Update local status with a re-fetch to get joined user data
          if (eventType === 'INSERT' || eventType === 'UPDATE') {
            // Re-fetching is essential to get joined 'sender' and 'receiver' metadata
            // which is lost if we just use the raw record from the real-time payload.
            fetchCoreSocialData(true);
            
            // Special: If I am sender and it becomes active, jump in!
            if (
              eventType === 'UPDATE' && 
              isSender && 
              newRecord.status === 'active' && 
              oldRecord?.status === 'pending' &&
              newRecord.type === 'budget_draft' &&
              !activeDraftGame
            ) {
              startDuel(String(newRecord.id), newRecord);
            }
            
            // If it was completed, refresh all data to see results
            if (eventType === 'UPDATE' && newRecord.status === 'completed' && oldRecord?.status !== 'completed') {
               fetchSocialData();
               onRefresh();
            }
          } else if (eventType === 'DELETE') {
            setChallenges((prev: any) => prev.filter((c: any) => String(c.id) !== String(challenge.id)));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, activeDraftGame]);

  const handleUpdateCrew = async () => {
    if (!myCrew) return;
    setCreatingCrew(true);
    try {
      await api.social.updateCrew(myCrew.id, { 
        motto: editCrewMotto, 
        badge_url: editCrewIcon, 
        banner_url: editCrewColor
      });
      toast.success('Crew details updated!');
      setShowEditCrewModal(false);
      await fetchStaticSocialData();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setCreatingCrew(false);
    }
  };

  const checkWeeklyChallengeCondition = () => {
    if (!currentWeeklyChallenge || !transactions) return false;
    
    const now = new Date();
    // Get start of current week (Sunday)
    const startOfThisWeek = new Date(now);
    startOfThisWeek.setDate(now.getDate() - now.getDay());
    startOfThisWeek.setHours(0, 0, 0, 0);
    
    // Get start of last week
    const startOfLastWeek = new Date(startOfThisWeek);
    startOfLastWeek.setDate(startOfLastWeek.getDate() - 7);
    
    const thisWeekTransactions = transactions.filter(t => new Date(t.date) >= startOfThisWeek);
    const lastWeekTransactions = transactions.filter(t => {
      const d = new Date(t.date);
      return d >= startOfLastWeek && d < startOfThisWeek;
    });

    const income = thisWeekTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const expenses = thisWeekTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    const savings = income - expenses;

    const lastIncome = lastWeekTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const lastExpenses = lastWeekTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    const lastSavings = lastIncome - lastExpenses;
    
    switch (currentWeeklyChallenge.id) {
      case 1: // The 20% Lock-In
        return income > 0 && (savings / income) >= 0.2;
      case 2: // Stack the Gap
        return income > 0 && (expenses / income) < 0.8;
      case 3: // Double Down Week
        const currentRate = income > 0 ? savings / income : 0;
        const lastRate = lastIncome > 0 ? lastSavings / lastIncome : 0.1; 
        return currentRate >= (lastRate * 2);
      case 4: // Food Check
        const foodExpenses = thisWeekTransactions.filter(t => t.category?.toLowerCase() === 'food').reduce((sum, t) => sum + t.amount, 0);
        return expenses > 0 && (foodExpenses / expenses) <= 0.25;
      case 5: // Cook or Cut
        const foodThis = thisWeekTransactions.filter(t => t.category?.toLowerCase() === 'food').reduce((sum, t) => sum + t.amount, 0);
        const foodLast = lastWeekTransactions.filter(t => t.category?.toLowerCase() === 'food').reduce((sum, t) => sum + t.amount, 0);
        if (foodLast === 0) return false;
        return (foodThis / foodLast) <= 0.8;
      case 6: // Fun on a Budget
        const entExpenses = thisWeekTransactions.filter(t => t.category?.toLowerCase() === 'entertainment').reduce((sum, t) => sum + t.amount, 0);
        return expenses > 0 && (entExpenses / expenses) <= 0.15;
      case 7: // Entertainment Freeze
        const entThis = thisWeekTransactions.filter(t => t.category?.toLowerCase() === 'entertainment').reduce((sum, t) => sum + t.amount, 0);
        const entLast = lastWeekTransactions.filter(t => t.category?.toLowerCase() === 'entertainment').reduce((sum, t) => sum + t.amount, 0);
        if (entLast === 0) return false;
        return (entThis / entLast) <= 0.5;
      case 8: // Move Smarter
        const transExpenses = thisWeekTransactions.filter(t => t.category?.toLowerCase() === 'transport').reduce((sum, t) => sum + t.amount, 0);
        return expenses > 0 && (transExpenses / expenses) <= 0.2;
      case 9: // The Shopping Pause
        const shopExpenses = thisWeekTransactions.filter(t => t.category?.toLowerCase() === 'shopping').reduce((sum, t) => sum + t.amount, 0);
        return expenses > 0 && (shopExpenses / expenses) <= 0.2;
      case 10: // The Shrink Challenge
        const shopThis = thisWeekTransactions.filter(t => t.category?.toLowerCase() === 'shopping').reduce((sum, t) => sum + t.amount, 0);
        const shopLast = lastWeekTransactions.filter(t => t.category?.toLowerCase() === 'shopping').reduce((sum, t) => sum + t.amount, 0);
        if (shopLast === 0) return false;
        return (shopThis / shopLast) <= 0.75;
      case 12: // Invest in Yourself
        const eduExpenses = thisWeekTransactions.filter(t => t.category?.toLowerCase() === 'education').reduce((sum, t) => sum + t.amount, 0);
        return expenses > 0 && (eduExpenses / expenses) >= 0.05;
      case 13: // Education First
        const eduSpend = thisWeekTransactions.filter(t => t.category?.toLowerCase() === 'education').reduce((sum, t) => sum + t.amount, 0);
        const entSpend = thisWeekTransactions.filter(t => t.category?.toLowerCase() === 'entertainment').reduce((sum, t) => sum + t.amount, 0);
        return eduSpend > entSpend;
      case 14: // Multi-Stream Week
        const incomeCats = new Set(thisWeekTransactions.filter(t => t.type === 'income').map(t => t.category));
        return incomeCats.size >= 2;
      case 15: // Side Hustle Boost
        const sideIncome = thisWeekTransactions.filter(t => t.category?.toLowerCase() === 'side hustle').reduce((sum, t) => sum + t.amount, 0);
        return sideIncome > 0;
      case 16: // Side Hustle Ratio
        const sideInc = thisWeekTransactions.filter(t => t.category?.toLowerCase() === 'side hustle').reduce((sum, t) => sum + t.amount, 0);
        return income > 0 && (sideInc / income) >= 0.2;
      case 17: // Gift to Goal
        const giftIncome = thisWeekTransactions.filter(t => t.category?.toLowerCase() === 'gift').reduce((sum, t) => sum + t.amount, 0);
        if (giftIncome === 0) return false;
        // User said: "if they put income as gift this week, they need to spend less than half of what that gift was"
        // We'll assume "spend" means total expenses this week or specifically spending from that gift? 
        // Usually "spend less than half" means expenses < giftIncome * 0.5
        return expenses < (giftIncome * 0.5);
      case 18: // Log Streak
        const daysWithLogs = new Set(thisWeekTransactions.map(t => new Date(t.date).toDateString()));
        return daysWithLogs.size >= 7;
      case 19: // Budget vs Reality
        // User rule: "allow it if we stay within 10% of our income"
        return income > 0 && expenses <= (income * 0.10);
      case 20: // Zero Overspend Week
        // Actually this is similar to 19 but for all active categories.
        // We'll simplify for now as requested.
        return income > 0 && expenses < income;
      case 21: // The Full Balance
        if (expenses === 0) return false;
        const categories = [...new Set(thisWeekTransactions.filter(t => t.type === 'expense').map(t => t.category))];
        return categories.every(cat => {
          const catSpend = thisWeekTransactions.filter(t => t.category === cat).reduce((sum, t) => sum + t.amount, 0);
          return (catSpend / expenses) <= 0.4;
        });
      case 22: // Beat Your Best
        // Since we don't have historical data easily accessible here without more fetches, 
        // we'll assume they beat it if they saved > 30% this week.
        return income > 0 && (savings / income) > 0.3;
      case 23: // Income Up, Expenses Down
        return income > lastIncome && expenses < lastExpenses;
      default:
        // Fallback for any other rule: allow if they saved at least something
        return savings > 0;
    }
  };

  const handleClaimWeeklyChallengeXP = async () => {
    if (!currentWeeklyChallenge || isWeeklyChallengeCompleted || isClaimingXP) return;
    
    const isMet = checkWeeklyChallengeCondition();
    if (!isMet) {
      toast.error("You haven't met the win condition for this challenge yet!");
      return;
    }

    setIsClaimingXP(true);
    try {
      const [year, week] = getWeekNumber(new Date());
      await api.social.claimWeeklyChallengeXP(currentWeeklyChallenge.id, week, year, currentWeeklyChallenge.xpReward);
      toast.success(`Challenge Claimed! Received ${currentWeeklyChallenge.xpReward} XP!`);
      setIsWeeklyChallengeCompleted(true);
      onRefresh();
      // Sync core social data to ensure completions are updated in state
      fetchCoreSocialData(true);
      // Also fetch static data to update the XP balance in the UI immediately
      fetchStaticSocialData();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsClaimingXP(false);
    }
  };

  const handleMemberAction = async (action: 'promote' | 'demote' | 'kick', confirmTransfer: boolean = false) => {
    if (!myCrew || !selectedMemberForAction) return;
    
    const roles = ['Member', 'Executive', 'Vice President', 'President'];
    const currentRoleIndex = roles.indexOf(selectedMemberForAction.role);
    const myRole = myCrew.members?.find((m: any) => m.user_id === user.id)?.role;
    
    if (myRole !== 'President' && myRole !== 'Vice President') {
      toast.error('Only President or Vice President can manage members.');
      return;
    }

    // Permission checks
    if (action === 'kick' || action === 'demote') {
      if (myRole === 'Vice President' && (selectedMemberForAction.role === 'President' || selectedMemberForAction.role === 'Vice President')) {
        toast.error('Vice Presidents cannot kick or demote other high-ranking members.');
        return;
      }
    }

    try {
      if (action === 'kick') {
        await api.social.kickMember(myCrew.id, selectedMemberForAction.user_id);
        toast.success(`${selectedMemberForAction.user?.username} kicked from crew.`);
      } else if (action === 'promote') {
        if (currentRoleIndex === roles.length - 1) return; // Already President
        
        const nextRole = roles[currentRoleIndex + 1];
        
        if (nextRole === 'President') {
          if (!confirmTransfer) {
            setShowTransferConfirmation(true);
            return;
          }
          
          // Execute Transfer
          toast.loading('Transferring Presidency...', { id: 'transfer-toast' });
          
          // 1. Update the crews table (founder_id)
          const { error: crewUpdateError } = await supabase
            .from('crews')
            .update({ founder_id: selectedMemberForAction.user_id })
            .eq('id', myCrew.id);
            
          if (crewUpdateError) throw crewUpdateError;

          // 2. Promote member to President
          await api.social.updateMemberRole(myCrew.id, selectedMemberForAction.user_id, 'President');
          // 3. Then demote current President to Vice President
          await api.social.updateMemberRole(myCrew.id, user.id, 'Vice President');
          
          toast.success(`${selectedMemberForAction.user?.username} is now the President! You are now Vice President.`, { id: 'transfer-toast' });
          setShowTransferConfirmation(false);
        } else {
          await api.social.updateMemberRole(myCrew.id, selectedMemberForAction.user_id, nextRole);
          toast.success(`${selectedMemberForAction.user?.username} promoted to ${nextRole}.`);
        }
      } else if (action === 'demote') {
        if (currentRoleIndex === 0) return; // Already Member
        const prevRole = roles[currentRoleIndex - 1];
        await api.social.updateMemberRole(myCrew.id, selectedMemberForAction.user_id, prevRole);
        toast.success(`${selectedMemberForAction.user?.username} demoted to ${prevRole}.`);
      }
      
      setShowMemberActionMenu(false);
      setSelectedMemberForAction(null);
      await fetchStaticSocialData();
    } catch (err: any) {
      toast.error(err.message, { id: 'transfer-toast' });
    }
  };
  const [showCrewInviteModal, setShowCrewInviteModal] = useState(false);
  const [newCrewName, setNewCrewName] = useState('');
  const [newCrewTag, setNewCrewTag] = useState('');
  const [newCrewMotto, setNewCrewMotto] = useState('');
  const [newCrewIsPrivate, setNewCrewIsPrivate] = useState(false);
  const [newCrewIcon, setNewCrewIcon] = useState('🛡️');
  const [newCrewColor, setNewCrewColor] = useState('bg-blue-500');
  const [crewChat, setCrewChat] = useState<any[]>([]);
  const [crewFeed, setCrewFeed] = useState<any[]>([]);
  const [chatMessage, setChatMessage] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const [challengeSelector, setChallengeSelector] = useState<{
    friendId: string;
    friendName: string;
  } | null>(null);

  const [tauntSelector, setTauntSelector] = useState<{
    challengeId: string | number;
    score: number;
  } | null>(null);

  const [userInventory, setUserInventory] = useState<any[]>([]);
  const [leaderboardData, setLeaderboardData] = useState<any[]>([]);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(false);
  const [currentView, setCurrentView] = useState<'overview' | 'crews' | 'crew_hub' | 'leaderboard'>('overview');

  const [selectedCrew, setSelectedCrew] = useState<any>(null);
  const [showCrewDetailModal, setShowCrewDetailModal] = useState(false);
  const [activeCrewTab, setActiveCrewTab] = useState<'chat' | 'members'>('members');
  const myCrewRef = useRef<HTMLDivElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeCrewTab === 'chat' && chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [activeCrewTab, crewChat]);

  useEffect(() => {
    const initFetch = async () => {
      if (!user?.id) return;
      setLoading(true);
      try {
        // Fetch core social data first (friends, requests, challenges)
        // This makes the main UI interactive faster
        await fetchCoreSocialData(true);
        setLoading(false);
        
        // Then fetch heavier/static data in the background
        fetchStaticSocialData();
      } catch (err) {
        console.error('Error in initFetch:', err);
        setLoading(false);
      }
    };
    
    if (user?.id) {
      initFetch();
    }

    // Poll for core social data every 15 seconds instead of 10
    const interval = setInterval(() => {
      if (user?.id) fetchCoreSocialData(true);
    }, 15000);
    return () => clearInterval(interval);
  }, [user?.id, transactions]);

  const fetchGlobalLeaderboard = async () => {
    setLoadingLeaderboard(true);
    try {
      const data = await api.social.getGlobalLeaderboard();
      setLeaderboardData(data);
    } catch (err) {
      console.error('Error fetching global leaderboard:', err);
    } finally {
      setLoadingLeaderboard(false);
    }
  };

  const fetchSuggestedUsers = async () => {
    setRefreshingSuggested(true);
    try {
      const results = await api.social.getSuggestedUsers();
      setSuggestedUsers(results);
    } catch (err) {
      console.error('Error fetching suggested users:', err);
    } finally {
      setRefreshingSuggested(false);
    }
  };

  const fetchCoreSocialData = async (silent = false) => {
    if (!user?.id) return;
    if (!silent) setRefreshing(true);
    try {
      const [fResult, rResult, sResult, cResult, ciResult, wccResult, mResult] = await Promise.allSettled([
        api.social.getFriends(),
        api.social.getRequests(),
        api.social.getSentRequests(),
        api.challenges.list(),
        api.social.getCrewInvites(),
        api.social.getWeeklyChallengeCompletions(),
        supabase.from('crew_members').select('user_id').eq('status', 'accepted')
      ]);
      
      if (fResult.status === 'fulfilled') setFriends(fResult.value);
      if (rResult.status === 'fulfilled') setRequests(rResult.value);
      if (sResult.status === 'fulfilled') setSentRequests(sResult.value);
      if (cResult.status === 'fulfilled') setChallenges(cResult.value);
      if (ciResult.status === 'fulfilled') setCrewInvites(ciResult.value);
      if (wccResult.status === 'fulfilled') setWeeklyChallengeCompletions(wccResult.value);
      
      if (mResult.status === 'fulfilled' && (mResult.value as any).data) {
        const idList: string[] = (mResult.value as any).data.map((m: any) => String(m.user_id));
        setFriendsInCrews(new Set(idList));
      }
    } catch (err) {
      console.error('Error fetching core social data:', err);
    } finally {
      if (!silent) setRefreshing(false);
    }
  };

  const fetchStaticSocialData = async () => {
    if (!user?.id) return;
    setLoadingCrews(true);
    try {
      console.log('Fetching static social data...');
      const [recapResult, myCrewResult, statsResult, invResult, suggestedResult] = await Promise.allSettled([
        api.social.getWeeklyRecap(new Date().toISOString()),
        api.social.getMyCrew(),
        api.userStats.get(),
        api.shop.getInventory(),
        api.social.getSuggestedUsers()
      ]);
      
      if (recapResult.status === 'fulfilled' && recapResult.value) {
        console.log('Weekly Recap Data Received:', recapResult.value);
        setWeeklyRecap(recapResult.value);
      }
      
      if (suggestedResult.status === 'fulfilled') {
        setSuggestedUsers(suggestedResult.value);
      }
      

      if (myCrewResult.status === 'fulfilled') {
        setMyCrew(myCrewResult.value);
        if (myCrewResult.value) {
          fetchCrewDetails(myCrewResult.value.id);
        }
      }


      if (invResult.status === 'fulfilled') {
        setUserInventory(invResult.value.filter((i: any) => i.type === 'taunt'));
      }
      if (statsResult.status === 'fulfilled' && statsResult.value) {
        const newCurrency = statsResult.value.currency || '$';
        setCurrency(newCurrency);
        localStorage.setItem('fundvora_currency', newCurrency);
      }
    } catch (err) {
      console.error('Error fetching static social data:', err);
    } finally {
      setLoadingCrews(false);
    }
  };

  useEffect(() => {
    // Only fetch crews if we are in the crew hub and the user has started searching
    // This significantly improves initial load performance as requested
    if (currentView === 'crew_hub' && crews.length === 0 && !loadingCrews && !hasFetchedCrews && crewSearchQuery.length >= 2) {
      const fetchCrews = async () => {
        setLoadingCrews(true);
        try {
          const results = await api.social.getCrews();
          setCrews(results);
          setHasFetchedCrews(true);
        } catch (err) {
          console.error('Error fetching crews:', err);
        } finally {
          setLoadingCrews(false);
        }
      };
      fetchCrews();
    }
  }, [currentView, crews.length, loadingCrews, hasFetchedCrews, crewSearchQuery]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (currentView === 'crew_hub' && myCrew?.id) {
      fetchCrewDetails(myCrew.id);
      // Scroll to crew section when entering hub
      setTimeout(() => {
        if (myCrewRef.current) {
          myCrewRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
      // Poll for new messages every 5 seconds
      interval = setInterval(() => {
        fetchCrewDetails(myCrew.id);
      }, 5000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [currentView, myCrew?.id]);

  const fetchCrewDetails = async (crewId: string | number) => {
    try {
      const [chatRes, feedRes, crewRes] = await Promise.all([
        api.social.getCrewChat(crewId),
        api.social.getCrewFeed(crewId),
        api.social.getMyCrew() // Refresh crew details to keep roster in sync
      ]);
      setCrewChat(chatRes);
      setCrewFeed(feedRes);
      if (crewRes) setMyCrew(crewRes);
    } catch (err) {
      console.error('Error fetching crew details:', err);
    }
  };

  const fetchSocialData = async () => {
    setRefreshing(true);
    await Promise.all([
      fetchCoreSocialData(true), 
      fetchStaticSocialData(),
      fetchCrewFeatures()
    ]);
    setRefreshing(false);
  };

  // One-time cleanup for the offensive crew as requested by the user
  useEffect(() => {
    const cleanup = async () => {
      if (user?.email === 'kalerneil@gmail.com') {
        const hasCleaned = localStorage.getItem('fundvora_crew_cleanup_done');
        if (!hasCleaned) {
          try {
            // Cleanup logic removed as user has created a crew with this tag
            localStorage.setItem('fundvora_crew_cleanup_done', 'true');
          } catch (e) {
            console.log("Cleanup attempt finished");
          }
        }
      }
    };
    if (user) cleanup();
  }, [user]);

  // Debounced search effect
  useEffect(() => {
    if (searchQuery.length === 0) {
      setSearchResults([]);
      return;
    }

    if (searchQuery.length < 2) return;

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    searchTimeoutRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const results = await api.social.searchUsers(searchQuery);
        setSearchResults(results);
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        setSearching(false);
      }
    }, 400); // Increased debounce to 400ms for better performance

    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, [searchQuery]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.length < 1) return;
    
    setSearching(true);
    try {
      const results = await api.social.searchUsers(searchQuery);
      setSearchResults(results);
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setSearching(false);
    }
  };

  const sendFriendRequest = async (userId: string) => {
    const targetUser = searchResults.find(u => u.id === userId);
    setActionLoading(prev => ({ ...prev, [userId]: true }));
    
    // Optimistic update
    setSearchResults(prev => prev.filter(u => u.id !== userId));
    if (targetUser) {
      const optimisticRequest: FriendRequest = {
        id: `temp-${Date.now()}`,
        sender_id: user?.id || '',
        receiver_id: userId,
        status: 'pending',
        created_at: new Date().toISOString(),
        sender: user as any,
        receiver: targetUser as any
      };
      setSentRequests(prev => [optimisticRequest, ...prev]);
    }

    try {
      await api.social.sendRequest(userId);
      // Fetch in background to sync with server
      fetchCoreSocialData(true);
      toast.success('Friend request sent!');
    } catch (err: any) {
      // Rollback on error
      if (targetUser) {
        setSearchResults(prev => [targetUser, ...prev]);
        setSentRequests(prev => prev.filter(r => r.receiver_id !== userId));
      }
      toast.error(err.message);
    } finally {
      setActionLoading(prev => ({ ...prev, [userId]: false }));
    }
  };

  const respondToRequest = async (requestId: string, status: 'accepted' | 'rejected') => {
    const requestToRespond = requests.find(r => r.id === requestId);
    setActionLoading(prev => ({ ...prev, [requestId]: true }));
    
    // Optimistic update
    setRequests(prev => prev.filter(r => r.id !== requestId));
    if (status === 'accepted' && requestToRespond?.sender) {
      setFriends(prev => [requestToRespond.sender as User, ...prev]);
    }

    try {
      await api.social.respondToRequest(requestId, status);
      // Fetch in background to sync with server
      fetchCoreSocialData(true);
      if (status === 'accepted') toast.success('Friend request accepted!');
      else toast.success('Request declined');
    } catch (err: any) {
      // Rollback on error
      if (requestToRespond) {
        setRequests(prev => [requestToRespond, ...prev]);
        if (status === 'accepted') {
          setFriends(prev => prev.filter(f => f.id !== requestToRespond.sender_id));
        }
      }
      toast.error(err.message);
    } finally {
      setActionLoading(prev => ({ ...prev, [requestId]: false }));
    }
  };

  const handleSendCrewDuel = async (receiverCrewId: string | number) => {
    try {
      await api.social.crewDuels.sendChallenge(receiverCrewId);
      toast.success("Crew duel challenge sent!");
      fetchCrewFeatures();
    } catch (err: any) {
      toast.error(err.message || "Failed to send challenge.");
    }
  };

  const handleRespondToCrewDuel = async (id: string | number, status: 'active' | 'rejected') => {
    try {
      await api.social.crewDuels.respond(id, status);
      toast.success(status === 'active' ? "Duel started!" : "Challenge declined.");
      fetchCrewFeatures(); 
    } catch (err: any) {
      toast.error(err.message || "Failed to respond.");
    }
  };

  const cancelRequest = async (requestId: string) => {
    const requestToCancel = sentRequests.find(r => r.id === requestId);
    setActionLoading(prev => ({ ...prev, [requestId]: true }));
    
    // Optimistic update
    setSentRequests(prev => prev.filter(r => r.id !== requestId));

    try {
      await api.social.cancelRequest(requestId);
      // Fetch in background to sync with server
      fetchCoreSocialData(true);
      toast.success('Request cancelled');
    } catch (err: any) {
      // Rollback on error
      if (requestToCancel) {
        setSentRequests(prev => [requestToCancel, ...prev]);
      }
      toast.error(err.message);
    } finally {
      setActionLoading(prev => ({ ...prev, [requestId]: false }));
    }
  };

  const cancelChallenge = async (challengeId: string) => {
    try {
      await api.challenges.delete(challengeId);
      fetchSocialData();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const createChallenge = async (friendId: string, type: Challenge['type'] = 'quiz') => {
    // Check daily duel limit
    const today = new Date().toISOString().split('T')[0];
    const isPremium = userStats?.is_premium === 1;
    const limit = isPremium ? 20 : 5;
    const currentCount = userStats?.last_duel_date === today ? (userStats?.daily_duels_count || 0) : 0;

    if (currentCount >= limit) {
      toast.error(`Daily duel limit reached (${limit} duels). ${isPremium ? 'You have used all your premium duels for today.' : 'Upgrade to Premium for 20 duels a day!'}`);
      return;
    }

    // Check if already have a pending challenge
    const pendingChallenge = challenges.find(c => c.sender_id === user?.id && c.status === 'pending' && c.receiver_id === friendId);
    if (pendingChallenge) {
      toast.error('You already have a pending challenge with this friend.');
      return;
    }

    setSearching(true);
    try {
      let quizData: any = null;
      let senderScore: number | undefined = undefined;

      if (type === 'quiz') {
        const shuffled = [...DUEL_QUESTIONS].sort(() => 0.5 - Math.random());
        quizData = shuffled.slice(0, 5);
      } else if (type === 'budget_draft') {
        const incomeA = Math.floor(Math.random() * (4200 - 1400 + 1)) + 1400;
        const incomeB = Math.floor(Math.random() * (4200 - 1400 + 1)) + 1400;
        
        const baseExpenses = [
          { name: 'Rent (Fixed)', cost: 1200, isVariable: false, type: 'Housing' },
          { name: 'Utilities', cost: 250, isVariable: true, type: 'Utilities' },
          { name: 'Dining Out', cost: 400, isVariable: true, type: 'Dining' },
          { name: 'Groceries', cost: 500, isVariable: false, type: 'Food' },
          { name: 'Transport', cost: 150, isVariable: false, type: 'Transport' },
          { name: 'Insurance', cost: 200, isVariable: false, type: 'Safety' },
          { name: 'Tech / Setup', cost: 600, isVariable: false, type: 'Work' },
          { name: 'Global Sub', cost: 120, isVariable: true, type: 'Service' },
          { name: 'Health/Gym', cost: 80, isVariable: false, type: 'Health' },
          { name: 'Shopping', cost: 350, isVariable: true, type: 'Lifestyle' },
          { name: 'Entertainment', cost: 300, isVariable: true, type: 'Entertainment' },
          { name: 'Study/Courses', cost: 180, isVariable: false, type: 'Education' }
        ];

        const expenses = baseExpenses.map(e => ({
          ...e,
          id: Math.random().toString(36).substr(2, 9),
          listedCost: e.cost,
          trueCostMultiplier: e.isVariable ? (1 + (Math.random() * 0.5 + 0.1)) : (1 + (Math.random() * 0.05)),
          claimedBy: null
        }));

        quizData = {
          senderId: user.id,
          receiverId: friendId,
          incomeA,
          incomeB,
          expenses,
          selectionsA: [],
          selectionsB: [],
          turn: user.id,
          turnCount: 0,
          stolenA: false,
          stolenB: false,
          callA: null,
          callB: null,
          status: 'drafting',
          lastUpdate: Date.now()
        };
      }
      
      await api.challenges.create({
        receiver_id: friendId,
        type,
        quiz_data: quizData,
        sender_score: senderScore
      });
      
      toast.success('Challenge sent!');
      setChallengeSelector(null);
      fetchSocialData();
    } catch (err: any) {
      toast.error('Failed to send challenge: ' + err.message);
    } finally {
      setSearching(false);
    }
  };

  const startDuel = async (challengeId: string, challengeObj?: Challenge) => {
    // Optimistically update status to 'active' to hide from pending list immediately
    setChallenges(prev => prev.map(c => String(c.id) === String(challengeId) ? { ...c, status: 'active' } : c));

    const challenge = challengeObj || challenges.find(c => String(c.id) === String(challengeId));
    if (!challenge) {
      console.warn('Challenge not found:', challengeId);
      return;
    }

    try {
      let challengeData: any;
      try {
        challengeData = typeof challenge.quiz_data === 'string' 
          ? JSON.parse(challenge.quiz_data || '{}') 
          : (challenge.quiz_data || {});
      } catch (e) {
        console.error('Failed to parse challenge data:', e);
        challengeData = challenge.type === 'quiz' ? [] : {};
      }
      
      // Update challenge status to 'active' if it's pending and we're the receiver
      if (challenge.status === 'pending' && String(challenge.receiver_id) === String(user?.id)) {
        try {
          // We can use updateChallengeData or a dedicated accept method if available
          // For now, let's just mark it active locally and assume the game handles sync
          // Actually, let's update the status in the DB so others can see it's ongoing
          await supabase
            .from('challenges')
            .update({ status: 'active' })
            .eq('id', challengeId);
        } catch (dbErr) {
          console.error('Failed to update challenge status:', dbErr);
        }
      }

      if (challenge.type === 'quiz') {
        const questions = Array.isArray(challengeData) ? challengeData : [];
        if (questions.length === 0) {
          toast.error("This duel's content is missing or corrupted.");
          return;
        }
        setActiveQuiz({
          challengeId,
          questions,
          currentIndex: 0,
          score: 0,
          isSender: challenge.sender_id === user?.id
        });
      } else if (challenge.type === 'budget_draft') {
        const isSender = String(challenge.sender_id) === String(user?.id);
        const myIncome = isSender ? challengeData.incomeA : challengeData.incomeB;
        const opponentUsername = isSender ? challenge.receiver_username : challenge.sender_username;
        
        setActiveDraftGame({
          challengeId,
          challenge,
          income: myIncome,
          opponentUsername: opponentUsername || 'Friend',
          ...challengeData,
          isSender
        });
      }
    } catch (err) {
      console.error('Error starting duel:', err);
      toast.error('Could not start duel');
    }
  };

  const handleDraftAction = async (action: any) => {
    if (!activeDraftGame) return;
    const isSender = activeDraftGame.isSender;
    const myId = String(user.id);
    
    if (activeDraftGame.status === 'revealing' || activeDraftGame.status === 'finished') return;
    
    // Safety check: is it my turn?
    const currentTurnId = String(activeDraftGame.turn || (isSender ? user.id : activeDraftGame.challenge.receiver_id));
    if (currentTurnId !== String(user.id)) {
      toast.error("Waiting for opponent...");
      return;
    }

    // Validate turn
    if (String(activeDraftGame.turn) !== myId && action.type !== 'call') {
      toast.error("It's not your turn!");
      return;
    }

    let nextState = JSON.parse(JSON.stringify(activeDraftGame));
    delete nextState.challenge;
    delete nextState.isSender;
    delete nextState.opponentUsername;
    delete nextState.income;

    if (action.type === 'claim') {
      const expense = nextState.expenses.find((e: any) => e.id === action.expenseId);
      if (!expense || expense.claimedBy) return;
      
      expense.claimedBy = myId;
      if (isSender) nextState.selectionsA.push(expense.id);
      else nextState.selectionsB.push(expense.id);
      
      const sId = String(activeDraftGame.challenge.sender_id);
      const rId = String(activeDraftGame.challenge.receiver_id);
      nextState.turn = isSender ? rId : sId;
      nextState.lastUpdate = Date.now();
      nextState.turnCount += 1;
    } else if (action.type === 'steal') {
      if ((isSender && nextState.stolenA) || (!isSender && nextState.stolenB)) {
        toast.error("You already used your steal!");
        return;
      }

      const expense = nextState.expenses.find((e: any) => e.id === action.expenseId);
      if (!expense || !expense.claimedBy || String(expense.claimedBy) === myId) return;

      const opponentId = String(expense.claimedBy);
      if (isSender) {
        nextState.selectionsB = nextState.selectionsB.filter((id: string) => id !== expense.id);
        nextState.stolenA = true;
      } else {
        nextState.selectionsA = nextState.selectionsA.filter((id: string) => id !== expense.id);
        nextState.stolenB = true;
      }
      expense.claimedBy = myId;
      if (isSender) nextState.selectionsA.push(expense.id);
      else nextState.selectionsB.push(expense.id);

      nextState.turn = opponentId; // Special: opponent gets an extra turn to replace it
      nextState.turnCount += 1;
      toast.success("STOLEN! Opponent must replace it next turn.");
    } else if (action.type === 'call') {
      if ((isSender && nextState.callA) || (!isSender && nextState.callB)) {
        toast.error("You already called it!");
        return;
      }

      const selections = isSender ? nextState.selectionsB : nextState.selectionsA;
      const listedTotal = nextState.expenses.filter((e: any) => selections.includes(e.id)).reduce((a: number, b: any) => a + b.listedCost, 0);
      const opponentIncome = isSender ? nextState.incomeB : nextState.incomeA;
      
      const isOver = listedTotal > opponentIncome;
      const result = isOver === (action.guess === 'over') ? 'right' : 'wrong';

      if (isSender) nextState.callA = { guess: action.guess, result };
      else nextState.callB = { guess: action.guess, result };

      // FORCE END if both have called
      if (nextState.callA && nextState.callB) {
        nextState.status = 'finished';
      }

      toast.success(`You called it! ${result === 'right' ? 'Spot on!' : 'Ouch, wrong guess.'}`);
    }

    const claimedCount = nextState.expenses.filter((e: any) => e.claimedBy).length;
    if (claimedCount >= 12) {
      nextState.status = 'revealing';
    }

    nextState.lastUpdate = Date.now();
    setActiveDraftGame((prev: any) => ({ ...prev, ...nextState }));
    await api.challenges.updateChallengeData(activeDraftGame.challengeId, nextState);
  };

  const handleRevealComplete = async () => {
    if (!activeDraftGame) return;
    
    // Calculate final scores
    const isSender = activeDraftGame.isSender;
    const itemsA = activeDraftGame.expenses.filter((e: any) => activeDraftGame.selectionsA.includes(e.id));
    const itemsB = activeDraftGame.expenses.filter((e: any) => activeDraftGame.selectionsB.includes(e.id));
    
    const trueTotalA = itemsA.reduce((a: number, b: any) => a + (b.listedCost * b.trueCostMultiplier), 0);
    const trueTotalB = itemsB.reduce((a: number, b: any) => a + (b.listedCost * b.trueCostMultiplier), 0);
    
    const budgetA = activeDraftGame.incomeA;
    const budgetB = activeDraftGame.incomeB;

    let scoreA = 0;
    let scoreB = 0;

    // Budget survival points
    if (trueTotalA <= budgetA) scoreA += 500;
    else scoreA += Math.max(0, 500 - (trueTotalA - budgetA)); // Partial points for close failure? No, let's keep it strict.
    
    if (trueTotalB <= budgetB) scoreB += 500;
    
    // Call out points
    if (activeDraftGame.callA?.result === 'right') scoreA += 300;
    else if (activeDraftGame.callA?.result === 'wrong') scoreA -= 150;
    
    if (activeDraftGame.callB?.result === 'right') scoreB += 300;
    else if (activeDraftGame.callB?.result === 'wrong') scoreB -= 150;

    // Item value points
    scoreA += Math.floor(trueTotalA / 10);
    scoreB += Math.floor(trueTotalB / 10);

    const myScore = isSender ? scoreA : scoreB;
    
    try {
      await api.challenges.complete(activeDraftGame.challengeId, myScore);
      toast.success('Duel submitted! Waiting for final sync...');
      setActiveDraftGame(null);
      fetchSocialData();
      onRefresh();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleTauntSelect = async (taunt?: string) => {
    if (!tauntSelector) return;
    try {
      await api.challenges.complete(tauntSelector.challengeId, tauntSelector.score, taunt);
      toast.success('Duel complete!', {
        description: taunt ? `Taunt sent: "${taunt}"` : 'Score submitted successfully'
      });
      
      // Fetch the challenge after completion to see the final scores
      try {
        const challenges = await api.challenges.list();
        const finishedChallenge = challenges.find(c => c.id === tauntSelector.challengeId);
        if (finishedChallenge && finishedChallenge.sender_score !== null && finishedChallenge.receiver_score !== null) {
          setDuelResult(finishedChallenge);
        }
      } catch (err) {
        console.warn('Failed to fetch duel result summary:', err);
      }
      
      fetchSocialData();
      onRefresh();
    } catch (err: any) {
      toast.error('Failed to complete duel', {
        description: err.message
      });
    } finally {
      setTauntSelector(null);
    }
  };

  const handleQuizAnswer = async (answerIndex: number) => {
    if (!activeQuiz) return;

    const isCorrect = answerIndex === activeQuiz.questions[activeQuiz.currentIndex].correct;
    const newScore = isCorrect ? activeQuiz.score + 20 : activeQuiz.score;

    if (activeQuiz.currentIndex < activeQuiz.questions.length - 1) {
      setActiveQuiz({
        ...activeQuiz,
        currentIndex: activeQuiz.currentIndex + 1,
        score: newScore
      });
    } else {
      // Quiz finished - show taunt selector
      setTauntSelector({
        challengeId: activeQuiz.challengeId,
        score: newScore
      });
      setActiveQuiz(null);
    }
  };

  const handleJoinCrew = async (crewId: string) => {
    if (myCrew) {
      toast.error('You are already in a crew. Leave your current crew first.');
      return;
    }
    setActionLoading(prev => ({ ...prev, [crewId]: true }));
    try {
      await api.social.joinCrew(crewId);
      await fetchSocialData();
      toast.success('Joined crew!');
      setShowCrewDetailModal(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setActionLoading(prev => ({ ...prev, [crewId]: false }));
    }
  };

  const [creatingCrew, setCreatingCrew] = useState(false);

  const handleCreateCrew = async () => {
    if (!newCrewName || !newCrewTag || creatingCrew) return;
    
    // Check XP cost
    if ((userStats?.xp || 0) < 500) {
      toast.error('Creating a crew costs 500 XP. You need more XP!');
      return;
    }

    setCreatingCrew(true);
    try {
      await api.social.createCrew(newCrewName, newCrewTag, newCrewMotto, newCrewIcon, newCrewColor);
      toast.success('Crew formed successfully! 500 XP deducted.', { id: 'crew-create' });
      setShowCrewModal(false);
      setNewCrewName('');
      setNewCrewTag('');
      setNewCrewMotto('');
      setNewCrewIcon('🛡️');
      setNewCrewColor('bg-blue-500');
      await fetchStaticSocialData();
      onRefresh(); // Refresh user stats to show deducted XP
    } catch (err: any) {
      toast.error(err.message, { id: 'crew-create' });
    } finally {
      setCreatingCrew(false);
    }
  };

  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [isDisbanding, setIsDisbanding] = useState(false);

  const handleLeaveCrew = async () => {
    if (!myCrew) return;
    
    try {
      if (myCrew.userRole === 'founder' || myCrew.founder_id === user?.id) {
        // Use force delete for permanent removal
        await api.social.forceDeleteCrew(myCrew.tag);
        toast.success('Crew permanently disbanded.');
      } else {
        await api.social.leaveCrew(myCrew.id);
        toast.success('You have left the crew.');
      }
      setMyCrew(null);
      setShowLeaveConfirm(false);
      // Force a full refresh of all social data
      await fetchCoreSocialData(true);
      await fetchStaticSocialData();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleRespondToCrewInvite = async (inviteId: string | number, status: 'accepted' | 'rejected') => {
    try {
      await api.social.respondToCrewInvite(inviteId, status);
      toast.success(`Crew invitation ${status}`);
      if (status === 'accepted') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      fetchCoreSocialData(true);
      fetchStaticSocialData();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleInviteToCrew = async (userId: string | number) => {
    if (!myCrew) return;
    try {
      await api.social.inviteToCrew(myCrew.id, userId);
      toast.success('Invitation sent!');
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleSendChat = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chatMessage.trim() || !myCrew || sendingChat) return;
    setSendingChat(true);
    try {
      await api.social.sendCrewChat(myCrew.id, chatMessage);
      setChatMessage('');
      await fetchCrewDetails(myCrew.id);
      // Scroll to bottom after sending
      setTimeout(() => {
        if (chatContainerRef.current) {
          chatContainerRef.current.scrollTo({
            top: chatContainerRef.current.scrollHeight,
            behavior: 'smooth'
          });
        }
      }, 100);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSendingChat(false);
    }
  };

  const handleAcceptJoinRequest = async (userId: string) => {
    if (!myCrew) return;
    try {
      await api.social.acceptJoinRequest(myCrew.id, userId);
      toast.success('Member accepted!');
      fetchCrewDetails(myCrew.id);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleDeclineJoinRequest = async (userId: string) => {
    if (!myCrew) return;
    try {
      await api.social.declineJoinRequest(myCrew.id, userId);
      toast.success('Request declined.');
      fetchCrewDetails(myCrew.id);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleInvite = async (platform?: string) => {
    const shareUrl = window.location.origin;
    const text = `Join me on FinTeens! Use my referral code ${referralCode} to get a bonus when you start saving. ${shareUrl}`;
    
    if (platform === 'whatsapp') {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`);
    } else if (platform === 'discord') {
      navigator.clipboard.writeText(text);
      toast.success('Invite link copied! Share it on Discord.');
    } else if (platform === 'copy') {
      navigator.clipboard.writeText(text);
      toast.success('Referral link copied to clipboard!');
    } else if (navigator.share) {
      try {
        await navigator.share({
          title: 'FinTeens Invite',
          text: text,
          url: shareUrl,
        });
      } catch (err) {
        console.error('Error sharing:', err);
      }
    } else {
      navigator.clipboard.writeText(text);
      toast.success('Referral link copied to clipboard!');
    }
  };

  // Removed SocialPage Debug log to reduce clutter
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-gold" size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold text-main-text mb-2">Social Hub</h1>
            <p className="text-muted-text text-sm">Connect with friends and challenge them to financial duels.</p>
          </div>
          <button 
            onClick={() => {
              fetchSocialData();
            }}
            className="p-2 rounded-xl bg-main-text/5 border border-main-text/10 hover:bg-main-text/10 text-muted-text hover:text-main-text transition-all"
            title="Refresh Data"
          >
            <RefreshCw className={refreshing ? "animate-spin" : ""} size={20} />
          </button>
        </div>
        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-3 px-6 py-3 rounded-2xl bg-main-text/5 border border-white/10 hover:bg-white/10 transition-colors">
            <Swords size={18} className={cn(dailyDuelsCount >= dailyDuelLimit ? "text-red-400" : "text-gold")} />
            <span className="text-sm font-bold text-main-text">
              Duels: <span className={cn(dailyDuelsCount >= dailyDuelLimit ? "text-red-400" : "text-main-text")}>{dailyDuelsCount}/{dailyDuelLimit}</span>
            </span>
          </div>
          {weeklyRecap && (hasViewedRecap || new Date().getDay() !== 6) && (
            <button 
              onClick={() => setShowRecap(true)}
              className="flex items-center gap-2 glass rounded-2xl px-4 py-3 border border-gold/20 text-gold font-bold hover:bg-gold/10 transition-all"
              title="View Weekly Recap"
            >
              <Trophy size={18} />
              <span className="hidden md:inline">Weekly Recap</span>
            </button>
          )}
          <button 
            onClick={() => setShowInviteModal(true)}
            className="flex items-center gap-2 bg-emerald-500 text-white rounded-2xl px-6 py-3 font-bold hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-500/20"
          >
            <UserPlus size={20} />
            Invite Friends
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
        <button 
          onClick={() => setCurrentView('overview')}
          className={clsx(
            "px-6 py-3 rounded-2xl font-bold text-sm transition-all whitespace-nowrap flex items-center gap-2 relative",
            currentView === 'overview' 
              ? "bg-gold text-navy-900 shadow-lg shadow-gold/20" 
              : "bg-white/5 text-muted-text hover:bg-white/10"
          )}
        >
          <Layout size={18} />
          Overview
          {socialNotificationCount > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] flex items-center justify-center rounded-full border-2 border-navy-900">
              {socialNotificationCount}
            </span>
          )}
        </button>
        <button 
          onClick={() => setCurrentView('crew_hub')}
          className={clsx(
            "px-6 py-3 rounded-2xl font-bold text-sm transition-all whitespace-nowrap flex items-center gap-2",
            currentView === 'crew_hub' 
              ? "bg-blue-400 text-navy-900 shadow-lg shadow-blue-400/20" 
              : "bg-white/5 text-muted-text hover:bg-white/10"
          )}
        >
          <Trophy size={18} />
          Crew Hub
        </button>
        <button 
          onClick={() => {
            setCurrentView('leaderboard');
            fetchGlobalLeaderboard();
          }}
          className={clsx(
            "px-6 py-3 rounded-2xl font-bold text-sm transition-all whitespace-nowrap flex items-center gap-2",
            currentView === 'leaderboard' 
              ? "bg-purple-500 text-white shadow-lg shadow-purple-500/20" 
              : "bg-white/5 text-muted-text hover:bg-white/10"
          )}
        >
          <Medal size={18} />
          Leaderboard
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-8 items-start">
        <div className="flex-1 w-full min-w-0 space-y-8">
          {pendingChallenges.length > 0 && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              className="lg:hidden animate-in fade-in slide-in-from-top-4"
            >
              <button 
                onClick={() => setCurrentView('overview')}
                className="w-full flex items-center justify-between p-4 bg-gold rounded-2xl text-navy-900 font-bold border border-gold/20"
              >
                <div className="flex items-center gap-3">
                  <div className="bg-navy-900/10 p-2 rounded-xl">
                    <Swords size={20} />
                  </div>
                  <span className="text-sm">You have {pendingChallenges.length} pending duel {pendingChallenges.length === 1 ? 'request' : 'requests'}!</span>
                </div>
                <div className="bg-navy-900 text-white rounded-full w-6 h-6 flex items-center justify-center text-[10px]">
                  {pendingChallenges.length}
                </div>
              </button>
            </motion.div>
          )}

    {/* Crew Hub Search Bar */}
      {currentView === 'crew_hub' && (
        <div className="max-w-4xl mx-auto mb-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="relative group">
            <div className="absolute inset-y-0 left-6 flex items-center pointer-events-none">
              <Search className="text-muted-text group-focus-within:text-blue-400 transition-colors" size={20} />
            </div>
            <input 
              type="text"
              placeholder="Search for crews by name or tag..."
              value={crewSearchQuery}
              onChange={(e) => setCrewSearchQuery(e.target.value)}
              className="w-full bg-white/5 border-2 border-white/10 rounded-3xl pl-16 pr-6 py-5 text-lg text-main-text focus:outline-none focus:border-blue-400/50 focus:bg-white/10 transition-all shadow-2xl backdrop-blur-xl"
            />
            <div className="absolute inset-y-0 right-4 flex items-center gap-2">
              {!myCrew && (
                <button 
                  onClick={() => setShowCrewModal(true)}
                  className="px-6 py-3 rounded-2xl bg-blue-400 text-navy-900 font-bold text-sm hover:bg-blue-300 transition-all shadow-lg shadow-blue-400/20 flex items-center gap-2"
                >
                  <Plus size={18} />
                  Create Crew
                </button>
              )}
            </div>
          </div>
        </div>
      )}

    {/* My Crew Section (Top Priority when in a crew) */}
      {myCrew && currentView === 'crew_hub' && (
        <section ref={myCrewRef} className={cn(
          "glass rounded-[2.5rem] p-0 border-2 overflow-hidden relative mb-12 shadow-2xl transition-all duration-700",
          COLOR_MAP[myCrew.banner_url || 'bg-blue-500']?.border || 'border-blue-400/20',
          COLOR_MAP[myCrew.banner_url || 'bg-blue-500']?.shadow || 'shadow-blue-400/10'
        )}>
          {/* Dynamic Background Overlay */}
          <div className={cn(
            "absolute inset-0 opacity-10 transition-colors duration-700",
            myCrew.banner_url || 'bg-blue-500'
          )} />
          
          <div className={cn(
            "absolute top-0 right-0 w-96 h-96 rounded-full blur-3xl -mr-48 -mt-48 opacity-50 transition-colors duration-700",
            COLOR_MAP[myCrew.banner_url || 'bg-blue-500']?.glow || 'bg-blue-400/5'
          )} />
          
          <div className="relative z-10 flex flex-col lg:flex-row h-[980px] rounded-[3rem] overflow-hidden shadow-3xl bg-navy-900/40 backdrop-blur-md border border-white/10">
            {/* Left Column: Crew Identity & Actions (The "Club Info" side) */}
            <div className="lg:w-1/3 p-8 bg-white/5 border-r border-white/10 flex flex-col">
              <div className="flex flex-col items-center text-center gap-6 mb-8">
                <div className={cn(
                  "w-40 h-40 rounded-[3rem] flex items-center justify-center font-bold text-5xl border-4 shadow-2xl transform hover:scale-105 transition-transform duration-500 relative group",
                  COLOR_MAP[myCrew.banner_url || 'bg-blue-500']?.bg || 'bg-blue-400/20',
                  COLOR_MAP[myCrew.banner_url || 'bg-blue-500']?.text || 'text-blue-400',
                  COLOR_MAP[myCrew.banner_url || 'bg-blue-500']?.border || 'border-blue-400/30',
                  COLOR_MAP[myCrew.banner_url || 'bg-blue-500']?.shadow || 'shadow-blue-400/20'
                )}>
                  <span className="relative z-10">{myCrew.badge_url || myCrew.tag || myCrew.name.slice(0, 2).toUpperCase()}</span>
                  {myCrew.members?.find((m: any) => m.user_id === user.id)?.role === 'President' && (
                    <button 
                      onClick={() => {
                        setEditCrewMotto(myCrew.motto || '');
                        setEditCrewIcon(myCrew.badge_url || '🛡️');
                        setEditCrewColor(myCrew.banner_url || 'bg-blue-500');
                        setShowEditCrewModal(true);
                      }}
                      className="absolute -top-2 -right-2 p-3 rounded-2xl bg-gold text-navy-900 shadow-xl opacity-0 group-hover:opacity-100 transition-all hover:scale-110 z-20"
                    >
                      <Pencil size={18} />
                    </button>
                  )}
                </div>
                <div className="space-y-3">
                  <div className="flex flex-col items-center gap-2">
                    <h3 className="text-4xl font-display font-bold text-main-text leading-tight tracking-tight">{myCrew.name}</h3>
                    <span className="bg-blue-400 text-navy-900 px-4 py-1 rounded-xl text-sm font-mono font-bold shadow-lg shadow-blue-400/20">[{myCrew.tag}]</span>
                  </div>
                  <p className="text-lg text-muted-text italic leading-relaxed max-w-xs mx-auto">"{myCrew.motto || 'No motto set.'}"</p>
                </div>
              </div>

              <div className="flex-1 space-y-6">
                {/* Crew Level Progress */}
                <div className="space-y-3 p-4 bg-white/5 rounded-2xl border border-white/10">
                  <div className="flex justify-between items-end">
                    <div>
                      <span className={cn(
                        "text-[10px] font-bold uppercase tracking-[0.2em] px-2 py-0.5 rounded",
                        getCrewRank(myCrew.xp || 0).bg,
                        getCrewRank(myCrew.xp || 0).color
                      )}>
                        {getCrewRank(myCrew.xp || 0).name}
                      </span>
                      <div className="flex items-center gap-1 mt-1 group relative">
                        <Trophy size={10} className="text-amber-400" />
                        <span className="text-xs font-bold text-main-text">{myCrew.xp || 0} XP</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-bold text-blue-400">{(myCrew.xp || 0) % 5000} / 5,000 XP</span>
                    </div>
                  </div>
                  <div className="h-3 bg-navy-950 rounded-full overflow-hidden border border-white/5 p-0.5">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, ((myCrew.xp || 0) % 5000) / 50)}%` }}
                      className="h-full bg-gradient-to-r from-blue-400 to-blue-600 rounded-full"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  <button 
                    onClick={() => setShowCrewDuelModal(true)}
                    className="w-full py-5 rounded-2xl bg-gold text-navy-900 font-bold text-base flex items-center justify-center gap-3 hover:scale-[1.02] active:scale-95 transition-all border border-gold/20 group"
                  >
                    <Swords size={24} className="group-hover:rotate-12 transition-transform" />
                    Crew Duels
                  </button>
                  
                  <button 
                    onClick={() => setShowCrewInviteModal(true)}
                    className="w-full py-4 rounded-2xl bg-blue-400/10 text-blue-400 font-bold text-sm border border-blue-400/20 hover:bg-blue-400/20 transition-all flex items-center justify-center gap-2"
                  >
                    <UserPlus size={20} />
                    Invite Friends
                  </button>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-white/10">
                <button 
                  onClick={() => setShowLeaveConfirm(true)}
                  className="w-full py-4 rounded-2xl bg-red-500 text-white font-bold text-sm hover:bg-red-600 transition-all shadow-lg shadow-red-500/20 flex items-center justify-center gap-2"
                >
                  <LogOut size={18} />
                  {(myCrew.members?.find((m: any) => m.user_id === user.id)?.role === 'President') ? 'Disband Crew' : 'Leave Crew'}
                </button>
              </div>
            </div>

            {/* Right Column: Tabs (Members & Chat) */}
            <div className="lg:w-2/3 flex flex-col h-full">
              {/* Tabs Header */}
              <div className="px-8 pt-8 flex items-center gap-4 flex-shrink-0">
                <button 
                  onClick={() => setActiveCrewTab('members')}
                  className={clsx(
                    "px-6 py-3 rounded-t-2xl font-bold text-sm transition-all flex items-center gap-2 border-b-2",
                    activeCrewTab === 'members' 
                      ? "bg-white/5 text-blue-400 border-blue-400" 
                      : "text-muted-text border-transparent hover:text-main-text"
                  )}
                >
                  <Users size={18} />
                  Members ({myCrew.members?.length || 0})
                </button>
                <button 
                  onClick={() => setActiveCrewTab('chat')}
                  className={clsx(
                    "px-6 py-3 rounded-t-2xl font-bold text-sm transition-all flex items-center gap-2 border-b-2",
                    activeCrewTab === 'chat' 
                      ? "bg-white/5 text-blue-400 border-blue-400" 
                      : "text-muted-text border-transparent hover:text-main-text"
                  )}
                >
                  <MessageCircle size={18} />
                  Chat
                </button>
              </div>

              <div className="flex-1 flex flex-col bg-white/5 mx-8 mb-8 rounded-b-[2.5rem] rounded-tr-[2.5rem] border border-white/10 overflow-hidden shadow-2xl min-h-0">
                {activeCrewTab === 'members' ? (
                  <div className="flex-1 flex flex-col min-h-0">
                    <div className="p-6 border-b border-white/5 bg-white/5 flex items-center justify-between">
                      <h3 className="text-sm font-bold text-main-text uppercase tracking-[0.2em]">Crew Roster</h3>
                      <div className="flex items-center gap-8">
                        <div className="text-center">
                          <span className="block text-[8px] font-bold text-muted-text uppercase tracking-widest mb-1">Total XP</span>
                          <span className="text-lg font-display font-bold text-blue-400">{myCrew.xp?.toLocaleString() || 0}</span>
                        </div>
                        <div className="text-center">
                          <span className="block text-[8px] font-bold text-muted-text uppercase tracking-widest mb-1">Global Rank</span>
                          <span className="text-lg font-display font-bold text-gold">#{myCrew.rank || '-'}</span>
                        </div>
                        <div className="text-center">
                          <span className="block text-[8px] font-bold text-muted-text uppercase tracking-widest mb-1">Club Wins</span>
                          <span className="text-lg font-display font-bold text-emerald-400">{myCrew.wins || 0}</span>
                        </div>
                        <div className="text-center">
                          <span className="block text-[8px] font-bold text-muted-text uppercase tracking-widest mb-1">Achievements</span>
                          <span className="text-lg font-display font-bold text-purple-400">{myCrew.achievements?.length || 0}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex-1 overflow-y-auto p-6 space-y-3 custom-scrollbar">
                      {myCrew.members?.sort((a: any, b: any) => {
                        const roles = { 'President': 0, 'Vice President': 1, 'Executive': 2, 'Member': 3 };
                        return (roles[a.role as keyof typeof roles] || 3) - (roles[b.role as keyof typeof roles] || 3);
                      }).map((member: any) => {
                        const isFriend = friends.some(f => f.id === member.user_id);
                        const hasSentRequest = sentRequests.some(r => r.receiver_id === member.user_id);
                        const isMe = member.user_id === user.id;
                        
                        return (
                          <div 
                            key={member.user_id} 
                            className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/5 hover:border-white/10 transition-all group cursor-pointer"
                            onClick={() => {
                              setSelectedUserProfile({
                                ...member,
                                ...member.user,
                                id: member.user_id,
                                username: member.user?.username || member.username,
                                display_name: member.user?.display_name || member.display_name,
                                current_avatar: member.user?.current_avatar || member.stats?.current_avatar || member.current_avatar,
                                current_frame: member.stats?.current_frame || member.user?.current_frame || member.current_frame,
                                xp: member.stats?.xp || member.user?.xp || member.xp_contributed
                              });
                            }}
                          >
                            <div className="flex items-center gap-4">
                                <UserAvatar 
                                  user={{
                                    ...member.user,
                                    id: member.user_id,
                                    username: member.user?.username || member.username || 'user',
                                    current_avatar: member.user?.current_avatar || member.stats?.current_avatar || member.current_avatar || '🦁',
                                    current_frame: member.stats?.current_frame || member.user?.current_frame || member.current_frame || 'Bronze Ring'
                                  }} 
                                  size="md" 
                                />
                                <div>
                                  <div className="flex flex-col">
                                    <h4 className="text-xl font-bold text-main-text leading-tight">{member.user?.display_name || member.user?.username || member.username || 'Unknown'}</h4>
                                    <p className="text-xs text-muted-text font-medium text-left">@{member.user?.username || member.username || 'user'}</p>
                                  <span className={clsx(
                                    "text-[10px] font-bold uppercase tracking-widest mt-1 text-left",
                                    member.role === 'President' ? "text-gold" :
                                    member.role === 'Vice President' ? "text-blue-400" :
                                    member.role === 'Executive' ? "text-purple-400" : "text-muted-text"
                                  )}>
                                    {member.role}
                                  </span>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-4" onClick={e => e.stopPropagation()}>
                              <div className="text-right">
                                <span className="block text-[8px] font-bold text-muted-text uppercase tracking-widest">Rank</span>
                                <span className={clsx(
                                  "text-xs font-bold",
                                  member.role === 'President' ? "text-gold" : "text-emerald-400"
                                )}>
                                  {member.role}
                                </span>
                              </div>
                              {!isMe && (
                                <div className="flex items-center gap-2">
                                  {(myCrew.members?.find((m: any) => m.user_id === user.id)?.role === 'President' || 
                                    myCrew.members?.find((m: any) => m.user_id === user.id)?.role === 'Vice President') && (
                                    <button 
                                      onClick={() => {
                                        setSelectedMemberForAction(member);
                                        setShowMemberActionMenu(true);
                                      }}
                                      className="p-2 rounded-xl bg-white/5 text-muted-text hover:text-blue-400 hover:bg-blue-400/10 transition-all"
                                    >
                                      <Settings size={16} />
                                    </button>
                                  )}
                                  {!isFriend && !hasSentRequest && (
                                    <button 
                                      onClick={() => sendFriendRequest(member.user_id)}
                                      className="p-2 rounded-xl bg-white/5 text-muted-text hover:text-emerald-400 hover:bg-emerald-400/10 transition-all"
                                      title="Add Friend"
                                    >
                                      <UserPlus size={16} />
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col min-h-0">
                    <div className="px-8 py-5 border-b border-white/5 bg-white/5 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-400/20 rounded-lg">
                          <MessageCircle size={20} className="text-blue-400" />
                        </div>
                        <h3 className="text-sm font-bold text-main-text uppercase tracking-[0.2em]">Crew Chat</h3>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-[10px] font-bold text-muted-text uppercase tracking-widest">
                          {myCrew.members?.length || 0} Online
                        </span>
                        <div className="w-2 h-2 rounded-full bg-emerald-400" />
                      </div>
                    </div>
                
                    <div 
                      ref={chatContainerRef}
                      className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar"
                    >
                      {/* Join Requests for Admins */}
                      {isPresidentOrVP && myCrew.members?.some((m: any) => m.status === 'pending') && (
                        <div className="space-y-4 mb-8">
                          <h4 className="text-[10px] font-bold text-gold uppercase tracking-[0.2em] px-1">Join Requests</h4>
                          {myCrew.members.filter((m: any) => m.status === 'pending').map((request: any) => (
                            <div key={request.user_id} className="bg-gold/10 border border-gold/20 rounded-2xl p-4 flex items-center justify-between">
                              <div 
                                className="flex items-center gap-3 cursor-pointer"
                                onClick={() => {
                                  if (request.user) {
                                    setSelectedUserProfile({
                                      ...request.user,
                                      current_avatar: request.user.current_avatar,
                                      current_frame: request.user.current_frame,
                                      current_title: request.user.current_title
                                    });
                                  }
                                }}
                              >
                                <UserAvatar 
                                  user={{ 
                                    ...request.user,
                                    id: request.user_id, 
                                    username: request.user?.username || request.username || 'user',
                                    current_avatar: request.user?.current_avatar || '🦁',
                                    current_frame: request.user?.current_frame || 'Bronze Ring'
                                  }} 
                                  size="sm" 
                                />
                                <div>
                                  <p className="text-sm font-bold text-main-text">{request.user?.display_name || request.user?.username || request.username || 'New User'}</p>
                                  <p className="text-[10px] text-muted-text">@{request.user?.username || request.username || 'user'}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <button 
                                  onClick={() => handleAcceptJoinRequest(request.user_id)}
                                  className="p-2 rounded-xl bg-emerald-500 text-navy-900 hover:bg-emerald-400 transition-all"
                                  title="Accept"
                                >
                                  <Check size={16} />
                                </button>
                                <button 
                                  onClick={() => handleDeclineJoinRequest(request.user_id)}
                                  className="p-2 rounded-xl bg-red-500 text-white hover:bg-red-400 transition-all"
                                  title="Decline"
                                >
                                  <X size={16} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {crewChat.map(msg => {
                        const isMe = msg.user_id === user.id;
                        return (
                          <div key={msg.id} className={`flex gap-3 ${isMe ? 'flex-row-reverse' : 'flex-row'} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
                            <div className="flex-shrink-0 mt-1">
                              <UserAvatar 
                                user={{ 
                                  id: msg.user_id, 
                                  username: msg.username || 'user', 
                                  current_avatar: msg.current_avatar || '🦁',
                                  current_frame: msg.current_frame || 'Bronze Ring'
                                }} 
                                size="sm" 
                              />
                            </div>
                            <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} max-w-[80%]`}>
                              <div className="flex items-center gap-2 mb-1 px-1">
                                <span className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">
                                  {isMe ? 'You' : (msg.display_name || msg.username || 'Unknown')}
                                </span>
                                <span className="text-[8px] text-muted-text">{new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                              </div>
                              <div className={clsx(
                                "max-w-full px-5 py-3 rounded-2xl text-sm shadow-lg",
                                isMe 
                                  ? "bg-blue-600 text-white rounded-tr-none" 
                                  : "bg-white/10 text-main-text rounded-tl-none border border-white/5"
                              )}>
                                {msg.message}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      {crewChat.length === 0 && (
                        <div className="h-full flex flex-col items-center justify-center text-center p-8">
                          <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4">
                            <MessageCircle size={32} className="text-muted-text opacity-20" />
                          </div>
                          <p className="text-muted-text text-sm">No messages yet. Start the conversation!</p>
                        </div>
                      )}
                      <div ref={chatEndRef} />
                    </div>

                    <div className="p-6 bg-white/5 border-t border-white/5">
                      <div className="relative">
                        <input 
                          type="text"
                          placeholder="Type a message..."
                          value={chatMessage}
                          onChange={(e) => setChatMessage(e.target.value)}
                          onKeyPress={(e) => e.key === 'Enter' && handleSendChat()}
                          className="w-full bg-navy-950/50 border border-white/10 rounded-2xl pl-6 pr-14 py-4 text-sm text-main-text focus:outline-none focus:border-blue-400/50 transition-all shadow-inner"
                        />
                        <button 
                          onClick={handleSendChat}
                          disabled={!chatMessage.trim() || sendingChat}
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-3 rounded-xl bg-blue-400 text-navy-900 hover:bg-blue-300 transition-all disabled:opacity-50 disabled:hover:bg-blue-400 shadow-lg"
                        >
                          {sendingChat ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Browse Crews (Part of Crew Hub) */}
      {currentView === 'crew_hub' && (
        <section className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-1000 pb-20">
          <div className="text-center space-y-4">
            <h2 className="text-3xl font-display font-bold text-main-text">Browse Other Crews</h2>
            <p className="text-muted-text">Find a crew that matches your financial goals and join the community.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {loadingCrews ? (
              <div className="col-span-full py-20 text-center">
                <Loader2 className="animate-spin text-gold mx-auto mb-4" size={48} />
                <p className="text-muted-text">Recruiting crews...</p>
              </div>
            ) : !hasFetchedCrews && crewSearchQuery.length < 2 ? (
              <div className="col-span-full py-20 text-center glass rounded-3xl border-dashed border-2 border-white/10">
                <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-4">
                  <Search size={32} className="text-muted-text opacity-20" />
                </div>
                <p className="text-muted-text">Enter at least 2 characters to search for crews.</p>
              </div>
            ) : (
              <>
                {crews.filter(c => 
                  (c.name.toLowerCase().includes(crewSearchQuery.toLowerCase()) || 
                  c.tag?.toLowerCase().includes(crewSearchQuery.toLowerCase())) &&
                  (!myCrew || c.id !== myCrew.id)
                ).length > 0 ? (
                  crews.filter(c => 
                    (c.name.toLowerCase().includes(crewSearchQuery.toLowerCase()) || 
                    c.tag?.toLowerCase().includes(crewSearchQuery.toLowerCase())) &&
                    (!myCrew || c.id !== myCrew.id)
                  ).map(crew => (
                    <CrewItem 
                      key={crew.id} 
                      crew={crew} 
                      userId={user.id} 
                      onChallenge={isPresidentOrVP ? handleSendCrewDuel : undefined}
                      onSelect={async (c) => {
                        setSelectedCrew(c);
                        setShowCrewDetailModal(true);
                        // Fetch full member details only when a crew is selected
                        if (!c.members || c.members.length === 0) {
                          try {
                            const members = await api.social.getCrewMembers(c.id);
                            setSelectedCrew(prev => prev && prev.id === c.id ? { ...prev, members } : prev);
                            // Also update the main crews list so we don't fetch again
                            setCrews(prev => prev.map(item => item.id === c.id ? { ...item, members } : item));
                          } catch (err) {
                            console.error('Error fetching crew members:', err);
                          }
                        }
                      }}
                    />
                  ))
                ) : (
                  <div className="col-span-full py-20 text-center glass rounded-3xl border-dashed border-2 border-white/10">
                    <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-4">
                      <Users size={32} className="text-muted-text opacity-20" />
                    </div>
                    <p className="text-muted-text">
                      {crewSearchQuery ? `No crews found matching "${crewSearchQuery}"` : "No crews found. Why not create one?"}
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      )}

      {/* Main Content Grid */}
      
      {/* Member Action Modal */}
      {showMemberActionMenu && selectedMemberForAction && createPortal(
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-navy-950/90 backdrop-blur-md">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            className="glass w-full max-w-sm rounded-[2.5rem] p-8 relative overflow-hidden border-2 border-white/10"
          >
            <div className="text-center mb-8">
              <div className="mb-4">
                <UserAvatar user={selectedMemberForAction.user} size="lg" />
              </div>
              <h3 className="text-2xl font-display font-bold text-main-text">
                {selectedMemberForAction.user?.username}
              </h3>
              <p className="text-xs text-muted-text uppercase tracking-widest font-bold mt-1">
                Current Role: <span className="text-blue-400">{selectedMemberForAction.role}</span>
              </p>
            </div>

            <div className="space-y-3">
              {/* Promotion Logic */}
              {(myCrew.members?.find((m: any) => m.user_id === user.id)?.role === 'President' || 
                (myCrew.members?.find((m: any) => m.user_id === user.id)?.role === 'Vice President' && 
                 selectedMemberForAction.role !== 'Vice President' && 
                 selectedMemberForAction.role !== 'President' &&
                 selectedMemberForAction.role !== 'Executive' // VPs can only promote to Executive or VP? 
                 // Let's stick to: VPs can promote Members to Executive. 
                 // President can promote anyone.
                )) && selectedMemberForAction.role !== 'President' && (
                <button 
                  onClick={() => handleMemberAction('promote')}
                  className="w-full py-4 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold hover:bg-emerald-500 hover:text-white transition-all flex items-center justify-center gap-2"
                >
                  <ArrowUpCircle size={18} />
                  Promote Member
                </button>
              )}
              
              {/* Demote Logic */}
              {(myCrew.members?.find((m: any) => m.user_id === user.id)?.role === 'President' || 
                (myCrew.members?.find((m: any) => m.user_id === user.id)?.role === 'Vice President' && 
                 selectedMemberForAction.role !== 'Vice President' && 
                 selectedMemberForAction.role !== 'President'
                )) && selectedMemberForAction.role !== 'Member' && (
                <button 
                  onClick={() => handleMemberAction('demote')}
                  className="w-full py-4 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20 font-bold hover:bg-amber-500 hover:text-white transition-all flex items-center justify-center gap-2"
                >
                  <ArrowDownCircle size={18} />
                  Demote Member
                </button>
              )}

              {/* Kick Logic */}
              {(myCrew.members?.find((m: any) => m.user_id === user.id)?.role === 'President' || 
                (myCrew.members?.find((m: any) => m.user_id === user.id)?.role === 'Vice President' && 
                 selectedMemberForAction.role !== 'Vice President' && 
                 selectedMemberForAction.role !== 'President'
                )) && selectedMemberForAction.role !== 'President' && (
                <div className="pt-4 mt-4 border-t border-white/5">
                  <button 
                    onClick={() => handleMemberAction('kick')}
                    className="w-full py-4 rounded-2xl bg-red-500 text-white font-bold hover:bg-red-600 transition-all flex items-center justify-center gap-2 shadow-lg shadow-red-500/20"
                  >
                    <UserX size={18} />
                    Kick from Crew
                  </button>
                </div>
              )}

              <button 
                onClick={() => {
                  setShowMemberActionMenu(false);
                  setSelectedMemberForAction(null);
                }}
                className="w-full py-4 rounded-2xl bg-white/5 text-muted-text font-bold hover:bg-white/10 transition-all text-sm mt-4"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        </div>,
        document.body
      )}

      {/* Transfer Confirmation Modal */}
      {showTransferConfirmation && selectedMemberForAction && createPortal(
        <div className="fixed inset-0 z-[250] flex items-center justify-center p-6 bg-red-950/20 backdrop-blur-xl">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass w-full max-w-sm rounded-[2.5rem] p-8 border-2 border-red-500/20 shadow-[0_0_50px_rgba(239,68,68,0.2)]"
          >
            <div className="w-16 h-16 rounded-3xl bg-red-500/20 flex items-center justify-center text-red-500 mx-auto mb-6">
              <ShieldAlert size={32} />
            </div>
            
            <h3 className="text-2xl font-display font-bold text-main-text text-center mb-4">Transfer Presidency?</h3>
            <p className="text-sm text-muted-text text-center mb-8 leading-relaxed">
              Warning: Promoting <span className="text-white font-bold">{selectedMemberForAction.user?.username}</span> to President will transfer crew ownership to them. You will become a <span className="text-blue-400 font-bold">Vice President</span>.
            </p>

            <div className="space-y-3">
              <button 
                onClick={() => handleMemberAction('promote', true)}
                className="w-full py-4 rounded-2xl bg-red-500 text-white font-bold hover:bg-red-600 transition-all shadow-lg shadow-red-500/20"
              >
                Confirm Transfer
              </button>
              <button 
                onClick={() => setShowTransferConfirmation(false)}
                className="w-full py-4 rounded-2xl bg-white/5 text-muted-text font-bold hover:bg-white/10 transition-all"
              >
                Go Back
              </button>
            </div>
          </motion.div>
        </div>,
        document.body
      )}

      {/* Challenge Type Selector Modal */}
      {challengeSelector && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-main-bg/90 backdrop-blur-md">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass w-full max-w-xl rounded-3xl p-8 relative overflow-hidden"
          >
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-2xl font-display font-bold text-main-text">Challenge {challengeSelector.friendName}</h3>
              <button onClick={() => setChallengeSelector(null)} className="text-muted-text hover:text-main-text">
                <X size={24} />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button
                onClick={() => createChallenge(challengeSelector.friendId, 'quiz')}
                className="p-6 rounded-2xl bg-main-text/5 border border-main-text/10 hover:border-gold/50 transition-all text-left group"
              >
                <Brain className="text-gold mb-4" size={32} />
                <h4 className="text-lg font-bold text-main-text mb-2">Quiz Duel</h4>
                <p className="text-xs text-muted-text">Test your financial knowledge with 5 quick questions.</p>
              </button>

              <button
                onClick={() => createChallenge(challengeSelector.friendId, 'budget_draft')}
                className="p-6 rounded-2xl bg-main-text/5 border border-main-text/10 hover:border-gold/50 transition-all text-left group"
              >
                <TrendingUp className="text-emerald-400 mb-4" size={32} />
                <h4 className="text-lg font-bold text-main-text mb-2">Expense Claim</h4>
                <p className="text-xs text-muted-text">Strategic drafting with hidden costs and steal mechanics.</p>
              </button>
            </div>
          </motion.div>
        </div>,
        document.body
      )}

      {/* Budget Showdown Modal */}
      {activeDraftGame && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6 bg-main-bg/95 backdrop-blur-xl overflow-y-auto">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass w-full max-w-5xl rounded-[2.5rem] p-6 md:p-10 relative overflow-hidden"
          >
            {/* Header / Info */}
            <div className="flex flex-col md:flex-row items-center justify-between mb-8 gap-4">
              <div>
                <h3 className="text-3xl font-display font-bold text-main-text pb-1">Expense Claim Duel</h3>
                <div className="flex items-center gap-3">
                  <span className="px-3 py-1 bg-gold/10 text-gold text-[10px] font-bold uppercase rounded-full">Phase: {activeDraftGame.status}</span>
                  <div className="group relative">
                    <p className="text-muted-text text-sm cursor-help hover:text-gold transition-colors underline decoration-dotted">How to win? ℹ️</p>
                    <div className="absolute top-8 left-0 w-64 p-4 bg-navy-900 border border-white/10 rounded-2xl shadow-2xl opacity-0 group-hover:opacity-100 pointer-events-none transition-all z-50 text-[10px] space-y-2 leading-relaxed">
                      <p className="font-bold text-gold uppercase tracking-widest">Goal:</p>
                      <p>Claim expenses to build a high-value budget while staying UNDER your hidden monthly income.</p>
                      <p className="font-bold text-gold uppercase tracking-widest">Turn based:</p>
                      <p>You and your opponent take turns claiming items from the shared pool.</p>
                      <p className="font-bold text-gold uppercase tracking-widest">Strategy:</p>
                      <p>Items have "true costs" (revealed at the end). At Turn 6, use CALL to guess if your opponent is over-budget for bonus points!</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-6">
                <div className="text-center group">
                  <p className="text-[10px] text-muted-text uppercase font-bold tracking-widest mb-1">Your Budget</p>
                  <p className="text-2xl font-display font-bold text-gold group-hover:scale-110 transition-transform">{currency}{activeDraftGame.income.toLocaleString()}</p>
                </div>
                <div className="w-px h-10 bg-white/10" />
                <div className="text-center">
                  <p className="text-[10px] text-muted-text uppercase font-bold tracking-widest mb-1">Opponent</p>
                  <p className="text-lg font-display font-bold text-main-text">{activeDraftGame.opponentUsername}</p>
                </div>
              </div>
            </div>

            {activeDraftGame.status === 'drafting' && (
              <>
                {/* Turn Banner */}
                <div className={`w-full py-3 mb-8 rounded-2xl text-center font-bold text-sm tracking-wide transition-colors ${
                  String(activeDraftGame.turn) === String(user.id) 
                    ? 'bg-gold text-navy-900 animate-pulse' 
                    : 'bg-white/5 text-muted-text'
                }`}>
                  {String(activeDraftGame.turn) === String(user.id) ? "IT'S YOUR TURN TO CLAIM AN EXPENSE" : `WAITING FOR ${activeDraftGame.opponentUsername}...`}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Left: Opponent Draft */}
                  <div className="space-y-4 order-2 lg:order-1">
                    <div className="flex items-center justify-between px-2">
                       <h4 className="text-xs font-bold text-muted-text uppercase tracking-wider">{activeDraftGame.opponentUsername}'s Picks</h4>
                       <div className="flex gap-1">
                         {(activeDraftGame.isSender ? activeDraftGame.callB : activeDraftGame.callA) && (
                           <span className="px-2 py-0.5 bg-blue-500/20 text-blue-400 text-[8px] font-bold rounded">CALL MADE</span>
                         )}
                       </div>
                    </div>
                    <div className="glass rounded-2xl p-4 min-h-[300px] border-white/5 space-y-2">
                      {activeDraftGame.expenses.filter((e: any) => 
                        (activeDraftGame.isSender ? activeDraftGame.selectionsB : activeDraftGame.selectionsA).includes(e.id)
                      ).map((item: any) => (
                        <div key={item.id} className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/5">
                          <span className="text-sm font-medium text-main-text">{item.name}</span>
                          <span className="text-sm font-mono text-muted-text">{currency}{item.listedCost}</span>
                        </div>
                      ))}
                      {activeDraftGame.expenses.filter((e: any) => 
                        (activeDraftGame.isSender ? activeDraftGame.selectionsB : activeDraftGame.selectionsA).includes(e.id)
                      ).length === 0 && (
                        <div className="h-full flex items-center justify-center opacity-20 py-10">
                          <p className="text-xs italic">No items claimed yet</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Center: Pool */}
                  <div className="space-y-4 order-1 lg:order-2 lg:col-span-1">
                    <h4 className="text-xs font-bold text-main-text uppercase tracking-wider text-center">Shared Expense Pool</h4>
                    <div className="grid grid-cols-1 gap-2 max-h-[450px] overflow-y-auto pr-2 custom-scrollbar">
                      {activeDraftGame.expenses.map((expense: any) => {
                        const isClaimed = !!expense.claimedBy;
                        const isMine = String(expense.claimedBy) === String(user.id);
                        const isTurn = String(activeDraftGame.turn) === String(user.id);
                        const canSteal = (activeDraftGame.isSender ? !activeDraftGame.stolenA : !activeDraftGame.stolenB) && isClaimed && !isMine;
                        
                        return (
                          <div 
                            key={expense.id}
                            className={cn(
                              "group relative p-4 rounded-2xl border transition-all duration-300",
                              isClaimed 
                                ? isMine ? "bg-emerald-500/10 border-emerald-500/30" : "bg-red-500/10 border-red-500/30 grayscale"
                                : "bg-white/5 border-white/10 hover:border-gold/50 hover:bg-white/[0.08]"
                            )}
                          >
                            <div className="flex items-center justify-between mb-3">
                              <div>
                                <p className="text-sm font-bold text-main-text">{expense.name}</p>
                                <p className="text-[10px] text-muted-text uppercase tracking-wider">{expense.type}</p>
                              </div>
                              <p className="text-lg font-mono font-bold text-gold">{currency}{expense.listedCost}</p>
                            </div>

                            <div className="flex gap-2">
                              {!isClaimed ? (
                                <button
                                  onClick={() => handleDraftAction({ type: 'claim', expenseId: expense.id })}
                                  disabled={!isTurn}
                                  className="flex-1 py-2 bg-gold text-navy-900 text-xs font-bold rounded-xl hover:opacity-90 transition-all disabled:opacity-30"
                                >
                                  Claim Expense
                                </button>
                              ) : (
                                <>
                                  <div className="flex-1 py-2 bg-white/10 text-white/40 text-xs font-bold rounded-xl text-center border border-white/5">
                                    {isMine ? 'Your Item' : `${activeDraftGame.opponentUsername}'s`}
                                  </div>
                                  {canSteal && isTurn && (
                                    <button
                                      onClick={() => handleDraftAction({ type: 'steal', expenseId: expense.id })}
                                      className="px-4 py-2 bg-blue-500 text-white text-xs font-bold rounded-xl hover:bg-blue-400 transition-all shadow-lg shadow-blue-500/20"
                                    >
                                      STEAL
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Right: Your Picks & Strategy */}
                  <div className="space-y-6 order-3">
                    <div className="space-y-4">
                      <h4 className="text-xs font-bold text-muted-text uppercase tracking-wider">Your Draft</h4>
                      <div className="glass rounded-2xl p-4 min-h-[200px] border-white/5 space-y-2">
                        {activeDraftGame.expenses.filter((e: any) => 
                          (activeDraftGame.isSender ? activeDraftGame.selectionsA : activeDraftGame.selectionsB).includes(e.id)
                        ).map((item: any) => (
                          <div key={item.id} className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/5">
                            <span className="text-sm font-medium text-main-text">{item.name}</span>
                            <span className="text-sm font-mono text-gold">{currency}{item.listedCost}</span>
                          </div>
                        ))}
                        <div className="pt-4 mt-2 border-t border-white/5 flex justify-between items-center px-1">
                          <span className="text-xs font-bold text-muted-text">Listed Total:</span>
                          <span className="text-lg font-mono font-bold text-main-text">
                            {currency}{activeDraftGame.expenses.filter((e: any) => 
                              (activeDraftGame.isSender ? activeDraftGame.selectionsA : activeDraftGame.selectionsB).includes(e.id)
                            ).reduce((a: number, b: any) => a + b.listedCost, 0).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-muted-text uppercase tracking-wider">Strategy Tools</h4>
                        <button 
                          onClick={() => fetchCoreSocialData(true)}
                          className="flex items-center gap-1 text-[8px] font-bold text-gold hover:text-white transition-colors"
                        >
                          <RefreshCw size={10} /> REFRESH SYNC
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-3 relative">
                        {activeDraftGame.turnCount < 6 && (
                          <div className="absolute inset-0 z-10 bg-main-bg/80 backdrop-blur-[1px] flex items-center justify-center rounded-2xl">
                             <p className="text-[9px] font-bold text-gold uppercase tracking-[0.2em] animate-pulse">Unlocks Turn 6</p>
                          </div>
                        )}
                        <button
                          disabled={activeDraftGame.turnCount < 6 || (activeDraftGame.isSender ? activeDraftGame.callA : activeDraftGame.callB)}
                          onClick={() => handleDraftAction({ type: 'call', guess: 'over' })}
                          className="flex flex-col items-center justify-center gap-2 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 transition-all group disabled:opacity-30"
                        >
                          <TrendingUp size={20} className="text-red-400 group-hover:scale-110 transition-transform" />
                          <span className="text-[10px] font-bold text-red-200 uppercase tracking-widest leading-none">THEY'RE OVER</span>
                        </button>
                        <button
                          disabled={activeDraftGame.turnCount < 6 || (activeDraftGame.isSender ? activeDraftGame.callA : activeDraftGame.callB)}
                          onClick={() => handleDraftAction({ type: 'call', guess: 'under' })}
                          className="flex flex-col items-center justify-center gap-2 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/20 transition-all group disabled:opacity-30"
                        >
                          <TrendingDown size={20} className="text-emerald-400 group-hover:scale-110 transition-transform" />
                          <span className="text-[10px] font-bold text-emerald-200 uppercase tracking-widest leading-none">THEY'RE UNDER</span>
                        </button>
                      </div>
                      <p className="text-[10px] text-muted-text text-center italic">Bet on whether your opponent is currently over their budget!</p>
                    </div>
                  </div>
                </div>
              </>
            )}

            {(activeDraftGame.status === 'revealing' || activeDraftGame.status === 'finished') && (
              <div className="space-y-8 animate-in fade-in zoom-in duration-500">
                <div className="text-center py-6">
                  <h4 className="text-4xl font-display font-bold text-main-text mb-2">The Moment of Truth</h4>
                  <p className="text-muted-text">Revealing hidden costs and calculating final scores...</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                   {/* Results Column - You */}
                   <div className="space-y-6">
                      <div className="flex items-center justify-between">
                         <h5 className="font-display font-bold text-xl text-main-text">Your Statement</h5>
                         <span className="text-xs font-mono text-muted-text">Budget: {currency}{activeDraftGame.income}</span>
                      </div>
                      <div className="space-y-3">
                         {activeDraftGame.expenses.filter((e: any) => 
                           (activeDraftGame.isSender ? activeDraftGame.selectionsA : activeDraftGame.selectionsB).includes(e.id)
                         ).map((item: any, idx: number) => {
                            const trueCost = item.listedCost * item.trueCostMultiplier;
                            return (
                              <motion.div 
                                initial={{ x: -20, opacity: 0 }}
                                animate={{ x: 0, opacity: 1 }}
                                transition={{ delay: idx * 0.2 }}
                                key={item.id} 
                                className="flex items-center justify-between p-4 glass rounded-2xl border-white/5"
                              >
                                <div>
                                  <p className="text-sm font-bold text-main-text">{item.name}</p>
                                  <p className="text-[10px] text-muted-text">Listed: {currency}{item.listedCost}</p>
                                </div>
                                <div className="text-right">
                                  <p className="text-lg font-mono font-bold text-gold">{currency}{Math.floor(trueCost).toLocaleString()}</p>
                                  <p className="text-[8px] text-red-400 font-bold uppercase">+{Math.round((item.trueCostMultiplier - 1) * 100)}% Var</p>
                                </div>
                              </motion.div>
                            );
                         })}
                      </div>
                   </div>

                   {/* Results Column - Opponent */}
                   <div className="space-y-6">
                      <div className="flex items-center justify-between">
                         <h5 className="font-display font-bold text-xl text-muted-text">{activeDraftGame.opponentUsername}'s Reality</h5>
                         <span className="text-xs font-mono text-muted-text">Budget: {currency}{(activeDraftGame.isSender ? activeDraftGame.incomeB : activeDraftGame.incomeA).toLocaleString()}</span>
                      </div>
                      <div className="space-y-3">
                         {activeDraftGame.expenses.filter((e: any) => 
                           (activeDraftGame.isSender ? activeDraftGame.selectionsB : activeDraftGame.selectionsA).includes(e.id)
                         ).map((item: any, idx: number) => {
                            const trueCost = item.listedCost * item.trueCostMultiplier;
                            return (
                              <motion.div 
                                initial={{ x: 20, opacity: 0 }}
                                animate={{ x: 0, opacity: 1 }}
                                transition={{ delay: idx * 0.2 + 0.5 }}
                                key={item.id} 
                                className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border-white/5 opacity-80"
                              >
                                <div>
                                  <p className="text-sm font-bold text-main-text">{item.name}</p>
                                  <p className="text-[10px] text-muted-text">Listed: {currency}{item.listedCost}</p>
                                </div>
                                <div className="text-right">
                                  <p className="text-lg font-mono font-bold text-main-text">{currency}{Math.floor(trueCost).toLocaleString()}</p>
                                  <p className="text-[8px] text-red-400/50 font-bold uppercase">+{Math.round((item.trueCostMultiplier - 1) * 100)}% Var</p>
                                </div>
                              </motion.div>
                            );
                         })}
                      </div>
                   </div>
                </div>

                <div className="pt-8 border-t border-white/10 flex flex-col items-center">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-10 w-full">
                    <div className="text-center">
                       <p className="text-[10px] text-muted-text uppercase font-bold mb-1">Your Total</p>
                       <p className="text-2xl font-mono font-bold text-main-text">
                        {currency}{Math.floor(activeDraftGame.expenses.filter((e: any) => 
                          (activeDraftGame.isSender ? activeDraftGame.selectionsA : activeDraftGame.selectionsB).includes(e.id)
                        ).reduce((a: number, b: any) => a + (b.listedCost * b.trueCostMultiplier), 0)).toLocaleString()}
                       </p>
                    </div>
                    <div className="text-center">
                       <p className="text-[10px] text-muted-text uppercase font-bold mb-1">Status</p>
                       <p className={`text-xl font-bold ${
                         Math.floor(activeDraftGame.expenses.filter((e: any) => 
                           (activeDraftGame.isSender ? activeDraftGame.selectionsA : activeDraftGame.selectionsB).includes(e.id)
                         ).reduce((a: number, b: any) => a + (b.listedCost * b.trueCostMultiplier), 0)) <= activeDraftGame.income ? 'text-emerald-400' : 'text-red-400'
                       }`}>
                         {Math.floor(activeDraftGame.expenses.filter((e: any) => 
                           (activeDraftGame.isSender ? activeDraftGame.selectionsA : activeDraftGame.selectionsB).includes(e.id)
                         ).reduce((a: number, b: any) => a + (b.listedCost * b.trueCostMultiplier), 0)) <= activeDraftGame.income ? 'SURVIVED' : 'BANKRUPT'}
                       </p>
                    </div>
                    <div className="text-center">
                       <p className="text-[10px] text-muted-text uppercase font-bold mb-1">Call It Pts</p>
                       <p className={`text-xl font-bold ${
                         (activeDraftGame.isSender ? activeDraftGame.callA : activeDraftGame.callB)?.result === 'right' ? 'text-gold' : 'text-red-400'
                       }`}>
                         {(activeDraftGame.isSender ? activeDraftGame.callA : activeDraftGame.callB)?.result === 'right' ? '+300' : 
                          (activeDraftGame.isSender ? activeDraftGame.callA : activeDraftGame.callB)?.result === 'wrong' ? '-150' : '0'}
                       </p>
                    </div>
                    <div className="text-center">
                       <p className="text-[10px] text-muted-text uppercase font-bold mb-1">Bonus Pts</p>
                       <p className="text-xl font-bold text-blue-400">
                         +{Math.floor(activeDraftGame.expenses.filter((e: any) => 
                           (activeDraftGame.isSender ? activeDraftGame.selectionsA : activeDraftGame.selectionsB).includes(e.id)
                         ).reduce((a: number, b: any) => a + (b.listedCost * b.trueCostMultiplier), 0) / 10)}
                       </p>
                    </div>
                  </div>

                  <button
                    onClick={handleRevealComplete}
                    className="w-full max-w-sm py-5 rounded-3xl bg-gold text-navy-900 font-bold text-lg hover:shadow-[0_0_30px_rgba(212,175,55,0.3)] transition-all flex items-center justify-center gap-3"
                  >
                    Complete Duel <ChevronRight />
                  </button>
                </div>
              </div>
            )}

            <button 
              onClick={() => setActiveDraftGame(null)}
              className="absolute top-6 right-6 p-2 rounded-full hover:bg-white/5 text-muted-text"
            >
              <X size={20} />
            </button>
          </motion.div>
        </div>,
        document.body
      )}

      {/* Taunt Selector Modal */}
      {tauntSelector && createPortal(
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-main-bg/95 backdrop-blur-xl">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            className="glass w-full max-w-md rounded-[2.5rem] p-8 relative overflow-hidden text-center border-2 border-gold/30"
          >
            <div className="absolute -top-24 -left-24 w-48 h-48 bg-gold/10 rounded-full blur-3xl" />
            <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-emerald-400/10 rounded-full blur-3xl" />

            <div className="relative z-10">
              <div className="w-20 h-20 bg-gold/20 rounded-3xl flex items-center justify-center text-gold mx-auto mb-6 shadow-[0_0_30px_rgba(212,175,55,0.2)]">
                <MessageSquare size={40} />
              </div>
              
              <h3 className="text-3xl font-display font-bold text-main-text mb-2">Victory Taunt!</h3>
              <p className="text-muted-text text-sm mb-8">Choose a message to send to your opponent.</p>

              <div className="space-y-3 mb-8 max-h-64 overflow-y-auto pr-2 custom-scrollbar">
                {userInventory.length > 0 ? (
                  userInventory.map((item, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleTauntSelect(item.image_url)}
                      className="w-full p-4 rounded-2xl bg-main-text/5 border border-main-text/10 hover:border-gold hover:bg-gold/10 transition-all group flex items-center justify-between text-main-text"
                    >
                      <span className="font-medium italic">"{item.image_url}"</span>
                      <Sparkles size={16} className="text-gold opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  ))
                ) : (
                  <div className="py-8 px-4 bg-main-text/5 rounded-2xl border border-dashed border-main-text/10">
                    <p className="text-xs text-muted-text mb-4">You don't have any custom taunts yet.</p>
                    <button 
                      onClick={() => {
                        setTauntSelector(null);
                        // We can't easily switch pages here without a router, 
                        // but we can tell them to go to the shop.
                        toast.info('Visit the XP Shop to buy epic taunts!');
                        handleTauntSelect(); // Complete without taunt
                      }}
                      className="text-xs font-bold text-gold hover:underline"
                    >
                      Skip & Complete Duel
                    </button>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-3">
                {userInventory.length > 0 && (
                  <button
                    onClick={() => handleTauntSelect()}
                    className="w-full py-4 rounded-2xl bg-main-text/5 text-muted-text font-bold hover:bg-main-text/10 transition-all text-sm"
                  >
                    Skip Taunt
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </div>,
        document.body
      )}

      {/* Quiz Modal */}
      {activeQuiz && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-main-bg/90 backdrop-blur-md">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass w-full max-w-xl rounded-3xl p-8 relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 w-full h-1 bg-main-text/5">
              <motion.div 
                className="h-full bg-gold"
                initial={{ width: 0 }}
                animate={{ width: `${((activeQuiz.currentIndex + 1) / (activeQuiz.questions?.length || 1)) * 100}%` }}
              />
            </div>

            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-2 text-gold">
                <Brain size={20} />
                <span className="text-xs font-bold uppercase tracking-widest">Question {activeQuiz.currentIndex + 1} of {activeQuiz.questions?.length || 0}</span>
              </div>
              <div className="text-muted-text text-xs font-bold">Score: {activeQuiz.score}</div>
            </div>

            <h3 className="text-2xl font-display font-bold text-main-text mb-8 leading-tight">
              {activeQuiz.questions?.[activeQuiz.currentIndex]?.q || 'Question not found'}
            </h3>

            <div className="space-y-3">
              {(activeQuiz.questions?.[activeQuiz.currentIndex]?.a || []).map((option: string, idx: number) => (
                <button
                  key={idx}
                  onClick={() => handleQuizAnswer(idx)}
                  className="w-full text-left p-4 rounded-2xl bg-main-text/5 border border-main-text/10 hover:bg-gold hover:text-navy-900 hover:border-gold transition-all group flex items-center justify-between text-main-text"
                >
                  <span className="font-medium">{option}</span>
                  <Sparkles size={16} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
              ))}
            </div>

            <button 
              onClick={() => setActiveQuiz(null)}
              className="mt-8 w-full text-center text-muted-text/20 hover:text-main-text transition-colors text-xs"
            >
              Cancel Duel
            </button>
          </motion.div>
        </div>,
        document.body
      )}

      {/* Weekly Recap Card */}
      {showRecap && weeklyRecap && createPortal(
        <WeeklyRecapCard recap={weeklyRecap} onClose={() => setShowRecap(false)} currency={currency} />,
        document.body
      )}

      {/* User Profile Modal */}
      <AnimatePresence>
        {selectedUserProfile && (
          <div key="user-profile-modal" className="fixed inset-0 z-[150]">
            <div 
              className="absolute inset-0 bg-main-bg/90 backdrop-blur-md"
              onClick={() => setSelectedUserProfile(null)}
            />
            <div className="absolute inset-0 flex items-center justify-center p-6 pointer-events-none">
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="w-full max-w-xs glass rounded-[2.5rem] p-8 border border-white/10 relative overflow-hidden pointer-events-auto shadow-2xl"
              >
                {/* Background Glow */}
                <div className="absolute -top-24 -right-24 w-48 h-48 bg-gold/20 rounded-full blur-3xl opacity-50" />
                <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-blue-500/20 rounded-full blur-3xl opacity-50" />

                <button 
                  onClick={() => setSelectedUserProfile(null)}
                  className="absolute top-6 right-6 text-muted-text hover:text-main-text transition-colors z-50 p-2 rounded-full hover:bg-white/5"
                >
                  <X size={20} />
                </button>

                <div className="flex flex-col items-center text-center relative z-10">
                  <div className="mb-6">
                    <UserAvatar user={selectedUserProfile} size="xl" />
                  </div>

                  <h3 className="text-2xl font-display font-bold text-main-text mb-1">
                    {selectedUserProfile.display_name || selectedUserProfile.username}
                  </h3>
                  {selectedUserProfile.display_name && (
                    <p className="text-xs text-muted-text font-mono mb-4">@{selectedUserProfile.username}</p>
                  )}
                  
                  {selectedUserProfile.current_title && (
                    <div className="px-4 py-1 bg-gold/10 border border-gold/20 rounded-full mb-4">
                      <span className="text-[10px] font-black text-gold uppercase tracking-[0.2em]">
                        {selectedUserProfile.current_title}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center gap-2 mb-6 bg-orange-500/10 px-4 py-2 rounded-2xl border border-orange-500/20">
                    <Flame className="text-orange-500" size={18} />
                    <span className="text-main-text font-bold">{(selectedUserProfile as any).streak_days || 0} Day Streak</span>
                  </div>

                  <div className="w-full space-y-4">
                    <div className="grid grid-cols-3 gap-2">
                      <div className="p-3 bg-white/5 rounded-2xl border border-white/10 flex flex-col items-center">
                        <p className="text-[7px] font-bold text-muted-text uppercase tracking-widest mb-1">XP</p>
                        <div className="flex items-center gap-1">
                          <Zap className="text-gold" size={12} />
                          <span className="text-base font-display font-bold text-main-text">{(selectedUserProfile as any).xp?.toLocaleString() || 0}</span>
                        </div>
                      </div>
                      <div className="p-3 bg-white/5 rounded-2xl border border-white/10 flex flex-col items-center">
                        <p className="text-[7px] font-bold text-muted-text uppercase tracking-widest mb-1">Duel Wins</p>
                        <div className="flex items-center gap-1">
                          <Trophy className="text-gold" size={12} />
                          <span className="text-base font-display font-bold text-main-text">{(selectedUserProfile as any).duel_wins || 0}</span>
                        </div>
                      </div>
                      <div className="p-3 bg-white/5 rounded-2xl border border-white/10 flex flex-col items-center">
                        <p className="text-[7px] font-bold text-muted-text uppercase tracking-widest mb-1">Rank</p>
                        <div className="flex items-center gap-1">
                          <Layout className="text-blue-400" size={12} />
                          <span className="text-base font-display font-bold text-main-text">#{(selectedUserProfile as any).rank || '-'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                      <p className="text-[10px] font-bold text-muted-text uppercase tracking-widest mb-2">Current Crew</p>
                      {selectedUserProfile.crew ? (
                        <div className="flex items-center justify-center gap-2">
                          <span className="text-lg">{selectedUserProfile.crew.badge_url || '🛡️'}</span>
                          <span className="font-bold text-main-text">{selectedUserProfile.crew.name}</span>
                          <span className="text-[10px] font-black px-1.5 py-0.5 bg-blue-500/20 text-blue-400 rounded uppercase">
                            {selectedUserProfile.crew.tag}
                          </span>
                        </div>
                      ) : (
                        <p className="text-sm text-muted-text italic">No Crew</p>
                      )}
                    </div>
                  </div>

                  {!friends.some(f => f.id === selectedUserProfile.id) && (
                    <button
                      onClick={() => {
                        sendFriendRequest(String(selectedUserProfile.id));
                        setSelectedUserProfile(null);
                      }}
                      className="w-full mt-8 py-4 bg-gold text-navy-900 rounded-2xl font-bold hover:opacity-90 transition-all flex items-center justify-center gap-2"
                    >
                      <UserPlus size={18} />
                      Add Friend
                    </button>
                  )}
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Invite Modal */}
      {showInviteModal && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-main-bg/90 backdrop-blur-md">
          <motion.div 
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="glass w-full max-w-md rounded-3xl p-8 relative overflow-hidden"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-display font-bold text-main-text">Invite Friends</h3>
              <button onClick={() => setShowInviteModal(false)} className="text-muted-text hover:text-main-text">
                <X size={24} />
              </button>
            </div>

            <div className="bg-emerald-400/10 rounded-2xl p-6 border border-emerald-400/20 mb-8 text-center">
              <Gift className="text-emerald-400 mx-auto mb-3" size={32} />
              <p className="text-main-text font-bold mb-1">Referral Rewards</p>
              <p className="text-xs text-muted-text">Get <span className="text-emerald-400 font-bold">1000 XP</span> for every friend who signs up and logs their first transaction! (They get <span className="text-emerald-400 font-bold">1000 XP</span> too!)</p>
            </div>

            <div className="space-y-6">
              <div>
                <label className="text-xs font-bold text-muted-text uppercase tracking-widest mb-2 block">Your Referral Code</label>
                <div className="flex gap-2">
                  <div className="flex-1 bg-main-text/5 border border-main-text/10 rounded-xl px-4 py-3 text-lg font-mono font-bold text-gold tracking-widest flex items-center justify-center">
                    {referralCode}
                  </div>
                  <button 
                    onClick={() => {
                      navigator.clipboard.writeText(referralCode);
                      toast.success('Code copied to clipboard!');
                    }}
                    className="bg-gold/10 text-gold border border-gold/20 px-4 py-2 rounded-xl font-bold text-xs hover:bg-gold/20 transition-colors"
                  >
                    Copy
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>,
        document.body
      )}

      {/* Crew Modal */}
      {showCrewModal && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-main-bg/90 backdrop-blur-md">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass w-full max-w-md rounded-3xl p-8 relative overflow-hidden"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-display font-bold text-main-text">Create a Crew</h3>
              <button onClick={() => setShowCrewModal(false)} className="text-muted-text hover:text-main-text">
                <X size={24} />
              </button>
            </div>
            
            <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-2 custom-scrollbar">
              <div>
                <label className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-2">Crew Name</label>
                <input 
                  type="text"
                  value={newCrewName}
                  onChange={(e) => setNewCrewName(e.target.value)}
                  placeholder="e.g. The Broke Boys"
                  className="w-full bg-main-text/5 border border-main-text/10 rounded-xl px-4 py-3 text-main-text focus:outline-none focus:border-gold/50"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-2">Crew Tag (Max 5 chars)</label>
                <input 
                  type="text"
                  value={newCrewTag}
                  onChange={(e) => setNewCrewTag(e.target.value.toUpperCase().slice(0, 5))}
                  placeholder="e.g. TBB"
                  className="w-full bg-main-text/5 border border-main-text/10 rounded-xl px-4 py-3 text-main-text focus:outline-none focus:border-gold/50"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-2">Motto</label>
                <input 
                  type="text"
                  value={newCrewMotto}
                  onChange={(e) => setNewCrewMotto(e.target.value)}
                  placeholder="e.g. We save together, we win together."
                  className="w-full bg-main-text/5 border border-main-text/10 rounded-xl px-4 py-3 text-main-text focus:outline-none focus:border-gold/50"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-3">Choose Icon</label>
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-6 gap-2">
                    {CREW_ICONS.map(icon => (
                      <button
                        key={icon}
                        onClick={() => {
                          setNewCrewIcon(icon);
                        }}
                        className={clsx(
                          "w-10 h-10 rounded-xl flex items-center justify-center text-xl transition-all",
                          newCrewIcon === icon ? "bg-gold text-navy-900 scale-110" : "bg-white/5 hover:bg-white/10"
                        )}
                      >
                        {icon}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-3">Choose Color</label>
                <div className="grid grid-cols-4 gap-2">
                  {CREW_COLORS.map(color => (
                    <button
                      key={color}
                      onClick={() => setNewCrewColor(color)}
                      className={clsx(
                        "h-8 rounded-lg transition-all border-2",
                        color,
                        newCrewColor === color ? "border-white scale-105" : "border-transparent opacity-60 hover:opacity-100"
                      )}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="flex items-center gap-3 cursor-pointer group">
                  <div 
                    onClick={() => setNewCrewIsPrivate(!newCrewIsPrivate)}
                    className={cn(
                      "w-12 h-6 rounded-full transition-all relative border border-white/10",
                      newCrewIsPrivate ? "bg-gold shadow-[0_0_10px_rgba(212,175,55,0.3)]" : "bg-white/5"
                    )}
                  >
                    <div className={cn(
                      "absolute top-1 w-4 h-4 rounded-full transition-all shadow-md",
                      newCrewIsPrivate ? "left-7 bg-navy-900" : "left-1 bg-muted-text"
                    )} />
                  </div>
                  <div>
                    <span className="block text-xs font-bold text-main-text uppercase tracking-widest">Invite Only</span>
                    <span className="block text-[10px] text-muted-text">Users must request to join this crew</span>
                  </div>
                </label>
              </div>

              <button 
                onClick={handleCreateCrew}
                disabled={!newCrewName || !newCrewTag || creatingCrew}
                className="w-full py-4 rounded-2xl bg-gold text-navy-900 font-bold hover:opacity-90 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {creatingCrew ? <Loader2 className="animate-spin" size={20} /> : 'Form Crew (500 XP)'}
              </button>
              <p className="text-[10px] text-center text-muted-text uppercase font-bold tracking-widest mt-2">
                Cost: 500 XP will be deducted from your balance
              </p>
            </div>
          </motion.div>
        </div>,
        document.body
      )}

      {/* Edit Crew Modal */}
      {showEditCrewModal && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-main-bg/90 backdrop-blur-md">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass w-full max-w-md rounded-3xl p-8 relative overflow-hidden"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-display font-bold text-main-text">Edit Crew</h3>
              <button onClick={() => setShowEditCrewModal(false)} className="text-muted-text hover:text-main-text">
                <X size={24} />
              </button>
            </div>
            
            <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-2 custom-scrollbar">
              <div>
                <label className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-2">Crew Motto</label>
                <input 
                  type="text"
                  value={editCrewMotto}
                  onChange={(e) => setEditCrewMotto(e.target.value)}
                  placeholder="e.g. We save together, we win together."
                  className="w-full bg-main-text/5 border border-main-text/10 rounded-xl px-4 py-3 text-main-text focus:outline-none focus:border-gold/50"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-3">Change Icon</label>
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-6 gap-2">
                    {CREW_ICONS.map(icon => (
                      <button
                        key={icon}
                        onClick={() => {
                          setEditCrewIcon(icon);
                        }}
                        className={clsx(
                          "w-10 h-10 rounded-xl flex items-center justify-center text-xl transition-all",
                          editCrewIcon === icon ? "bg-gold text-navy-900 scale-110" : "bg-white/5 hover:bg-white/10"
                        )}
                      >
                        {icon}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-3">Change Color</label>
                <div className="grid grid-cols-5 gap-3 p-1">
                  {CREW_COLORS.map(color => (
                    <button
                      key={color}
                      onClick={() => setEditCrewColor(color)}
                      className={clsx(
                        "h-10 rounded-xl transition-all border-2",
                        color,
                        editCrewColor === color ? "border-white scale-110 shadow-lg" : "border-transparent opacity-60 hover:opacity-100"
                      )}
                    />
                  ))}
                </div>
              </div>

              <button 
                onClick={handleUpdateCrew}
                disabled={creatingCrew}
                className="w-full py-4 rounded-2xl bg-gold text-navy-900 font-bold hover:opacity-90 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {creatingCrew ? <Loader2 className="animate-spin" size={20} /> : 'Save Changes'}
              </button>
            </div>
          </motion.div>
        </div>,
        document.body
      )}

      {/* Crew Invite Modal */}
      {showCrewInviteModal && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-main-bg/90 backdrop-blur-md">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass w-full max-w-md rounded-3xl p-8 relative overflow-hidden"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-display font-bold text-main-text">Invite to Crew</h3>
              <button onClick={() => setShowCrewInviteModal(false)} className="text-muted-text hover:text-main-text">
                <X size={24} />
              </button>
            </div>
            
            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2">
              {friends.filter(f => !friendsInCrews.has(String(f.id))).map(friend => (
                <div key={friend.id} className="flex items-center justify-between p-3 bg-main-text/5 rounded-xl border border-main-text/10">
                  <div className="flex items-center gap-3">
                    <UserAvatar user={friend} size="sm" />
                    <span className="text-main-text font-bold">{friend.username}</span>
                  </div>
                  <button 
                    onClick={() => handleInviteToCrew(friend.id)}
                    className="bg-gold/10 text-gold border border-gold/20 px-3 py-1.5 rounded-lg font-bold text-xs hover:bg-gold/20"
                  >
                    Invite
                  </button>
                </div>
              ))}
              {friends.length === 0 && (
                <p className="text-center text-muted-text py-8">No friends to invite.</p>
              )}
            </div>
          </motion.div>
        </div>,
        document.body
      )}

      {/* Contribution Modal */}


      {/* Main Content Grid */}
      {currentView === 'leaderboard' && (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="glass rounded-[3rem] overflow-hidden border border-white/10 shadow-2xl">
            <div className="p-8 lg:p-12 border-b border-white/5 bg-gradient-to-r from-purple-500/10 via-transparent to-blue-500/10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-6">
                <div className="w-16 h-16 rounded-[1.5rem] bg-purple-500/20 flex items-center justify-center text-purple-400 rotate-12 shadow-lg shadow-purple-500/20">
                  <Medal size={32} />
                </div>
                <div>
                  <h2 className="text-4xl font-display font-bold text-main-text mb-1">Global Leaderboard</h2>
                  <p className="text-muted-text font-medium">
                    Top 100 Duelists ranked by Duel Wins
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <button 
                  onClick={fetchGlobalLeaderboard}
                  disabled={loadingLeaderboard}
                  className="p-3 bg-white/5 rounded-2xl text-muted-text hover:text-white hover:bg-white/10 transition-all border border-white/10 disabled:opacity-50"
                  title="Refresh Standings"
                >
                  <RefreshCcw size={20} className={cn(loadingLeaderboard && "animate-spin")} />
                </button>
              </div>
            </div>

            <div className="p-4 lg:p-8 bg-black/20">
              {loadingLeaderboard ? (
                <div className="flex flex-col items-center justify-center py-24 gap-4">
                  <Loader2 size={48} className="text-purple-500 animate-spin" />
                  <p className="text-muted-text font-bold">Summoning the Greats...</p>
                </div>
              ) : leaderboardData.length > 0 ? (
                <div className="space-y-4">
                  {leaderboardData.map((player, index) => (
                    <motion.div
                      key={player.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.02 }}
                      whileHover={{ scale: 1.01 }}
                      onClick={() => setSelectedUserProfile(player)}
                      className={cn(
                        "flex items-center justify-between p-6 rounded-[2rem] transition-all cursor-pointer group relative overflow-hidden",
                        index === 0 ? "bg-gold/10 border-2 border-gold/30" :
                        index === 1 ? "bg-slate-400/10 border-2 border-slate-400/20" :
                        index === 2 ? "bg-amber-700/10 border-2 border-amber-700/20" : "bg-white/5 border border-white/10 hover:border-white/20"
                      )}
                    >
                      {index < 3 && (
                        <div className={cn(
                          "absolute top-0 right-0 w-32 h-32 -mr-16 -mt-16 rounded-full blur-3xl opacity-20",
                          index === 0 ? "bg-gold" : index === 1 ? "bg-slate-400" : "bg-amber-700"
                        )} />
                      )}

                      <div className="flex items-center gap-6">
                        <div className="relative">
                          <div className="w-10 h-10 rounded-full bg-navy-900 border-2 border-white/10 flex items-center justify-center font-display font-bold text-sm z-10 relative">
                            {index + 1}
                          </div>
                          {index < 3 && (
                            <div className="absolute inset-0 bg-white/20 blur-md rounded-full" />
                          )}
                        </div>

                        <div className="relative">
                          <UserAvatar user={player} size="lg" />
                          {index === 0 && (
                            <div className="absolute -top-3 -right-3 p-1.5 bg-gold rounded-xl shadow-lg rotate-12">
                              <Crown size={18} className="text-navy-900" />
                            </div>
                          )}
                        </div>

                        <div className="text-left">
                          <h3 className="text-2xl font-bold text-main-text leading-tight group-hover:text-gold transition-colors text-left">
                            {player.display_name || player.username}
                          </h3>
                          <div className="flex items-center gap-3">
                            <span className="text-xs text-muted-text font-medium">@{player.username}</span>
                            {player.current_title && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-muted-text border border-white/10 uppercase tracking-widest font-bold">
                                {player.current_title}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-10">
                        {/* XP Hidden as per user request */}
                        <div className="p-4 px-8 rounded-3xl bg-blue-400/10 border border-blue-400/20 flex flex-col items-center min-w-[120px]">
                          <div className="flex items-center gap-3">
                            <Swords size={24} className="text-blue-400" />
                            <span className="text-4xl font-display font-bold text-blue-400">{player.duel_wins}</span>
                          </div>
                          <span className="text-[10px] font-bold text-muted-text uppercase tracking-widest mt-1">Duel Victories</span>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="py-24 text-center">
                  <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6">
                    <Trophy size={32} className="text-muted-text opacity-20" />
                  </div>
                  <h3 className="text-2xl font-bold text-main-text mb-2">The Ranks are Empty</h3>
                  <p className="text-muted-text">Be the first to claim your spot in history!</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {currentView === 'overview' && (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
          {/* My Crew Minimal Card */}
          {myCrew && (
            <div className="animate-in fade-in slide-in-from-top-4 duration-500">
               <div className={cn(
                 "glass rounded-[2rem] p-6 flex items-center justify-between border-2 group transition-all cursor-pointer",
                 COLOR_MAP[myCrew.banner_url || 'bg-blue-500']?.border || 'border-blue-400/20',
                 COLOR_MAP[myCrew.banner_url || 'bg-blue-500']?.bg || 'bg-blue-400/5',
                 "hover:bg-opacity-20"
               )} onClick={() => setCurrentView('crew_hub')}>
                 <div className="flex items-center gap-6">
                   <div className={cn(
                     "w-16 h-16 rounded-2xl flex items-center justify-center font-bold text-2xl border shadow-lg group-hover:scale-105 transition-transform overflow-hidden",
                     COLOR_MAP[myCrew.banner_url || 'bg-blue-500']?.bg || 'bg-blue-400/20',
                     COLOR_MAP[myCrew.banner_url || 'bg-blue-500']?.text || 'text-blue-400',
                     COLOR_MAP[myCrew.banner_url || 'bg-blue-500']?.border || 'border-blue-400/30',
                     COLOR_MAP[myCrew.banner_url || 'bg-blue-500']?.shadow || 'shadow-blue-400/10'
                   )}>
                     <span className="relative z-10">{myCrew.badge_url || myCrew.tag || myCrew.name.slice(0, 2).toUpperCase()}</span>
                   </div>
                   <div>
                     <div className="flex items-center gap-2 mb-1">
                       <h3 className="text-xl font-display font-bold text-main-text">{myCrew.name}</h3>
                       <span className="text-[10px] font-bold text-blue-400 uppercase tracking-widest bg-blue-400/10 px-2 py-0.5 rounded-md">
                         {myCrew.members?.find((m: any) => m.user_id === user.id)?.role || 'Member'}
                       </span>
                     </div>
                     <p className="text-sm text-muted-text flex items-center gap-2">
                       <Trophy size={14} className="text-amber-400" />
                       Level {Math.floor((myCrew.xp || 0) / 5000) + 1} Crew • {myCrew.members?.length || 0} Members
                     </p>
                   </div>
                 </div>
                 <div className="flex items-center gap-4">
                   <div className="hidden md:flex flex-col items-end mr-4">
                     <span className="text-[10px] font-bold text-muted-text uppercase tracking-widest">Crew XP</span>
                     <span className="text-lg font-display font-bold text-blue-400">{myCrew.xp?.toLocaleString() || 0}</span>
                   </div>
                   <button 
                     className="px-6 py-3 rounded-xl bg-blue-400 text-navy-900 font-bold text-sm hover:bg-blue-300 transition-all shadow-lg shadow-blue-400/20 flex items-center gap-2"
                   >
                     View Hub
                     <ArrowUpRight size={16} />
                   </button>
                 </div>
               </div>
            </div>
          )}

          <div className="space-y-8">
            {/* Weekly Recap Highlight Card - Extremely Prominent on Saturdays */}
            {new Date().getDay() === 6 && !hasViewedRecap && (
              <motion.section 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                onClick={() => {
                  setShowRecap(true);
                  setHasViewedRecap(true);
                  localStorage.setItem('fundvora_recap_viewed', 'true');
                  localStorage.setItem('fundvora_recap_viewed_date', new Date().toISOString());
                }}
                className="glass-gold rounded-[2rem] p-8 relative overflow-hidden group cursor-pointer border-2 border-gold/40 shadow-[0_0_40px_rgba(212,175,55,0.15)] hover:shadow-[0_0_60px_rgba(212,175,55,0.25)] transition-all bg-gradient-to-br from-gold/10 to-transparent"
              >
                <div className="absolute top-0 right-0 p-8 opacity-20 group-hover:opacity-30 transition-opacity">
                  <Trophy size={120} className="text-gold" />
                </div>
                
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 relative z-10">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 rounded-full bg-gold text-navy-900 text-[10px] font-black uppercase tracking-widest animate-bounce">New</span>
                      <div className="flex items-center gap-2 text-gold font-bold uppercase tracking-[0.2em] text-xs">
                        <Trophy size={16} />
                        Weekly Achievement
                      </div>
                    </div>
                    <h2 className="text-4xl font-display font-bold text-main-text">Your Weekly Recap</h2>
                    <p className="text-muted-text max-w-md">Your financial performance for the week is ready! Click to view your personalized 3D achievement card.</p>
                  </div>

                  <div className="flex items-center gap-6 bg-main-bg/40 backdrop-blur-sm p-6 rounded-3xl border border-gold/20">
                    <div className="text-center">
                      <p className="text-[10px] text-muted-text uppercase font-bold tracking-widest mb-1">Savings</p>
                      <p className="text-3xl font-display font-bold text-main-text">{currency}{weeklyRecap.savings}</p>
                    </div>
                    <div className="w-px h-12 bg-gold/20" />
                    <div className="text-center">
                      <p className="text-[10px] text-muted-text uppercase font-bold tracking-widest mb-1">Rank</p>
                      <p className="text-3xl font-display font-bold text-gold">#{weeklyRecap.rank}</p>
                    </div>
                    <div className="ml-4 p-4 rounded-2xl bg-gold text-navy-900 group-hover:scale-110 transition-transform shadow-lg">
                      <ArrowUpRight size={24} />
                    </div>
                  </div>
                </div>

                {/* Decorative elements */}
                <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-gold/20 rounded-full blur-3xl" />
                <div className="absolute -top-10 -right-10 w-40 h-40 bg-emerald-400/20 rounded-full blur-3xl" />
              </motion.section>
            )}
            {/* Search Section */}
            <section className="glass rounded-3xl p-6">
              <h2 className="text-xl font-bold text-main-text mb-4 flex items-center gap-2">
                <Search size={20} className="text-gold" />
                Find Friends
              </h2>
              <form onSubmit={handleSearch} className="flex items-center gap-3 mb-6">
                <div className="shrink-0">
                  <UserAvatar user={user} size="sm" />
                </div>
                <div className="flex-1 flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by username"
                      className="w-full bg-main-text/5 border border-main-text/10 rounded-xl px-4 py-2 focus:outline-none focus:border-gold/50 text-main-text pr-10"
                    />
                    {searchQuery && (
                      <button 
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-text hover:text-main-text"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={searching}
                    className="bg-gold text-navy-900 px-6 py-2 rounded-xl font-bold hover:opacity-90 transition-all disabled:opacity-50"
                  >
                    {searching ? <Loader2 className="animate-spin" size={20} /> : 'Search'}
                  </button>
                </div>
              </form>

              {searchResults.length > 0 ? (
                <div className="space-y-4">
                  {searchResults.map(user => (
                    <div 
                      key={user.id} 
                      className="flex items-center justify-between p-5 bg-main-text/5 rounded-[2rem] border border-white/5 hover:bg-white/10 transition-all group cursor-pointer"
                      onClick={() => setSelectedUserProfile(user)}
                    >
                      <div className="flex items-center gap-5">
                        <div className="relative">
                          <UserAvatar user={user} size="md" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 mb-0.5">
                            <p className="text-main-text font-bold group-hover:text-gold transition-colors text-lg truncate">
                              {user.display_name || user.username}
                            </p>
                            {user.display_name && (
                              <span className="text-[10px] text-muted-text font-mono shrink-0">@{user.username}</span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 overflow-hidden">
                            {user.crew ? (
                              <span className="text-[10px] text-blue-400 font-black uppercase tracking-[0.2em] bg-blue-500/10 px-2 py-0.5 rounded shrink-0">
                                {user.crew.tag}
                              </span>
                            ) : user.current_title && (
                              <span className="text-[10px] text-gold font-black uppercase tracking-[0.2em] bg-gold/10 px-2 py-0.5 rounded shrink-0">
                                {user.current_title}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {friends.some(f => f.id === user.id) ? (
                          <span className="text-[10px] font-bold text-emerald-400 bg-emerald-400/10 px-3 py-1.5 rounded-lg border border-emerald-400/20 flex items-center gap-1">
                            <Check size={10} />
                            FRIEND
                          </span>
                        ) : sentRequests.some(r => r.receiver_id === user.id) ? (
                          <span className="text-[10px] font-bold text-gold bg-gold/10 px-3 py-1.5 rounded-lg border border-gold/20 flex items-center gap-1">
                            <Clock size={10} />
                            SENT
                          </span>
                        ) : requests.some(r => r.sender_id === user.id) ? (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              const req = requests.find(r => r.sender_id === user.id);
                              if (req) respondToRequest(String(req.id), 'accepted');
                            }}
                            className="text-[10px] font-bold bg-emerald-500 text-white px-3 py-1.5 rounded-lg hover:bg-emerald-600 transition-all"
                          >
                            ACCEPT
                          </button>
                        ) : (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              sendFriendRequest(String(user.id));
                            }}
                            disabled={actionLoading[user.id]}
                            className="flex items-center gap-2 text-xs font-bold bg-gold text-navy-900 px-5 py-3 rounded-xl transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
                          >
                            {actionLoading[user.id] ? <Loader2 className="animate-spin" size={16} /> : <UserPlus size={16} />}
                            Add
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : searchQuery.length >= 1 && !searching ? (
                <div className="text-center py-8">
                  <p className="text-muted-text text-sm mb-2">No users found matching "{searchQuery}"</p>
                  <p className="text-[10px] text-muted-text uppercase tracking-widest">Try searching for a full username or a different name</p>
                </div>
              ) : suggestedUsers.length > 0 && !searching && (
                <div className="relative mb-6">
                  <button 
                    onClick={() => setSuggestedOpen(!suggestedOpen)}
                    className="w-full flex items-center justify-between p-4 bg-white/5 border border-white/10 rounded-2xl hover:bg-white/10 transition-all text-left"
                  >
                    <div className="flex items-center gap-2">
                      <p className="text-xs text-gold font-bold uppercase tracking-widest">Suggested Users</p>
                      <span className="text-[10px] bg-gold/10 text-gold px-2 py-0.5 rounded-full">{suggestedUsers.length}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                          fetchSuggestedUsers();
                        }}
                        className={cn(
                          "p-1.5 rounded-lg hover:bg-white/10 transition-all text-muted-text hover:text-gold cursor-pointer flex items-center justify-center",
                          refreshingSuggested && "animate-spin"
                        )}
                        title="Refresh suggestions"
                      >
                        <RefreshCw size={14} />
                      </div>
                      <div className="text-muted-text">
                        {suggestedOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      </div>
                    </div>
                  </button>

                  <AnimatePresence>
                    {suggestedOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0, marginTop: 0 }}
                        animate={{ opacity: 1, height: 'auto', marginTop: 12 }}
                        exit={{ opacity: 0, height: 0, marginTop: 0 }}
                        className="overflow-hidden bg-navy-950/50 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl z-20"
                      >
                        <div className="max-h-[300px] overflow-y-auto p-2 space-y-1 custom-scrollbar">
                          {suggestedUsers.map(user => (
                            <div 
                              key={user.id} 
                              className="flex items-center justify-between p-3 rounded-xl hover:bg-white/5 transition-all group cursor-pointer"
                              onClick={() => setSelectedUserProfile(user)}
                            >
                              <div className="flex items-center gap-3">
                                <UserAvatar user={user} size="sm" />
                                <div>
                                  <p className="text-sm font-bold text-main-text group-hover:text-gold transition-colors truncate max-w-[120px]">
                                    {user.display_name || user.username}
                                  </p>
                                  <p className="text-[9px] text-muted-text font-mono">@{user.username}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                {friends.some(f => f.id === user.id) ? (
                                  <div className="w-8 h-8 rounded-lg bg-emerald-400/10 text-emerald-400 flex items-center justify-center border border-emerald-400/20">
                                    <Check size={14} />
                                  </div>
                                ) : sentRequests.some(r => r.receiver_id === user.id) ? (
                                  <div className="w-8 h-8 rounded-lg bg-gold/10 text-gold flex items-center justify-center border border-gold/20">
                                    <Clock size={14} />
                                  </div>
                                ) : requests.some(r => r.sender_id === user.id) ? (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      const req = requests.find(r => r.sender_id === user.id);
                                      if (req) respondToRequest(String(req.id), 'accepted');
                                    }}
                                    className="w-8 h-8 rounded-lg bg-emerald-500 text-white flex items-center justify-center hover:bg-emerald-600 transition-all"
                                  >
                                    <Check size={14} />
                                  </button>
                                ) : (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      sendFriendRequest(String(user.id));
                                    }}
                                    disabled={actionLoading[user.id]}
                                    className="p-2 rounded-lg bg-gold/10 text-gold hover:bg-gold hover:text-navy-900 transition-all disabled:opacity-50"
                                  >
                                    {actionLoading[user.id] ? <Loader2 className="animate-spin" size={14} /> : <UserPlus size={14} />}
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </section>

            {/* Friends List */}
            <section className="glass rounded-3xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-main-text flex items-center gap-2">
                  <MessageSquare size={20} className="text-gold" />
                  My Friends
                </h2>
              </div>
              {friends.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-text text-sm mb-4">No friends yet. Start searching!</p>
                  <button 
                    onClick={() => {
                      const searchInput = document.querySelector('input[placeholder*="Search by username"]') as HTMLInputElement;
                      if (searchInput) {
                        searchInput.focus();
                        searchInput.scrollIntoView({ behavior: 'smooth' });
                      }
                    }}
                    className="bg-gold text-navy-900 px-6 py-2 rounded-xl font-bold hover:opacity-90 transition-all"
                  >
                    + Add New Friends
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {friends.map(friend => (
                    <FriendItem 
                      key={friend.id} 
                      friend={friend} 
                      onChallenge={(id, name) => setChallengeSelector({ friendId: id, friendName: name })} 
                      onViewProfile={(user) => setSelectedUserProfile(user)}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </div>

    {/* Persistent Social Sidebar */}
    {currentView !== 'crew_hub' && (
      <div className="lg:w-[400px] w-full space-y-6 shrink-0 lg:sticky lg:top-8">
          {/* Weekly Social Challenge (Always prominent) */}
          {currentWeeklyChallenge && (
            <motion.section 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-gold rounded-[2rem] p-6 relative overflow-hidden border-2 border-gold/30 shadow-lg group"
            >
              <div className="absolute -top-10 -right-10 w-32 h-32 bg-gold/10 rounded-full blur-2xl group-hover:bg-gold/20 transition-all" />
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-gold/20 rounded-xl text-gold">
                  <Star size={20} className="fill-gold" />
                </div>
                <h3 className="text-xs font-black text-gold uppercase tracking-[0.2em]">Weekly Challenge</h3>
              </div>
              <div className="space-y-4 relative z-10">
                <div>
                  <h4 className="text-lg font-display font-bold text-main-text mb-1">{currentWeeklyChallenge.title}</h4>
                  <p className="text-xs text-muted-text leading-relaxed">{currentWeeklyChallenge.description}</p>
                </div>
                {isWeeklyChallengeCompleted ? (
                  <div className="w-full py-3 rounded-xl bg-emerald-500/20 text-emerald-400 font-bold text-xs flex items-center justify-center gap-2 border border-emerald-500/30">
                    <Check size={16} /> Claimed
                  </div>
                ) : (
                  <button
                    onClick={handleClaimWeeklyChallengeXP}
                    disabled={isClaimingXP}
                    className={cn(
                      "w-full py-3 rounded-xl font-bold text-xs transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-50",
                      checkWeeklyChallengeCondition() ? "bg-emerald-500 text-white" : "bg-gold text-navy-900 border border-gold/20"
                    )}
                  >
                    {isClaimingXP ? <Loader2 className="animate-spin" size={16} /> : <Coins size={16} />} Claim {currentWeeklyChallenge.xpReward} XP
                  </button>
                )}
              </div>
            </motion.section>
          )}

          {/* Active & Pending Duels Sidebar - Combined for clarity */}
          <motion.section 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="glass rounded-[2rem] p-6 border-2 border-gold/30 relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-gold/5 blur-3xl -mr-16 -mt-16" />
              <h2 className="text-xl font-bold text-main-text mb-4 flex items-center gap-2 relative z-10">
                <Swords size={20} className="text-gold" />
                Active duels
                <span className="ml-auto bg-gold text-navy-900 text-[10px] px-2 py-0.5 rounded-full font-black">
                  {challenges.filter(c => c.status === 'pending' || c.status === 'active').length}
                </span>
              </h2>
              <div className="space-y-4 relative z-10">
                {challenges.filter(c => c.status === 'pending' || c.status === 'active').length > 0 ? (
                  challenges.filter(c => c.status === 'pending' || c.status === 'active').map(challenge => {
                  const isSender = String(challenge.sender_id) === String(user?.id);
                  const isIncoming = !isSender && challenge.status === 'pending';
                  const opponent = isSender ? challenge.receiver : challenge.sender;
                  const myScore = isSender ? challenge.sender_score : challenge.receiver_score;
                  const opponentScore = isSender ? challenge.receiver_score : challenge.sender_score;
                  const hasFinishedPart = myScore !== null && myScore !== undefined;
                  const isOpponentFinished = opponentScore !== null && opponentScore !== undefined;

                  let preTaunt = '';
                  try {
                    const qData = typeof challenge.quiz_data === 'string' 
                      ? JSON.parse(challenge.quiz_data || '{}') 
                      : (challenge.quiz_data || {});
                    preTaunt = qData.sender_pre_taunt || '';
                  } catch (e) {}

                  return (
                    <div key={challenge.id} className="p-4 bg-white/5 rounded-2xl border border-white/10 group hover:border-gold/30 transition-all">
                      <div className="flex items-center gap-3 mb-3">
                        <UserAvatar user={opponent} size="sm" />
                        <div className="min-w-0">
                          <p className="text-main-text font-bold truncate">
                            {opponent?.display_name || opponent?.username || 'A Friend'}
                          </p>
                          <p className="text-[10px] text-muted-text uppercase tracking-widest">
                            {challenge.type?.replace('_', ' ') || 'Quiz'} • {challenge.status}
                          </p>
                        </div>
                      </div>
                      
                      {preTaunt && !hasFinishedPart && (
                        <div className="mb-4 p-2 bg-gold/10 border border-gold/20 rounded-xl relative">
                          <div className="absolute -top-1.5 -left-1 text-[8px] bg-gold text-navy-900 px-1 rounded font-black italic">TAUNT</div>
                          <p className="text-[10px] font-medium text-gold italic leading-tight">"{preTaunt}"</p>
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        {challenge.status === 'active' || (challenge.status === 'pending' && !isIncoming) ? (
                          <div className="flex-1 space-y-2">
                            <div className="py-2 text-center bg-white/5 border border-white/10 rounded-xl text-[10px] font-bold text-gold uppercase tracking-wider">
                              {hasFinishedPart ? 'Waiting for opponent' : 'In Progress'}
                            </div>
                            {!hasFinishedPart && (
                               <button onClick={() => startDuel(String(challenge.id))} className="w-full py-2 bg-gold text-navy-900 text-[10px] font-bold rounded-lg hover:scale-105 active:scale-95 transition-all">RESUME DUEL</button>
                            )}
                          </div>
                        ) : (
                          <button onClick={() => startDuel(String(challenge.id))} className="flex-1 py-3 rounded-xl bg-gold text-navy-900 text-xs font-black uppercase tracking-widest hover:scale-[1.02] active:scale-95 transition-all">ACCEPT DUEL</button>
                        )}
                        {challenge.status === 'pending' && (
                           <button 
                             onClick={async () => { 
                               try { 
                                 if (isIncoming) {
                                   await api.challenges.delete(challenge.id as any); 
                                   toast.success('Challenge declined');
                                 } else {
                                   await cancelChallenge(String(challenge.id));
                                 }
                                 onRefresh(); 
                               } catch (e) { toast.error('Action failed'); } 
                             }} 
                             className="p-3 rounded-xl bg-white/5 text-muted-text hover:text-red-400 hover:bg-red-400/10 transition-all border border-white/5"
                           >
                             <X size={18} />
                           </button>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="py-6 px-4 text-center border border-dashed border-white/10 rounded-2xl bg-white/5">
                  <p className="text-xs text-muted-text">No active duels at the moment.</p>
                </div>
              )}
            </div>
          </motion.section>

          {/* Incoming Friend Requests Sidebar */}
          {pendingRequests.length > 0 && (
            <motion.section 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="glass rounded-[2rem] p-6 border-b-4 border-emerald-500/20"
            >
              <h2 className="text-lg font-bold text-main-text mb-4 flex items-center gap-2">
                <UserPlus size={18} className="text-emerald-400" />
                New Requests
              </h2>
              <div className="space-y-3">
                {pendingRequests.map(req => (
                  <div key={req.id} className="p-3 bg-white/5 rounded-xl border border-white/5 flex items-center justify-between gap-3 group">
                    <div className="flex items-center gap-2 min-w-0">
                      <UserAvatar user={req.sender || { username: req.sender_username }} size="sm" />
                      <span className="text-main-text text-sm font-medium truncate">{req.sender?.display_name || req.sender_username || 'Unknown User'}</span>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button onClick={() => respondToRequest(String(req.id), 'accepted')} disabled={actionLoading[req.id]} className="p-2 text-emerald-400 hover:bg-emerald-400/20 rounded-lg transition-all"><Check size={16} /></button>
                      <button onClick={() => respondToRequest(String(req.id), 'rejected')} disabled={actionLoading[req.id]} className="p-2 text-muted-text hover:text-red-400 hover:bg-red-400/20 rounded-lg transition-all"><X size={16} /></button>
                    </div>
                  </div>
                ))}
              </div>
            </motion.section>
          )}

          {/* Sent Requests Sidebar */}
          {sentRequests.length > 0 && (
            <section className="glass rounded-[2rem] p-6 border border-white/5">
              <h2 className="text-sm font-bold text-muted-text mb-4 uppercase tracking-widest flex items-center gap-2">
                <Sparkles size={14} className="text-gold" />
                Sent Requests
              </h2>
              <div className="space-y-2">
                {sentRequests.map(req => (
                  <div key={req.id} className="p-3 bg-white/5 rounded-xl border border-white/5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <UserAvatar user={req.receiver || { username: req.receiver_username }} size="sm" />
                      <span className="text-main-text text-xs font-medium truncate">{req.receiver?.display_name || req.receiver_username}</span>
                    </div>
                    <button onClick={() => cancelRequest(String(req.id))} disabled={actionLoading[req.id]} className="p-1.5 hover:text-red-400 transition-colors shrink-0"><X size={14} /></button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Active Duels Sidebar - Removed in favor of combined list */}

          {/* Duel History - Moved to be more prominent */}
          {challenges.filter(c => c.status === 'completed').length > 0 && (
            <motion.section 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="glass rounded-[2rem] p-6 border border-white/10 shadow-xl"
            >
              <h2 className="text-sm font-bold text-muted-text mb-4 uppercase tracking-[0.2em] flex items-center gap-2">
                <Trophy size={14} className="text-gold" />
                Duel History
              </h2>
              <div className="space-y-4">
                {challenges.filter(c => c.status === 'completed').sort((a, b) => new Date(b.completed_at || 0).getTime() - new Date(a.completed_at || 0).getTime()).slice(0, 10).map(challenge => {
                  const sScore = challenge.sender_score || 0;
                  const rScore = challenge.receiver_score || 0;
                  const isSender = String(challenge.sender_id) === String(user?.id);
                  const myScore = isSender ? sScore : rScore;
                  const oppScore = isSender ? rScore : sScore;
                  
                  const opponent = isSender ? challenge.receiver : challenge.sender;
                  const winStatus = myScore > oppScore ? 'won' : myScore < oppScore ? 'lost' : 'draw';
                  const winnerName = sScore > rScore ? (challenge.sender?.username || 'Sender') : rScore > sScore ? (challenge.receiver?.username || 'Receiver') : 'Draw';
                  
                  return (
                    <div key={challenge.id} className="p-4 bg-white/5 rounded-2xl border border-white/5 hover:border-white/20 transition-all group overflow-hidden relative">
                      <div className="absolute top-0 right-0 w-24 h-24 bg-gold/5 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity" />
                      <div className="relative z-10">
                        <div className="flex justify-between items-center mb-3">
                          <span className="text-[10px] text-gold font-black uppercase tracking-widest bg-gold/10 px-2 py-0.5 rounded">
                            {challenge.type?.replace('_', ' ') || 'Quiz'}
                          </span>
                          <span className={cn(
                            "text-[10px] font-black uppercase px-2 py-0.5 rounded shadow-sm",
                            winStatus === 'won' ? 'bg-emerald-500 text-navy-900' : 
                            winStatus === 'lost' ? 'bg-red-500 text-white' : 
                            'bg-gold text-navy-900'
                          )}>
                            {winStatus}
                          </span>
                        </div>
                        
                        <div className="flex items-center justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <p className="text-[10px] text-muted-text mb-1 uppercase font-bold opacity-50">You</p>
                            <p className="text-2xl font-display font-black text-main-text leading-none">{myScore}</p>
                          </div>
                          
                          <div className="shrink-0 flex flex-col items-center">
                            <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center border border-white/10 mb-1">
                               <p className="text-[10px] font-black text-muted-text">VS</p>
                            </div>
                          </div>
                          
                          <div className="flex-1 min-w-0 text-right">
                            <p className="text-[10px] text-muted-text mb-1 uppercase font-bold opacity-50 truncate">
                              {opponent?.username || 'Opponent'}
                            </p>
                            <p className="text-2xl font-display font-black text-muted-text leading-none">{oppScore}</p>
                          </div>
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <p className="text-[10px] font-bold text-muted-text uppercase tracking-wider">
                            Winner: <span className="text-gold">{winnerName}</span>
                          </p>
                        </div>
                        
                        {challenge.completed_at && (
                          <div className="mt-3 pt-3 border-t border-white/5 flex items-center justify-between">
                             <span className="text-[8px] text-muted-text uppercase font-bold tracking-widest">
                               {new Date(challenge.completed_at).getFullYear() === 1970 
                                 ? 'Just now' 
                                 : new Date(challenge.completed_at).toLocaleDateString()}
                             </span>
                             {winStatus === 'won' && (
                               <div className="flex gap-0.5">
                                 {[...Array(3)].map((_, i) => <Star key={`star-${challenge.id}-${i}`} size={8} className="fill-gold text-gold" />)}
                               </div>
                             )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.section>
          )}
        </div>
    )}
      </div>


      {/* Duel Result Modal */}
      <AnimatePresence>
        {duelResult && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-navy-950/90 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 30 }}
              className="w-full max-w-md glass rounded-[2.5rem] border border-blue-400/30 overflow-hidden shadow-[0_0_50px_rgba(37,99,235,0.3)]"
            >
              <div className="p-8 text-center space-y-6">
                <div className="relative inline-block">
                  <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-blue-600 to-purple-600 flex items-center justify-center text-white mx-auto animate-pulse shadow-[0_0_50px_rgba(37,99,235,0.4)]">
                    <Trophy size={48} />
                  </div>
                </div>

                <div>
                  <h2 className="text-3xl font-display font-bold text-main-text tracking-tight italic">DUEL HISTORY</h2>
                  <p className="text-muted-text text-[10px] uppercase font-bold tracking-[0.3em] mt-2 opacity-60">Result Transcript</p>
                </div>

                <div className="flex items-center justify-between gap-4 py-8 px-4 bg-white/5 rounded-3xl border border-white/10 relative overflow-hidden">
                  <div className="absolute inset-0 bg-blue-400/5 rotate-12 -translate-y-1/2 translate-x-1/2 rounded-full blur-3xl pointer-events-none" />
                  
                  <div className="flex-1 space-y-4">
                    <div className="relative inline-block">
                      <div className="w-16 h-16 rounded-[1.2rem] bg-white/5 mx-auto flex items-center justify-center overflow-hidden border-2 border-blue-400/30">
                        <UserAvatar user={user} size="lg" />
                      </div>
                      <div className="absolute -bottom-2 -right-2 w-6 h-6 bg-blue-400 rounded-full border-4 border-navy-900 flex items-center justify-center">
                        <Check size={12} className="text-navy-900" />
                      </div>
                    </div>
                    <div>
                      <p className="text-sm font-black text-main-text truncate">YOU</p>
                      <div className="text-3xl font-display font-bold text-blue-400 mt-1">
                        {duelResult.sender_id === user.id ? duelResult.sender_score : duelResult.receiver_score}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-center gap-2">
                    <div className="w-10 h-10 rounded-xl bg-navy-950 border border-white/10 flex items-center justify-center">
                      <span className="text-[10px] font-black text-muted-text">VS</span>
                    </div>
                    <div className="h-12 w-px bg-gradient-to-b from-white/20 via-white/5 to-transparent" />
                  </div>

                  <div className="flex-1 space-y-4">
                    <div className="relative inline-block">
                      <div className="w-16 h-16 rounded-[1.2rem] bg-white/5 mx-auto flex items-center justify-center overflow-hidden border-2 border-red-400/30">
                        <UserAvatar 
                          user={duelResult.sender_id === user.id ? duelResult.receiver : duelResult.sender} 
                          size="lg" 
                        />
                      </div>
                    </div>
                    <div>
                      <p className="text-sm font-black text-main-text truncate uppercase">
                        {(duelResult.sender_id === user.id ? duelResult.receiver?.display_name || duelResult.receiver?.username : duelResult.sender?.display_name || duelResult.sender?.username) || 'Opponent'}
                      </p>
                      <div className="text-3xl font-display font-bold text-red-400 mt-1">
                        {duelResult.sender_id === user.id ? duelResult.receiver_score : duelResult.sender_score}
                      </div>
                    </div>
                  </div>
                </div>

                <div className={cn(
                  "p-5 rounded-2xl font-black text-xl tracking-[0.1em] shadow-2xl transition-all hover:scale-105",
                  ((duelResult.sender_id === user.id && (duelResult.sender_score || 0) > (duelResult.receiver_score || 0)) ||
                   (duelResult.receiver_id === user.id && (duelResult.receiver_score || 0) > (duelResult.sender_score || 0)))
                    ? "bg-emerald-400/20 text-emerald-400 border-2 border-emerald-400/30 shadow-emerald-400/20"
                    : (duelResult.sender_score === duelResult.receiver_score)
                    ? "bg-gold/20 text-gold border-2 border-gold/30 shadow-gold/20"
                    : "bg-red-400/20 text-red-400 border-2 border-red-400/30 shadow-red-400/20"
                )}>
                  {((duelResult.sender_id === user.id && (duelResult.sender_score || 0) > (duelResult.receiver_score || 0)) ||
                   (duelResult.receiver_id === user.id && (duelResult.receiver_score || 0) > (duelResult.sender_score || 0)))
                    ? "VICTORY"
                    : (duelResult.sender_score === duelResult.receiver_score)
                    ? "DRAW"
                    : "DEFEAT"}
                </div>

                <button
                  onClick={() => setDuelResult(null)}
                  className="w-full py-4 bg-blue-400 text-navy-900 font-bold rounded-2xl hover:scale-[1.02] active:scale-95 transition-all shadow-xl shadow-blue-400/20"
                >
                  Return to Social Hub
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Crew Detail Modal */}
      <AnimatePresence>
        {showCrewDetailModal && selectedCrew && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-xl glass rounded-[2.5rem] overflow-hidden border-2 border-blue-400/30 shadow-2xl shadow-blue-400/20 max-h-[90vh] flex flex-col"
            >
              <div className="relative h-32 bg-gradient-to-br from-blue-600/40 to-navy-900/40 flex items-center justify-center border-b border-white/10 shrink-0">
                <button 
                  onClick={() => setShowCrewDetailModal(false)}
                  className="absolute top-4 right-4 p-2 rounded-2xl bg-navy-950/50 text-main-text hover:bg-navy-950 transition-all border border-white/10 shadow-lg z-20"
                >
                  <X size={20} />
                </button>
                <div className="flex flex-col items-center gap-2">
                  <div className={cn(
                    "w-16 h-16 rounded-[1.25rem] flex items-center justify-center text-3xl font-bold shadow-2xl border-2 transform -rotate-2 overflow-hidden",
                    COLOR_MAP[selectedCrew.banner_url || 'bg-blue-500']?.bg || 'bg-blue-400',
                    COLOR_MAP[selectedCrew.banner_url || 'bg-blue-500']?.text || 'text-navy-900',
                    COLOR_MAP[selectedCrew.banner_url || 'bg-blue-500']?.border || 'border-white/20',
                    COLOR_MAP[selectedCrew.banner_url || 'bg-blue-500']?.shadow || 'shadow-blue-400/40'
                  )}>
                    {(selectedCrew.badge_url || selectedCrew.badge) ? (
                      (selectedCrew.badge_url?.startsWith('http') || selectedCrew.badge?.startsWith('http') || selectedCrew.badge_url?.startsWith('/') || selectedCrew.badge?.startsWith('/')) ? (
                        <img 
                          src={selectedCrew.badge_url || selectedCrew.badge} 
                          alt={selectedCrew.name} 
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <span>{selectedCrew.badge_url || selectedCrew.badge}</span>
                      )
                    ) : (selectedCrew.tag || selectedCrew.name.slice(0, 2).toUpperCase())}
                  </div>
                  <div className="text-center">
                    <h3 className="text-xl font-display font-bold text-main-text tracking-tight">{selectedCrew.name}</h3>
                    <span className={cn(
                      "px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold border",
                      COLOR_MAP[selectedCrew.banner_url || 'bg-blue-500']?.bg || 'bg-blue-400/20',
                      COLOR_MAP[selectedCrew.banner_url || 'bg-blue-500']?.text || 'text-blue-400',
                      COLOR_MAP[selectedCrew.banner_url || 'bg-blue-500']?.border || 'border-blue-400/30'
                    )}>[{selectedCrew.tag}]</span>
                  </div>
                </div>
              </div>

              <div className="p-6 space-y-6 overflow-y-auto custom-scrollbar">
                <div className="text-center max-w-sm mx-auto">
                  <h4 className="text-[10px] font-bold text-muted-text uppercase tracking-[0.3em] mb-1 opacity-50">Crew Motto</h4>
                  <p className="text-base text-main-text italic leading-relaxed">"{selectedCrew.motto || 'No motto set.'}"</p>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="p-4 rounded-[1.25rem] bg-white/5 border border-white/10 text-center shadow-inner group hover:bg-white/10 transition-all">
                    <div className="w-7 h-7 bg-blue-400/10 rounded-lg flex items-center justify-center text-blue-400 mx-auto mb-1.5">
                      <Users size={14} />
                    </div>
                    <span className="block text-[9px] font-bold text-muted-text uppercase tracking-[0.2em] mb-0.5 opacity-50">Members</span>
                    <span className="text-xl font-display font-bold text-main-text block">{selectedCrew.memberCount !== undefined ? selectedCrew.memberCount : (selectedCrew.members?.length || 0)}</span>
                  </div>
                  <div className="p-4 rounded-[1.25rem] bg-white/5 border border-white/10 text-center shadow-inner group hover:bg-white/10 transition-all">
                    <div className="w-7 h-7 bg-amber-400/10 rounded-lg flex items-center justify-center text-amber-400 mx-auto mb-1.5">
                      <Trophy size={14} />
                    </div>
                    <span className="block text-[9px] font-bold text-muted-text uppercase tracking-[0.2em] mb-0.5 opacity-50">Total XP</span>
                    <span className="text-xl font-display font-bold text-blue-400 block">{selectedCrew.xp?.toLocaleString() || 0}</span>
                  </div>
                  <div className="p-4 rounded-[1.25rem] bg-white/5 border border-white/10 text-center shadow-inner group hover:bg-white/10 transition-all">
                    <div className="w-7 h-7 bg-emerald-400/10 rounded-lg flex items-center justify-center text-emerald-400 mx-auto mb-1.5">
                      <BarChart3 size={14} />
                    </div>
                    <span className="block text-[9px] font-bold text-muted-text uppercase tracking-[0.2em] mb-0.5 opacity-50">Rank</span>
                    <span className="text-xl font-display font-bold text-gold block">#{selectedCrew.rank || '-'}</span>
                  </div>
                </div>

                {/* Member List */}
                <div className="bg-navy-900/40 rounded-2xl border border-white/5 p-5">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-[10px] font-bold text-main-text uppercase tracking-widest flex items-center gap-2">
                      <Shield size={12} className="text-blue-400" />
                      Crew Roster
                    </h4>
                    <span className="text-[9px] font-bold text-muted-text">{(selectedCrew.memberCount !== undefined ? selectedCrew.memberCount : (selectedCrew.members?.length || 0))} / 20</span>
                  </div>
                    <div className="space-y-1.5 max-h-[220px] overflow-y-auto pr-2 custom-scrollbar">
                      {selectedCrew.members?.map((member: any) => (
                        <div key={member.user_id} className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 transition-all group">
                          <div className="flex items-center gap-3">
                            <UserAvatar 
                              user={member.user || { id: member.user_id, display_name: 'Unknown Member' }} 
                              size="sm" 
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-main-text flex items-center gap-1.5">
                                <span className="truncate max-w-[120px]">{member.user?.display_name || member.user?.username || 'Unknown Member'}</span>
                                {member.user_id === selectedCrew.founder_id && (
                                  <Shield size={10} className="text-amber-400 shrink-0" />
                                )}
                              </div>
                              <div className="flex items-center gap-2 mt-0.5">
                                <div className="text-[8px] font-bold text-muted-text uppercase tracking-widest bg-white/5 px-1.5 py-0.5 rounded">
                                  {member.role || 'Member'}
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <div className="flex items-center gap-0.5 text-gold">
                                    <Trophy size={8} />
                                    <span className="text-[8px] font-bold">{member.user?.xp || 0}</span>
                                  </div>
                                  <div className="flex items-center gap-0.5 text-orange-400">
                                    <Sparkles size={8} />
                                    <span className="text-[8px] font-bold">{member.user?.streak_days || 0}d</span>
                                  </div>
                                  <div className="flex items-center gap-0.5 text-blue-400">
                                    <Swords size={8} />
                                    <span className="text-[8px] font-bold">{member.user?.duel_wins || 0}w</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                             {/* Additional actions could go here */}
                          </div>
                        </div>
                      ))}
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="space-y-3 pt-2">
                  {myCrew && myCrew.id === selectedCrew.id ? (
                    <button 
                      onClick={() => {
                        setShowCrewDetailModal(false);
                        setCurrentView('crew_hub');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="w-full py-4 rounded-2xl bg-emerald-400 text-navy-900 font-bold text-base hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-3 shadow-xl shadow-emerald-400/20 group"
                    >
                      <Home size={20} className="group-hover:-translate-y-1 transition-transform" />
                      Go to Club Hub
                    </button>
                  ) : !myCrew ? (
                    <button 
                      onClick={() => handleJoinCrew(selectedCrew.id)}
                      disabled={actionLoading[selectedCrew.id]}
                      className="w-full py-4 rounded-2xl bg-blue-400 text-navy-900 font-bold text-base hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-50 shadow-xl shadow-blue-400/20 group"
                    >
                      {actionLoading[selectedCrew.id] ? (
                        <Loader2 className="animate-spin" size={20} />
                      ) : (
                        <>
                          <UserPlus size={20} className="group-hover:rotate-12 transition-transform" />
                          Join This Crew
                        </>
                      )}
                    </button>
                  ) : (
                    <p className="text-center text-[10px] text-muted-text italic">
                      You are already a member of <span className="text-blue-400 font-bold">{myCrew.name}</span>.
                    </p>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Leave Crew Confirmation Modal */}
      <AnimatePresence>
        {showLeaveConfirm && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-navy-950/90 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-md glass rounded-[2.5rem] p-8 text-center border-2 border-red-500/30 shadow-2xl shadow-red-500/10"
            >
              <div className="w-20 h-20 bg-red-500/20 rounded-3xl flex items-center justify-center text-red-500 mx-auto mb-6 shadow-lg shadow-red-500/20">
                <LogOut size={40} />
              </div>
              
              <h3 className="text-3xl font-display font-bold text-main-text mb-4">
                {(myCrew.members?.find((m: any) => m.user_id === user.id)?.role === 'President') ? 'Disband Crew?' : 'Leave Crew?'}
              </h3>
              <p className="text-muted-text mb-8">
                {(myCrew.members?.find((m: any) => m.user_id === user.id)?.role === 'President') 
                  ? `Are you sure you want to disband ${myCrew?.name}? This action is permanent and will remove all members.`
                  : `Are you sure you want to leave ${myCrew?.name}? You will lose access to the crew chat and duels.`}
              </p>

              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => setShowLeaveConfirm(false)}
                  className="py-4 rounded-2xl bg-white/5 text-muted-text font-bold hover:bg-white/10 transition-all"
                >
                  Stay
                </button>
                <button
                  onClick={handleLeaveCrew}
                  className="py-4 rounded-2xl bg-red-500 text-white font-bold hover:bg-red-600 transition-all shadow-lg shadow-red-500/20"
                >
                  {(myCrew?.userRole === 'founder' || myCrew?.founder_id === user?.id) ? 'Disband' : 'Leave'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <CrewDuelsModal 
        isOpen={showCrewDuelModal}
        onClose={() => setShowCrewDuelModal(false)}
        activeDuel={activeCrewDuel}
        history={crewDuelHistory}
        invites={crewDuelInvites}
        onRespond={handleRespondToCrewDuel}
        myCrewId={myCrew?.id}
      />
    </div>
  );
}

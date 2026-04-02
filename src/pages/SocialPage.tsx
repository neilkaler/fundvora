import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { clsx } from 'clsx';
import { cn } from '../lib/utils';
import { toPng, toBlob } from 'html-to-image';
import { api } from '../services/api';
import { User, FriendRequest, Challenge, UserStats, SavingsVault } from '../types';
import { UserPlus, Check, X, Search, Trophy, Swords, Loader2, RefreshCw, MessageSquare, Sparkles, Brain, Zap, Target, Shield, BarChart3, Clock, Activity, Share2, ArrowUpRight, Copy, Download, Image as ImageIcon, Gift, MessageCircle, Send, Camera, LogOut, Home, Users, Layout, Plus, ShoppingBag, Plane, ShieldAlert, Coins, Lock, Pencil, Settings } from 'lucide-react';
import { DUEL_QUESTIONS } from '../constants/duelQuestions';
import { calculateFinancialMetrics } from '../utils/metrics';
import { Transaction, Goal } from '../types';

const CREW_ICONS = ["🛡️", "⚔️", "💎", "💰", "🦁", "🦅", "🐉", "🐺", "⚡", "🔥", "🌊", "🌪️"];
const CREW_COLORS = [
  "bg-blue-500", "bg-emerald-500", "bg-purple-500", "bg-amber-500",
  "bg-red-500", "bg-pink-500", "bg-indigo-500", "bg-slate-500"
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
};

const WeeklyRecapCard = ({ recap, onClose, currency = '$' }: { recap: any, onClose: () => void, currency?: string }) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const captureRef = useRef<HTMLDivElement>(null);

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
                  {currency}{recap.savings.toLocaleString()}
                </span>
                {recap.savings === 0 && (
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
                  <span className="text-xl font-display font-bold text-blue-400">#{recap.rank}</span>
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
              <img src="/fundvora.png" alt="Logo" className="w-32 h-32 object-contain relative z-10 drop-shadow-[0_0_15px_rgba(212,175,55,0.3)]" />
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
                    {currency}{recap.savings.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-around w-full">
                  <div className="text-center">
                    <span className="block text-[10px] font-bold text-muted-text uppercase tracking-widest mb-1">Duels</span>
                    <span className="text-xl font-display font-bold text-gold">{recap.duelsWon}</span>
                  </div>
                  <div className="text-center">
                    <span className="block text-[10px] font-bold text-muted-text uppercase tracking-widest mb-1">Rank</span>
                    <span className="text-xl font-display font-bold text-blue-400">#{recap.rank}</span>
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

const UserAvatar = React.memo(({ user, size = "md" }: { user: any, size?: "sm" | "md" | "lg" }) => {
  const sizeClasses = {
    sm: "w-8 h-8 text-sm",
    md: "w-10 h-10 text-xl",
    lg: "w-16 h-16 text-3xl"
  };

  const isUrl = (str: string) => typeof str === 'string' && (str.startsWith('http') || str.startsWith('data:image'));

  return (
    <div className={clsx(
      "relative flex items-center justify-center rounded-full bg-gold/10 select-none transition-all border-main-text/10 border-2 overflow-hidden", 
      sizeClasses[size]
    )}>
      {user?.current_avatar ? (
        isUrl(user.current_avatar) ? (
          <img src={user.current_avatar} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
        ) : (
          user.current_avatar
        )
      ) : (
        '🦁'
      )}
    </div>
  );
});

UserAvatar.displayName = 'UserAvatar';

const FriendItem = React.memo(({ friend, onChallenge }: { friend: User, onChallenge: (id: string, name: string) => void }) => (
  <div className="p-4 bg-main-text/5 rounded-2xl border border-main-text/5 flex items-center justify-between">
    <div className="flex items-center gap-4">
      <UserAvatar user={friend} />
      <div>
        <p className="text-main-text font-medium">{friend.username}</p>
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

const CrewItem = React.memo(({ crew, userId, onSelect }: { crew: any, userId: string | number, onSelect: (crew: any) => void }) => {
  const isMember = crew.members?.some((m: any) => m.user_id === userId);
  const isFounder = crew.founder_id === userId;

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
              COLOR_MAP[crew.banner_url || 'bg-blue-500']?.bg || 'bg-blue-400/20',
              COLOR_MAP[crew.banner_url || 'bg-blue-500']?.border || 'border-blue-400/30',
              COLOR_MAP[crew.banner_url || 'bg-blue-500']?.shadow || 'shadow-blue-400/5'
            )
          : "bg-navy-900/40 border-white/5 hover:bg-navy-800/60 hover:border-white/10"
      )}
    >
      {/* Background Accent */}
      <div className={clsx(
        "absolute -right-4 -top-4 w-24 h-24 blur-3xl opacity-20 transition-opacity group-hover:opacity-40",
        isMember ? (COLOR_MAP[crew.banner_url || 'bg-blue-500']?.bg?.replace('/20', '') || "bg-blue-400") : "bg-emerald-400"
      )} />

      <div className="flex items-center justify-between gap-4 relative z-10">
        <div className="flex items-center gap-4">
          <div className={clsx(
            "w-14 h-14 rounded-xl flex items-center justify-center text-2xl shadow-inner border transition-transform group-hover:scale-110 overflow-hidden",
            isMember 
              ? cn(
                  COLOR_MAP[crew.banner_url || 'bg-blue-500']?.bg || 'bg-blue-400/20',
                  COLOR_MAP[crew.banner_url || 'bg-blue-500']?.text || 'text-blue-400',
                  COLOR_MAP[crew.banner_url || 'bg-blue-500']?.border || 'border-blue-400/30'
                )
              : "bg-white/5 text-white/40 border-white/10"
          )}>
            {(crew.badge_url || crew.badge) ? (
              (crew.badge_url?.startsWith('http') || crew.badge?.startsWith('http')) ? (
                <img 
                  src={crew.badge_url || crew.badge} 
                  alt={crew.name} 
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span>{crew.badge_url || crew.badge}</span>
              )
            ) : "🛡️"}
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h4 className="font-bold text-main-text group-hover:text-blue-400 transition-colors">
                {crew.name}
              </h4>
              {crew.tag && (
                <span className={clsx(
                  "text-[10px] font-black px-1.5 py-0.5 rounded uppercase tracking-tighter",
                  isMember ? "bg-blue-400/20 text-blue-400" : "bg-white/5 text-muted-text"
                )}>
                  {crew.tag}
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 text-xs text-muted-text">
                <Users size={12} className="text-blue-400" />
                <span>{crew.members?.length || 0}</span>
              </div>
              <div className="flex items-center gap-1 text-xs text-muted-text">
                <Trophy size={12} className="text-amber-400" />
                <span>{crew.xp?.toLocaleString() || 0} XP</span>
              </div>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {isMember ? (
            <div className="flex flex-col items-end gap-1">
              <span className="text-[10px] font-bold text-blue-400 flex items-center gap-1 bg-blue-400/10 px-3 py-1 rounded-full border border-blue-400/20">
                <Check size={10} />
                YOUR CREW
              </span>
              {isFounder && (
                <span className="text-[9px] font-bold text-amber-400/80 uppercase tracking-widest">Founder</span>
              )}
            </div>
          ) : (
            <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-muted-text group-hover:bg-blue-400 group-hover:text-navy-950 transition-all">
              <ArrowUpRight size={16} />
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
});

CrewItem.displayName = 'CrewItem';

const VaultVisual = ({ percentage, type, isStruggling }: { percentage: number; type: string; isStruggling: boolean }) => {
  const getVaultColor = () => {
    if (isStruggling) return 'from-red-500 via-red-600 to-red-900';
    if (percentage >= 100) return 'from-gold via-yellow-400 to-amber-600';
    if (percentage >= 75) return 'from-emerald-400 via-emerald-500 to-emerald-700';
    if (percentage >= 50) return 'from-blue-400 via-blue-500 to-blue-700';
    if (percentage > 0) return 'from-slate-400 via-slate-500 to-slate-700';
    return 'from-slate-800 via-slate-900 to-black'; // Empty state
  };

  return (
    <div className="relative w-full aspect-square flex items-center justify-center mb-6">
      {/* Dynamic Glow Effect */}
      <motion.div 
        animate={{ 
          scale: percentage === 0 ? [1, 1.05, 1] : isStruggling ? [1, 1.1, 1] : [1, 1.2, 1],
          opacity: percentage === 0 ? [0.1, 0.2, 0.1] : isStruggling ? [0.3, 0.6, 0.3] : [0.2, 0.5, 0.2],
          filter: isStruggling ? ["blur(40px)", "blur(60px)", "blur(40px)"] : ["blur(30px)", "blur(50px)", "blur(30px)"]
        }}
        transition={{ duration: isStruggling ? 1 : 3, repeat: Infinity, ease: "easeInOut" }}
        className={clsx(
          "absolute inset-0 rounded-full",
          isStruggling ? "bg-red-600/40" : 
          percentage >= 100 ? "bg-gold/50" : 
          percentage > 0 ? "bg-emerald-400/30" : "bg-white/10"
        )}
      />

      {/* The Vault Body (3D Chest Look) */}
      <div className="relative w-40 h-40 flex flex-col items-center justify-center perspective-1000">
        {/* Lid */}
        <motion.div
          animate={{ 
            rotateX: percentage === 0 ? -60 : isStruggling ? [-5, 5, -5] : 0,
            y: percentage === 0 ? -15 : isStruggling ? [-2, 2, -2] : 0,
            scale: isStruggling ? 1.02 : 1
          }}
          transition={{ duration: isStruggling ? 0.2 : 2, repeat: isStruggling ? Infinity : 0 }}
          className={clsx(
            "absolute top-0 w-32 h-14 rounded-t-3xl bg-gradient-to-b border-x-4 border-t-4 border-white/30 z-30 shadow-[0_-10px_20px_rgba(0,0,0,0.5)]",
            getVaultColor()
          )}
          style={{ transformOrigin: 'bottom' }}
        >
          {/* Handle */}
          <div className="absolute top-2 left-1/2 -translate-x-1/2 w-10 h-3 bg-black/40 rounded-full border border-white/10" />
          
          {/* Shine effect on lid */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent skew-x-12 translate-x-[-100%] animate-[shine_3s_infinite]" />
        </motion.div>

        {/* Main Body */}
        <motion.div
          animate={isStruggling ? {
            x: [0, -3, 3, -3, 3, 0],
            rotate: [0, -2, 2, -2, 2, 0],
            filter: ["brightness(1)", "brightness(1.2)", "brightness(1)"]
          } : {
            scale: [1, 1.03, 1],
            y: [0, -2, 0]
          }}
          transition={isStruggling ? { duration: 0.4, repeat: Infinity } : { duration: 4, repeat: Infinity }}
          className={clsx(
            "relative w-32 h-28 rounded-b-3xl bg-gradient-to-br shadow-[0_20px_40px_rgba(0,0,0,0.6)] border-x-4 border-b-4 border-white/30 flex flex-col items-center justify-center overflow-hidden z-20",
            getVaultColor()
          )}
        >
          {/* Metal Texture Overlay */}
          <div className="absolute inset-0 opacity-30 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]" />
          
          {/* Progress Fill (Liquid/Glow Look) */}
          <motion.div 
            initial={{ height: 0 }}
            animate={{ height: `${Math.min(percentage, 100)}%` }}
            className={clsx(
              "absolute bottom-0 left-0 right-0 backdrop-blur-md transition-colors duration-1000",
              isStruggling ? "bg-red-500/40" : "bg-white/20"
            )}
          >
            {/* Liquid Surface Wave */}
            <motion.div 
              animate={{ 
                x: [-40, 40],
                opacity: [0.3, 0.6, 0.3]
              }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -top-3 left-[-50%] w-[200%] h-6 bg-white/20 blur-md rounded-[100%]"
            />
            
            {/* Bubbles for active vaults */}
            {percentage > 0 && (
              <div className="absolute inset-0 overflow-hidden">
                {[...Array(5)].map((_, i) => (
                  <motion.div
                    key={i}
                    animate={{
                      y: [100, -20],
                      opacity: [0, 1, 0],
                      x: [Math.random() * 100, Math.random() * 100]
                    }}
                    transition={{
                      duration: 2 + Math.random() * 2,
                      repeat: Infinity,
                      delay: Math.random() * 2
                    }}
                    className="absolute w-1 h-1 bg-white/40 rounded-full"
                  />
                ))}
              </div>
            )}
          </motion.div>

          {/* Coins visible for 1-25% */}
          {percentage > 0 && percentage <= 25 && (
            <div className="absolute bottom-4 flex gap-1 z-10">
              {[...Array(4)].map((_, i) => (
                <motion.div
                  key={i}
                  initial={{ y: 30, opacity: 0, rotate: Math.random() * 360 }}
                  animate={{ y: 0, opacity: 1 }}
                  className="w-5 h-5 bg-gradient-to-tr from-amber-600 to-gold rounded-full border border-amber-800 shadow-lg flex items-center justify-center"
                >
                  <div className="w-3 h-3 border border-white/20 rounded-full" />
                </motion.div>
              ))}
            </div>
          )}

          {/* More coins for higher progress */}
          {percentage > 25 && (
            <div className="absolute inset-0 flex items-end justify-center pb-6 z-10 pointer-events-none">
              <motion.div
                animate={{ 
                  y: [0, -5, 0],
                  rotate: [0, 5, -5, 0]
                }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <Coins className={clsx(
                  "drop-shadow-[0_0_10px_rgba(255,215,0,0.5)]",
                  isStruggling ? "text-red-200/60" : "text-gold"
                )} size={40} />
              </motion.div>
            </div>
          )}

          {/* Vault Icon based on type */}
          <motion.div 
            animate={isStruggling ? { scale: [1, 1.2, 1] } : {}}
            transition={{ duration: 0.5, repeat: Infinity }}
            className="relative z-10 text-white/90 drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] mt-6"
          >
            {type === 'Trip' && <Plane size={36} />}
            {type === 'Gear' && <ShoppingBag size={36} />}
            {type === 'Emergency' && <ShieldAlert size={36} />}
            {type === 'Squad' && <Users size={36} />}
            {(!type || type === 'Vault') && <Target size={36} />}
          </motion.div>

          {/* Lock Detail */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full border-4 border-white/40 flex items-center justify-center bg-black/60 backdrop-blur-xl z-40 shadow-inner">
            <Lock size={18} className={clsx(
              "transition-colors duration-500",
              percentage >= 100 ? "text-gold animate-pulse" : isStruggling ? "text-red-400" : "text-white"
            )} />
          </div>
        </motion.div>

        {/* Status Text for Empty/Struggling */}
        <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap">
          {percentage === 0 ? (
            <motion.span 
              animate={{ opacity: [0.3, 0.6, 0.3] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="text-[10px] font-black text-white/40 uppercase tracking-[0.4em]"
            >
              Potential
            </motion.span>
          ) : isStruggling ? (
            <motion.span 
              animate={{ scale: [1, 1.1, 1], color: ['#f87171', '#ef4444', '#f87171'] }}
              transition={{ duration: 0.5, repeat: Infinity }}
              className="text-[10px] font-black uppercase tracking-[0.2em]"
            >
              Struggling
            </motion.span>
          ) : percentage >= 100 ? (
            <span className="text-[10px] font-black text-gold uppercase tracking-[0.2em] animate-pulse">
              Completed
            </span>
          ) : null}
        </div>
      </div>

      {/* Floating Particles for high progress */}
      {(percentage >= 75 || isStruggling) && (
        <div className="absolute inset-0 pointer-events-none">
          {[...Array(12)].map((_, i) => (
            <motion.div
              key={i}
              animate={{
                y: isStruggling ? [0, 40] : [-20, -120],
                x: [0, (i % 2 === 0 ? 60 : -60) * (Math.random() + 0.5)],
                opacity: [0, 1, 0],
                scale: [0, isStruggling ? 1 : 2, 0],
                rotate: [0, 360]
              }}
              transition={{
                duration: isStruggling ? 1 : 2.5,
                repeat: Infinity,
                delay: i * 0.2
              }}
              className={clsx(
                "absolute left-1/2 top-1/2 w-2 h-2 rounded-full",
                isStruggling ? "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]" : "bg-gold shadow-[0_0_12px_rgba(212,175,55,0.9)]"
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default function SocialPage({ user, userStats, onRefresh, transactions = [] }: { user: User, userStats: UserStats | null, onRefresh: () => void, transactions?: Transaction[] }) {
  const [friends, setFriends] = useState<User[]>([]);
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [sentRequests, setSentRequests] = useState<FriendRequest[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searching, setSearching] = useState(false);
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({});
  const [currency, setCurrency] = useState('$');
  const [referralCode, setReferralCode] = useState('');
  const [weeklyRecap, setWeeklyRecap] = useState<any>({
    savings: 0,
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
  const [crews, setCrews] = useState<any[]>([]);
  const [loadingCrews, setLoadingCrews] = useState(false);
  const [myCrew, setMyCrew] = useState<any>(null);
  const [crewInvites, setCrewInvites] = useState<any[]>([]);
  const [crewSearchQuery, setCrewSearchQuery] = useState('');
  const [savingsVaults, setSavingsVaults] = useState<SavingsVault[]>([]);
  const [showRecap, setShowRecap] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showCrewModal, setShowCrewModal] = useState(false);
  const [showEditCrewModal, setShowEditCrewModal] = useState(false);
  const [editCrewMotto, setEditCrewMotto] = useState('');
  const [editCrewIcon, setEditCrewIcon] = useState('🛡️');
  const [editCrewColor, setEditCrewColor] = useState('bg-blue-500');
  const [selectedMemberForAction, setSelectedMemberForAction] = useState<any>(null);
  const [showMemberActionMenu, setShowMemberActionMenu] = useState(false);

  const handleUpdateCrew = async () => {
    if (!myCrew) return;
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
    }
  };

  const handleMemberAction = async (action: 'promote' | 'demote' | 'kick') => {
    if (!myCrew || !selectedMemberForAction) return;
    
    const roles = ['Member', 'Executive', 'Vice President', 'President'];
    const currentRoleIndex = roles.indexOf(selectedMemberForAction.role);
    const myRole = myCrew.members?.find((m: any) => m.user_id === user.id)?.role;
    
    if (myRole !== 'President' && myRole !== 'Vice President') {
      toast.error('Only President or Vice President can manage members.');
      return;
    }

    try {
      if (action === 'kick') {
        await api.social.kickMember(myCrew.id, selectedMemberForAction.user_id);
        toast.success(`${selectedMemberForAction.user?.username} kicked from crew.`);
      } else if (action === 'promote') {
        if (currentRoleIndex === roles.length - 1) return; // Already President
        
        const nextRole = roles[currentRoleIndex + 1];
        
        if (nextRole === 'President') {
          // Special case: Promote VP to President
          // 1. Demote current President to Vice President
          await api.social.updateMemberRole(myCrew.id, user.id, 'Vice President');
          // 2. Promote VP to President
          await api.social.updateMemberRole(myCrew.id, selectedMemberForAction.user_id, 'President');
          toast.success(`${selectedMemberForAction.user?.username} is now the President! You are now Vice President.`);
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
      toast.error(err.message);
    }
  };
  const [showCrewInviteModal, setShowCrewInviteModal] = useState(false);
  const [showSavingsVaultModal, setShowSavingsVaultModal] = useState(false);
  const [showContributeModal, setShowContributeModal] = useState(false);
  const [selectedVault, setSelectedVault] = useState<SavingsVault | null>(null);
  const [contributionAmount, setContributionAmount] = useState<number>(0);
  const [newCrewName, setNewCrewName] = useState('');
  const [newCrewTag, setNewCrewTag] = useState('');
  const [newCrewMotto, setNewCrewMotto] = useState('');
  const [newCrewIcon, setNewCrewIcon] = useState('🛡️');
  const [newCrewColor, setNewCrewColor] = useState('bg-blue-500');
  const [newVaultName, setNewVaultName] = useState('');
  const [newVaultTarget, setNewVaultTarget] = useState(100);
  const [newVaultDeadline, setNewVaultDeadline] = useState('');
  const [creatingVault, setCreatingVault] = useState(false);
  const [crewChat, setCrewChat] = useState<any[]>([]);
  const [crewFeed, setCrewFeed] = useState<any[]>([]);
  const [chatMessage, setChatMessage] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const [activeQuiz, setActiveQuiz] = useState<{
    challengeId: string;
    questions: any[];
    currentIndex: number;
    score: number;
    isSender: boolean;
    friendId?: string;
  } | null>(null);

  const [challengeSelector, setChallengeSelector] = useState<{
    friendId: string;
    friendName: string;
  } | null>(null);

  const [activeBudgetGame, setActiveBudgetGame] = useState<{
    challengeId: string;
    income: number;
    expenses: { name: string; cost: number; priority: 'high' | 'medium' | 'low' }[];
    goals: { name: string; target: number }[];
    timeLeft: number;
    selections: string[];
    isSender: boolean;
  } | null>(null);

  const [activeSurvivor, setActiveSurvivor] = useState<{
    challengeId: string;
    rule: string;
    isSender: boolean;
  } | null>(null);

  const [tauntSelector, setTauntSelector] = useState<{
    challengeId: string | number;
    score: number;
  } | null>(null);

  const [userInventory, setUserInventory] = useState<any[]>([]);
  const [currentView, setCurrentView] = useState<'overview' | 'crews' | 'pools' | 'crew_hub'>('overview');

  const [selectedCrew, setSelectedCrew] = useState<any>(null);
  const [showCrewDetailModal, setShowCrewDetailModal] = useState(false);
  const [showCrewDuelModal, setShowCrewDuelModal] = useState(false);
  const [showCrewQuestsModal, setShowCrewQuestsModal] = useState(false);
  const [activeCrewTab, setActiveCrewTab] = useState<'chat' | 'members'>('chat');
  const myCrewRef = useRef<HTMLDivElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeCrewTab === 'chat' && chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeCrewTab, crewChat]);

  useEffect(() => {
    let timer: any;
    if (activeBudgetGame && activeBudgetGame.timeLeft > 0) {
      timer = setInterval(() => {
        setActiveBudgetGame(prev => prev ? { ...prev, timeLeft: prev.timeLeft - 1 } : null);
      }, 1000);
    } else if (activeBudgetGame && activeBudgetGame.timeLeft === 0) {
      handleBudgetSubmit();
    }
    return () => clearInterval(timer);
  }, [activeBudgetGame?.timeLeft]);

  useEffect(() => {
    const initFetch = async () => {
      setLoading(true);
      await Promise.all([
        fetchCoreSocialData(true),
        fetchStaticSocialData()
      ]);
      setLoading(false);
    };
    
    initFetch();

    // Poll for core social data every 15 seconds instead of 10
    const interval = setInterval(() => fetchCoreSocialData(true), 15000);
    return () => clearInterval(interval);
  }, []);

  const fetchCoreSocialData = async (silent = false) => {
    if (!user) return;
    if (!silent) setRefreshing(true);
    try {
      const [fResult, rResult, sResult, cResult, ciResult] = await Promise.allSettled([
        api.social.getFriends(),
        api.social.getRequests(),
        api.social.getSentRequests(),
        api.challenges.list(),
        api.social.getCrewInvites()
      ]);
      
      if (fResult.status === 'fulfilled') setFriends(fResult.value);
      if (rResult.status === 'fulfilled') setRequests(rResult.value);
      if (sResult.status === 'fulfilled') setSentRequests(sResult.value);
      if (cResult.status === 'fulfilled') setChallenges(cResult.value);
      if (ciResult.status === 'fulfilled') setCrewInvites(ciResult.value);
    } catch (err) {
      console.error('Error fetching core social data:', err);
    } finally {
      if (!silent) setRefreshing(false);
    }
  };

  const fetchStaticSocialData = async () => {
    if (!user) return;
    setLoadingCrews(true);
    try {
      console.log('Fetching static social data...');
      const [refResult, recapResult, crewResult, myCrewResult, vaultResult, statsResult, invResult] = await Promise.allSettled([
        api.social.getReferralCode(),
        api.social.getWeeklyRecap(),
        api.social.getCrews(),
        api.social.getMyCrew(),
        api.vaults.getSavingsVaults(),
        api.userStats.get(),
        api.shop.getInventory()
      ]);
      
      if (refResult.status === 'fulfilled') setReferralCode(refResult.value);
      if (recapResult.status === 'fulfilled' && recapResult.value) {
        setWeeklyRecap(recapResult.value);
      }
      
      if (crewResult.status === 'fulfilled') {
        console.log(`Fetched ${crewResult.value?.length || 0} crews`);
        setCrews(crewResult.value);
      } else {
        console.error('Failed to fetch crews:', crewResult.reason);
      }

      if (myCrewResult.status === 'fulfilled') {
        setMyCrew(myCrewResult.value);
        if (myCrewResult.value) {
          fetchCrewDetails(myCrewResult.value.id);
        }
      }

      if (vaultResult.status === 'fulfilled') {
        console.log('Fetched savings vaults:', vaultResult.value);
        setSavingsVaults(vaultResult.value);
      } else {
        console.error('Failed to fetch savings vaults:', vaultResult.reason);
      }
      if (invResult.status === 'fulfilled') {
        setUserInventory(invResult.value.filter((i: any) => i.type === 'taunt'));
      }
      if (statsResult.status === 'fulfilled') setCurrency(statsResult.value.currency || '$');
    } catch (err) {
      console.error('Error fetching static social data:', err);
    } finally {
      setLoadingCrews(false);
    }
  };

  const fetchCrewDetails = async (crewId: string | number) => {
    try {
      const [chatRes, feedRes] = await Promise.all([
        api.social.getCrewChat(crewId),
        api.social.getCrewFeed(crewId)
      ]);
      setCrewChat(chatRes);
      setCrewFeed(feedRes);
    } catch (err) {
      console.error('Error fetching crew details:', err);
    }
  };

  const fetchSocialData = async () => {
    setRefreshing(true);
    await Promise.all([fetchCoreSocialData(true), fetchStaticSocialData()]);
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

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.length < 2) return;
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
    setActionLoading(prev => ({ ...prev, [userId]: true }));
    try {
      await api.social.sendRequest(userId);
      setSearchResults(prev => prev.filter(u => u.id !== userId));
      await fetchCoreSocialData(true);
      toast.success('Friend request sent!');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setActionLoading(prev => ({ ...prev, [userId]: false }));
    }
  };

  const respondToRequest = async (requestId: string, status: 'accepted' | 'rejected') => {
    setActionLoading(prev => ({ ...prev, [requestId]: true }));
    try {
      await api.social.respondToRequest(requestId, status);
      await fetchCoreSocialData(true);
      if (status === 'accepted') toast.success('Friend request accepted!');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setActionLoading(prev => ({ ...prev, [requestId]: false }));
    }
  };

  const cancelRequest = async (requestId: string) => {
    setActionLoading(prev => ({ ...prev, [requestId]: true }));
    try {
      await api.social.cancelRequest(requestId);
      await fetchCoreSocialData(true);
      toast.success('Request cancelled');
    } catch (err: any) {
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
    const pendingChallenge = challenges.find(c => c.sender_id === user.id && c.status === 'pending' && c.receiver_id === friendId);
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
      } else if (type === 'spending_audit') {
        // Calculate current discipline score for sender
        const [transactions, goals] = await Promise.all([
          api.transactions.list(),
          api.goals.list()
        ]);
        const metrics = calculateFinancialMetrics(transactions, goals, userStats);
        senderScore = metrics.disciplineIndex.score;
        quizData = { disciplineScore: senderScore };
      } else if (type === 'budget_showdown') {
        // Generate random budget scenario
        quizData = {
          income: Math.floor(Math.random() * 2000) + 3000,
          expenses: [
            { name: 'Rent', cost: 1200, priority: 'high' },
            { name: 'Groceries', cost: 400, priority: 'high' },
            { name: 'Utilities', cost: 200, priority: 'high' },
            { name: 'Netflix', cost: 20, priority: 'low' },
            { name: 'Gym', cost: 50, priority: 'medium' },
            { name: 'Dining Out', cost: 300, priority: 'low' },
            { name: 'Savings', cost: 500, priority: 'high' },
            { name: 'Gaming', cost: 100, priority: 'low' },
          ].sort(() => 0.5 - Math.random()),
          goals: [
            { name: 'Emergency Fund', target: 1000 },
            { name: 'New Laptop', target: 500 },
          ]
        };
      } else if (type === 'survivor') {
        const rules = [
          "No unnecessary spending for 7 days",
          "Save at least $50 this week",
          "No dining out for 5 days",
          "Log every single transaction for 7 days"
        ];
        quizData = { rule: rules[Math.floor(Math.random() * rules.length)] };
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

  const startDuel = async (challengeId: string) => {
    const challenge = challenges.find(c => c.id === challengeId);
    if (!challenge) return;

    try {
      const quizData = JSON.parse(challenge.quiz_data || '{}');
      
      if (challenge.type === 'quiz') {
        setActiveQuiz({
          challengeId,
          questions: quizData,
          currentIndex: 0,
          score: 0,
          isSender: challenge.sender_id === user.id
        });
      } else if (challenge.type === 'spending_audit') {
        // For spending audit, we just calculate the receiver's score and finish
        if (challenge.sender_id === user.id) {
          toast.info("Waiting for opponent to complete their audit.");
          return;
        }
        
        const [transactions, goals] = await Promise.all([
          api.transactions.list(),
          api.goals.list()
        ]);
        const metrics = calculateFinancialMetrics(transactions, goals, userStats);
        const score = metrics.disciplineIndex.score;
        
        await api.challenges.complete(challengeId, score);
        toast.success(`Audit complete! Your discipline score: ${score}`);
        fetchSocialData();
        onRefresh();
      } else if (challenge.type === 'budget_showdown') {
        setActiveBudgetGame({
          challengeId,
          income: quizData.income,
          expenses: quizData.expenses,
          goals: quizData.goals,
          timeLeft: 60,
          selections: [],
          isSender: challenge.sender_id === user.id
        });
      } else if (challenge.type === 'survivor') {
        setActiveSurvivor({
          challengeId,
          rule: quizData.rule,
          isSender: challenge.sender_id === user.id
        });
      }
    } catch (err) {
      console.error('Error starting duel:', err);
      toast.error('Could not start duel');
    }
  };

  const handleBudgetSubmit = async () => {
    if (!activeBudgetGame) return;
    
    // Calculate score based on priorities
    let score = 0;
    const selectedExpenses = activeBudgetGame.expenses.filter(e => activeBudgetGame.selections.includes(e.name));
    const totalCost = selectedExpenses.reduce((acc, e) => acc + e.cost, 0);
    
    if (totalCost <= activeBudgetGame.income) {
      score += 20; // Base score for staying in budget
      selectedExpenses.forEach(e => {
        if (e.priority === 'high') score += 15;
        if (e.priority === 'medium') score += 10;
        if (e.priority === 'low') score += 5;
      });
    } else {
      score = 0; // Over budget
    }

    try {
      setTauntSelector({
        challengeId: activeBudgetGame.challengeId,
        score: score
      });
      setActiveBudgetGame(null);
    } catch (err: any) {
      toast.error(err.message);
      setActiveBudgetGame(null);
    }
  };

  const handleSurvivorComplete = async (success: boolean) => {
    if (!activeSurvivor) return;
    const score = success ? 100 : 0;
    try {
      setTauntSelector({
        challengeId: activeSurvivor.challengeId,
        score: score
      });
      setActiveSurvivor(null);
    } catch (err: any) {
      toast.error(err.message);
      setActiveSurvivor(null);
    }
  };

  const handleTauntSelect = async (taunt?: string) => {
    if (!tauntSelector) return;
    try {
      await api.challenges.complete(tauntSelector.challengeId, tauntSelector.score, taunt);
      toast.success('Duel complete!', {
        description: taunt ? `Taunt sent: "${taunt}"` : 'Score submitted successfully'
      });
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
    if (!newCrewName || !newCrewTag) return;
    
    // Check XP cost
    if ((userStats?.xp || 0) < 500) {
      toast.error('Creating a crew costs 500 XP. You need more XP!');
      return;
    }

    setCreatingCrew(true);
    try {
      await api.social.createCrew(newCrewName, newCrewTag, newCrewMotto, newCrewIcon, newCrewColor);
      toast.success('Crew formed successfully! 500 XP deducted.');
      setShowCrewModal(false);
      setNewCrewName('');
      setNewCrewTag('');
      setNewCrewMotto('');
      setNewCrewIcon('🛡️');
      setNewCrewColor('bg-blue-500');
      await fetchStaticSocialData();
      onRefresh(); // Refresh user stats to show deducted XP
    } catch (err: any) {
      toast.error(err.message);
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
      fetchCrewDetails(myCrew.id);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSendingChat(false);
    }
  };

  const handleCreateVault = async () => {
    if (!newVaultName || newVaultTarget <= 0) {
      toast.error('Please enter a valid name and target amount.');
      return;
    }

    // Validate deadline
    if (newVaultDeadline) {
      const selectedDate = new Date(newVaultDeadline);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (selectedDate < today) {
        toast.error('Deadline cannot be in the past.');
        return;
      }
    }

    setCreatingVault(true);
    try {
      await api.vaults.createSavingsVault(newVaultName, newVaultTarget, 'Vault', newVaultDeadline);
      toast.success('Savings Vault created!');
      setShowSavingsVaultModal(false);
      setNewVaultName('');
      setNewVaultTarget(100);
      setNewVaultDeadline('');
      
      // Refresh data
      onRefresh();
      await fetchStaticSocialData();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setCreatingVault(false);
    }
  };

  const handleContributeToVault = async (vaultId: string | number, amount: number) => {
    // Calculate current balance
    const balance = transactions.reduce((acc, t) => acc + (t.type === 'income' ? t.amount : -t.amount), 0);
    
    if (amount > balance) {
      toast.error('Insufficient balance to contribute this amount.');
      return;
    }

    try {
      // 1. Create a transaction to reflect the contribution in the user's wallet
      await api.transactions.create({
        amount,
        type: 'expense',
        category: 'Savings',
        date: new Date().toISOString().split('T')[0],
        note: `Contribution to Savings Vault`
      });

      // 2. Add the contribution to the vault
      await api.vaults.contributeToSavingsVault(vaultId, amount);
      
      toast.success('Contribution added!');
      
      // 3. Refresh everything to update balance and vault data
      onRefresh();
      await fetchStaticSocialData();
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
          {weeklyRecap && (hasViewedRecap || new Date().getDay() !== 6) && (
            <button 
              onClick={() => setShowRecap(true)}
              className="flex items-center gap-2 glass rounded-2xl px-4 py-3 border border-gold/20 text-gold font-bold hover:bg-gold/10 transition-all"
              title="View Weekly Recap"
            >
              <Trophy size={20} />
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
            "px-6 py-3 rounded-2xl font-bold text-sm transition-all whitespace-nowrap flex items-center gap-2",
            currentView === 'overview' 
              ? "bg-gold text-navy-900 shadow-lg shadow-gold/20" 
              : "bg-white/5 text-muted-text hover:bg-white/10"
          )}
        >
          <Layout size={18} />
          Overview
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
          onClick={() => setCurrentView('pools')}
          className={clsx(
            "px-6 py-3 rounded-2xl font-bold text-sm transition-all whitespace-nowrap flex items-center gap-2",
            currentView === 'pools' 
              ? "bg-emerald-400 text-navy-900 shadow-lg shadow-emerald-400/20" 
              : "bg-white/5 text-muted-text hover:bg-white/10"
          )}
        >
          <Target size={18} />
          Savings Vaults
        </button>
      </div>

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
          
          <div className="relative z-10 flex flex-col lg:flex-row min-h-[650px]">
            {/* Left Column: Crew Identity & Actions (The "Club Info" side) */}
            <div className="lg:w-1/3 p-8 bg-white/5 border-r border-white/10 flex flex-col">
              <div className="flex flex-col items-center text-center gap-6 mb-8">
                <div className={cn(
                  "w-40 h-40 rounded-[3rem] flex items-center justify-center font-bold text-5xl border-4 shadow-2xl transform hover:scale-105 transition-transform duration-500 relative group overflow-hidden",
                  COLOR_MAP[myCrew.banner_url || 'bg-blue-500']?.bg || 'bg-blue-400/20',
                  COLOR_MAP[myCrew.banner_url || 'bg-blue-500']?.text || 'text-blue-400',
                  COLOR_MAP[myCrew.banner_url || 'bg-blue-500']?.border || 'border-blue-400/30',
                  COLOR_MAP[myCrew.banner_url || 'bg-blue-500']?.shadow || 'shadow-blue-400/20'
                )}>
                  {myCrew.badge_url ? (
                    myCrew.badge_url.startsWith('http') ? (
                      <img src={myCrew.badge_url} alt={myCrew.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <span className="relative z-10">{myCrew.badge_url}</span>
                    )
                  ) : (
                    <span className="relative z-10">{myCrew.tag || myCrew.name.slice(0, 2).toUpperCase()}</span>
                  )}
                  {myCrew.members?.find((m: any) => m.user_id === user.id)?.role === 'President' && (
                    <button 
                      onClick={() => {
                        setEditCrewMotto(myCrew.motto || '');
                        setEditCrewIcon(myCrew.badge_url || '🛡️');
                        setEditCrewColor(myCrew.banner_url || 'bg-blue-500');
                        setShowEditCrewModal(true);
                      }}
                      className="absolute -top-2 -right-2 p-3 rounded-2xl bg-gold text-navy-900 shadow-xl opacity-0 group-hover:opacity-100 transition-all hover:scale-110"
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
                      <span className="text-[10px] font-bold text-muted-text uppercase tracking-[0.2em]">Crew Level {Math.floor((myCrew.xp || 0) / 5000) + 1}</span>
                      <div className="flex items-center gap-1 mt-0.5 group relative">
                        <Trophy size={10} className="text-amber-400" />
                        <span className="text-xs font-bold text-main-text">Rank #1</span>
                        {/* Global Rank Tooltip */}
                        <div className="absolute bottom-full left-0 mb-2 w-48 p-2 bg-navy-900 border border-white/10 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 shadow-2xl">
                          <p className="text-[10px] text-muted-text leading-tight">
                            Global rank is calculated based on total Crew XP compared to all other active crews.
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-bold text-blue-400">{(myCrew.xp || 0) % 5000} / 5,000 XP</span>
                    </div>
                  </div>
                  <div className="h-3 bg-navy-950 rounded-full overflow-hidden border border-white/5 p-0.5">
                    <div 
                      className="h-full bg-gradient-to-r from-blue-600 to-blue-400 rounded-full shadow-[0_0_15px_rgba(96,165,250,0.6)] transition-all duration-1000" 
                      style={{ width: `${((myCrew.xp || 0) % 5000) / 5000 * 100}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  <button 
                    onClick={() => setShowCrewDuelModal(true)}
                    className="w-full py-5 rounded-2xl bg-gold text-navy-900 font-bold text-base flex items-center justify-center gap-3 hover:scale-[1.02] active:scale-95 transition-all shadow-xl shadow-gold/20 group"
                  >
                    <Swords size={24} className="group-hover:rotate-12 transition-transform" />
                    Crew Duels
                  </button>
                  
                  <button 
                    onClick={() => setShowCrewQuestsModal(true)}
                    className="w-full py-4 rounded-2xl bg-emerald-400/10 text-emerald-400 font-bold text-sm border border-emerald-400/20 hover:bg-emerald-400/20 transition-all flex items-center justify-center gap-2"
                  >
                    <Sparkles size={20} />
                    Crew Quests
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
            <div className="lg:w-2/3 flex flex-col">
              {/* Tabs Header */}
              <div className="px-8 pt-8 flex items-center gap-4">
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

              <div className="flex-1 flex flex-col bg-white/5 mx-8 mb-8 rounded-b-[2.5rem] rounded-tr-[2.5rem] border border-white/10 overflow-hidden shadow-2xl">
                {activeCrewTab === 'members' ? (
                  <div className="flex-1 flex flex-col">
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
                      }).map((member: any) => (
                        <div key={member.user_id} className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/5 hover:border-white/10 transition-all group">
                          <div className="flex items-center gap-4">
                            <div className="w-14 h-14 rounded-2xl bg-navy-900 border border-white/10 flex items-center justify-center text-lg font-bold text-main-text shadow-lg group-hover:scale-110 transition-transform overflow-hidden">
                              {member.user?.current_avatar ? (
                                typeof member.user.current_avatar === 'string' && (member.user.current_avatar.startsWith('http') || member.user.current_avatar.startsWith('data:image')) ? (
                                  <img src={member.user.current_avatar} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                ) : (
                                  <span className="text-3xl">{member.user.current_avatar}</span>
                                )
                              ) : (
                                <span className="text-xl">{member.user?.username?.slice(0, 1).toUpperCase()}</span>
                              )}
                            </div>
                            <div>
                              <div className="flex flex-col">
                                <h4 className="text-lg font-bold text-main-text leading-tight">{member.username || member.user?.username || member.user?.display_name}</h4>
                                <p className="text-xs text-muted-text font-medium">@{member.username || member.user?.username || member.user?.display_name?.toLowerCase().replace(/\s+/g, '') || 'neil'}</p>
                                <span className={clsx(
                                  "text-[10px] font-bold uppercase tracking-widest mt-1",
                                  member.role === 'President' ? "text-gold" :
                                  member.role === 'Vice President' ? "text-blue-400" :
                                  member.role === 'Executive' ? "text-purple-400" : "text-muted-text"
                                )}>
                                  {member.role}
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="text-right">
                              <span className="block text-[8px] font-bold text-muted-text uppercase tracking-widest">Contribution</span>
                              <span className="text-xs font-bold text-emerald-400">+{member.user?.xp || member.xp_contributed || 0} XP</span>
                            </div>
                            {member.user_id !== user.id && (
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
                                <button className="p-2 rounded-xl bg-white/5 text-muted-text hover:text-blue-400 hover:bg-blue-400/10 transition-all">
                                  <MessageSquare size={16} />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col">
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
                        <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_10px_rgba(52,211,153,0.5)]" />
                      </div>
                    </div>
                
                    <div className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar">
                      {crewChat.map(msg => (
                        <div key={msg.id} className={`flex flex-col ${msg.user_id === user.id ? 'items-end' : 'items-start'}`}>
                          <div className="flex items-center gap-2 mb-2 px-1">
                            <span className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">
                              {msg.user_id === user.id ? (user.username || user.display_name) : (msg.username || 'Unknown')}
                            </span>
                            <span className="text-[8px] text-muted-text">{new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                          <div className={clsx(
                            "max-w-[80%] px-5 py-3 rounded-2xl text-sm shadow-lg",
                            msg.user_id === user.id 
                              ? "bg-blue-600 text-white rounded-tr-none" 
                              : "bg-white/10 text-main-text rounded-tl-none border border-white/5"
                          )}>
                            {msg.message}
                          </div>
                        </div>
                      ))}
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
            {crews.filter(c => 
              (c.name.toLowerCase().includes(crewSearchQuery.toLowerCase()) || 
              c.tag?.toLowerCase().includes(crewSearchQuery.toLowerCase())) &&
              (!myCrew || c.id !== myCrew.id)
            ).map(crew => (
              <CrewItem 
                key={crew.id} 
                crew={crew} 
                userId={user.id} 
                onSelect={(c) => {
                  setSelectedCrew(c);
                  setShowCrewDetailModal(true);
                }}
              />
            ))}
            {crews.length === 0 && !loadingCrews && (
              <div className="col-span-full py-20 text-center glass rounded-3xl border-dashed border-2 border-white/10">
                <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-4">
                  <Users size={32} className="text-muted-text opacity-20" />
                </div>
                <p className="text-muted-text">No crews found. Why not create one?</p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Main Content Grid */}
      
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
                onClick={() => createChallenge(challengeSelector.friendId, 'spending_audit')}
                className="p-6 rounded-2xl bg-main-text/5 border border-main-text/10 hover:border-gold/50 transition-all text-left group"
              >
                <Shield className="text-emerald-400 mb-4" size={32} />
                <h4 className="text-lg font-bold text-main-text mb-2">Spending Audit</h4>
                <p className="text-xs text-muted-text">Compare real discipline scores. Highest skill version.</p>
              </button>

              <button
                onClick={() => createChallenge(challengeSelector.friendId, 'budget_showdown')}
                className="p-6 rounded-2xl bg-main-text/5 border border-main-text/10 hover:border-gold/50 transition-all text-left group"
              >
                <BarChart3 className="text-blue-400 mb-4" size={32} />
                <h4 className="text-lg font-bold text-main-text mb-2">Budget Builder</h4>
                <p className="text-xs text-muted-text">Build the best budget in 60 seconds. High pressure!</p>
              </button>

              <button
                onClick={() => createChallenge(challengeSelector.friendId, 'survivor')}
                className="p-6 rounded-2xl bg-main-text/5 border border-main-text/10 hover:border-gold/50 transition-all text-left group"
              >
                <Clock className="text-orange-400 mb-4" size={32} />
                <h4 className="text-lg font-bold text-main-text mb-2">Survivor</h4>
                <p className="text-xs text-muted-text">Stick to a rule for a week. First one to break it loses.</p>
              </button>
            </div>
          </motion.div>
        </div>,
        document.body
      )}

      {/* Budget Showdown Modal */}
      {activeBudgetGame && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-main-bg/90 backdrop-blur-md">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass w-full max-w-2xl rounded-3xl p-8 relative overflow-hidden"
          >
            <div className="flex items-center justify-between mb-8">
              <div>
                <h3 className="text-2xl font-display font-bold text-main-text">Budget Builder Showdown</h3>
                <p className="text-muted-text text-sm">Income: <span className="text-gold font-bold">{currency}{activeBudgetGame.income}</span></p>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-text uppercase font-bold tracking-widest">Time Left</p>
                <p className="text-2xl font-display font-bold text-gold">{activeBudgetGame.timeLeft}s</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
              <div>
                <h4 className="text-sm font-bold text-main-text mb-4 uppercase tracking-wider">Available Expenses</h4>
                <div className="space-y-2 max-h-64 overflow-y-auto pr-2">
                  {activeBudgetGame.expenses.map(exp => {
                    const isSelected = activeBudgetGame.selections.includes(exp.name);
                    return (
                      <button
                        key={exp.name}
                        onClick={() => {
                          if (isSelected) {
                            setActiveBudgetGame({
                              ...activeBudgetGame,
                              selections: activeBudgetGame.selections.filter(s => s !== exp.name)
                            });
                          } else {
                            setActiveBudgetGame({
                              ...activeBudgetGame,
                              selections: [...activeBudgetGame.selections, exp.name]
                            });
                          }
                        }}
                        className={`w-full flex items-center justify-between p-3 rounded-xl border transition-all ${
                          isSelected 
                            ? 'bg-gold/20 border-gold text-main-text' 
                            : 'bg-main-text/5 border-main-text/10 text-muted-text hover:border-main-text/30'
                        }`}
                      >
                        <div className="text-left">
                          <p className="text-sm font-bold">{exp.name}</p>
                          <p className="text-[10px] uppercase tracking-widest opacity-60">{exp.priority} priority</p>
                        </div>
                        <p className="font-bold">{currency}{exp.cost}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h4 className="text-sm font-bold text-main-text mb-4 uppercase tracking-wider">Summary</h4>
                <div className="glass rounded-2xl p-6 space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-muted-text">Total Cost:</span>
                    <span className={`font-bold ${
                      activeBudgetGame.expenses.filter(e => activeBudgetGame.selections.includes(e.name)).reduce((a, b) => a + b.cost, 0) > activeBudgetGame.income 
                        ? 'text-red-400' 
                        : 'text-emerald-400'
                    }`}>
                      {currency}{activeBudgetGame.expenses.filter(e => activeBudgetGame.selections.includes(e.name)).reduce((a, b) => a + b.cost, 0)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-text">Remaining:</span>
                    <span className="font-bold text-main-text">
                      {currency}{activeBudgetGame.income - activeBudgetGame.expenses.filter(e => activeBudgetGame.selections.includes(e.name)).reduce((a, b) => a + b.cost, 0)}
                    </span>
                  </div>
                  <div className="pt-4 border-t border-main-text/10">
                    <p className="text-[10px] text-muted-text italic">Tip: Prioritize high-priority expenses first to maximize your score!</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-4">
              <button
                onClick={() => setActiveBudgetGame(null)}
                className="flex-1 py-4 rounded-2xl bg-main-text/5 text-muted-text font-bold hover:bg-main-text/10 transition-all"
              >
                Quit
              </button>
              <button
                onClick={handleBudgetSubmit}
                className="flex-[2] py-4 rounded-2xl bg-gold text-navy-900 font-bold hover:opacity-90 transition-all"
              >
                Submit Budget
              </button>
            </div>
          </motion.div>
        </div>,
        document.body
      )}

      {/* Survivor Modal */}
      {activeSurvivor && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-main-bg/90 backdrop-blur-md">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass w-full max-w-md rounded-3xl p-8 relative overflow-hidden text-center"
          >
            <Clock className="text-orange-400 mx-auto mb-6" size={48} />
            <h3 className="text-2xl font-display font-bold text-main-text mb-4">Survivor Challenge</h3>
            <p className="text-muted-text mb-8">This is an asynchronous challenge. You must stick to the following rule:</p>
            
            <div className="bg-orange-400/10 border border-orange-400/20 rounded-2xl p-6 mb-8">
              <p className="text-xl font-bold text-orange-400 leading-tight">
                "{activeSurvivor.rule}"
              </p>
            </div>

            <p className="text-xs text-muted-text mb-8 italic">
              Check back in a week. If you break the rule, you lose. If you stick to it, you win!
            </p>

            <div className="space-y-3">
              <button
                onClick={() => handleSurvivorComplete(true)}
                className="w-full py-4 rounded-2xl bg-emerald-500 text-white font-bold hover:opacity-90 transition-all"
              >
                I Succeeded!
              </button>
              <button
                onClick={() => handleSurvivorComplete(false)}
                className="w-full py-4 rounded-2xl bg-red-500/10 text-red-400 font-bold hover:bg-red-500 hover:text-white transition-all"
              >
                I Failed
              </button>
              <button
                onClick={() => setActiveSurvivor(null)}
                className="w-full py-4 rounded-2xl bg-main-text/5 text-muted-text font-bold hover:bg-main-text/10 transition-all"
              >
                Close
              </button>
            </div>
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
                animate={{ width: `${((activeQuiz.currentIndex + 1) / activeQuiz.questions.length) * 100}%` }}
              />
            </div>

            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-2 text-gold">
                <Brain size={20} />
                <span className="text-xs font-bold uppercase tracking-widest">Question {activeQuiz.currentIndex + 1} of {activeQuiz.questions.length}</span>
              </div>
              <div className="text-muted-text text-xs font-bold">Score: {activeQuiz.score}</div>
            </div>

            <h3 className="text-2xl font-display font-bold text-main-text mb-8 leading-tight">
              {activeQuiz.questions[activeQuiz.currentIndex].q}
            </h3>

            <div className="space-y-3">
              {activeQuiz.questions[activeQuiz.currentIndex].a.map((option: string, idx: number) => (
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
              <p className="text-xs text-muted-text">Get <span className="text-emerald-400 font-bold">200 XP</span> for every friend who signs up and logs their first transaction!</p>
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

              <div>
                <label className="text-xs font-bold text-muted-text uppercase tracking-widest mb-2 block">Your Referral Link</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    readOnly 
                    value={`${window.location.origin}?ref=${referralCode}`}
                    className="flex-1 bg-main-text/5 border border-main-text/10 rounded-xl px-4 py-2 text-xs text-muted-text focus:outline-none"
                  />
                  <button 
                    onClick={() => {
                      navigator.clipboard.writeText(`${window.location.origin}?ref=${referralCode}`);
                      toast.success('Link copied to clipboard!');
                    }}
                    className="bg-gold text-navy-900 px-4 py-2 rounded-xl font-bold text-xs hover:opacity-90"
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
                <div className="grid grid-cols-6 gap-2">
                  {CREW_ICONS.map(icon => (
                    <button
                      key={icon}
                      onClick={() => setNewCrewIcon(icon)}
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
                <div className="grid grid-cols-6 gap-2">
                  {CREW_ICONS.map(icon => (
                    <button
                      key={icon}
                      onClick={() => setEditCrewIcon(icon)}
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

              <div>
                <label className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-3">Change Color</label>
                <div className="grid grid-cols-4 gap-2">
                  {CREW_COLORS.map(color => (
                    <button
                      key={color}
                      onClick={() => setEditCrewColor(color)}
                      className={clsx(
                        "h-8 rounded-lg transition-all border-2",
                        color,
                        editCrewColor === color ? "border-white scale-105" : "border-transparent opacity-60 hover:opacity-100"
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
              {friends.filter(f => !myCrew?.members?.some((m: any) => m.user_id === f.id)).map(friend => (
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
      {showContributeModal && selectedVault && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-main-bg/90 backdrop-blur-md">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass w-full max-w-md rounded-3xl p-8 relative overflow-hidden"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-display font-bold text-main-text">Contribute to {selectedVault.name}</h3>
              <button onClick={() => setShowContributeModal(false)} className="text-muted-text hover:text-main-text">
                <X size={24} />
              </button>
            </div>
            
            <div className="space-y-6">
              <div>
                <label className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-2">Contribution Amount ({currency})</label>
                <input 
                  type="number"
                  value={contributionAmount || ''}
                  onChange={(e) => setContributionAmount(Number(e.target.value))}
                  placeholder="0.00"
                  className="w-full bg-main-text/5 border border-main-text/10 rounded-xl px-4 py-3 text-main-text focus:outline-none focus:border-gold/50"
                />
              </div>

              <button 
                onClick={() => {
                  handleContributeToVault(selectedVault.id, contributionAmount);
                  setShowContributeModal(false);
                }}
                disabled={contributionAmount <= 0}
                className="w-full py-4 rounded-2xl bg-emerald-400 text-navy-900 font-bold hover:opacity-90 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Coins size={20} />
                Confirm Contribution
              </button>
            </div>
          </motion.div>
        </div>,
        document.body
      )}

      {/* Savings Vault Modal */}
      {showSavingsVaultModal && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-main-bg/90 backdrop-blur-md">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass w-full max-w-md rounded-3xl p-8 relative overflow-hidden"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-display font-bold text-main-text">New Savings Vault</h3>
              <button onClick={() => setShowSavingsVaultModal(false)} className="text-muted-text hover:text-main-text">
                <X size={24} />
              </button>
            </div>
            
            <div className="space-y-6">
              <div>
                <label className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-2">Vault Name</label>
                <input 
                  type="text"
                  value={newVaultName}
                  onChange={(e) => setNewVaultName(e.target.value)}
                  placeholder="e.g. Summer Trip 2026"
                  className="w-full bg-main-text/5 border border-main-text/10 rounded-xl px-4 py-3 text-main-text focus:outline-none focus:border-gold/50"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-2">Target ({currency})</label>
                  <input 
                    type="number"
                    value={newVaultTarget}
                    onChange={(e) => setNewVaultTarget(Number(e.target.value))}
                    className="w-full bg-main-text/5 border border-main-text/10 rounded-xl px-4 py-3 text-main-text focus:outline-none focus:border-gold/50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-2">Deadline</label>
                  <input 
                    type="date"
                    value={newVaultDeadline}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setNewVaultDeadline(e.target.value)}
                    className="w-full bg-main-text/5 border border-main-text/10 rounded-xl px-4 py-3 text-main-text focus:outline-none focus:border-gold/50"
                  />
                </div>
              </div>

              <button 
                onClick={handleCreateVault}
                disabled={!newVaultName || newVaultTarget <= 0 || creatingVault}
                className="w-full py-4 rounded-2xl bg-emerald-400 text-navy-900 font-bold hover:opacity-90 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {creatingVault ? <Loader2 className="animate-spin" size={20} /> : 'Create Vault'}
              </button>
            </div>
          </motion.div>
        </div>,
        document.body
      )}

      {/* Main Content Grid */}
      {currentView === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* My Crew Minimal Card */}
          {myCrew && (
            <div className="lg:col-span-3 animate-in fade-in slide-in-from-top-4 duration-500">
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
                     {myCrew.badge_url ? (
                       myCrew.badge_url.startsWith('http') ? (
                         <img src={myCrew.badge_url} alt={myCrew.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                       ) : (
                         <span className="relative z-10">{myCrew.badge_url}</span>
                       )
                     ) : (
                       <span className="relative z-10">{myCrew.tag || myCrew.name.slice(0, 2).toUpperCase()}</span>
                     )}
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

          {/* Savings Vaults Quick View */}
          {savingsVaults.length > 0 && (
            <div className="lg:col-span-3">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-main-text flex items-center gap-2">
                  <Target size={20} className="text-emerald-400" />
                  Active Vaults
                </h2>
                <button 
                  onClick={() => setCurrentView('pools')}
                  className="text-xs font-bold text-emerald-400 hover:underline"
                >
                  View All
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {savingsVaults.slice(0, 3).map(vault => {
                  const percentage = (vault.current_amount / vault.target_amount) * 100;
                  return (
                    <div 
                      key={vault.id} 
                      onClick={() => setCurrentView('pools')}
                      className="p-4 glass rounded-2xl border border-white/5 hover:border-emerald-400/30 transition-all cursor-pointer flex items-center gap-4"
                    >
                      <div className="w-12 h-12 rounded-xl bg-emerald-400/10 flex items-center justify-center text-emerald-400">
                        <Target size={24} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-main-text truncate">{vault.name}</h4>
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-[10px] text-muted-text">{currency}{vault.current_amount.toLocaleString()} / {currency}{vault.target_amount.toLocaleString()}</span>
                          <span className="text-[10px] font-bold text-emerald-400">{Math.round(percentage)}%</span>
                        </div>
                        <div className="h-1.5 bg-white/5 rounded-full mt-2 overflow-hidden">
                          <div className="h-full bg-emerald-400 rounded-full" style={{ width: `${Math.min(percentage, 100)}%` }} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Left Column: Search & Friends */}
          <div className="lg:col-span-2 space-y-8">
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
              <form onSubmit={handleSearch} className="flex gap-2 mb-6">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by username"
                  className="flex-1 bg-main-text/5 border border-main-text/10 rounded-xl px-4 py-2 focus:outline-none focus:border-gold/50 text-main-text"
                />
                <button
                  type="submit"
                  disabled={searching}
                  className="bg-gold text-navy-900 px-6 py-2 rounded-xl font-bold hover:opacity-90 transition-all disabled:opacity-50"
                >
                  {searching ? <Loader2 className="animate-spin" size={20} /> : 'Search'}
                </button>
              </form>

              {searchResults.length > 0 ? (
                <div className="space-y-3">
                  {searchResults.map(user => (
                    <div key={user.id} className="flex items-center justify-between p-4 bg-main-text/5 rounded-2xl border border-main-text/5">
                      <div className="flex items-center gap-4">
                        <UserAvatar user={user} />
                        <div>
                          <p className="text-main-text font-medium">{user.username}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => sendFriendRequest(String(user.id))}
                        disabled={actionLoading[user.id]}
                        className="flex items-center gap-2 text-xs font-bold bg-main-text/10 hover:bg-gold hover:text-navy-900 px-4 py-2 rounded-lg transition-all text-main-text hover:text-navy-900 disabled:opacity-50"
                      >
                        {actionLoading[user.id] ? <Loader2 className="animate-spin" size={14} /> : <UserPlus size={14} />}
                        Add Friend
                      </button>
                    </div>
                  ))}
                </div>
              ) : searchQuery.length >= 1 && !searching && (
                <p className="text-muted-text text-sm text-center py-4">No users found matching "{searchQuery}"</p>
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
                    />
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right Column: Requests & Challenges */}
          <div className="space-y-8">
            {/* Pending Requests */}
            <section className="glass rounded-3xl p-6">
              <h2 className="text-xl font-bold text-main-text mb-4 flex items-center gap-2">
                <UserPlus size={20} className="text-gold" />
                Incoming Requests
              </h2>
              {requests.length === 0 ? (
                <p className="text-muted-text text-sm text-center py-4">No incoming requests</p>
              ) : (
                <div className="space-y-3">
                  {requests.map(req => (
                    <div key={req.id} className="p-3 bg-main-text/5 rounded-xl border border-main-text/5 flex items-center justify-between">
                      <span className="text-main-text text-sm font-medium">{req.sender_username}</span>
                      <div className="flex gap-2">
                        <button
                          onClick={() => respondToRequest(String(req.id), 'accepted')}
                          disabled={actionLoading[req.id]}
                          className="p-2 bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500 hover:text-white rounded-lg transition-all disabled:opacity-50"
                        >
                          {actionLoading[req.id] ? <Loader2 className="animate-spin" size={16} /> : <Check size={16} />}
                        </button>
                        <button
                          onClick={() => respondToRequest(String(req.id), 'rejected')}
                          disabled={actionLoading[req.id]}
                          className="p-2 bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white rounded-lg transition-all disabled:opacity-50"
                        >
                          {actionLoading[req.id] ? <Loader2 className="animate-spin" size={16} /> : <X size={16} />}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Sent Requests */}
            {sentRequests.length > 0 && (
              <section className="glass rounded-3xl p-6">
                <h2 className="text-xl font-bold text-main-text mb-4 flex items-center gap-2">
                  <Sparkles size={20} className="text-gold" />
                  Sent Requests
                </h2>
                <div className="space-y-3">
                  {sentRequests.map(req => (
                    <div key={req.id} className="p-3 bg-main-text/5 rounded-xl border border-main-text/5 flex items-center justify-between">
                      <span className="text-main-text text-sm font-medium">{req.receiver_username}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-[10px] font-bold text-muted-text uppercase tracking-widest">Pending</span>
                        <button
                          onClick={() => cancelRequest(String(req.id))}
                          disabled={actionLoading[req.id]}
                          className="p-1.5 bg-main-text/5 text-muted-text hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all disabled:opacity-50"
                          title="Cancel Request"
                        >
                          {actionLoading[req.id] ? <Loader2 className="animate-spin" size={14} /> : <X size={14} />}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Active Duels (Quiz) */}
            <section className="glass rounded-3xl p-6">
              <h2 className="text-xl font-bold text-main-text mb-4 flex items-center gap-2">
                <Swords size={20} className="text-gold" />
                Active Duels
              </h2>
              {challenges.filter(c => c.status === 'pending' && c.type === 'quiz').length === 0 ? (
                <p className="text-muted-text text-sm text-center py-4">No active duels</p>
              ) : (
                <div className="space-y-4">
                  {challenges.filter(c => c.status === 'pending' && c.type === 'quiz').map(challenge => {
                    const isSender = challenge.sender_id === user.id;
                    const myScore = isSender ? challenge.sender_score : challenge.receiver_score;
                    const hasFinished = myScore !== null && myScore !== undefined;

                    return (
                      <div key={challenge.id} className="p-4 bg-main-text/5 rounded-2xl border border-main-text/5 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-gold uppercase tracking-wider">
                            Quiz Duel
                          </span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full ${hasFinished ? 'bg-emerald-500/20 text-emerald-400' : 'bg-gold/20 text-gold'}`}>
                            {hasFinished ? 'Waiting for opponent' : 'Pending'}
                          </span>
                          {isSender && !hasFinished && (
                            <button
                              onClick={() => cancelChallenge(String(challenge.id))}
                              className="p-1 text-muted-text hover:text-red-400 transition-colors"
                              title="Cancel Challenge"
                            >
                              <X size={14} />
                            </button>
                          )}
                        </div>
                        <p className="text-sm text-main-text">
                          {challenge.sender_username} vs {challenge.receiver_username}
                        </p>
                        {!hasFinished && (
                          <button
                            onClick={() => startDuel(String(challenge.id))}
                            className="w-full bg-gold text-navy-900 text-xs font-bold py-2 rounded-lg transition-all hover:opacity-90"
                          >
                            Start Duel
                          </button>
                        )}
                        {hasFinished && (
                          <div className="text-center py-2 text-xs text-muted-text italic">
                            Your Score: {myScore}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Active Social Challenges (Audit, Budget, Survivor) */}
            <section className="glass rounded-3xl p-6">
              <h2 className="text-xl font-bold text-main-text mb-4 flex items-center gap-2">
                <Target size={20} className="text-gold" />
                Social Challenges
              </h2>
              {challenges.filter(c => c.status === 'pending' && c.type !== 'quiz').length === 0 ? (
                <p className="text-muted-text text-sm text-center py-4">No active challenges</p>
              ) : (
                <div className="space-y-4">
                  {challenges.filter(c => c.status === 'pending' && c.type !== 'quiz').map(challenge => {
                    const isSender = challenge.sender_id === user.id;
                    const myScore = isSender ? challenge.sender_score : challenge.receiver_score;
                    const hasFinished = myScore !== null && myScore !== undefined;

                    const typeLabel = challenge.type === 'spending_audit' ? 'Spending Audit' : 
                                     challenge.type === 'budget_showdown' ? 'Budget Builder' : 'Survivor';
                    
                    const TypeIcon = challenge.type === 'spending_audit' ? Shield : 
                                    challenge.type === 'budget_showdown' ? BarChart3 : Clock;

                    return (
                      <div key={challenge.id} className="p-4 bg-main-text/5 rounded-2xl border border-main-text/5 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <TypeIcon size={14} className="text-gold" />
                            <span className="text-xs font-bold text-gold uppercase tracking-wider">
                              {typeLabel}
                            </span>
                          </div>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full ${hasFinished ? 'bg-emerald-500/20 text-emerald-400' : 'bg-gold/20 text-gold'}`}>
                            {hasFinished ? 'Waiting for opponent' : 'Pending'}
                          </span>
                          {isSender && !hasFinished && (
                            <button
                              onClick={() => cancelChallenge(String(challenge.id))}
                              className="p-1 text-muted-text hover:text-red-400 transition-colors"
                              title="Cancel Challenge"
                            >
                              <X size={14} />
                            </button>
                          )}
                        </div>
                        <p className="text-sm text-main-text">
                          {challenge.sender_username} vs {challenge.receiver_username}
                        </p>
                        {!hasFinished && (
                          <button
                            onClick={() => startDuel(String(challenge.id))}
                            className="w-full bg-gold text-navy-900 text-xs font-bold py-2 rounded-lg transition-all hover:opacity-90"
                          >
                            Play Challenge
                          </button>
                        )}
                        {hasFinished && (
                          <div className="text-center py-2 text-xs text-muted-text italic">
                            Your Score: {myScore}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Duel History */}
            <section className="glass rounded-3xl p-6">
              <h2 className="text-xl font-bold text-main-text mb-4 flex items-center gap-2">
                <Trophy size={20} className="text-gold" />
                Duel History
              </h2>
              {challenges.filter(c => c.status === 'completed' && c.type === 'quiz').length === 0 ? (
                <p className="text-muted-text text-sm text-center py-4">No completed duels yet</p>
              ) : (
                <div className="space-y-4">
                  {challenges.filter(c => c.status === 'completed' && c.type === 'quiz').map(challenge => {
                    const isWinner = (challenge.sender_score || 0) > (challenge.receiver_score || 0) 
                      ? challenge.sender_username 
                      : (challenge.receiver_score || 0) > (challenge.sender_score || 0)
                        ? challenge.receiver_username
                        : 'Draw';
                    
                    return (
                      <div key={challenge.id} className="p-4 bg-main-text/5 rounded-2xl border border-main-text/5 space-y-2">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] font-bold text-muted-text uppercase tracking-widest">
                            {new Date(challenge.completed_at!).toLocaleDateString()}
                          </span>
                          {isWinner !== 'Draw' && (
                            <div className="flex items-center gap-1 text-emerald-400 text-[10px] font-bold uppercase">
                              <Trophy size={10} />
                              Winner: {isWinner}
                            </div>
                          )}
                          {isWinner === 'Draw' && (
                            <span className="text-muted-text text-[10px] font-bold uppercase">Draw</span>
                          )}
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="text-center flex-1">
                            <p className="text-xs text-muted-text mb-1">{challenge.sender_username}</p>
                            <p className="text-lg font-display font-bold text-main-text">{challenge.sender_score}</p>
                          </div>
                          <div className="px-4 text-muted-text/20 font-bold italic">VS</div>
                          <div className="text-center flex-1">
                            <p className="text-xs text-muted-text mb-1">{challenge.receiver_username}</p>
                            <p className="text-lg font-display font-bold text-main-text">{challenge.receiver_score}</p>
                          </div>
                        </div>
                        {challenge.winner_taunt && (
                          <div className="mt-3 p-3 bg-gold/10 border border-gold/20 rounded-xl text-center">
                            <p className="text-[10px] text-gold font-bold uppercase tracking-widest mb-1">Winner's Taunt</p>
                            <p className="text-xs text-main-text italic">"{challenge.winner_taunt}"</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Social Challenge History */}
            <section className="glass rounded-3xl p-6">
              <h2 className="text-xl font-bold text-main-text mb-4 flex items-center gap-2">
                <Activity size={20} className="text-gold" />
                Challenge History
              </h2>
              {challenges.filter(c => c.status === 'completed' && c.type !== 'quiz').length === 0 ? (
                <p className="text-muted-text text-sm text-center py-4">No completed challenges yet</p>
              ) : (
                <div className="space-y-4">
                  {challenges.filter(c => c.status === 'completed' && c.type !== 'quiz').map(challenge => {
                    const isWinner = (challenge.sender_score || 0) > (challenge.receiver_score || 0) 
                      ? challenge.sender_username 
                      : (challenge.receiver_score || 0) > (challenge.sender_score || 0)
                        ? challenge.receiver_username
                        : 'Draw';

                    const typeLabel = challenge.type === 'spending_audit' ? 'Spending Audit' : 
                                     challenge.type === 'budget_showdown' ? 'Budget Builder' : 'Survivor';
                    
                    return (
                      <div key={challenge.id} className="p-4 bg-main-text/5 rounded-2xl border border-main-text/5 space-y-2">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] font-bold text-gold uppercase tracking-widest">
                            {typeLabel}
                          </span>
                          <span className="text-[10px] font-bold text-muted-text uppercase tracking-widest">
                            {new Date(challenge.completed_at!).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="flex items-center justify-between mb-1">
                          {isWinner !== 'Draw' && (
                            <div className="flex items-center gap-1 text-emerald-400 text-[10px] font-bold uppercase">
                              <Trophy size={10} />
                              Winner: {isWinner}
                            </div>
                          )}
                          {isWinner === 'Draw' && (
                            <span className="text-muted-text text-[10px] font-bold uppercase">Draw</span>
                          )}
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="text-center flex-1">
                            <p className="text-xs text-muted-text mb-1">{challenge.sender_username}</p>
                            <p className="text-lg font-display font-bold text-main-text">{challenge.sender_score}</p>
                          </div>
                          <div className="px-4 text-muted-text/20 font-bold italic">VS</div>
                          <div className="text-center flex-1">
                            <p className="text-xs text-muted-text mb-1">{challenge.receiver_username}</p>
                            <p className="text-lg font-display font-bold text-main-text">{challenge.receiver_score}</p>
                          </div>
                        </div>
                        {challenge.winner_taunt && (
                          <div className="mt-3 p-3 bg-gold/10 border border-gold/20 rounded-xl text-center">
                            <p className="text-[10px] text-gold font-bold uppercase tracking-widest mb-1">Winner's Taunt</p>
                            <p className="text-xs text-main-text italic">"{challenge.winner_taunt}"</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* Savings Vaults View */}
      {currentView === 'pools' && (
        <div className="space-y-8">
          {/* Savings Vaults */}
          <section className="glass rounded-3xl p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-main-text flex items-center gap-2">
                <Target size={20} className="text-emerald-400" />
                Savings Vaults
              </h2>
              <button 
                onClick={() => setShowSavingsVaultModal(true)}
                className="bg-emerald-400 text-navy-900 px-6 py-2 rounded-xl font-bold hover:opacity-90 transition-all text-sm"
              >
                + Create Vault
              </button>
            </div>
            {savingsVaults.length === 0 ? (
              <p className="text-muted-text text-sm text-center py-12">No active savings vaults. Start one with your friends!</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {savingsVaults.map(vault => {
                  const percentage = (vault.current_amount / vault.target_amount) * 100;
                  const isStruggling = vault.deadline && (() => {
                    const deadline = new Date(vault.deadline);
                    const created = new Date(vault.created_at || Date.now());
                    const now = new Date();
                    const totalDuration = deadline.getTime() - created.getTime();
                    const elapsed = now.getTime() - created.getTime();
                    const timeProgress = elapsed / totalDuration;
                    // If more than 70% of time has passed but less than 40% of goal reached
                    // OR if the deadline has passed and it's not finished
                    return (timeProgress > 0.7 && percentage < 40) || (now > deadline && percentage < 100);
                  })();
                  
                  return (
                    <div key={vault.id} className="p-6 bg-main-text/5 rounded-3xl border border-main-text/5 group hover:border-emerald-400/30 transition-all relative overflow-hidden">
                      {/* Background Pulse for struggling vaults */}
                      {isStruggling && (
                        <motion.div 
                          animate={{ opacity: [0.05, 0.15, 0.05] }}
                          transition={{ duration: 1, repeat: Infinity }}
                          className="absolute inset-0 bg-red-500 pointer-events-none"
                        />
                      )}

                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-lg font-bold text-main-text">{vault.name}</h4>
                        <span className={cn(
                          "text-[10px] font-bold px-2 py-1 rounded-lg uppercase tracking-widest",
                          percentage >= 100 ? "text-gold bg-gold/10" : "text-emerald-400 bg-emerald-400/10"
                        )}>
                          {Math.round(percentage)}%
                        </span>
                      </div>

                      <div className="flex items-center gap-2 mb-6">
                        <span className="text-[10px] font-bold text-muted-text uppercase tracking-widest bg-main-text/5 px-2 py-0.5 rounded-md">
                          {vault.type || 'Trip'}
                        </span>
                        {vault.deadline && (
                          <span className={cn(
                            "text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-md",
                            isStruggling ? "text-red-400 bg-red-400/10" : "text-muted-text bg-main-text/5"
                          )}>
                            Ends {new Date(vault.deadline).toLocaleDateString()}
                          </span>
                        )}
                      </div>

                      <VaultVisual percentage={percentage} type={vault.type || 'Trip'} isStruggling={isStruggling} />

                      <div className="flex items-center justify-between mb-6">
                        <div className="flex -space-x-3">
                          {vault.members?.slice(0, 5).map((m: any) => (
                            <div key={m.user_id} className="relative group/avatar">
                              <div className="w-10 h-10 rounded-full border-2 border-navy-950 bg-navy-900 flex items-center justify-center text-xs font-bold text-main-text shadow-lg overflow-hidden">
                                {m.avatar_url ? (
                                  <img src={m.avatar_url} alt={m.username} className="w-full h-full object-cover" />
                                ) : (
                                  m.username?.slice(0, 1).toUpperCase()
                                )}
                              </div>
                              {/* Contribution Ring */}
                              <svg className="absolute -inset-1 w-12 h-12 -rotate-90 pointer-events-none">
                                <circle
                                  cx="24"
                                  cy="24"
                                  r="22"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  strokeDasharray={138}
                                  strokeDashoffset={138 - (138 * (m.contribution_amount / vault.target_amount))}
                                  className="text-emerald-400 opacity-40"
                                />
                              </svg>
                            </div>
                          ))}
                          {vault.members?.length > 5 && (
                            <div className="w-10 h-10 rounded-full border-2 border-navy-950 bg-navy-800 flex items-center justify-center text-xs font-bold text-muted-text shadow-lg">
                              +{vault.members.length - 5}
                            </div>
                          )}
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] text-muted-text uppercase font-bold tracking-widest">Target</p>
                          <p className="text-sm font-bold text-main-text">{currency}{vault.target_amount}</p>
                        </div>
                      </div>

                      <button 
                        onClick={() => {
                          setSelectedVault(vault);
                          setContributionAmount(0);
                          setShowContributeModal(true);
                        }}
                        className={cn(
                          "w-full py-4 rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-2",
                          percentage >= 100 
                            ? "bg-gold text-navy-900 shadow-lg shadow-gold/20" 
                            : "bg-emerald-400/10 text-emerald-400 border border-emerald-400/20 hover:bg-emerald-400 hover:text-navy-900"
                        )}
                      >
                        {percentage >= 100 ? <Trophy size={18} /> : <Coins size={18} />}
                        {percentage >= 100 ? 'Vault Completed!' : 'Contribute Funds'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}



      {/* Crew Detail Modal */}
      <AnimatePresence>
        {showCrewDetailModal && selectedCrew && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-xl glass rounded-[2.5rem] overflow-hidden border-2 border-blue-400/30 shadow-2xl shadow-blue-400/20"
            >
              <div className="relative h-40 bg-gradient-to-br from-blue-600/40 to-navy-900/40 flex items-center justify-center border-b border-white/10">
                <button 
                  onClick={() => setShowCrewDetailModal(false)}
                  className="absolute top-4 right-4 p-2 rounded-2xl bg-navy-950/50 text-main-text hover:bg-navy-950 transition-all border border-white/10 shadow-lg"
                >
                  <X size={20} />
                </button>
                <div className="flex flex-col items-center gap-3">
                  <div className="w-20 h-20 rounded-[1.5rem] bg-blue-400 text-navy-900 flex items-center justify-center text-3xl font-bold shadow-2xl shadow-blue-400/40 border-2 border-white/20 transform -rotate-2">
                    {selectedCrew.tag || selectedCrew.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="text-center">
                    <h3 className="text-2xl font-display font-bold text-main-text tracking-tight">{selectedCrew.name}</h3>
                    <span className="bg-blue-400/20 text-blue-400 px-3 py-0.5 rounded-lg text-xs font-mono font-bold border border-blue-400/30">[{selectedCrew.tag}]</span>
                  </div>
                </div>
              </div>

              <div className="p-8 space-y-8">
                <div className="text-center max-w-sm mx-auto">
                  <h4 className="text-[10px] font-bold text-muted-text uppercase tracking-[0.3em] mb-2 opacity-50">Crew Motto</h4>
                  <p className="text-lg text-main-text italic leading-relaxed">"{selectedCrew.motto || 'No motto set.'}"</p>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="p-5 rounded-[1.5rem] bg-white/5 border border-white/10 text-center shadow-inner group hover:bg-white/10 transition-all">
                    <div className="w-8 h-8 bg-blue-400/10 rounded-lg flex items-center justify-center text-blue-400 mx-auto mb-2">
                      <Users size={16} />
                    </div>
                    <span className="block text-[10px] font-bold text-muted-text uppercase tracking-[0.2em] mb-1 opacity-50">Members</span>
                    <span className="text-2xl font-display font-bold text-main-text block">{selectedCrew.members?.length || 0}</span>
                  </div>
                  <div className="p-5 rounded-[1.5rem] bg-white/5 border border-white/10 text-center shadow-inner group hover:bg-white/10 transition-all">
                    <div className="w-8 h-8 bg-amber-400/10 rounded-lg flex items-center justify-center text-amber-400 mx-auto mb-2">
                      <Trophy size={16} />
                    </div>
                    <span className="block text-[10px] font-bold text-muted-text uppercase tracking-[0.2em] mb-1 opacity-50">Total XP</span>
                    <span className="text-2xl font-display font-bold text-blue-400 block">{selectedCrew.xp?.toLocaleString() || 0}</span>
                  </div>
                  <div className="p-5 rounded-[1.5rem] bg-white/5 border border-white/10 text-center shadow-inner group hover:bg-white/10 transition-all">
                    <div className="w-8 h-8 bg-emerald-400/10 rounded-lg flex items-center justify-center text-emerald-400 mx-auto mb-2">
                      <BarChart3 size={16} />
                    </div>
                    <span className="block text-[10px] font-bold text-muted-text uppercase tracking-[0.2em] mb-1 opacity-50">Rank</span>
                    <span className="text-2xl font-display font-bold text-gold block">#{selectedCrew.rank || '-'}</span>
                  </div>
                </div>

                {/* Member List */}
                <div className="bg-navy-900/40 rounded-2xl border border-white/5 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-xs font-bold text-main-text uppercase tracking-widest flex items-center gap-2">
                      <Shield size={14} className="text-blue-400" />
                      Crew Roster
                    </h4>
                    <span className="text-[10px] font-bold text-muted-text">{selectedCrew.members?.length || 0} / 20</span>
                  </div>
                  <div className="space-y-2 max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
                    {selectedCrew.members?.map((member: any) => (
                      <div key={member.user_id} className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 transition-colors">
                        <div className="flex items-center gap-3">
                          <UserAvatar 
                            user={member.user || { id: member.user_id, display_name: 'Unknown Member' }} 
                            size="sm" 
                          />
                          <div>
                            <div className="text-sm font-bold text-main-text">
                              {member.user?.display_name || member.user?.username || 'Unknown Member'}
                            </div>
                            <div className="text-[9px] font-bold text-muted-text uppercase tracking-widest">
                              {member.role || 'Member'}
                            </div>
                          </div>
                        </div>
                        {member.user_id === selectedCrew.founder_id && (
                          <Shield size={12} className="text-amber-400" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="space-y-3">
                  {myCrew && myCrew.id === selectedCrew.id ? (
                    <button 
                      onClick={() => {
                        setShowCrewDetailModal(false);
                        setCurrentView('crew_hub');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="w-full py-5 rounded-[1.5rem] bg-emerald-400 text-navy-900 font-bold text-lg hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-3 shadow-xl shadow-emerald-400/20 group"
                    >
                      <Home size={24} className="group-hover:-translate-y-1 transition-transform" />
                      Go to Club Hub
                    </button>
                  ) : !myCrew ? (
                    <button 
                      onClick={() => handleJoinCrew(selectedCrew.id)}
                      disabled={actionLoading[selectedCrew.id]}
                      className="w-full py-5 rounded-[1.5rem] bg-blue-400 text-navy-900 font-bold text-lg hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-50 shadow-xl shadow-blue-400/20 group"
                    >
                      {actionLoading[selectedCrew.id] ? (
                        <Loader2 className="animate-spin" size={24} />
                      ) : (
                        <>
                          <UserPlus size={24} className="group-hover:rotate-12 transition-transform" />
                          Join This Crew
                        </>
                      )}
                    </button>
                  ) : (
                    <p className="text-center text-xs text-muted-text italic">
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

      <AnimatePresence>
        {showCrewDuelModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg glass rounded-[2rem] overflow-hidden border border-white/10"
            >
              <div className="p-6 border-b border-white/10 flex items-center justify-between bg-gradient-to-r from-gold/10 to-transparent">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-gold/20 flex items-center justify-center text-gold font-bold text-lg border border-gold/30">
                    <Swords size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-display font-bold text-main-text">Crew Duels</h3>
                    <p className="text-[10px] text-muted-text uppercase font-bold tracking-widest">Competitive Saving</p>
                  </div>
                </div>
                <button 
                  onClick={() => setShowCrewDuelModal(false)}
                  className="p-2 hover:bg-white/5 rounded-xl transition-all"
                >
                  <X size={20} className="text-muted-text" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                <div className="p-4 rounded-2xl bg-gold/5 border border-gold/20 text-center">
                  <p className="text-sm text-gold font-bold mb-2">Next Crew War Starts In:</p>
                  <div className="text-3xl font-display font-bold text-main-text tracking-widest">
                    02d : 14h : 45m
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-muted-text uppercase tracking-widest">Active Challenges</h4>
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-blue-400/10 flex items-center justify-center text-blue-400 font-bold text-xs border border-blue-400/20">
                        VS
                      </div>
                      <div>
                        <p className="text-sm font-bold text-main-text">Saving Sprint</p>
                        <p className="text-[10px] text-muted-text">Target: $500 collectively</p>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-gold bg-gold/10 px-2 py-1 rounded">LIVE</span>
                  </div>
                </div>

                <button 
                  onClick={() => {
                    setShowCrewDuelModal(false);
                    toast.info("Crew Duels are currently in pre-season!");
                  }}
                  className="w-full py-4 rounded-2xl bg-gold text-navy-900 font-bold text-sm shadow-lg shadow-gold/20 hover:opacity-90 transition-all"
                >
                  Join the War
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Crew Quests Modal */}
      <AnimatePresence>
        {showCrewQuestsModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg glass rounded-[2rem] overflow-hidden border border-white/10"
            >
              <div className="p-6 border-b border-white/10 flex items-center justify-between bg-gradient-to-r from-emerald-400/10 to-transparent">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-400/20 flex items-center justify-center text-emerald-400 font-bold text-lg border border-emerald-400/30">
                    <Sparkles size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-display font-bold text-main-text">Crew Quests</h3>
                    <p className="text-[10px] text-muted-text uppercase font-bold tracking-widest">Weekly Team Goals</p>
                  </div>
                </div>
                <button 
                  onClick={() => setShowCrewQuestsModal(false)}
                  className="p-2 hover:bg-white/5 rounded-xl transition-all"
                >
                  <X size={20} className="text-muted-text" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                {[
                  { title: "The Big Save", desc: `Crew members save ${currency}2,000 total`, progress: 65, reward: "500 XP" },
                  { title: "Budget Masters", desc: "10 members complete a Budget Game", progress: 30, reward: "300 XP" },
                  { title: "Social Butterflies", desc: "Invite 5 new members to the crew", progress: 80, reward: "200 XP" }
                ].map((quest, i) => (
                  <div key={i} className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-sm font-bold text-main-text">{quest.title}</p>
                        <p className="text-[10px] text-muted-text">{quest.desc}</p>
                      </div>
                      <span className="text-[10px] font-bold text-emerald-400 bg-emerald-400/10 px-2 py-1 rounded">{quest.reward}</span>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[8px] font-bold text-muted-text uppercase tracking-widest">
                        <span>Progress</span>
                        <span>{quest.progress}%</span>
                      </div>
                      <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-400" style={{ width: `${quest.progress}%` }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

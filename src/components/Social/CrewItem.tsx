import React from 'react';
import { motion } from 'motion/react';
import { clsx } from 'clsx';
import { cn } from '../../lib/utils';
import { Users, Trophy, Check, ArrowUpRight } from 'lucide-react';

export const COLOR_MAP: Record<string, { border: string, shadow: string, text: string, bg: string, glow: string }> = {
  'bg-blue-500': { border: 'border-blue-400/20', shadow: 'shadow-blue-400/10', text: 'text-blue-400', bg: 'bg-blue-400/20', glow: 'bg-blue-400/5' },
  'bg-emerald-500': { border: 'border-emerald-400/20', shadow: 'shadow-emerald-400/10', text: 'text-emerald-400', bg: 'bg-emerald-400/20', glow: 'bg-emerald-400/5' },
  'bg-purple-600': { border: 'border-purple-400/20', shadow: 'shadow-purple-400/10', text: 'text-purple-400', bg: 'bg-purple-400/20', glow: 'bg-purple-400/5' },
  'bg-yellow-400': { border: 'border-yellow-400/20', shadow: 'shadow-yellow-400/10', text: 'text-yellow-400', bg: 'bg-yellow-400/20', glow: 'bg-yellow-400/5' },
  'bg-red-600': { border: 'border-red-400/20', shadow: 'shadow-red-400/10', text: 'text-red-400', bg: 'bg-red-400/20', glow: 'bg-red-400/5' },
  'bg-pink-500': { border: 'border-pink-400/20', shadow: 'shadow-pink-400/10', text: 'text-pink-400', bg: 'bg-pink-400/20', glow: 'bg-pink-400/5' },
  'bg-indigo-600': { border: 'border-indigo-400/20', shadow: 'shadow-indigo-400/10', text: 'text-indigo-400', bg: 'bg-indigo-400/20', glow: 'bg-indigo-400/5' },
  'bg-slate-600': { border: 'border-slate-400/20', shadow: 'shadow-slate-400/10', text: 'text-slate-400', bg: 'bg-slate-400/20', glow: 'bg-slate-400/5' },
  'bg-black': { border: 'border-white/20', shadow: 'shadow-white/10', text: 'text-white', bg: 'bg-black/40', glow: 'bg-white/5' },
  'bg-white': { border: 'border-white/40', shadow: 'shadow-white/20', text: 'text-navy-900', bg: 'bg-white/90', glow: 'bg-white/20' },
};

interface CrewItemProps {
  crew: any;
  userId: string | number;
  onSelect: (crew: any) => void;
  onChallenge?: (crewId: string | number) => void;
}

export const CrewItem = React.memo(({ crew, userId, onSelect, onChallenge }: CrewItemProps) => {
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
            {(crew.badge_url || crew.badge) ? (
              (crew.badge_url?.startsWith('http') || crew.badge?.startsWith('http') || crew.badge_url?.startsWith('/') || crew.badge?.startsWith('/')) ? (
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
                <span>{(crew.memberCount !== undefined ? crew.memberCount : (crew.members?.length || 0))}</span>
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

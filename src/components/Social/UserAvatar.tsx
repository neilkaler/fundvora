import React from 'react';
import { clsx } from 'clsx';
const fundvoraLogo = 'https://humdpngflnkhmcnbhtvg.supabase.co/storage/v1/object/public/public-assets/fundvora.png';

interface UserAvatarProps {
  user: {
    id?: string | number;
    username?: string;
    display_name?: string;
    avatar_url?: string;
    current_avatar?: string;
    current_frame?: string;
  };
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const FRAME_STYLES: Record<string, { container: string; inner: string; overlay?: React.ReactNode }> = {
  'Bronze Ring': { 
    container: 'bg-amber-700 shadow-[0_0_10px_rgba(180,83,9,0.3)]', 
    inner: 'border-2 border-amber-900/20' 
  },
  'Silver Ring': { 
    container: 'bg-slate-400 shadow-[0_0_10px_rgba(148,163,184,0.3)]', 
    inner: 'border-2 border-slate-500/20' 
  },
  'Gold Ring': { 
    container: 'bg-gold shadow-[0_0_15px_rgba(255,215,0,0.4)] ring-2 ring-gold/20', 
    inner: 'border-2 border-gold/30' 
  },
  'Obsidian Ring': { 
    container: 'bg-gradient-to-br from-purple-900 via-black to-purple-900 shadow-[0_0_20px_rgba(88,28,135,0.6)]', 
    inner: 'border-2 border-purple-500/20' 
  },
  'Ruby Red Ring': { 
    container: 'bg-red-500 shadow-[0_0_20px_rgba(239,68,68,0.8)] animate-pulse-bright', 
    inner: 'border-2 border-red-400/30' 
  },
  'Emerald Ring': { 
    container: 'bg-gradient-to-br from-emerald-500 via-gold to-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.4)] ring-1 ring-gold/30', 
    inner: 'border-2 border-emerald-400/20' 
  },
  'Halo Ring': { 
    container: 'bg-white shadow-[0_0_20px_rgba(255,255,255,0.5)] ring-2 ring-gold/50', 
    inner: 'border-2 border-gold/20' 
  },
  'Dark Red Ring': { 
    container: 'bg-red-900 shadow-[0_0_10px_rgba(127,29,29,0.5)]', 
    inner: 'border-2 border-red-950/40' 
  },
  'Platinum Ring': { 
    container: 'bg-slate-200 shadow-[0_0_15px_rgba(226,232,240,0.5)] animate-pulse', 
    inner: 'border-2 border-slate-300/30' 
  },
  'Rainbow Ring': { 
    container: 'bg-[conic-gradient(from_0deg,red,orange,yellow,green,blue,indigo,violet,red)] animate-spin-slow shadow-[0_0_20px_rgba(255,255,255,0.4)]', 
    inner: 'border-2 border-white/40' 
  },
  'Flame Ring': { 
    container: 'bg-gradient-to-t from-orange-600 via-red-500 to-yellow-400 shadow-[0_0_20px_rgba(249,115,22,0.7)] animate-pulse', 
    inner: 'border-2 border-orange-400/20' 
  },
  'Bag Ring': { 
    container: 'bg-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.7)] ring-2 ring-emerald-400/50', 
    inner: 'border-2 border-emerald-600/30',
    overlay: <div className="absolute -bottom-1 -right-1 text-sm drop-shadow-[0_0_5px_rgba(16,185,129,0.8)]">💰</div>
  },
  'Duelist Ring': { 
    container: 'bg-gradient-to-br from-blue-600 via-slate-400 to-blue-600 shadow-[0_0_15px_rgba(37,99,235,0.6)] ring-1 ring-blue-300/30', 
    inner: 'border-2 border-blue-400/20',
    overlay: <div className="absolute -top-1 -right-1 text-xs drop-shadow-[0_0_3px_rgba(37,99,235,0.8)]">⚔️</div>
  },
  'Champion Ring': { 
    container: 'bg-gradient-to-br from-red-600 via-gold to-red-600 shadow-[0_0_25px_rgba(220,38,38,0.8)] animate-pulse-bright ring-2 ring-gold/40', 
    inner: 'border-2 border-red-400/30',
    overlay: <div className="absolute -top-1 -right-1 text-sm drop-shadow-[0_0_5px_rgba(255,215,0,0.8)]">🏆</div>
  },
  'Master Ring': { 
    container: 'bg-gradient-to-br from-purple-600 via-gold to-black shadow-[0_0_35px_rgba(147,51,234,1)] ring-4 ring-gold/50 animate-pulse', 
    inner: 'border-2 border-purple-400/40',
    overlay: <div className="absolute -top-2 -right-2 text-lg drop-shadow-[0_0_8px_rgba(255,215,0,1)]">👑</div>
  },
  'Lightning Ring': {
    container: 'bg-gradient-to-tr from-sky-300 via-yellow-200/50 to-sky-300 shadow-[0_0_20px_rgba(186,230,253,1)] ring-2 ring-yellow-400/60',
    inner: 'border-2 border-sky-100/40',
    overlay: <div className="absolute -top-1 -right-1 text-sm drop-shadow-[0_0_5px_rgba(253,224,71,0.8)]">⚡</div>
  },
  'Neon Ring': { 
    container: 'bg-white shadow-[0_0_25px_rgba(168,85,247,1)] ring-4 ring-purple-500/40', 
    inner: 'border-2 border-purple-300/40' 
  },
  'Sapphire Ring': {
    container: 'bg-blue-600 shadow-[0_0_20px_rgba(37,99,235,0.8)]',
    inner: 'border-2 border-blue-400/30'
  },
  'Opal Ring': {
    container: 'bg-gradient-to-br from-pink-300 via-white to-blue-300 shadow-[0_0_15px_rgba(249,168,212,0.5)]',
    inner: 'border-2 border-white/40'
  },
  'Diamond Ring': {
    container: 'bg-sky-400 shadow-[0_0_25px_rgba(56,189,248,1)] ring-2 ring-white/30',
    inner: 'border-2 border-sky-200/50'
  },
};

export const UserAvatar = React.memo(({ user, size = "md" }: UserAvatarProps) => {
  const sizeClasses = {
    sm: "w-8 h-8 text-sm",
    md: "w-10 h-10 text-xl",
    lg: "w-16 h-16 text-3xl",
    xl: "w-32 h-32 text-6xl"
  };

  const framePadding = {
    sm: "p-[2px]",
    md: "p-[3px]",
    lg: "p-[4px]",
    xl: "p-[6px]"
  };

  const isUrl = (str: any) => typeof str === 'string' && (str.startsWith('http') || str.startsWith('data:image') || str.startsWith('/'));

  const avatar = user?.current_avatar || user?.avatar_url;
  const frame = user?.current_frame || 'Bronze Ring';
  const frameStyle = FRAME_STYLES[frame];

  return (
    <div className={clsx(
      "relative rounded-full flex items-center justify-center transition-all",
      sizeClasses[size],
      frameStyle ? framePadding[size] : "p-0"
    )}>
      {/* Frame Background */}
      {frameStyle && (
        <div className={clsx(
          "absolute inset-0 rounded-full",
          frameStyle.container
        )} />
      )}
      
      <div className={clsx(
        "relative w-full h-full rounded-full flex items-center justify-center bg-navy-900 overflow-hidden text-main-text z-10",
        frameStyle?.inner || "border-2 border-main-text/10"
      )}>
        {avatar ? (
          isUrl(avatar) ? (
            <img 
              src={avatar} 
              alt="" 
              className="w-full h-full object-cover" 
              referrerPolicy="no-referrer"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                if (target.src !== fundvoraLogo) {
                  target.src = fundvoraLogo;
                }
              }}
            />
          ) : (
            avatar
          )
        ) : (
          <img 
            src={fundvoraLogo} 
            alt="" 
            className="w-full h-full object-contain p-1" 
            referrerPolicy="no-referrer"
          />
        )}
      </div>
      {frameStyle?.overlay}
    </div>
  );
});

UserAvatar.displayName = 'UserAvatar';

export default UserAvatar;

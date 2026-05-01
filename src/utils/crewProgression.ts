import { cn } from '../lib/utils';

export interface CrewRank {
  name: string;
  min: number;
  next: number;
  color: string;
  bg: string;
  border: string;
  text: string;
}

export const getCrewRank = (xp: number): CrewRank => {
  if (xp < 1000) return { name: 'Penny', min: 0, next: 1000, color: 'text-slate-400', bg: 'bg-slate-400/10', border: 'border-slate-400/20', text: 'text-slate-400' };
  if (xp < 2000) return { name: 'Coin', min: 1000, next: 2000, color: 'text-orange-600', bg: 'bg-orange-600/10', border: 'border-orange-600/20', text: 'text-orange-400' };
  if (xp < 4000) return { name: 'Bronze', min: 2000, next: 4000, color: 'text-amber-700', bg: 'bg-amber-700/10', border: 'border-amber-700/20', text: 'text-amber-400' };
  if (xp < 6000) return { name: 'Bill', min: 4000, next: 6000, color: 'text-green-600', bg: 'bg-green-600/10', border: 'border-green-600/20', text: 'text-green-400' };
  if (xp < 8000) return { name: 'Stacker', min: 6000, next: 8000, color: 'text-teal-500', bg: 'bg-teal-500/10', border: 'border-teal-500/20', text: 'text-teal-400' };
  if (xp < 10000) return { name: 'Vaulted', min: 8000, next: 10000, color: 'text-slate-300', bg: 'bg-gradient-to-r from-slate-600 to-slate-400', border: 'border-slate-500/30', text: 'text-blue-200' };
  if (xp < 15000) return { name: 'Elite', min: 10000, next: 15000, color: 'text-purple-400', bg: 'bg-purple-400/10', border: 'border-purple-400/20', text: 'text-purple-400' };
  if (xp < 20000) return { name: 'Ghost', min: 15000, next: 20000, color: 'text-slate-200', bg: 'bg-slate-200/10', border: 'border-slate-200/20 shadow-[0_0_10px_rgba(255,255,255,0.2)]', text: 'text-slate-100' };
  if (xp < 30000) return { name: 'Wired', min: 20000, next: 30000, color: 'text-amber-500', bg: 'bg-amber-500/10', border: 'border-amber-500/20 shadow-[0_0_10px_rgba(245,158,11,0.3)]', text: 'text-amber-400' };
  if (xp < 40000) return { name: 'Mythic 1', min: 30000, next: 40000, color: 'text-gold', bg: 'bg-gold/10', border: 'border-gold/30 shadow-[0_0_15px_rgba(255,215,0,0.4)]', text: 'text-gold' };
  if (xp < 50000) return { name: 'Mythic 2', min: 40000, next: 50000, color: 'text-gold', bg: 'bg-gold/20 shadow-[0_0_20px_rgba(0,0,0,0.8)]', border: 'border-gold/40', text: 'text-gold' };
  if (xp < 60000) return { name: 'Mythic 3', min: 50000, next: 60000, color: 'text-gold', bg: 'bg-gold/30 border-red-500/40', border: 'border-red-500/40', text: 'text-gold' };
  return { name: 'Ascended', min: 60000, next: 100000, color: 'text-white', bg: 'bg-gradient-to-r from-white via-gold to-white animate-gradient-x shadow-[0_0_30px_rgba(255,255,255,0.8)]', border: 'border-white', text: 'text-white shadow-gold' };
};

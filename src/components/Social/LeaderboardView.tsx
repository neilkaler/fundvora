import React from 'react';
import { motion } from 'motion/react';
import { Trophy, Medal, RefreshCcw, Loader2, Swords, Crown } from 'lucide-react';
import { User } from '../../types';
import UserAvatar from './UserAvatar';
import { cn } from '../../lib/utils';

interface LeaderboardViewProps {
  leaderboardData: any[];
  loadingLeaderboard: boolean;
  onRefresh: () => void;
  onSelectUser: (user: any) => void;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  leaderboardData,
  loadingLeaderboard,
  onRefresh,
  onSelectUser,
}) => {
  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="glass rounded-[3rem] overflow-hidden border border-white/10 shadow-2xl">
        <div className="p-8 lg:p-12 border-b border-white/5 bg-gradient-to-r from-blue-500/10 via-transparent to-indigo-500/10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-6">
            <div className="w-16 h-16 rounded-[1.5rem] bg-blue-500/20 flex items-center justify-center text-blue-400 rotate-12 shadow-lg shadow-blue-500/20">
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
              onClick={onRefresh}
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
              <Loader2 size={48} className="text-blue-500 animate-spin" />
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
                  onClick={() => onSelectUser(player)}
                  className={cn(
                    "flex items-center justify-between p-6 rounded-[2rem] transition-all cursor-pointer group relative overflow-hidden text-left",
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
                        <div className="absolute -top-3 -right-3 p-1.5 bg-gold rounded-xl shadow-lg rotate-12 z-20">
                          <Crown size={18} className="text-navy-900" />
                        </div>
                      )}
                    </div>

                    <div className="text-left">
                      <h3 className="text-2xl font-bold text-main-text leading-tight group-hover:text-gold transition-colors">
                        {player.display_name || player.username}
                      </h3>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-muted-text font-medium">@{player.username}</span>
                        {player.current_title && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-muted-text border border-white/10 uppercase tracking-widest font-bold">
                            {player.current_title}
                          </span>
                        )}
                        {player.crew && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 uppercase tracking-widest font-bold">
                            {player.crew.tag}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-10">
                    <div className="p-4 px-8 rounded-3xl bg-blue-400/10 border border-blue-400/20 flex flex-col items-center min-w-[120px]">
                      <div className="flex items-center gap-3">
                        <Swords size={24} className="text-blue-400" />
                        <span className="text-4xl font-display font-bold text-blue-400">{player.duel_wins || 0}</span>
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
  );
};

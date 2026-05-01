import React from 'react';
import { motion } from 'motion/react';
import { Star, Check, Loader2, Coins, Clock, FileText, Swords, X, UserPlus, Sparkles, Trophy, Image as ImageIcon } from 'lucide-react';
import { User, Challenge, FriendRequest } from '../../types';
import { SocialChallenge } from '../../constants/socialChallenges';
import UserAvatar from './UserAvatar';
import { cn } from '../../lib/utils';

interface SocialSidebarProps {
  user: User;
  currentWeeklyChallenge: SocialChallenge | null;
  isWeeklyChallengeCompleted: boolean;
  isClaimingXP: boolean;
  onClaimXP: () => void;
  checkChallengeCondition: () => boolean;
  challenges: Challenge[];
  requests: FriendRequest[];
  sentRequests: FriendRequest[];
  actionLoading: Record<string, boolean>;
  onRespondToRequest: (id: string, status: 'accepted' | 'rejected') => void;
  onCancelRequest: (id: string) => void;
  onStartDuel: (id: string) => void;
  onCancelChallenge: (id: string) => void;
  onViewDuelResult: (challenge: Challenge) => void;
  onRefresh: () => void;
}

export const SocialSidebar: React.FC<SocialSidebarProps> = ({
  user,
  currentWeeklyChallenge,
  isWeeklyChallengeCompleted,
  isClaimingXP,
  onClaimXP,
  checkChallengeCondition,
  challenges,
  requests,
  sentRequests,
  actionLoading,
  onRespondToRequest,
  onCancelRequest,
  onStartDuel,
  onCancelChallenge,
  onViewDuelResult,
  onRefresh
}) => {
  const pendingRequests = requests.filter(r => r.status === 'pending');
  const activeAndPendingChallenges = challenges.filter(c => c.status === 'pending' || c.status === 'active');
  const completedChallenges = challenges.filter(c => c.status === 'completed')
    .sort((a, b) => new Date(b.completed_at || 0).getTime() - new Date(a.completed_at || 0).getTime());

  return (
    <div className="lg:w-[400px] w-full space-y-6 shrink-0 lg:sticky lg:top-8 pb-20 lg:pb-0">
      {/* Weekly Social Challenge */}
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
                onClick={onClaimXP}
                disabled={isClaimingXP}
                className={cn(
                  "w-full py-3 rounded-xl font-bold text-xs transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-50",
                  checkChallengeCondition() ? "bg-emerald-500 text-white" : "bg-gold text-navy-900 border border-gold/20"
                )}
              >
                {isClaimingXP ? <Loader2 className="animate-spin" size={16} /> : <Coins size={16} />} Claim {currentWeeklyChallenge.xpReward} XP
              </button>
            )}
          </div>
        </motion.section>
      )}

      {/* Active & Pending Duels */}
      <motion.section 
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="glass rounded-[2rem] p-6 border-2 border-gold/30 relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-gold/5 blur-3xl -mr-16 -mt-16" />
        <h2 className="text-xl font-bold text-main-text mb-4 flex items-center gap-2 relative z-10">
          <Swords size={20} className="text-gold" />
          Active Duels
          <span className="ml-auto bg-gold text-navy-900 text-[10px] px-2 py-0.5 rounded-full font-black">
            {activeAndPendingChallenges.length}
          </span>
        </h2>
        <div className="space-y-4 relative z-10">
          {activeAndPendingChallenges.length > 0 ? (
            activeAndPendingChallenges.map(challenge => {
              const isSender = String(challenge.sender_id) === String(user?.id);
              const isIncoming = !isSender && challenge.status === 'pending';
              const opponent = isSender ? challenge.receiver : challenge.sender;
              const myScore = isSender ? challenge.sender_score : challenge.receiver_score;
              const hasFinishedPart = myScore !== null && myScore !== undefined;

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
                  
                  <div className="flex items-center gap-2">
                    {challenge.status === 'active' || (challenge.status === 'pending' && !isIncoming) ? (
                      <div className="flex-1 space-y-2">
                        <div className="py-2 text-center bg-white/5 border border-white/10 rounded-xl text-[10px] font-bold text-gold uppercase tracking-wider">
                          {hasFinishedPart ? 'Waiting for opponent' : 'In Progress'}
                        </div>
                        {!hasFinishedPart && (
                          <button onClick={() => onStartDuel(String(challenge.id))} className="w-full py-2 bg-gold text-navy-900 text-[10px] font-bold rounded-lg hover:scale-105 active:scale-95 transition-all">RESUME DUEL</button>
                        )}
                      </div>
                    ) : (
                      <button onClick={() => onStartDuel(String(challenge.id))} className="flex-1 py-3 rounded-xl bg-gold text-navy-900 text-xs font-black uppercase tracking-widest hover:scale-[1.02] active:scale-95 transition-all">ACCEPT DUEL</button>
                    )}
                    {challenge.status === 'pending' && (
                       <button 
                         onClick={() => isIncoming ? onRespondToRequest(String(challenge.id), 'rejected' as any) : onCancelChallenge(String(challenge.id))} 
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

      {/* New Requests */}
      {pendingRequests.length > 0 && (
        <motion.section 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="glass rounded-[2rem] p-6 border-b-4 border-emerald-500/20"
        >
          <h2 className="text-lg font-bold text-main-text mb-4 flex items-center gap-2">
            <UserPlus size={18} className="text-emerald-400" />
            New Requests
          </h2>
          <div className="space-y-3">
            {pendingRequests.map(req => (
              <div key={req.id} className="p-3 bg-white/5 rounded-xl border border-white/5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <UserAvatar user={req.sender || { username: req.sender_username }} size="sm" />
                  <span className="text-main-text text-sm font-medium truncate">{req.sender?.display_name || req.sender_username}</span>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button onClick={() => onRespondToRequest(String(req.id), 'accepted')} disabled={actionLoading[req.id]} className="p-2 text-emerald-400 hover:bg-emerald-400/20 rounded-lg transition-all"><Check size={16} /></button>
                  <button onClick={() => onRespondToRequest(String(req.id), 'rejected')} disabled={actionLoading[req.id]} className="p-2 text-muted-text hover:text-red-400 hover:bg-red-400/20 rounded-lg transition-all"><X size={16} /></button>
                </div>
              </div>
            ))}
          </div>
        </motion.section>
      )}

      {/* Duel History */}
      {completedChallenges.length > 0 && (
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
            {completedChallenges.slice(0, 5).map(challenge => {
              const isSender = String(challenge.sender_id) === String(user?.id);
              const opponent = isSender ? challenge.receiver : challenge.sender;
              const myScore = isSender ? challenge.sender_score : challenge.receiver_score;
              const oppScore = isSender ? challenge.receiver_score : challenge.sender_score;
              const winStatus = (myScore || 0) > (oppScore || 0) ? 'won' : (myScore === oppScore ? 'draw' : 'lost');
              
              return (
                <div key={challenge.id} className="p-4 bg-white/5 rounded-2xl border border-white/5 hover:border-white/20 transition-all group overflow-hidden relative">
                  <div className="relative z-10">
                    <div className="flex justify-between items-center mb-3">
                      <span className="text-[10px] text-gold font-black uppercase tracking-widest bg-gold/10 px-2 py-0.5 rounded">
                        {challenge.type?.replace('_', ' ') || 'Quiz'}
                      </span>
                      <span className={cn(
                        "text-[10px] font-black uppercase px-2 py-0.5 rounded shadow-sm",
                        winStatus === 'won' ? 'bg-emerald-500 text-navy-900' : winStatus === 'lost' ? 'bg-red-500 text-white' : 'bg-gold text-navy-900'
                      )}>
                        {winStatus}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <p className="text-2xl font-display font-black text-main-text leading-none">{myScore}</p>
                      </div>
                      <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center border border-white/10">
                         <p className="text-[10px] font-black text-muted-text">VS</p>
                      </div>
                      <div className="flex-1 min-w-0 text-right">
                        <p className="text-2xl font-display font-black text-muted-text leading-none">{oppScore}</p>
                      </div>
                    </div>
                    <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between">
                      <span className="text-[10px] text-muted-text uppercase font-black opacity-30">
                        {new Date(challenge.completed_at || '').toLocaleDateString()}
                      </span>
                      <button 
                        onClick={() => onViewDuelResult(challenge)}
                        className="px-3 py-1.5 rounded-lg bg-gold/10 text-gold text-[10px] font-black uppercase tracking-widest hover:bg-gold/20 transition-all flex items-center gap-1.5 border border-gold/20"
                      >
                        <ImageIcon size={12} />
                        Transcript
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.section>
      )}
    </div>
  );
};

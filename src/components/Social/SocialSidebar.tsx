import React from 'react';
import { motion } from 'motion/react';
import { Star, Check, Loader2, Coins, Clock, FileText, Swords, X, UserPlus, Sparkles, Trophy, Image as ImageIcon, ChevronRight } from 'lucide-react';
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
  onRespondToRequest: (id: string | number, status: 'accepted' | 'rejected') => void;
  onCancelRequest: (id: string | number) => void;
  onStartDuel: (id: string | number) => void;
  onCancelChallenge: (id: string | number) => void;
  onViewDuelResult: (challenge: Challenge) => void;
  onRefresh: () => void;
  
  weeklyRecap: any;
  onShowRecap: () => void;
  onInviteFriends: () => void;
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
  onRefresh,
  weeklyRecap,
  onShowRecap,
  onInviteFriends
}) => {
  const pendingRequests = requests.filter(r => r.status === 'pending');
  const activeAndPendingChallenges = challenges.filter(c => c.status === 'pending' || c.status === 'active');
  const completedChallenges = challenges.filter(c => c.status === 'completed')
    .sort((a, b) => new Date(b.completed_at || 0).getTime() - new Date(a.completed_at || 0).getTime());

  return (
    <div className="lg:w-[400px] w-full space-y-6 shrink-0 lg:sticky lg:top-8 pb-20 lg:pb-0">
      {/* Active Duels Card */}
      {activeAndPendingChallenges.length > 0 && (
        <motion.section 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass rounded-[2rem] p-6 border-b-4 border-gold shadow-xl"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-main-text uppercase tracking-[0.2em] flex items-center gap-2">
              <Swords size={16} className="text-gold" />
              Active Duels
            </h3>
            <span className="px-2 py-0.5 bg-gold/20 text-gold rounded-full text-[9px] font-black uppercase">
              {activeAndPendingChallenges.length}
            </span>
          </div>

          <div className="space-y-3">
            {activeAndPendingChallenges.map(challenge => {
              const isSender = String(challenge.sender_id) === String(user.id);
              const isIncoming = !isSender && challenge.status === 'pending';
              const opponent = isSender ? challenge.receiver : challenge.sender;
              const myScore = isSender ? challenge.sender_score : challenge.receiver_score;
              const hasFinishedPart = myScore !== null && myScore !== undefined;

              return (
                <div 
                  key={challenge.id}
                  className="p-4 bg-white/5 rounded-2xl border border-white/5 flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <UserAvatar user={opponent || {}} size="sm" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-main-text truncate">
                          {opponent?.display_name || opponent?.username || 'Opponent'}
                        </p>
                        <p className="text-[8px] text-muted-text uppercase tracking-widest font-black">
                          {challenge.type?.replace('_', ' ') || 'Quiz'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    {challenge.status === 'active' || (challenge.status === 'pending' && !isIncoming) ? (
                      <div className="flex-1">
                        {hasFinishedPart ? (
                          <div className="w-full py-2 bg-white/5 border border-white/10 rounded-xl text-[9px] font-black text-center text-gold uppercase tracking-wider">
                            Waiting...
                          </div>
                        ) : (
                          <button 
                            onClick={() => onStartDuel(String(challenge.id))}
                            className="w-full py-2 bg-gold text-navy-900 text-[10px] font-black rounded-xl hover:scale-[1.02] active:scale-95 transition-all uppercase tracking-widest"
                          >
                            Resume
                          </button>
                        )}
                      </div>
                    ) : (
                      <button 
                        onClick={() => onStartDuel(String(challenge.id))}
                        className="flex-1 py-2 rounded-xl bg-gold text-navy-900 text-[10px] font-black uppercase tracking-widest hover:scale-[1.02] active:scale-95 transition-all shadow-lg shadow-gold/20"
                      >
                        Accept
                      </button>
                    )}
                    
                    <button 
                      onClick={() => isIncoming ? onRespondToRequest(challenge.id, 'rejected') : onCancelChallenge(challenge.id)}
                      className="p-2 rounded-xl bg-white/5 text-muted-text hover:text-red-400 hover:bg-red-400/10 transition-all border border-white/10"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.section>
      )}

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

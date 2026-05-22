import React from 'react';
import { motion } from 'motion/react';
import { Trophy, Image as ImageIcon } from 'lucide-react';
import { User, Challenge, FriendRequest } from '../../types';
import { SocialChallenge } from '../../constants/socialChallenges';
import { cn } from '../../lib/utils';
import UserAvatar from './UserAvatar';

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
  challenges,
  onViewDuelResult,
}) => {
  const completedChallenges = challenges.filter(c => c.status === 'completed')
    .sort((a, b) => new Date(b.completed_at || 0).getTime() - new Date(a.completed_at || 0).getTime());

  return (
    <div className="lg:w-[400px] w-full space-y-6 shrink-0 lg:sticky lg:top-8 pb-20 lg:pb-0">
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

                    {/* Opponent profile chip */}
                    <div className="flex items-center gap-2.5 mb-3 bg-white/5 p-2 rounded-xl border border-white/5">
                      <UserAvatar user={opponent || {}} size="sm" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-main-text truncate">
                          {opponent?.display_name || opponent?.username || 'Legend'}
                        </p>
                        <p className="text-[8px] font-bold text-muted-text uppercase tracking-widest opacity-60">
                          {isSender ? 'Challenged by You' : 'Challenged You'}
                        </p>
                      </div>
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

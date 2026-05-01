import React from 'react';
import { motion } from 'motion/react';
import { Trophy, Users, Target, ArrowRight, Share2, Swords, UserPlus, Gift, Check, X, Shield } from 'lucide-react';
import { User, UserStats, FriendRequest, Challenge } from '../../types';
import UserAvatar from './UserAvatar';
import { FriendItem } from './FriendItem';
import { WeeklyRecapCard } from './WeeklyRecapCard';
import { getCrewRank } from '../../utils/crewProgression';
import { toast } from 'sonner';
import { cn } from '../../lib/utils';
import { createPortal } from 'react-dom';

interface SocialOverviewProps {
  user: User;
  userStats: UserStats | null;
  friends: User[];
  requests: FriendRequest[];
  challenges: Challenge[];
  myCrew: any;
  weeklyRecap: any;
  currency: string;
  referralCode: string;
  onViewRecap: () => void;
  onInvite: () => void;
  onChallenge: (id: string | number, name: string) => void;
  onRespondToRequest: (id: string | number, status: 'accepted' | 'rejected') => void;
  onStartDuel: (id: string | number) => void;
  onCancelChallenge: (id: string | number) => void;
  onSwitchView: (view: 'overview' | 'crews' | 'crew_hub') => void;
}

export const SocialOverview = React.memo(({
  user,
  userStats,
  friends,
  requests,
  challenges,
  myCrew,
  weeklyRecap,
  currency,
  referralCode,
  onViewRecap,
  onInvite,
  onChallenge,
  onRespondToRequest,
  onStartDuel,
  onCancelChallenge,
  onSwitchView
}: SocialOverviewProps) => {
  const pendingChallenges = challenges.filter(c => (c.status === 'pending' || c.status === 'active') && String(c.receiver_id) === String(user.id));
  const sentChallenges = challenges.filter(c => (c.status === 'pending' || c.status === 'active') && String(c.sender_id) === String(user.id));
  const completedChallenges = challenges.filter(c => c.status === 'completed').slice(0, 5);

  return (
    <div className="space-y-8 pb-32">
      {/* Weekly Recap Hero */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-navy-900 via-navy-800 to-navy-950 border border-gold/20 p-8 shadow-2xl"
      >
        <div className="absolute top-0 right-0 w-64 h-64 bg-gold/10 rounded-full blur-3xl -mr-32 -mt-32" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-400/10 rounded-full blur-3xl -ml-32 -mb-32" />
        
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="text-center md:text-left">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gold/10 border border-gold/20 text-gold text-xs font-bold uppercase tracking-widest mb-4">
              <Trophy size={14} />
              Weekly Achievement
            </div>
            <h2 className="text-4xl md:text-5xl font-display font-bold text-main-text mb-4">
              You saved <span className="text-gold">{currency}{weeklyRecap.savings.toLocaleString()}</span> this week!
            </h2>
            <p className="text-muted-text text-lg max-w-md mb-8">
              Your financial discipline is putting you in the top 5% of users. Keep the momentum going!
            </p>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4">
              <button 
                onClick={onViewRecap}
                className="px-8 py-4 bg-gold text-navy-900 font-bold rounded-2xl hover:scale-105 transition-all shadow-lg shadow-gold/20 flex items-center gap-2"
              >
                View Full Recap
                <ArrowRight size={18} />
              </button>
              <button 
                onClick={() => {
                  if (navigator.share) {
                    navigator.share({
                      title: 'Fundvora Weekly Recap',
                      text: `I saved ${currency}${weeklyRecap.savings} this week on Fundvora! Join me and start your financial journey.`,
                      url: window.location.origin
                    });
                  }
                }}
                className="px-8 py-4 bg-white/5 text-main-text font-bold rounded-2xl hover:bg-white/10 transition-all border border-white/10 flex items-center gap-2"
              >
                <Share2 size={18} />
                Share
              </button>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4 w-full md:w-auto">
            <div className="p-6 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-md text-center">
              <span className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-2">Duels Won</span>
              <span className="text-3xl font-display font-bold text-gold">{weeklyRecap.duelsWon}</span>
            </div>
            <div className="p-6 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-md text-center">
              <span className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-2">Global Rank</span>
              <span className="text-3xl font-display font-bold text-blue-400">#{weeklyRecap.rank}</span>
            </div>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Social Hub */}
        <div className="lg:col-span-2 space-y-8">
          {/* Active Duels */}
          {(pendingChallenges.length > 0 || sentChallenges.length > 0) && (
            <section>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-display font-bold text-main-text flex items-center gap-2">
                  <Swords className="text-red-400" size={20} />
                  Active Duels
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pendingChallenges.map(challenge => (
                  <motion.div
                    key={challenge.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="p-4 bg-red-400/5 border border-red-400/20 rounded-2xl flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <UserAvatar 
                        user={challenge.sender || { 
                          username: 'user',
                          current_avatar: '🦁',
                          current_frame: 'Bronze Ring'
                        }} 
                        size="sm" 
                      />
                      <div>
                        <p className="text-sm font-bold text-main-text">{challenge.sender?.display_name || challenge.sender?.username || 'Unknown'}</p>
                        <p className="text-[10px] text-muted-text uppercase tracking-wider">{challenge.type.replace('_', ' ')}</p>
                      </div>
                    </div>
                    {challenge.status === 'pending' ? (
                      <button
                        onClick={() => onStartDuel(challenge.id)}
                        className="px-4 py-2 bg-red-400 text-white text-xs font-bold rounded-lg hover:bg-red-500 transition-all"
                      >
                        Accept
                      </button>
                    ) : (
                      <button
                        onClick={() => onStartDuel(challenge.id)}
                        className="px-4 py-2 bg-emerald-500 text-white text-xs font-bold rounded-lg hover:bg-emerald-600 transition-all"
                      >
                        Resume
                      </button>
                    )}
                  </motion.div>
                ))}
                {sentChallenges.map(challenge => (
                  <motion.div
                    key={challenge.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="p-4 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-between opacity-75"
                  >
                    <div className="flex items-center gap-3">
                      <UserAvatar 
                        user={challenge.receiver || { 
                          username: 'user',
                          current_avatar: '🦁',
                          current_frame: 'Bronze Ring'
                        }} 
                        size="sm" 
                      />
                      <div>
                        <p className="text-sm font-bold text-main-text">{challenge.receiver?.display_name || challenge.receiver?.username || 'Unknown'}</p>
                        <p className="text-[10px] text-muted-text">
                          {challenge.status === 'active' ? 'Duel in progress...' : 'Waiting for response...'}
                        </p>
                      </div>
                    </div>
                    {challenge.status === 'pending' && (
                      <button
                        onClick={() => onCancelChallenge(challenge.id)}
                        className="text-[10px] font-bold text-red-400 hover:underline"
                      >
                        Cancel
                      </button>
                    )}
                  </motion.div>
                ))}
              </div>
            </section>
          )}

          {/* Recently Completed Duels */}
          {completedChallenges.length > 0 && (
            <section>
              <h3 className="text-xl font-display font-bold text-main-text mb-4 flex items-center gap-2">
                <Trophy className="text-gold" size={20} />
                Recent History
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {completedChallenges.map(challenge => {
                  const isWinner = String(challenge.winner_id) === String(user.id);
                  const opponent = String(challenge.sender_id) === String(user.id) ? challenge.receiver : challenge.sender;
                  return (
                    <div key={challenge.id} className="p-4 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <UserAvatar user={opponent || {}} size="sm" />
                        <div>
                          <p className="text-sm font-bold text-main-text">{opponent?.display_name || opponent?.username || 'Friend'}</p>
                          <p className={`text-[10px] font-bold uppercase ${isWinner ? 'text-emerald-400' : 'text-red-400'}`}>
                            {isWinner ? 'Victory' : 'Defeat'}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-bold text-main-text">{challenge.sender_score} - {challenge.receiver_score}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Friend Requests */}
          {requests.length > 0 && (
            <section>
              <h3 className="text-xl font-display font-bold text-main-text mb-4 flex items-center gap-2">
                <UserPlus className="text-blue-400" size={20} />
                Incoming Requests
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {requests.map(request => (
                  <div key={request.id} className="p-4 bg-blue-400/5 border border-blue-400/20 rounded-2xl flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <UserAvatar 
                        user={request.sender || { 
                          username: 'user',
                          current_avatar: '🦁',
                          current_frame: 'Bronze Ring'
                        }} 
                        size="sm" 
                      />
                      <p className="text-sm font-bold text-main-text">{request.sender?.display_name || request.sender?.username || 'Unknown'}</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => onRespondToRequest(request.id, 'accepted')}
                        className="p-2 bg-blue-400 text-white rounded-lg hover:bg-blue-500 transition-all"
                      >
                        <Check size={16} />
                      </button>
                      <button
                        onClick={() => onRespondToRequest(request.id, 'rejected')}
                        className="p-2 bg-white/5 text-muted-text rounded-lg hover:bg-white/10 transition-all"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Friends List */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-display font-bold text-main-text flex items-center gap-2">
                <Users className="text-emerald-400" size={20} />
                Friends ({friends.length})
              </h3>
              <button 
                onClick={onInvite}
                className="text-xs font-bold text-gold hover:underline"
              >
                Add Friends
              </button>
            </div>
            {friends.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {friends.map(friend => (
                  <FriendItem 
                    key={friend.id} 
                    friend={friend} 
                    onChallenge={onChallenge} 
                  />
                ))}
              </div>
            ) : (
              <div className="p-12 text-center bg-white/5 rounded-[2rem] border border-dashed border-white/10">
                <Users className="mx-auto text-muted-text mb-4 opacity-20" size={48} />
                <p className="text-muted-text mb-6">Finance is better with friends. Invite yours today!</p>
                <button 
                  onClick={onInvite}
                  className="px-6 py-3 bg-gold text-navy-900 font-bold rounded-xl hover:scale-105 transition-all"
                >
                  Find Friends
                </button>
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Crew */}
        <div className="space-y-8">
          {/* My Crew Card */}
          <section>
            <h3 className="text-xl font-display font-bold text-main-text mb-4 flex items-center gap-2">
              <Shield size={20} className="text-purple-400" />
              My Crew
            </h3>
            {myCrew ? (
              <div 
                onClick={() => onSwitchView('crew_hub')}
                className="p-6 rounded-[2rem] bg-gradient-to-br from-purple-500/10 to-blue-500/10 border border-purple-500/20 cursor-pointer hover:scale-[1.02] transition-all group relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-purple-400/5 blur-3xl -mr-16 -mt-16 pointer-events-none" />
                
                <div className="flex items-center gap-4 mb-4 relative z-10">
                  <div className="w-16 h-16 rounded-2xl bg-purple-500/20 flex items-center justify-center text-3xl border border-purple-500/30 overflow-hidden shrink-0">
                    {myCrew.badge_url ? (
                      myCrew.badge_url.startsWith('http') ? (
                        <img src={myCrew.badge_url} alt={myCrew.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        myCrew.badge_url
                      )
                    ) : (
                      '🛡️'
                    )}
                  </div>
                  <div>
                    <h4 className="text-xl font-bold text-main-text group-hover:text-purple-400 transition-colors uppercase tracking-tight leading-tight">{myCrew.name}</h4>
                    <p className="text-[10px] font-bold text-muted-text uppercase tracking-widest mt-0.5">{myCrew.members?.length || 0} Members • {myCrew.xp?.toLocaleString()} XP</p>
                  </div>
                </div>

                <div className="space-y-3 relative z-10">
                  {(() => {
                    const rank = getCrewRank(myCrew.xp || 0);
                    const progress = Math.min(100, Math.max(0, ((myCrew.xp || 0) - rank.min) / (rank.next - (rank.min || 0)) * 100));
                    return (
                      <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                        <div className="flex items-center justify-between mb-2">
                           <span className={cn("text-[9px] font-black uppercase tracking-[0.2em]", rank.text)}>{rank.name} Tier</span>
                           <span className="text-[9px] font-bold text-muted-text">{rank.next.toLocaleString()} XP Goal</span>
                        </div>
                        <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                           <motion.div 
                             initial={{ width: 0 }}
                             animate={{ width: `${progress}%` }}
                             className={cn("h-full shadow-[0_0_10px_rgba(168,85,247,0.3)]", rank.bg?.replace('/10', ''))} 
                           />
                        </div>
                      </div>
                    );
                  })()}
                  <div className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/10">
                    <span className="text-[10px] font-bold text-muted-text uppercase tracking-widest">Global Rank</span>
                    <span className="text-sm font-bold text-gold">#12</span>
                  </div>
                </div>
              </div>
            ) : (
              <div 
                onClick={() => onSwitchView('crew_hub')}
                className="p-8 text-center bg-white/5 rounded-[2rem] border border-dashed border-white/10 cursor-pointer hover:bg-white/10 transition-all"
              >
                <Shield className="mx-auto text-muted-text mb-4 opacity-20" size={40} />
                <p className="text-sm text-muted-text mb-4">No crew yet. Join one or start your own!</p>
                <span className="text-xs font-bold text-purple-400 uppercase tracking-widest">Explore Crews</span>
              </div>
            )}
          </section>

        </div>
      </div>
    </div>
  );
});


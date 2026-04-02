import React from 'react';
import { motion } from 'framer-motion';
import { Trophy, Users, Target, ArrowRight, Share2, Swords, UserPlus, Gift, Check, X, Shield } from 'lucide-react';
import { User, UserStats, FriendRequest, Challenge, SavingsVault } from '../../types';
import { UserAvatar } from './UserAvatar';
import { FriendItem } from './FriendItem';
import { WeeklyRecapCard } from './WeeklyRecapCard';
import { toast } from 'sonner';

interface SocialOverviewProps {
  user: User;
  userStats: UserStats | null;
  friends: User[];
  requests: FriendRequest[];
  challenges: Challenge[];
  myCrew: any;
  savingsVaults: SavingsVault[];
  weeklyRecap: any;
  currency: string;
  referralCode: string;
  onViewRecap: () => void;
  onInvite: () => void;
  onChallenge: (id: string | number, name: string) => void;
  onRespondToRequest: (id: string | number, status: 'accepted' | 'rejected') => void;
  onStartDuel: (id: string | number) => void;
  onCancelChallenge: (id: string | number) => void;
  onSwitchView: (view: 'overview' | 'crews' | 'pools' | 'crew_hub') => void;
}

export const SocialOverview = React.memo(({
  user,
  userStats,
  friends,
  requests,
  challenges,
  myCrew,
  savingsVaults,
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
  const pendingChallenges = challenges.filter(c => c.status === 'pending' && c.receiver_id === user.id);
  const sentChallenges = challenges.filter(c => c.status === 'pending' && c.sender_id === user.id);
  const activeVaults = savingsVaults.filter(v => v.current_amount < v.target_amount);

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
                      <UserAvatar user={challenge.sender || {}} size="sm" />
                      <div>
                        <p className="text-sm font-bold text-main-text">{challenge.sender?.username}</p>
                        <p className="text-[10px] text-muted-text uppercase tracking-wider">{challenge.type.replace('_', ' ')}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => onStartDuel(challenge.id)}
                      className="px-4 py-2 bg-red-400 text-white text-xs font-bold rounded-lg hover:bg-red-500 transition-all"
                    >
                      Accept
                    </button>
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
                      <UserAvatar user={challenge.receiver || {}} size="sm" />
                      <div>
                        <p className="text-sm font-bold text-main-text">{challenge.receiver?.username}</p>
                        <p className="text-[10px] text-muted-text">Waiting for response...</p>
                      </div>
                    </div>
                    <button
                      onClick={() => onCancelChallenge(challenge.id)}
                      className="text-[10px] font-bold text-red-400 hover:underline"
                    >
                      Cancel
                    </button>
                  </motion.div>
                ))}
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
                      <UserAvatar user={request.sender || {}} size="sm" />
                      <p className="text-sm font-bold text-main-text">{request.sender?.username}</p>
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

        {/* Right Column: Crew & Vaults */}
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
                className="p-6 rounded-[2rem] bg-gradient-to-br from-purple-500/10 to-blue-500/10 border border-purple-500/20 cursor-pointer hover:scale-[1.02] transition-all group"
              >
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-16 h-16 rounded-2xl bg-purple-500/20 flex items-center justify-center text-3xl border border-purple-500/30">
                    {myCrew.badge_url || '🛡️'}
                  </div>
                  <div>
                    <h4 className="text-xl font-bold text-main-text group-hover:text-purple-400 transition-colors">{myCrew.name}</h4>
                    <p className="text-xs text-muted-text">{myCrew.members?.length || 0} Members • {myCrew.xp?.toLocaleString()} XP</p>
                  </div>
                </div>
                <div className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/10">
                  <span className="text-[10px] font-bold text-muted-text uppercase tracking-widest">Crew Rank</span>
                  <span className="text-sm font-bold text-gold">#12 Global</span>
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

          {/* Active Vaults Quick View */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-display font-bold text-main-text flex items-center gap-2">
                <Target size={20} className="text-gold" />
                Active Vaults
              </h3>
              <button 
                onClick={() => onSwitchView('pools')}
                className="text-xs font-bold text-gold hover:underline"
              >
                View All
              </button>
            </div>
            <div className="space-y-4">
              {activeVaults.length > 0 ? (
                activeVaults.slice(0, 3).map(vault => {
                  const progress = (vault.current_amount / vault.target_amount) * 100;
                  return (
                    <div key={vault.id} className="p-4 bg-white/5 rounded-2xl border border-white/10">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-bold text-main-text">{vault.name}</span>
                        <span className="text-xs font-bold text-gold">{Math.round(progress)}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${progress}%` }}
                          className="h-full bg-gold"
                        />
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="p-6 text-center bg-white/5 rounded-2xl border border-dashed border-white/10">
                  <p className="text-xs text-muted-text">No active vaults</p>
                </div>
              )}
            </div>
          </section>

          {/* Referral Card */}
          <section className="p-6 rounded-[2rem] bg-gradient-to-br from-emerald-500/20 to-emerald-600/20 border border-emerald-500/30">
            <Gift className="text-emerald-400 mb-4" size={32} />
            <h4 className="text-lg font-bold text-main-text mb-2">Invite & Earn</h4>
            <p className="text-xs text-muted-text mb-6">Get 500 XP and an exclusive badge for every friend who joins!</p>
            <div className="flex items-center gap-2 p-3 bg-navy-950/50 rounded-xl border border-white/10 mb-4">
              <code className="flex-1 text-sm font-mono text-emerald-400">{referralCode}</code>
              <button 
                onClick={() => {
                  navigator.clipboard.writeText(referralCode);
                  toast.success('Code copied!');
                }}
                className="text-[10px] font-bold text-white uppercase tracking-widest bg-emerald-500 px-3 py-1 rounded-lg"
              >
                Copy
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
});


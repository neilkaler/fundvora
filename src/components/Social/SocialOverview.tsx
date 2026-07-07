import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Users, Target, ArrowRight, Share2, Swords, UserPlus, Gift, Check, X, Shield, History, TrendingUp, Flame, Zap, Layout, Sparkles, Loader2, Search, Star, Coins, Calendar, Eye, ChevronDown } from 'lucide-react';
import { User, UserStats, FriendRequest, Challenge } from '../../types';
import { SocialChallenge } from '../../constants/socialChallenges';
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
  sentRequests?: FriendRequest[];
  challenges: Challenge[];
  myCrew: any;
  weeklyRecap: any;
  suggestedUsers?: User[];
  currency: string;
  referralCode: string;
  hasViewedRecap: boolean;
  onViewRecap: () => void;
  onInvite: () => void;
  onChallenge: (id: string | number, name: string) => void;
  onAddFriend: (id: string | number) => void;
  onRespondToRequest: (id: string | number, status: 'accepted' | 'rejected') => void;
  onStartDuel: (id: string | number) => void;
  onCancelChallenge: (id: string | number) => void;
  onSwitchView: (view: 'overview' | 'crew_hub' | 'leaderboard') => void;
  onViewDuelResult?: (challenge: Challenge) => void;
  actionLoading: Record<string, boolean>;
  
  // Weekly Challenge Props
  currentWeeklyChallenge: SocialChallenge | null;
  isWeeklyChallengeCompleted: boolean;
  isClaimingXP: boolean;
  onClaimXP: () => void;
  checkChallengeCondition: () => boolean;

  // New Search Props
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  onSearch: () => void;
  searching: boolean;
  searchResults: User[];
  onSelectUserProfile: (user: User) => void;
}

export const SocialOverview = React.memo(({
  user,
  userStats,
  friends,
  requests,
  sentRequests = [],
  challenges,
  myCrew,
  weeklyRecap,
  suggestedUsers = [],
  currency,
  referralCode,
  hasViewedRecap,
  onViewRecap,
  onInvite,
  onChallenge,
  onAddFriend,
  onRespondToRequest,
  onStartDuel,
  onCancelChallenge,
  onSwitchView,
  onViewDuelResult,
  actionLoading,
  currentWeeklyChallenge,
  isWeeklyChallengeCompleted,
  isClaimingXP,
  onClaimXP,
  checkChallengeCondition,
  searchQuery,
  onSearchQueryChange,
  onSearch,
  searching,
  searchResults,
  onSelectUserProfile
}: SocialOverviewProps) => {
  const [showSuggestedDropdown, setShowSuggestedDropdown] = React.useState(false);
  const activeAndPendingChallenges = challenges.filter(c => c.status === 'pending' || c.status === 'active');
  const completedChallenges = challenges
    .filter(c => c.status === 'completed')
    .sort((a, b) => new Date(b.completed_at || b.created_at || 0).getTime() - new Date(a.completed_at || a.created_at || 0).getTime())
    .slice(0, 8);
  const pendingRequests = requests.filter(r => r.status === 'pending');

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-32">
      {/* Header with Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-3xl font-display font-bold text-main-text leading-none mb-2">Overview</h2>
          <p className="text-muted-text text-sm font-medium opacity-70">Welcome back, {user.display_name || user.username}!</p>
        </div>
        <div className="flex items-center gap-3">
          {weeklyRecap && (
            <button 
              onClick={onViewRecap}
              className="px-6 py-3 bg-gold text-navy-900 rounded-xl font-bold text-xs hover:scale-105 active:scale-95 transition-all shadow-lg shadow-gold/20 flex items-center gap-2"
            >
              <Trophy size={16} />
              <span className="uppercase tracking-widest">Weekly Recap</span>
            </button>
          )}
          <button 
            onClick={onInvite}
            className="px-6 py-3 bg-emerald-500 text-white rounded-xl font-bold text-xs hover:scale-105 active:scale-95 transition-all shadow-lg shadow-emerald-500/20 flex items-center gap-2"
          >
            <UserPlus size={16} />
            <span className="uppercase tracking-widest">Invite Friends</span>
          </button>
        </div>
      </div>

      {/* My Crew Section */}
      <section>
        {myCrew ? (
          <motion.div 
             whileHover={{ scale: 1.01 }}
             onClick={() => onSwitchView('crew_hub')}
             className="group relative cursor-pointer"
          >
             <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-purple-600/20 rounded-[2.5rem] blur-2xl opacity-0 group-hover:opacity-100 transition-opacity" />
             <div className="glass rounded-[2.5rem] p-8 border border-white/10 relative overflow-hidden flex flex-col md:flex-row items-center gap-8 shadow-2xl">
                {/* Crew Badge with Pulse */}
                <div className="relative">
                  <div className="absolute inset-0 bg-blue-500/20 blur-2xl rounded-full scale-150 group-hover:bg-blue-500/30 transition-all animate-pulse" />
                  <div className="w-24 h-24 rounded-3xl bg-navy-900 border-2 border-white/10 flex items-center justify-center text-5xl relative z-10 shadow-2xl overflow-hidden group-hover:rotate-3 transition-transform">
                      {(myCrew.badge_url || myCrew.badge) ? (
                        (String(myCrew.badge_url || myCrew.badge).startsWith('http') || String(myCrew.badge_url || myCrew.badge).startsWith('/')) ? (
                          <img 
                           src={myCrew.badge_url || myCrew.badge} 
                           alt={myCrew.name} 
                           className="w-full h-full object-cover"
                           referrerPolicy="no-referrer"
                          />
                        ) : (
                          <span className="select-none text-4xl">{myCrew.badge_url || myCrew.badge}</span>
                        )
                     ) : (
                       <span className="select-none text-4xl">🛡️</span>
                     )}
                  </div>
                </div>

                <div className="flex-1 text-center md:text-left">
                  <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mb-2">
                    <h2 className="text-3xl font-display font-bold text-main-text leading-none">{myCrew.name}</h2>
                    <span className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded-xl text-[10px] font-black uppercase tracking-widest border border-blue-500/20">
                      {myCrew.tag}
                    </span>
                  </div>
                  <p className="text-muted-text text-sm mb-6 opacity-80 italic font-medium">"{myCrew.motto || 'No motto set.'}"</p>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="p-3 bg-white/5 rounded-2xl border border-white/10">
                      <p className="text-[9px] font-bold text-muted-text uppercase tracking-widest mb-1">Members</p>
                      <p className="text-lg font-display font-bold text-main-text">{myCrew.members_count || myCrew.members?.length || 1}/20</p>
                    </div>
                    <div className="p-3 bg-white/5 rounded-2xl border border-white/10">
                      <p className="text-[9px] font-bold text-muted-text uppercase tracking-widest mb-1">Weekly XP</p>
                      <p className="text-lg font-display font-bold text-emerald-400">{(myCrew as any).weekly_xp || 0}</p>
                    </div>
                    <div className="p-3 bg-white/5 rounded-2xl border border-white/10">
                      <p className="text-[9px] font-bold text-muted-text uppercase tracking-widest mb-1">Pres.</p>
                      <p className="text-xs font-bold text-main-text truncate">{myCrew.founder?.username || '-'}</p>
                    </div>
                    <div className="p-3 bg-gold/10 rounded-2xl border border-gold/20 flex flex-col items-center justify-center group-hover:bg-gold/20 transition-all">
                      <span className="text-[9px] font-black text-gold uppercase tracking-widest leading-none mb-1">Hub</span>
                      <ArrowRight size={14} className="text-gold group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </div>
             </div>
          </motion.div>
        ) : (
          <motion.div 
            whileHover={{ scale: 1.01 }}
            onClick={() => onSwitchView('crew_hub')}
            className="glass rounded-[2.5rem] p-12 border border-white/10 relative overflow-hidden flex flex-col items-center text-center shadow-2xl cursor-pointer group"
          >
            <div className="absolute inset-0 bg-blue-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="w-20 h-20 bg-white/5 rounded-[2rem] flex items-center justify-center text-muted-text mb-6 border border-white/10 rotate-12 group-hover:rotate-0 transition-transform">
              <Shield size={40} className="opacity-20" />
            </div>
            <h2 className="text-2xl font-display font-bold text-main-text mb-4">No Crew Yet?</h2>
            <p className="text-sm text-muted-text max-w-xs mx-auto mb-8 font-medium">Join forces with other saves to climb the ranks together!</p>
            <div className="flex items-center gap-1.5 text-xs font-black text-gold uppercase tracking-[0.2em] group-hover:underline">
              <span>Browse & Create Crews</span>
              <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </div>
          </motion.div>
        )}
      </section>

      {/* Find Friends & Discovery - Repositioned below crew preview */}
      <section className="glass rounded-[2rem] p-8 border border-white/10 shadow-xl overflow-hidden relative group">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8 relative z-10">
          <h3 className="text-2xl font-display font-bold text-main-text flex items-center gap-3">
            <Search size={24} className="text-blue-400" />
            Find Friends
          </h3>
          <div className="relative w-full md:max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-text" size={16} />
            <input 
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && onSearch()}
              placeholder="Find players..."
              className="w-full bg-white/10 border border-white/10 rounded-2xl py-3 pl-12 pr-4 text-sm text-main-text focus:ring-2 focus:ring-gold/30 focus:border-gold/30 transition-all outline-none"
            />
            {searching && (
              <div className="absolute right-4 top-1/2 -translate-y-1/2">
                <Loader2 size={16} className="animate-spin text-gold" />
              </div>
            )}
          </div>
        </div>
        
        <div className="space-y-8 relative z-10">
          <AnimatePresence>
            {searchQuery && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                <div className="flex items-center gap-2 mb-2">
                   <div className="flex-1 h-px bg-white/5" />
                   <p className="text-[10px] font-black text-muted-text uppercase tracking-widest opacity-60">Results</p>
                   <div className="flex-1 h-px bg-white/5" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {searchResults.length > 0 ? searchResults.slice(0, 12).map(sUser => (
                    <div 
                      key={sUser.id} 
                      className="flex items-center justify-between p-4 bg-white/10 rounded-2xl border border-white/20 transition-all hover:bg-white/15 gap-4 cursor-pointer group/search"
                      onClick={() => onSelectUserProfile(sUser)}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <UserAvatar user={sUser} size="sm" />
                        <div>
                          <p className="font-bold text-main-text truncate group-hover/search:text-gold transition-colors">{sUser.display_name || sUser.username}</p>
                          {(sUser as any).crew && (
                            <p className="text-[9px] text-blue-400 font-black uppercase tracking-widest leading-none">{(sUser as any).crew.tag}</p>
                          )}
                        </div>
                      </div>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          onAddFriend(sUser.id);
                        }}
                        disabled={actionLoading[sUser.id]}
                        className="flex-shrink-0 p-3 bg-gold text-navy-900 rounded-xl shadow-lg shadow-gold/20 hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
                      >
                        <UserPlus size={16} />
                      </button>
                    </div>
                  )) : (
                    <p className="col-span-full py-8 text-center text-muted-text italic">No users found.</p>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Suggested Users Section inside the same card */}
          {suggestedUsers.length > 0 && (
            <div className="border border-white/5 bg-white/5 rounded-2xl p-4 mt-6">
              <button
                onClick={() => setShowSuggestedDropdown(!showSuggestedDropdown)}
                className="flex items-center justify-between w-full text-left text-sm font-bold text-main-text hover:text-gold transition-colors focus:outline-none"
              >
                <div className="flex items-center gap-2">
                  <span>People You May Know ({suggestedUsers.filter(u => !friends.some(f => f.id === u.id)).length})</span>
                </div>
                <ChevronDown
                  size={16}
                  className={cn("text-muted-text transition-transform duration-300", showSuggestedDropdown && "rotate-180")}
                />
              </button>
              
              <AnimatePresence>
                {showSuggestedDropdown && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden mt-4"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 pt-2">
                      {suggestedUsers
                        .filter(sUser => !friends.some(f => f.id === sUser.id))
                        .slice(0, 8)
                        .map(sUser => {
                          const isSent = sentRequests.some(r => r.receiver_id === sUser.id && r.status === 'pending');
                          return (
                            <div 
                              key={sUser.id}
                              className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/10 hover:border-white/20 transition-all hover:bg-white/10 gap-3 cursor-pointer group/suggested"
                              onClick={() => onSelectUserProfile(sUser)}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <UserAvatar user={sUser} size="sm" />
                                <div className="min-w-0">
                                  <p className="font-bold text-xs text-main-text truncate group-hover/suggested:text-gold transition-colors">{sUser.display_name || sUser.username}</p>
                                  <p className="text-[10px] text-muted-text font-medium">@{sUser.username}</p>
                                </div>
                              </div>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onAddFriend(sUser.id);
                                }}
                                disabled={isSent || actionLoading[sUser.id]}
                                className={cn(
                                  "p-1.5 rounded-lg text-xs transition-all flex items-center justify-center",
                                  isSent 
                                    ? "bg-amber-500/10 text-amber-500 cursor-not-allowed"
                                    : "bg-gold text-navy-900 shadow-md shadow-gold/20 hover:scale-105 active:scale-95"
                                )}
                                title={isSent ? "Friend Request Sent" : "Add Friend"}
                              >
                                {isSent ? <Check size={12} /> : <UserPlus size={12} />}
                              </button>
                            </div>
                          );
                        })}
                      {suggestedUsers.filter(sUser => !friends.some(f => f.id === sUser.id)).length === 0 && (
                        <p className="col-span-full py-4 text-center text-muted-text italic text-xs">No suggested users at the moment.</p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Main Content Area */}
        <div className="lg:col-span-8 space-y-10">
          {/* Active Duels & Weekly Challenge Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Active Duels */}
            <section className="glass rounded-[2rem] p-8 border border-white/10 shadow-xl flex flex-col relative group overflow-hidden">
               <div className="absolute inset-0 bg-gradient-to-br from-gold/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
               <div className="flex items-center justify-between mb-6 relative z-10">
                 <h3 className="text-xl font-display font-bold text-main-text flex items-center gap-3">
                   <Swords size={20} className="text-gold" />
                   Active Duels
                 </h3>
                 <span className="px-3 py-1 bg-gold/10 text-gold rounded-xl text-[10px] font-black uppercase tracking-widest border border-gold/20">
                   {activeAndPendingChallenges.length}
                 </span>
               </div>

               <div className="space-y-4 relative z-10 flex-1">
                 {activeAndPendingChallenges.length > 0 ? (
                   activeAndPendingChallenges.map((challenge, idx) => {
                     const isSender = String(challenge.sender_id) === String(user.id);
                     const isIncoming = !isSender && challenge.status === 'pending';
                     const opponent = isSender ? challenge.receiver : challenge.sender;
                     const myScore = isSender ? challenge.sender_score : challenge.receiver_score;
                     const hasFinishedPart = myScore !== null && myScore !== undefined;

                     return (
                       <motion.div 
                         key={challenge.id}
                         initial={{ opacity: 0, x: -10 }}
                         animate={{ opacity: 1, x: 0 }}
                         transition={{ delay: idx * 0.1 }}
                         className="p-4 bg-white/5 rounded-2xl border border-white/5 flex flex-col gap-4 group/duel hover:border-gold/30 transition-all"
                       >
                         <div className="flex items-center justify-between">
                           <div className="flex items-center gap-3">
                             <UserAvatar user={opponent || {}} size="sm" />
                             <div className="min-w-0">
                               <p className="text-sm font-bold text-main-text truncate">
                                 {opponent?.display_name || opponent?.username || 'Opponent'}
                               </p>
                               <p className="text-[10px] text-muted-text uppercase tracking-widest font-black opacity-60">
                                 {challenge.type?.replace('_', ' ') || 'Quiz'}
                               </p>
                             </div>
                           </div>
                         </div>

                         <div className="flex gap-2">
                           {challenge.status === 'active' || (challenge.status === 'pending' && !isIncoming) ? (
                             <div className="flex-1">
                               {hasFinishedPart ? (
                                 <div className="w-full py-2.5 bg-white/5 border border-white/10 rounded-xl text-[10px] font-black text-center text-gold uppercase tracking-widest">
                                   Waiting...
                                 </div>
                               ) : (
                                 <button 
                                   onClick={() => onStartDuel(String(challenge.id))}
                                   className="w-full py-2.5 bg-gold text-navy-900 text-[10px] font-black rounded-xl hover:scale-[1.02] active:scale-95 transition-all uppercase tracking-widest shadow-lg shadow-gold/20"
                                 >
                                   Resume Duel
                                 </button>
                               )}
                             </div>
                           ) : (
                             <button 
                               onClick={() => onStartDuel(String(challenge.id))}
                               className="flex-1 py-2.5 rounded-xl bg-gold text-navy-900 text-[10px] font-black uppercase tracking-widest hover:scale-[1.02] active:scale-95 transition-all shadow-lg shadow-gold/20"
                             >
                               Accept Duel
                             </button>
                           )}
                           
                           <button 
                             onClick={() => onCancelChallenge(challenge.id)}
                             disabled={actionLoading[challenge.id]}
                             className="p-2.5 rounded-xl bg-white/5 text-muted-text hover:text-red-400 hover:bg-red-400/10 transition-all border border-white/10 disabled:opacity-50"
                           >
                             <X size={16} />
                           </button>
                         </div>
                       </motion.div>
                     );
                   })
                 ) : (
                   <div className="h-full flex flex-col items-center justify-center p-8 border border-dashed border-white/10 rounded-3xl bg-white/5 opacity-60">
                     <p className="text-xs font-bold text-muted-text italic">No active duels found.</p>
                   </div>
                 )}
               </div>
            </section>

            {/* Weekly Social Challenge */}
            <section className="glass-gold rounded-[2rem] p-8 relative overflow-hidden border-2 border-gold/30 shadow-2xl group flex flex-col">
              <div className="absolute -top-10 -right-10 w-48 h-48 bg-gold/10 rounded-full blur-3xl group-hover:bg-gold/20 transition-all" />
              <div className="flex items-center gap-4 mb-8">
                <div className="p-3 bg-gold/20 rounded-2xl text-gold shadow-inner">
                  <Star size={24} className="fill-gold" />
                </div>
                <div>
                  <h3 className="text-xs font-black text-gold uppercase tracking-[0.3em] mb-1">Weekly Challenge</h3>
                  <div className="h-0.5 w-12 bg-gold/30" />
                </div>
              </div>

              {currentWeeklyChallenge ? (
                <div className="space-y-6 relative z-10 flex-1 flex flex-col justify-between">
                  <div>
                    <h4 className="text-2xl font-display font-bold text-main-text mb-2">{currentWeeklyChallenge.title}</h4>
                    <p className="text-sm text-muted-text leading-relaxed font-medium opacity-80">{currentWeeklyChallenge.description}</p>
                  </div>
                  
                  <div className="pt-6">
                    {isWeeklyChallengeCompleted ? (
                      <div className="w-full py-4 rounded-2xl bg-emerald-500/20 text-emerald-400 font-bold text-sm flex items-center justify-center gap-3 border border-emerald-500/30 shadow-inner">
                        <div className="w-6 h-6 rounded-full bg-emerald-500 text-navy-900 flex items-center justify-center">
                          <Check size={14} strokeWidth={4} />
                        </div>
                        <span className="uppercase tracking-widest text-xs font-black">Reward Claimed</span>
                      </div>
                    ) : (
                      <button
                        onClick={onClaimXP}
                        disabled={isClaimingXP}
                        className={cn(
                          "w-full py-4 rounded-2xl font-bold text-sm transition-all shadow-xl flex items-center justify-center gap-3 disabled:opacity-50 active:scale-95",
                          checkChallengeCondition() ? "bg-emerald-500 text-white shadow-emerald-500/20" : "bg-gold text-navy-900 shadow-gold/20"
                        )}
                      >
                        {isClaimingXP ? <Loader2 className="animate-spin" size={20} /> : <Coins size={20} />}
                        <span className="uppercase tracking-widest text-xs font-black">
                          Claim {currentWeeklyChallenge.xpReward} XP
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center p-8 text-center opacity-60">
                   <Sparkles size={32} className="text-gold/30 mb-4" />
                   <p className="text-xs font-bold text-muted-text">Coming soon...</p>
                </div>
              )}
            </section>
          </div>

          {/* Recent Duel Activity */}
          <section className="glass rounded-[2rem] p-8 border border-white/10 shadow-xl overflow-hidden relative group">
            <div className="absolute inset-0 bg-gradient-to-br from-gold/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
            <div className="flex items-center justify-between mb-8 relative z-10">
              <h3 className="text-2xl font-display font-bold text-main-text flex items-center gap-3">
                <History size={24} className="text-gold" />
                Recent Duel Activity
              </h3>
              <button 
                onClick={() => onSwitchView('leaderboard')}
                className="text-[10px] font-bold text-muted-text hover:text-gold transition-colors flex items-center gap-1 uppercase tracking-widest"
              >
                View Leaderboard <ArrowRight size={10} />
              </button>
            </div>
            
            <div className="relative z-10">
              {completedChallenges.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
                  {completedChallenges.map(challenge => {
                    const isSender = String(challenge.sender_id) === String(user.id);
                    const opponent = isSender ? challenge.receiver : challenge.sender;
                    const myScore = isSender ? challenge.sender_score : challenge.receiver_score;
                    const oppScore = isSender ? challenge.receiver_score : challenge.sender_score;
                    const winStatus = (myScore || 0) > (oppScore || 0) ? 'won' : (myScore === oppScore ? 'draw' : 'lost');
                    const duelDate = new Date(challenge.completed_at || challenge.created_at || Date.now()).toLocaleDateString(undefined, { 
                      month: 'short', 
                      day: 'numeric',
                      year: 'numeric'
                    });
                    
                    return (
                      <div 
                        key={challenge.id} 
                        onClick={() => onViewDuelResult?.(challenge)}
                        className="p-5 bg-white/[0.02] border border-white/5 hover:border-gold/40 hover:bg-white/[0.06] rounded-[1.75rem] flex flex-col justify-between group/item transition-all duration-300 cursor-pointer shadow-md hover:shadow-lg hover:-translate-y-1 relative"
                      >
                        {/* Header: Date & Status Badge */}
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-1.5 text-[10px] text-muted-text font-bold uppercase tracking-wider">
                            <Calendar size={11} className="text-gold/80" />
                            <span>{duelDate}</span>
                          </div>
                          
                          <span className={cn(
                            "px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-wider",
                            winStatus === 'won' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 
                            winStatus === 'lost' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 
                            'bg-gold/10 text-gold border border-gold/20'
                          )}>
                            {winStatus === 'won' ? 'Victory' : winStatus === 'lost' ? 'Defeat' : 'Draw'}
                          </span>
                        </div>

                        {/* Mid Row: Opponent Profile */}
                        <div className="flex items-center gap-3 mb-4">
                          <div className="rounded-full ring-2 ring-white/10 group-hover/item:ring-gold/30 transition-all duration-300 overflow-hidden shrink-0">
                            <UserAvatar user={opponent || {}} size="sm" />
                          </div>
                          <div className="min-w-0">
                            <span className="text-[8px] text-muted-text uppercase tracking-widest font-black block leading-none mb-1">Opponent</span>
                            <p className="text-xs font-bold text-main-text truncate group-hover/item:text-gold transition-colors duration-300">
                              {opponent?.display_name || opponent?.username || 'Legend'}
                            </p>
                          </div>
                        </div>

                        {/* Visual Scores Column Stack - Perfect fit with 2 dedicated rows */}
                        <div className="space-y-2 bg-navy-950/40 p-3 rounded-2xl border border-white/5">
                          {/* Row 1: You */}
                          <div className="flex items-center justify-between text-xs px-1">
                            <span className="text-muted-text font-bold text-[10px] flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                              You
                            </span>
                            <span className="font-display font-black text-main-text text-xs">
                              {myScore} pts
                            </span>
                          </div>
                          {/* Row 2: Opponent */}
                          <div className="flex items-center justify-between text-xs px-1">
                            <span className="text-muted-text font-bold text-[10px] flex items-center gap-1.5 truncate max-w-[110px]">
                              <span className="w-1.5 h-1.5 rounded-full bg-gold" />
                              {opponent?.display_name || opponent?.username || 'Opponent'}
                            </span>
                            <span className="font-display font-black text-main-text text-xs">
                              {oppScore} pts
                            </span>
                          </div>
                        </div>

                        {/* Bottom Hint: Interactive Hover State Indicator */}
                        <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-center gap-1.5 text-[8px] font-black uppercase tracking-wider text-muted-text opacity-40 group-hover/item:opacity-100 transition-opacity duration-300">
                          <Eye size={12} className="text-gold" />
                          <span>View Transcript</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-12 border border-dashed border-white/10 rounded-[2rem] bg-white/5 text-center">
                  <Swords size={32} className="mx-auto text-muted-text/20 mb-4" />
                  <p className="text-xs font-medium text-muted-text italic">No duel history yet. Challenges friends to start your journey!</p>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Sidebar Space */}
        <div className="lg:col-span-4 space-y-10">
          {/* Incoming Friend Requests */}
          {pendingRequests.length > 0 && (
            <section className="glass rounded-[2rem] p-6 border-b-4 border-emerald-500/20 shadow-xl">
              <h3 className="text-lg font-bold text-main-text mb-4 flex items-center gap-2">
                <UserPlus size={20} className="text-emerald-400" />
                Requests ({pendingRequests.length})
              </h3>
              <div className="space-y-3">
                {pendingRequests.map(req => (
                  <div key={req.id} className="p-3 bg-white/5 rounded-2xl border border-white/10 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <UserAvatar user={req.sender || { username: req.sender_username }} size="sm" />
                      <span className="text-main-text text-xs font-bold truncate">{req.sender?.display_name || req.sender_username}</span>
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => onRespondToRequest(req.id, 'accepted')} disabled={actionLoading[req.id]} className="p-2 text-emerald-400 hover:bg-emerald-400/20 rounded-xl transition-all"><Check size={14} /></button>
                      <button onClick={() => onRespondToRequest(req.id, 'rejected')} disabled={actionLoading[req.id]} className="p-2 text-muted-text hover:text-red-400 hover:bg-red-400/20 rounded-xl transition-all"><X size={14} /></button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Friends List Card */}
          <section className="glass rounded-[2rem] p-6 border border-white/10 shadow-xl flex flex-col h-full max-h-[800px]">
            <h3 className="text-lg font-bold text-main-text mb-6 flex items-center gap-3">
              <Users size={20} className="text-blue-400" />
              Friends List
            </h3>
            <div className="space-y-4 overflow-y-auto pr-2 custom-scrollbar">
              {friends.length > 0 ? (
                friends.map(friend => (
                  <FriendItem 
                    key={friend.id} 
                    friend={friend} 
                    onChallenge={() => onChallenge(friend.id, friend.display_name || friend.username)}
                    onViewProfile={onSelectUserProfile}
                  />
                ))
              ) : (
                <div className="text-center py-12 px-6 border border-dashed border-white/10 rounded-2xl bg-white/5">
                  <p className="text-xs text-muted-text mb-4 font-bold italic">No friends yet.</p>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Duel History Section has been moved up to replaceSuggested Users */}
    </div>
  );
});


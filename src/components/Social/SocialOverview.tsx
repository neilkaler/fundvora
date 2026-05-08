import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Users, Target, ArrowRight, Share2, Swords, UserPlus, Gift, Check, X, Shield, History, TrendingUp, Flame, Zap, Layout, Sparkles, Loader2, Search } from 'lucide-react';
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
  onSwitchView: (view: 'overview' | 'crews' | 'crew_hub' | 'leaderboard') => void;
  actionLoading: Record<string, boolean>;
  // New Search Props
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  onSearch: () => void;
  searching: boolean;
  searchResults: User[];
}

export const SocialOverview = React.memo(({
  user,
  userStats,
  friends,
  requests,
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
  actionLoading,
  searchQuery,
  onSearchQueryChange,
  onSearch,
  searching,
  searchResults
}: SocialOverviewProps) => {
  const activeAndPendingChallenges = challenges.filter(c => c.status === 'pending' || c.status === 'active');
  const completedChallenges = challenges.filter(c => c.status === 'completed').slice(0, 5);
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
            onClick={() => onSwitchView('crews')}
            className="glass rounded-[2.5rem] p-12 border border-white/10 relative overflow-hidden flex flex-col items-center text-center shadow-2xl cursor-pointer group"
          >
            <div className="absolute inset-0 bg-blue-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="w-20 h-20 bg-white/5 rounded-[2rem] flex items-center justify-center text-muted-text mb-6 border border-white/10 rotate-12 group-hover:rotate-0 transition-transform">
              <Shield size={40} className="opacity-20" />
            </div>
            <h2 className="text-2xl font-display font-bold text-main-text mb-4">No Crew Yet?</h2>
            <p className="text-sm text-muted-text max-w-xs mx-auto mb-8 font-medium">Join forces with other saves to climb the ranks together!</p>
            <span className="text-xs font-black text-gold uppercase tracking-[0.2em] group-hover:underline">Browse Crews</span>
          </motion.div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Main Content Area */}
        <div className="lg:col-span-8 space-y-8">
          {/* Find Friends (Discovery Included) - MOVED HERE */}
          <section className="glass rounded-[2rem] p-8 border border-white/10 shadow-xl overflow-hidden relative group">
            <div className="absolute inset-0 bg-gradient-to-br from-gold/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
            <div className="flex items-center justify-between gap-4 mb-8 relative z-10">
              <h3 className="text-2xl font-display font-bold text-main-text flex items-center gap-3">
                <Search size={24} className="text-blue-400" />
                Find Friends
              </h3>
              <div className="relative max-w-sm flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-text" size={16} />
                <input 
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchQueryChange(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && onSearch()}
                  placeholder="Search by username..."
                  className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-12 pr-4 text-sm text-main-text focus:ring-2 focus:ring-gold/30 focus:border-gold/30 transition-all outline-none"
                />
                {searching && (
                  <div className="absolute right-4 top-1/2 -translate-y-1/2">
                    <Loader2 size={16} className="animate-spin text-gold" />
                  </div>
                )}
              </div>
            </div>
            
            <div className="space-y-8 relative z-10">
              {/* Search Results */}
              <AnimatePresence>
                {searchQuery && (
                  <motion.div 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-4"
                  >
                    <p className="text-[10px] font-black text-muted-text uppercase tracking-widest opacity-60">Search Results</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {searchResults.length > 0 ? searchResults.slice(0, 6).map(sUser => (
                        <div key={sUser.id} className="flex items-center justify-between p-4 bg-white/10 rounded-2xl border border-white/20 transition-all hover:bg-white/15">
                          <div className="flex items-center gap-3">
                            <UserAvatar user={sUser} size="sm" />
                            <p className="font-bold text-main-text truncate">{sUser.display_name || sUser.username}</p>
                          </div>
                          <button 
                            onClick={() => onAddFriend(sUser.id)}
                            disabled={actionLoading[sUser.id]}
                            className="p-3 bg-gold text-navy-900 rounded-xl shadow-lg shadow-gold/20 hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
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

              {/* Suggested Users */}
              {suggestedUsers.length > 0 && (
                <div className="space-y-4">
                  <p className="text-[10px] font-black text-muted-text uppercase tracking-widest opacity-60">Suggested for you</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {suggestedUsers.slice(0, 6).map(sUser => (
                      <div key={sUser.id} className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/10 group/item hover:border-gold/30 hover:bg-white/10 transition-all">
                        <div className="flex items-center gap-3 overflow-hidden">
                          <UserAvatar user={sUser} size="sm" />
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-main-text leading-tight truncate">{sUser.display_name || sUser.username}</p>
                          </div>
                        </div>
                        <button 
                          onClick={() => onAddFriend(sUser.id)}
                          disabled={actionLoading[sUser.id]}
                          className="p-2.5 bg-gold/10 text-gold hover:bg-gold hover:text-navy-900 rounded-xl transition-all flex-shrink-0 disabled:opacity-50"
                        >
                          {actionLoading[sUser.id] ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={16} />}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Recently Completed Section */}
          {completedChallenges.length > 0 && (
            <section>
              <h3 className="text-2xl font-display font-bold text-main-text mb-6 flex items-center gap-3">
                <History className="text-blue-400" size={24} />
                Recent History
              </h3>
              <div className="space-y-3">
                {completedChallenges.map(challenge => {
                  const isWinner = String(challenge.winner_id) === String(user.id);
                  const opponent = String(challenge.sender_id) === String(user.id) ? challenge.receiver : challenge.sender;
                  return (
                    <div key={challenge.id} className="p-4 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-between group hover:border-white/20 transition-all">
                      <div className="flex items-center gap-4">
                        <UserAvatar user={opponent || {}} size="sm" />
                        <div>
                          <p className="text-main-text font-bold">{opponent?.display_name || opponent?.username || 'Friend'}</p>
                          <p className={`text-[10px] font-black uppercase tracking-widest ${isWinner ? 'text-emerald-400' : 'text-red-400'}`}>
                            {isWinner ? 'Victory' : 'Defeat'}
                          </p>
                        </div>
                      </div>
                      <div className="text-right flex items-center gap-6">
                        <div className="text-right">
                          <p className="text-xl font-display font-black text-main-text leading-none">{challenge.sender_score} - {challenge.receiver_score}</p>
                          <p className="text-[8px] text-muted-text uppercase font-black tracking-widest mt-1">
                            {new Date(challenge.completed_at || '').toLocaleDateString()}
                          </p>
                        </div>
                        <ArrowRight size={16} className="text-muted-text group-hover:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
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
    </div>
  );
});


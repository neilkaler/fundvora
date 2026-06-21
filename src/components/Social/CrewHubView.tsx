import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Shield, Users, Trophy, MessageSquare, Settings, 
  Plus, Search, Send, MoreVertical, LogOut, 
  UserPlus, Crown, Star, Zap, Swords, Target, Info, X, Check, Flame
} from 'lucide-react';
import { User, UserStats, FriendRequest } from '../../types';
import UserAvatar from './UserAvatar';
import { CrewItem, COLOR_MAP } from './CrewItem';
import { getCrewRank } from '../../utils/crewProgression';
import { clsx } from 'clsx';
import { toast } from 'sonner';

interface CrewHubViewProps {
  user: User;
  userStats: UserStats | null;
  myCrew: any;
  crews: any[];
  friends: User[];
  sentRequests: FriendRequest[];
  crewChat: any[];
  crewFeed: any[];
  loadingCrews: boolean;
  onRefresh: () => void;
  onJoinCrew: (crewId: string) => void;
  onCreateCrew: () => void;
  onEditCrew: () => void;
  onLeaveCrew: () => void;
  onSendMessage: (message: string) => void;
  onMemberAction: (userId: string, action: 'promote' | 'demote' | 'kick') => void;
  onShowCrewDetails: (crew: any) => void;
  onShowQuests: () => void;
  onAddFriend: (userId: string) => void;
  onSelectUser: (user: any) => void;
}

export const CrewHubView = React.memo(({
  user,
  userStats,
  myCrew,
  crews,
  friends,
  sentRequests,
  crewChat,
  crewFeed,
  loadingCrews,
  onRefresh,
  onJoinCrew,
  onCreateCrew,
  onEditCrew,
  onLeaveCrew,
  onSendMessage,
  onMemberAction,
  onShowCrewDetails,
  onShowQuests,
  onAddFriend,
  onSelectUser
}: CrewHubViewProps) => {
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const [shouldScrollToBottom, setShouldScrollToBottom] = useState(true);
  const [activeTab, setActiveTab] = useState<'chat' | 'members' | 'browse'>(myCrew ? 'chat' : 'members');
  const [chatMessage, setChatMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showXPInfo, setShowXPInfo] = useState(false);

  // Stabilize floaties to prevent they jumping when typing
  const floaties = React.useMemo(() => {
    return [...Array(4)].map((_, i) => ({
      id: i,
      x: 0,
      y: 0,
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 100}%`,
    }));
  }, []);

  const currentXP = myCrew?.xp || 0;
  const currentRank = getCrewRank(currentXP);
  const nextRankXP = currentRank.next;
  
  // Adjusted progress calculation to be relative to current rank level
  const progress = Math.min(100, Math.max(0, (currentXP - currentRank.min) / (currentRank.next - currentRank.min) * 100));

  const ranks = [
    { name: 'Penny', range: '0 - 1,000 XP', color: 'text-slate-400', fontColor: '#94a3b8' },
    { name: 'Coin', range: '1,000 - 2,000 XP', color: 'text-orange-600', fontColor: '#ea580c' },
    { name: 'Bronze', range: '2,000 - 4,000 XP', color: 'text-amber-700', fontColor: '#a4520a' },
    { name: 'Bill', range: '4,000 - 6,000 XP', color: 'text-green-600', fontColor: '#16a34a' },
    { name: 'Stacker', range: '6,000 - 8,000 XP', color: 'text-teal-500', fontColor: '#14b8a6' },
    { name: 'Vaulted', range: '8,000 - 10,000 XP', color: 'text-slate-300', fontColor: '#cbd5e1' },
    { name: 'Elite', range: '10,000 - 15,000 XP', color: 'text-purple-400', fontColor: '#c084fc' },
    { name: 'Ghost', range: '15,000 - 20,000 XP', color: 'text-slate-200', fontColor: '#e2e8f0' },
    { name: 'Wired', range: '20,000 - 30,000 XP', color: 'text-cyan-400', fontColor: '#22d3ee' },
    { name: 'Mythic 1', range: '30,000 - 40,000 XP', color: 'text-gold', fontColor: '#FFD700' },
    { name: 'Mythic 2', range: '40,000 - 50,000 XP', color: 'text-gold', fontColor: '#FFD700' },
    { name: 'Mythic 3', range: '50,000 - 60,000 XP', color: 'text-gold', fontColor: '#FFD700' },
    { name: 'Ascended', range: '60,000+ XP', color: 'text-white', fontColor: '#ffffff' }
  ];

  const handleScroll = () => {
    if (chatContainerRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
      const isAtBottom = scrollHeight - scrollTop - clientHeight < 50;
      setShouldScrollToBottom(isAtBottom);
    }
  };

  useEffect(() => {
    if (activeTab === 'chat' && chatContainerRef.current && shouldScrollToBottom) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [activeTab, crewChat, shouldScrollToBottom]);

  const filteredCrews = crews.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    c.tag?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSend = () => {
    if (!chatMessage.trim()) return;
    onSendMessage(chatMessage);
    setChatMessage('');
  };

  const myRole = myCrew?.members?.find((m: any) => m.user_id === user.id)?.role?.toLowerCase();
  const canManage = (myRole === 'president' || myRole === 'vice president' || myRole === 'founder' || myRole === 'vp' || myRole === 'executive');

  return (
    <div className="space-y-6 pb-32">
      {myCrew ? (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 relative z-10">
          {/* Sidebar Info */}
          <div className="lg:col-span-1 space-y-6">
            <div className={clsx(
              "p-6 rounded-3xl bg-navy-900/40 border space-y-6 shadow-2xl transition-all duration-500",
              COLOR_MAP[myCrew.banner_url]?.border || COLOR_MAP['bg-blue-500'].border
            )}>
              <div className="text-center">
                <div className={clsx(
                  "w-24 h-24 mx-auto rounded-2xl flex items-center justify-center text-5xl border mb-4 shadow-lg overflow-hidden",
                  COLOR_MAP[myCrew.banner_url]?.bg || COLOR_MAP['bg-blue-500'].bg,
                  COLOR_MAP[myCrew.banner_url]?.text || COLOR_MAP['bg-blue-500'].text,
                  COLOR_MAP[myCrew.banner_url]?.border || COLOR_MAP['bg-blue-500'].border,
                  COLOR_MAP[myCrew.banner_url]?.shadow || COLOR_MAP['bg-blue-500'].shadow
                )}>
                  {(myCrew.badge_url || myCrew.badge) ? (
                    (myCrew.badge_url?.startsWith('http') || myCrew.badge?.startsWith('http') || myCrew.badge_url?.startsWith('/') || myCrew.badge?.startsWith('/')) ? (
                      <img 
                        src={myCrew.badge_url || myCrew.badge} 
                        alt={myCrew.name} 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <span>{myCrew.badge_url || myCrew.badge}</span>
                    )
                  ) : '🛡️'}
                </div>
                <h3 className="text-2xl font-display font-bold text-main-text mb-1">{myCrew.name}</h3>
                <span className={clsx(
                  "text-xs font-black uppercase tracking-widest px-3 py-1 rounded-full border",
                  COLOR_MAP[myCrew.banner_url]?.bg || COLOR_MAP['bg-blue-500'].bg,
                  COLOR_MAP[myCrew.banner_url]?.text || COLOR_MAP['bg-blue-500'].text,
                  COLOR_MAP[myCrew.banner_url]?.border || COLOR_MAP['bg-blue-500'].border
                )}>
                  {myCrew.tag || 'CREW'}
                </span>
                <p className="text-xs text-muted-text mt-4 italic">"{myCrew.motto || 'No motto set'}"</p>
              </div>

              <div className="space-y-4">
                <div 
                  className="flex flex-col p-4 bg-white/5 rounded-2xl border border-white/10 cursor-pointer group hover:bg-white/10 transition-all"
                  onClick={() => setShowXPInfo(true)}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Trophy size={16} className="text-amber-400" />
                      <span className={clsx("text-lg font-black", COLOR_MAP[myCrew.banner_url]?.text || COLOR_MAP['bg-blue-500'].text)}>
                        {myCrew.xp || 0} XP
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-muted-text">
                      <Info size={12} className="text-gold" />
                      <span>Details</span>
                    </div>
                  </div>

                  {/* Level Bar */}
                  <div className="h-3 bg-white/5 rounded-full border border-white/10 overflow-hidden relative shadow-inner mb-2">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                      className={clsx("h-full rounded-full relative", COLOR_MAP[myCrew.banner_url]?.bg || COLOR_MAP['bg-blue-500'].bg)}
                    >
                      <div className="absolute inset-0 bg-[linear-gradient(90deg,transparent_0%,rgba(255,255,255,0.2)_50%,transparent_100%)] animate-shimmer" />
                    </motion.div>
                  </div>
                  <div className="flex justify-between items-center">
                    <span 
                      className="text-[10px] font-bold uppercase tracking-wider"
                      style={{ color: ranks.find(r => r.name === currentRank.name)?.fontColor }}
                    >
                      {currentRank.name}
                    </span>
                    <span className="text-[10px] font-bold text-muted-text uppercase tracking-wider">Next: {nextRankXP} XP</span>
                  </div>
                </div>

                {/* XP Ranks Popup */}
                <AnimatePresence>
                  {showXPInfo && (
                    <div className="fixed inset-0 z-[200] flex items-center justify-center px-4">
                      <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setShowXPInfo(false)}
                        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                      />
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="bg-navy-950 border border-white/10 rounded-[2.5rem] w-full max-w-sm p-8 relative z-10 shadow-3xl overflow-hidden"
                      >
                         {/* Background Accent */}
                        <div className={clsx("absolute -top-24 -right-24 w-48 h-48 blur-[100px] opacity-30", COLOR_MAP[myCrew.banner_url]?.bg || COLOR_MAP['bg-blue-500'].bg)} />

                        <div className="flex justify-between items-center mb-6 relative z-10">
                          <div>
                            <h3 className="text-2xl font-display font-bold text-main-text">Crew Ranks</h3>
                            <p className="text-xs text-muted-text">XP Milestones</p>
                          </div>
                          <button 
                            onClick={() => setShowXPInfo(false)}
                            className="p-3 bg-white/5 text-muted-text hover:text-white rounded-2xl transition-all border border-white/10"
                          >
                            <X size={20} />
                          </button>
                        </div>

                        <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar relative z-10">
                          {ranks.map((rank, i) => {
                            const isCurrent = currentRank.name === rank.name;
                            return (
                              <div 
                                key={rank.name}
                                className={clsx(
                                  "p-4 rounded-2xl border transition-all flex items-center justify-between gap-4",
                                  isCurrent 
                                    ? "bg-white/10 border-gold/50 shadow-lg shadow-gold/5" 
                                    : "bg-white/5 border-white/5 hover:border-white/20"
                                )}
                              >
                                <div className="flex items-center gap-4">
                                  <div className={clsx(
                                    "w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs border",
                                    isCurrent ? "bg-gold text-navy-900 border-white/20 shadow-lg shadow-gold/20" : "bg-white/10 text-main-text border-white/10"
                                  )}>
                                    {i + 1}
                                  </div>
                                  <div>
                                    <h4 className={clsx("font-bold text-sm", rank.color)}>
                                      {rank.name}
                                      {isCurrent && <span className="ml-2 text-[8px] bg-gold/20 text-gold px-1.5 py-0.5 rounded uppercase font-black">Current</span>}
                                    </h4>
                                    <p className="text-[10px] text-muted-text uppercase tracking-widest">{rank.range}</p>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        
                        <button 
                          onClick={() => setShowXPInfo(false)}
                          className="w-full mt-8 py-4 bg-gold text-navy-900 rounded-2xl text-xs font-black transition-all hover:scale-[1.02] active:scale-95 uppercase tracking-widest shadow-lg shadow-gold/20"
                        >
                          AWESOME
                        </button>
                      </motion.div>
                    </div>
                  )}
                </AnimatePresence>
                <div className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/10">
                  <div className="flex items-center gap-2 text-xs text-muted-text">
                    <Users size={14} className="text-blue-400" />
                    Members
                  </div>
                  <span className="text-sm font-bold text-main-text">{(myCrew.memberCount !== undefined ? myCrew.memberCount : (myCrew.members?.length || 0))}/20</span>
                </div>
              </div>

                <div className="pt-4 border-t border-white/5 space-y-2">
                  {canManage && (
                    <button 
                      onClick={onEditCrew}
                      className="w-full p-3 bg-white/5 text-muted-text rounded-xl hover:bg-white/10 transition-all flex items-center justify-center gap-2 text-xs font-bold"
                    >
                      <Settings size={14} />
                      Crew Settings
                    </button>
                  )}
                  <button 
                    onClick={onLeaveCrew}
                    className="w-full p-3 text-red-400/60 hover:text-red-400 transition-all flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-widest"
                  >
                    <LogOut size={12} />
                    {myRole === 'President' ? 'Disband Crew' : 'Leave Crew'}
                  </button>
                </div>
              </div>
            </div>

          {/* Main Content Area */}
          <div className={clsx(
            "lg:col-span-3 flex flex-col h-[500px] bg-navy-900/40 border rounded-[2rem] overflow-hidden shadow-2xl transition-all duration-500 relative",
            COLOR_MAP[myCrew.banner_url || 'bg-blue-500']?.border || COLOR_MAP['bg-blue-500'].border
          )}>
            {/* Tabs */}
            <div className="flex border-b border-white/5 p-2 gap-2 bg-white/5 relative z-10">
              {[
                { id: 'members', label: 'Members', icon: Users },
                { id: 'chat', label: 'Crew Chat', icon: MessageSquare },
                { id: 'browse', label: 'Browse Crews', icon: Search }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={clsx(
                    "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold transition-all",
                    activeTab === tab.id 
                      ? clsx("text-white shadow-lg", COLOR_MAP[myCrew.banner_url]?.bg || COLOR_MAP['bg-blue-500'].bg) 
                      : "text-muted-text hover:bg-white/5"
                  )}
                >
                  <tab.icon size={14} />
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div 
              ref={chatContainerRef}
              onScroll={handleScroll}
              className="flex-1 overflow-y-auto p-6"
            >
              <AnimatePresence mode="wait">
                {activeTab === 'chat' && (
                  <motion.div
                    key="chat"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="flex flex-col h-full"
                  >
                    <div className="flex-1 space-y-4 pb-32">
                      {crewChat.length > 0 ? (
                        crewChat.map((msg, idx) => {
                          const isMe = msg.user_id === user.id;
                          return (
                            <div key={msg.id || idx} className={clsx(
                              "flex items-end gap-3",
                              isMe ? "flex-row-reverse" : "flex-row"
                            )}>
                              <UserAvatar 
                                user={{ 
                                  id: msg.user_id, 
                                  username: msg.username || 'user', 
                                  current_avatar: msg.current_avatar || '🦁',
                                  current_frame: msg.current_frame || 'Bronze Ring'
                                }} 
                                size="sm" 
                              />
                              <div className={clsx(
                                "max-w-[70%] p-3 rounded-2xl text-sm",
                                isMe ? clsx("text-white rounded-br-none shadow-md", COLOR_MAP[myCrew.banner_url]?.bg || COLOR_MAP['bg-blue-500'].bg) : "bg-white/5 text-main-text rounded-bl-none border border-white/10"
                              )}>
                                {!isMe && <p className={clsx("text-[10px] font-bold mb-1", COLOR_MAP[myCrew.banner_url]?.text || COLOR_MAP['bg-blue-500'].text)}>{msg.display_name || msg.username || 'user'}</p>}
                                <p>{msg.message}</p>
                                <p className={clsx(
                                  "text-[8px] mt-1 opacity-50",
                                  isMe ? "text-right" : "text-left"
                                )}>
                                  {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </p>
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div className="h-full flex flex-col items-center justify-center opacity-20 py-12">
                          <MessageSquare size={48} className="mb-4" />
                          <p className="text-sm font-bold">No messages yet. Say hello!</p>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}

                {activeTab === 'members' && (
                  <motion.div
                    key="members"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-4"
                  >
                    {[...(myCrew.members || [])].sort((a: any, b: any) => {
                      const priority: Record<string, number> = { 'President': 0, 'Founder': 0, 'Vice President': 1, 'Executive': 2, 'Member': 3, 'member': 3 };
                      const pA = priority[a.role] ?? 99;
                      const pB = priority[b.role] ?? 99;
                      if (pA !== pB) return pA - pB;
                      return (b.user?.xp || 0) - (a.user?.xp || 0);
                    }).map((member: any) => (
                      <div 
                        key={member.user_id} 
                        className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/10 hover:border-white/20 transition-all group/member"
                      >
                        <div 
                          className="flex items-center gap-4 flex-1 cursor-pointer"
                          onClick={() => onSelectUser({
                            ...member.user,
                            id: member.user_id,
                            username: member.user?.username || member.username,
                            streak_days: member.user?.streak_days || 0,
                            xp: member.user?.xp || 0,
                            duel_wins: member.user?.duel_wins || 0,
                            crew: {
                              name: myCrew.name,
                              tag: myCrew.tag,
                              badge_url: myCrew.badge_url
                            }
                          })}
                        >
                          <UserAvatar 
                            user={{
                              ...member.user,
                              current_avatar: member.user?.current_avatar || '🦁',
                              current_frame: member.user?.current_frame || 'Bronze Ring'
                            }} 
                          />
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-bold text-main-text group-hover/member:text-gold transition-colors">{member.user?.display_name || member.user?.username || member.username || 'user'}</p>
                              {member.role === 'President' && <Crown size={14} className="text-gold" />}
                              {member.role === 'Vice President' && <Star size={14} className="text-purple-400" />}
                            </div>
                            <div className="flex items-center gap-2">
                              <p className="text-[10px] text-muted-text uppercase tracking-widest">{member.role}</p>
                              {member.user?.streak_days > 0 && (
                                <div className="flex items-center gap-0.5 px-1.5 py-0.5 bg-orange-500/10 rounded-full border border-orange-500/20">
                                  <Flame size={8} className="fill-orange-500 text-orange-500" />
                                  <span className="text-[8px] font-bold text-orange-500">{member.user.streak_days}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex gap-2 items-center">
                          {member.user_id !== user.id && (
                            (() => {
                              const isFriend = friends.some(f => f.id === member.user_id);
                              const isSent = sentRequests.some(r => r.receiver_id === member.user_id && r.status === 'pending');
                              
                              if (!isFriend) {
                                return (
                                  <button 
                                    onClick={() => onAddFriend(member.user_id)}
                                    disabled={isSent}
                                    className={clsx(
                                      "p-2 rounded-lg transition-all",
                                      isSent 
                                        ? "bg-amber-500/10 text-amber-500 cursor-not-allowed" 
                                        : "bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 hover:text-blue-300"
                                    )}
                                    title={isSent ? "Friend Request Sent" : "Add Friend"}
                                  >
                                    {isSent ? <Check size={14} /> : <UserPlus size={14} />}
                                  </button>
                                );
                              }
                              return null;
                            })()
                          )}
                          {canManage && member.user_id !== user.id && (
                            <div className="flex gap-2">
                              <button 
                                onClick={(e) => { e.stopPropagation(); onMemberAction(member.user_id, 'promote'); }}
                                className="p-2 bg-white/5 text-muted-text rounded-lg hover:bg-white/10 hover:text-white transition-all"
                                title="Member Settings"
                              >
                                <Settings size={14} />
                              </button>
                              <button 
                                onClick={(e) => { e.stopPropagation(); onMemberAction(member.user_id, 'kick'); }}
                                className="p-2 bg-red-400/10 text-red-400 rounded-lg hover:bg-red-400/20 transition-all"
                                title="Kick"
                              >
                                <LogOut size={14} />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                </motion.div>
                )}

                {activeTab === 'browse' && (
                  <motion.div
                    key="browse"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-6"
                  >
                    <div className="relative">
                      <Search className={clsx("absolute left-4 top-1/2 -translate-y-1/2", COLOR_MAP[myCrew.banner_url]?.text || COLOR_MAP['bg-blue-500'].text)} size={18} />
                      <input 
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search for other legends..."
                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-sm text-main-text focus:ring-current transition-all"
                      />
                    </div>
                    {filteredCrews.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {filteredCrews.filter(c => c.id !== myCrew.id).map(crew => (
                          <CrewItem 
                            key={crew.id} 
                            crew={crew} 
                            userId={user.id} 
                            onSelect={() => onShowCrewDetails(crew)} 
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-12 opacity-20">
                        <Search size={48} className="mx-auto mb-4" />
                        <p className="text-sm font-bold">No other crews found matching that</p>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Floating Chat Input */}
            {activeTab === 'chat' && (
              <div className="absolute bottom-6 left-6 right-6 z-30">
                <div className="flex gap-2 p-2 bg-navy-950/95 backdrop-blur-3xl rounded-3xl border border-white/10 shadow-[0_10px_40px_rgba(0,0,0,0.5)]">
                  <input 
                    type="text"
                    value={chatMessage}
                    onChange={(e) => setChatMessage(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                    placeholder="Type a message..."
                    className="flex-1 bg-transparent border-none focus:ring-0 text-sm text-main-text px-4 py-2"
                  />
                  <button 
                    onClick={handleSend}
                    className={clsx(
                      "p-3 text-white rounded-2xl hover:opacity-90 transition-all shadow-lg active:scale-95",
                      COLOR_MAP[myCrew.banner_url || 'bg-blue-500']?.bg || COLOR_MAP['bg-blue-500'].bg
                    )}
                  >
                    <Send size={18} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Browse Crews Hero */}
          <div className="relative p-12 rounded-[3rem] bg-gradient-to-br from-purple-600/20 via-blue-600/20 to-navy-900 border border-purple-500/30 text-center overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10 pointer-events-none z-0" />
            <Shield className="mx-auto text-purple-400 mb-6 drop-shadow-[0_0_15px_rgba(168,85,247,0.5)]" size={64} />
            <h3 className="text-4xl font-display font-bold text-main-text mb-4">Find Your Squad</h3>
            <p className="text-muted-text text-lg max-w-xl mx-auto mb-8">
              Join a crew to compete in weekly challenges, earn massive XP bonuses, and climb the global leaderboards together.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <button 
                onClick={onCreateCrew}
                className="px-8 py-4 bg-purple-500 text-white font-bold rounded-2xl hover:scale-105 transition-all shadow-lg shadow-purple-500/20"
              >
                Create New Crew
              </button>
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-text" size={18} />
                <input 
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search crews..."
                  className="bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-8 text-sm text-main-text focus:ring-purple-500 focus:border-purple-500 transition-all w-64"
                />
              </div>
            </div>
          </div>

          {/* Crews List */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {loadingCrews ? (
              [...Array(6)].map((_, i) => (
                <div key={i} className="h-32 bg-white/5 rounded-2xl animate-pulse" />
              ))
            ) : filteredCrews.length > 0 ? (
              filteredCrews.map(crew => (
                <CrewItem 
                  key={crew.id} 
                  crew={crew} 
                  userId={user.id} 
                  onSelect={() => onShowCrewDetails(crew)} 
                />
              ))
            ) : (
              <div className="col-span-full py-20 text-center opacity-20">
                <Users size={64} className="mx-auto mb-4" />
                <p className="text-xl font-bold">No crews found</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
});

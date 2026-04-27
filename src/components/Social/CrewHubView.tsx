import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, Users, Trophy, MessageSquare, Settings, 
  Plus, Search, Send, MoreVertical, LogOut, 
  UserPlus, Crown, Star, Zap, Swords, Target
} from 'lucide-react';
import { User, UserStats } from '../../types';
import UserAvatar from './UserAvatar';
import { CrewItem, COLOR_MAP } from './CrewItem';
import { clsx } from 'clsx';
import { toast } from 'sonner';

interface CrewHubViewProps {
  user: User;
  userStats: UserStats | null;
  myCrew: any;
  crews: any[];
  crewInvites: any[];
  crewChat: any[];
  crewFeed: any[];
  loadingCrews: boolean;
  onRefresh: () => void;
  onJoinCrew: (crewId: string) => void;
  onCreateCrew: () => void;
  onEditCrew: () => void;
  onInviteToCrew: () => void;
  onLeaveCrew: () => void;
  onSendMessage: (message: string) => void;
  onMemberAction: (userId: string, action: 'promote' | 'demote' | 'kick') => void;
  onRespondToInvite: (inviteId: string, status: 'accepted' | 'rejected') => void;
  onShowDuel: () => void;
  onShowQuests: () => void;
}

export const CrewHubView = React.memo(({
  user,
  userStats,
  myCrew,
  crews,
  crewInvites,
  crewChat,
  crewFeed,
  loadingCrews,
  onRefresh,
  onJoinCrew,
  onCreateCrew,
  onEditCrew,
  onInviteToCrew,
  onLeaveCrew,
  onSendMessage,
  onMemberAction,
  onRespondToInvite,
  onShowDuel,
  onShowQuests
}: CrewHubViewProps) => {
  const [activeTab, setActiveTab] = useState<'chat' | 'members' | 'feed' | 'browse'>('chat');
  const [chatMessage, setChatMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeTab === 'chat' && chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeTab, crewChat]);

  const filteredCrews = crews.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    c.tag?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSend = () => {
    if (!chatMessage.trim()) return;
    onSendMessage(chatMessage);
    setChatMessage('');
  };

  const myRole = myCrew?.members?.find((m: any) => m.user_id === user.id)?.role;
  const canManage = myRole === 'President' || myRole === 'Vice President';

  return (
    <div className="space-y-6 pb-32">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-display font-bold text-main-text">Crew Hub</h2>
          <p className="text-muted-text">Collaborate and compete with your squad</p>
        </div>
        {!myCrew && (
          <button 
            onClick={onCreateCrew}
            className="px-6 py-3 bg-gold text-navy-900 font-bold rounded-xl hover:scale-105 transition-all flex items-center gap-2"
          >
            <Plus size={18} />
            Create Crew
          </button>
        )}
      </div>

      {/* Invites Section */}
      {crewInvites.length > 0 && (
        <div className="p-4 bg-purple-500/10 border border-purple-500/20 rounded-2xl">
          <h4 className="text-sm font-bold text-purple-400 mb-3 flex items-center gap-2">
            <UserPlus size={16} />
            Pending Crew Invites ({crewInvites.length})
          </h4>
          <div className="space-y-2">
            {crewInvites.map(invite => (
              <div key={invite.id} className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center text-xl overflow-hidden">
                    {(invite.crew?.badge_url || invite.crew?.badge) ? (
                      (invite.crew?.badge_url?.startsWith('http') || invite.crew?.badge?.startsWith('http') || invite.crew?.badge_url?.startsWith('/') || invite.crew?.badge?.startsWith('/')) ? (
                        <img 
                          src={invite.crew?.badge_url || invite.crew?.badge} 
                          alt={invite.crew?.name} 
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <span>{invite.crew?.badge_url || invite.crew?.badge}</span>
                      )
                    ) : '🛡️'}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-main-text">{invite.crew?.name}</p>
                    <p className="text-[10px] text-muted-text">Invited by {invite.inviter?.username}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => onRespondToInvite(invite.id, 'accepted')}
                    className="px-3 py-1.5 bg-purple-500 text-white text-[10px] font-bold rounded-lg hover:bg-purple-600 transition-all"
                  >
                    Join
                  </button>
                  <button 
                    onClick={() => onRespondToInvite(invite.id, 'rejected')}
                    className="px-3 py-1.5 bg-white/5 text-muted-text text-[10px] font-bold rounded-lg hover:bg-white/10 transition-all"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {myCrew ? (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar Info */}
          <div className="lg:col-span-1 space-y-6">
            <div className="p-6 rounded-3xl bg-navy-900/40 border border-white/5 space-y-6">
              <div className="text-center">
                <div className={clsx(
                  "w-24 h-24 mx-auto rounded-2xl flex items-center justify-center text-5xl border mb-4 shadow-lg overflow-hidden",
                  COLOR_MAP[myCrew.banner_url || 'bg-blue-500']?.bg || 'bg-purple-500/20',
                  COLOR_MAP[myCrew.banner_url || 'bg-blue-500']?.text || 'text-purple-400',
                  COLOR_MAP[myCrew.banner_url || 'bg-blue-500']?.border || 'border-purple-500/30',
                  COLOR_MAP[myCrew.banner_url || 'bg-blue-500']?.shadow || 'shadow-purple-500/10'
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
                  COLOR_MAP[myCrew.banner_url || 'bg-blue-500']?.bg || 'bg-purple-400/10',
                  COLOR_MAP[myCrew.banner_url || 'bg-blue-500']?.text || 'text-purple-400',
                  COLOR_MAP[myCrew.banner_url || 'bg-blue-500']?.border || 'border-purple-400/20'
                )}>
                  {myCrew.tag || 'CREW'}
                </span>
                <p className="text-xs text-muted-text mt-4 italic">"{myCrew.motto || 'No motto set'}"</p>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/10">
                  <div className="flex items-center gap-2 text-xs text-muted-text">
                    <Trophy size={14} className="text-amber-400" />
                    XP
                  </div>
                  <span className="text-sm font-bold text-main-text">{myCrew.xp?.toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/10">
                  <div className="flex items-center gap-2 text-xs text-muted-text">
                    <Users size={14} className="text-blue-400" />
                    Members
                  </div>
                  <span className="text-sm font-bold text-main-text">{(myCrew.memberCount !== undefined ? myCrew.memberCount : (myCrew.members?.length || 0))}/20</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button 
                  onClick={onShowDuel}
                  className="p-3 bg-red-400/10 border border-red-400/20 rounded-xl text-red-400 hover:bg-red-400/20 transition-all flex flex-col items-center gap-1"
                >
                  <Swords size={18} />
                  <span className="text-[10px] font-bold uppercase">Duel</span>
                </button>
                <button 
                  onClick={onShowQuests}
                  className="p-3 bg-emerald-400/10 border border-emerald-400/20 rounded-xl text-emerald-400 hover:bg-emerald-400/20 transition-all flex flex-col items-center gap-1"
                >
                  <Target size={18} />
                  <span className="text-[10px] font-bold uppercase">Quests</span>
                </button>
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
                  onClick={onInviteToCrew}
                  className="w-full p-3 bg-purple-500/20 text-purple-400 rounded-xl hover:bg-purple-500/30 transition-all flex items-center justify-center gap-2 text-xs font-bold border border-purple-500/20"
                >
                  <UserPlus size={14} />
                  Invite Members
                </button>
                <button 
                  onClick={onLeaveCrew}
                  className="w-full p-3 text-red-400/60 hover:text-red-400 transition-all flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-widest"
                >
                  <LogOut size={12} />
                  Leave Crew
                </button>
              </div>
            </div>
          </div>

          {/* Main Content Area */}
          <div className="lg:col-span-3 flex flex-col h-[600px] bg-navy-900/40 border border-white/5 rounded-3xl overflow-hidden">
            {/* Tabs */}
            <div className="flex border-b border-white/5 p-2 gap-2">
              {[
                { id: 'chat', label: 'Crew Chat', icon: MessageSquare },
                { id: 'members', label: 'Members', icon: Users },
                { id: 'feed', label: 'Activity', icon: Zap },
                { id: 'browse', label: 'Browse Crews', icon: Search }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={clsx(
                    "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold transition-all",
                    activeTab === tab.id 
                      ? "bg-purple-500 text-white shadow-lg shadow-purple-500/20" 
                      : "text-muted-text hover:bg-white/5"
                  )}
                >
                  <tab.icon size={14} />
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto p-6">
              <AnimatePresence mode="wait">
                {activeTab === 'chat' && (
                  <motion.div
                    key="chat"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="flex flex-col h-full"
                  >
                    <div className="flex-1 space-y-4 mb-4">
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
                                isMe ? "bg-purple-500 text-white rounded-br-none" : "bg-white/5 text-main-text rounded-bl-none border border-white/10"
                              )}>
                                {!isMe && <p className="text-[10px] font-bold text-purple-400 mb-1">{msg.display_name || msg.username || 'user'}</p>}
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
                        <div className="h-full flex flex-col items-center justify-center opacity-20">
                          <MessageSquare size={48} className="mb-4" />
                          <p className="text-sm font-bold">No messages yet. Say hello!</p>
                        </div>
                      )}
                      <div ref={chatEndRef} />
                    </div>
                    <div className="flex gap-2 p-2 bg-white/5 rounded-2xl border border-white/10">
                      <input 
                        type="text"
                        value={chatMessage}
                        onChange={(e) => setChatMessage(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                        placeholder="Type a message..."
                        className="flex-1 bg-transparent border-none focus:ring-0 text-sm text-main-text px-4"
                      />
                      <button 
                        onClick={handleSend}
                        className="p-3 bg-purple-500 text-white rounded-xl hover:bg-purple-600 transition-all"
                      >
                        <Send size={18} />
                      </button>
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
                    {myCrew.members?.map((member: any) => (
                      <div key={member.user_id} className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/10">
                        <div className="flex items-center gap-4">
                          <UserAvatar 
                            user={{
                              ...member.user,
                              current_avatar: member.user?.current_avatar || '🦁',
                              current_frame: member.user?.current_frame || 'Bronze Ring'
                            }} 
                          />
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-bold text-main-text">{member.user?.display_name || member.user?.username || member.username || 'user'}</p>
                              {member.role === 'President' && <Crown size={14} className="text-gold" />}
                              {member.role === 'Vice President' && <Star size={14} className="text-purple-400" />}
                            </div>
                            <p className="text-[10px] text-muted-text uppercase tracking-widest">{member.role}</p>
                          </div>
                        </div>
                        {canManage && member.user_id !== user.id && (
                          <div className="flex gap-2">
                            {member.role !== 'President' && (
                              <button 
                                onClick={() => onMemberAction(member.user_id, 'promote')}
                                className="p-2 bg-emerald-400/10 text-emerald-400 rounded-lg hover:bg-emerald-400/20 transition-all"
                                title="Promote"
                              >
                                <Zap size={14} />
                              </button>
                            )}
                            <button 
                              onClick={() => onMemberAction(member.user_id, 'kick')}
                              className="p-2 bg-red-400/10 text-red-400 rounded-lg hover:bg-red-400/20 transition-all"
                              title="Kick"
                            >
                              <LogOut size={14} />
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </motion.div>
                )}

                {activeTab === 'feed' && (
                  <motion.div
                    key="feed"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-4"
                  >
                    {crewFeed.length > 0 ? (
                      crewFeed.map((event, idx) => (
                        <div key={event.id || idx} className="flex gap-4 p-4 bg-white/5 rounded-2xl border border-white/10">
                          <div className="w-10 h-10 rounded-full bg-purple-500/10 flex items-center justify-center text-purple-400 shrink-0">
                            <Zap size={18} />
                          </div>
                          <div>
                            <p className="text-sm text-main-text">{event.message}</p>
                            <p className="text-[10px] text-muted-text mt-1">
                              {new Date(event.created_at).toLocaleDateString()} at {new Date(event.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-12 opacity-20">
                        <Zap size={48} className="mx-auto mb-4" />
                        <p className="text-sm font-bold">No recent activity</p>
                      </div>
                    )}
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
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-text" size={18} />
                      <input 
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search crews by name or tag..."
                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-sm text-main-text focus:ring-purple-500 focus:border-purple-500 transition-all"
                      />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {filteredCrews.map(crew => (
                        <CrewItem 
                          key={crew.id} 
                          crew={crew} 
                          userId={user.id} 
                          onSelect={() => onJoinCrew(crew.id)} 
                        />
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Browse Crews Hero */}
          <div className="relative p-12 rounded-[3rem] bg-gradient-to-br from-purple-600/20 via-blue-600/20 to-navy-900 border border-purple-500/30 text-center overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10" />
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
                  onSelect={() => onJoinCrew(crew.id)} 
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

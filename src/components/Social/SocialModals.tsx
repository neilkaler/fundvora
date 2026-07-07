import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, Shield, Trophy, Swords, Target, Calendar, 
  Plus, Search, Send, MoreVertical, LogOut, 
  UserPlus, Crown, Star, Zap, Gift, Trash2, Edit2, 
  Check, Info, AlertCircle, Coins, ArrowRight, 
  Plane, ShoppingBag, ShieldAlert, Users, 
  MessageSquare, Settings, Share2, Download, Copy,
  Image as ImageIcon, Loader2, Flame, Layout, ArrowUpRight
} from 'lucide-react';
import { User, UserStats } from '../../types';
import UserAvatar from './UserAvatar';
import { COLOR_MAP } from './CrewItem';
import { clsx } from 'clsx';
import { cn } from '../../lib/utils';
import { WeeklyRecapCard } from './WeeklyRecapCard';

interface SocialModalsProps {
  user: User;
  userStats: UserStats | null;
  currency: string;
  friends?: User[];
  sentRequests?: any[];
  onSelectUserProfile?: (user: any) => void;
  
  // Invite Modal
  showInviteModal: boolean;
  onCloseInviteModal: () => void;
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  onSearch: (e: React.FormEvent) => void;
  searching: boolean;
  searchResults: User[];
  onSendFriendRequest: (userId: string | number) => void;
  actionLoading: Record<string, boolean>;
  
  // Crew Modals
  showCrewModal: boolean;
  onCloseCrewModal: () => void;
  newCrewName: string;
  onNewCrewNameChange: (name: string) => void;
  newCrewTag: string;
  onNewCrewTagChange: (tag: string) => void;
  newCrewMotto: string;
  onNewCrewMottoChange: (motto: string) => void;
  newCrewIcon: string;
  onNewCrewIconChange: (icon: string) => void;
  newCrewColor: string;
  onNewCrewColorChange: (color: string) => void;
  onCreateCrew: () => void;
  
  showEditCrewModal: boolean;
  onCloseEditCrewModal: () => void;
  editCrewMotto: string;
  onEditCrewMottoChange: (motto: string) => void;
  editCrewIcon: string;
  onEditCrewIconChange: (icon: string) => void;
  editCrewColor: string;
  onEditCrewColorChange: (color: string) => void;
  onUpdateCrew: () => void;
  
  // Challenge Modals
  challengeSelector: { friendId: string | number; friendName: string } | null;
  onCloseChallengeSelector: () => void;
  onCreateChallenge: (friendId: string | number, type: any) => void;
  
  activeQuiz: any;
  onCloseQuiz: () => void;
  onQuizAnswer: (idx: number) => void;
  
  activeSurvivor: any;
  onCloseSurvivor: () => void;
  onSurvivorComplete: (success: boolean) => void;
  
  tauntSelector: any;
  onCloseTauntSelector: () => void;
  userInventory: any[];
  onTauntSelect: (taunt?: string) => void;
  
  // Referral Modal
  showReferralModal: boolean;
  onCloseReferralModal: () => void;
  onCopyReferral: () => void;

  // Recap Modal
  showRecap: boolean;
  onCloseRecap: () => void;
  weeklyRecap: any;
  referralCode: string;

  // New Modals
  selectedUserProfile: User | null;
  onCloseUserProfile: () => void;

  showCrewDetailModal: boolean;
  onCloseCrewDetailModal: () => void;
  selectedCrew: any;
  onJoinCrew: (crewId: string) => void;
  joinLoading: boolean;

  showMemberActionModal: boolean;
  onCloseMemberActionModal: () => void;
  selectedMember: any;
  onMemberAction: (action: 'promote' | 'demote' | 'kick', confirmPresidencyTransfer?: boolean) => void;
  
  showTransferConfirmation: boolean;
  onCloseTransferConfirmation: () => void;
  onConfirmTransfer: () => void;
  
  // Leave Crew
  showLeaveConfirm?: boolean;
  onCloseLeaveConfirm?: () => void;
  onConfirmLeave?: () => void;
  isDisbanding?: boolean;

  myRole?: string;
  duelResult: any;
  onCloseDuelResult: () => void;
  onShareResult?: () => void;
  onDownloadResult?: () => void;
}

export const CREW_ICONS = ['🛡️', '⚔️', '💰', '⚡', '🔥', '👑', '💎', '🌟', '🚀', '🎮', '🎯', '🍕', '🍔', '🍦', '🧠', '🪙', '🌕', '🔒', '🧱', '🌐'];
export const CREW_COLORS = [
  "bg-blue-500", "bg-emerald-500", "bg-purple-600", "bg-yellow-400",
  "bg-red-600", "bg-pink-500", "bg-indigo-600", "bg-slate-600", "bg-black", "bg-white"
];

export const SocialModals = React.memo(({
  user,
  userStats,
  currency,
  
  showInviteModal,
  onCloseInviteModal,
  searchQuery,
  onSearchQueryChange,
  onSearch,
  searching,
  searchResults,
  onSendFriendRequest,
  actionLoading,

  showReferralModal,
  onCloseReferralModal,
  onCopyReferral,
  
  showCrewModal,
  onCloseCrewModal,
  newCrewName,
  onNewCrewNameChange,
  newCrewTag,
  onNewCrewTagChange,
  newCrewMotto,
  onNewCrewMottoChange,
  newCrewIcon,
  onNewCrewIconChange,
  newCrewColor,
  onNewCrewColorChange,
  onCreateCrew,
  
  showEditCrewModal,
  onCloseEditCrewModal,
  editCrewMotto,
  onEditCrewMottoChange,
  editCrewIcon,
  onEditCrewIconChange,
  editCrewColor,
  onEditCrewColorChange,
  onUpdateCrew,
  
  challengeSelector,
  onCloseChallengeSelector,
  onCreateChallenge,
  
  activeQuiz,
  onCloseQuiz,
  onQuizAnswer,
  activeSurvivor,
  onCloseSurvivor,
  onSurvivorComplete,
  
  tauntSelector,
  onCloseTauntSelector,
  userInventory,
  onTauntSelect,
  
  showRecap,
  onCloseRecap,
  weeklyRecap,
  referralCode,

  selectedUserProfile,
  onCloseUserProfile,

  showCrewDetailModal,
  onCloseCrewDetailModal,
  selectedCrew,
  onJoinCrew,
  joinLoading,

  showMemberActionModal,
  onCloseMemberActionModal,
  selectedMember,
  onMemberAction,

  showTransferConfirmation,
  onCloseTransferConfirmation,
  onConfirmTransfer,
  
  showLeaveConfirm,
  onCloseLeaveConfirm,
  onConfirmLeave,
  isDisbanding,
  myRole,
  duelResult,
  onCloseDuelResult,
  onShareResult,
  onDownloadResult,

  friends = [],
  sentRequests = [],
  onSelectUserProfile
}: SocialModalsProps) => {
  return (
    <>
      {/* Member Action Modal */}
      <AnimatePresence>
        {showMemberActionModal && selectedMember && (
          <div key="member-action-modal" className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-main-bg/90 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-sm bg-navy-900 border border-white/10 rounded-[2.5rem] p-8 relative overflow-hidden shadow-2xl"
            >
              <button 
                onClick={onCloseMemberActionModal}
                className="absolute top-6 right-6 text-muted-text hover:text-main-text z-50 p-2 rounded-full hover:bg-white/5"
              >
                <X size={20} />
              </button>

              <div className="flex flex-col items-center text-center relative z-10">
                <div className="mb-4">
                  <UserAvatar user={selectedMember.user} size="lg" />
                </div>
                
                <h3 className="text-2xl font-display font-bold text-main-text mb-1">
                  {selectedMember.user?.username || 'Member'}
                </h3>
                <p className="text-muted-text text-sm mb-6">
                  Current Role: <span className="text-blue-400 font-bold uppercase tracking-wider">{selectedMember.role?.trim()}</span>
                </p>

                <div className="w-full space-y-3">
                  {(() => {
                    const memberRoleLower = (selectedMember.role || 'Member').trim().toLowerCase();
                    const myRoleLower = (myRole || 'Member').trim().toLowerCase();
                    const isPromotable = memberRoleLower !== 'president';
                    const isDemotable = memberRoleLower !== 'member';
                    
                    const canNotPromote = 
                      (myRoleLower === 'vice president' && (memberRoleLower === 'vice president' || memberRoleLower === 'executive')) ||
                      (memberRoleLower === 'president' || memberRoleLower === 'founder') ||
                      (memberRoleLower === 'vice president' && (myRoleLower !== 'president' && myRoleLower !== 'founder'));
                    
                    return (
                      <>
                        {isPromotable && !canNotPromote && (
                          <button
                            onClick={() => onMemberAction('promote')}
                            className="w-full py-4 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-2xl font-bold hover:bg-emerald-500 hover:text-white transition-all flex items-center justify-center gap-2"
                          >
                            <ArrowUpRight size={18} />
                            Promote to {
                              memberRoleLower === 'member' ? 'Executive' :
                              memberRoleLower === 'executive' ? 'Vice President' :
                              'President'
                            }
                          </button>
                        )}

                        {isDemotable && (
                          <button
                            onClick={() => onMemberAction('demote')}
                            className="w-full py-4 bg-amber-500/10 text-amber-500 border border-amber-500/20 rounded-2xl font-bold hover:bg-amber-500 hover:text-white transition-all flex items-center justify-center gap-2"
                          >
                            <LogOut size={18} className="rotate-180" />
                            Demote to {
                              memberRoleLower === 'president' ? 'Vice President' :
                              memberRoleLower === 'vice president' ? 'Executive' :
                              'Member'
                            }
                          </button>
                        )}
                      </>
                    );
                  })()}

                  <button
                    onClick={() => onMemberAction('kick')}
                    className="w-full py-4 bg-red-500/10 text-red-500 border border-red-500/20 rounded-2xl font-bold hover:bg-red-500 hover:text-white transition-all flex items-center justify-center gap-2"
                  >
                    <Trash2 size={18} />
                    Kick from Crew
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Transfer Presidency Confirmation Modal */}
      <AnimatePresence>
        {showTransferConfirmation && selectedMember && (
          <div key="transfer-confirmation-modal" className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-navy-950/98 backdrop-blur-3xl transition-all duration-700">
            {/* Extreme Ambient Red Glow from Edges */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 pointer-events-none"
            >
              {/* Massive layers of intense glow */}
              <div className="absolute inset-0 shadow-[inset_0_0_400px_80px_rgba(239,68,68,0.9)] animate-pulse" />
              <div className="absolute inset-0 shadow-[inset_0_0_200px_rgba(239,68,68,0.7)]" />
              <div className="absolute top-0 left-0 w-full h-96 bg-gradient-to-b from-red-600/60 to-transparent" />
              <div className="absolute bottom-0 left-0 w-full h-96 bg-gradient-to-t from-red-600/60 to-transparent" />
              <div className="absolute top-0 left-0 h-full w-96 bg-gradient-to-r from-red-600/60 to-transparent" />
              <div className="absolute top-0 right-0 h-full w-96 bg-gradient-to-l from-red-600/60 to-transparent" />
              
              {/* Intense flickering spotlight effects */}
              <motion.div 
                animate={{ opacity: [0.3, 0.7, 0.3] }}
                transition={{ duration: 0.3, repeat: Infinity }}
                className="absolute inset-0 bg-red-600/20" 
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.8, y: 50 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: 50 }}
              transition={{ type: 'spring', damping: 15 }}
              className="w-full max-w-sm bg-navy-900 border-[3px] border-red-500 rounded-[3rem] p-10 relative overflow-hidden shadow-[0_0_120px_rgba(239,68,68,0.5)] z-10"
            >
              <div className="absolute inset-0 bg-red-600/10 animate-pulse pointer-events-none" />
              
              <div className="flex flex-col items-center text-center relative z-10">
                <div className="w-20 h-20 bg-red-500/10 rounded-3xl flex items-center justify-center mb-6 text-red-500 animate-bounce ring-4 ring-red-500/20">
                  <ShieldAlert size={40} />
                </div>
                
                <h3 className="text-3xl font-display font-black text-red-500 mb-4 leading-tight uppercase tracking-tighter">
                  CRITICAL WARNING
                </h3>
                
                <p className="text-main-text text-sm mb-8 leading-relaxed font-bold">
                  Promoting a Vice President to President will transfer control of the crew to them. 
                  <br /><br />
                  <span className="text-red-400 font-extrabold uppercase">You will become Vice President. THIS IS IRREVERSIBLE.</span> 
                  <br />
                  They will own the crew. You will lose control.
                </p>

                <div className="w-full space-y-3">
                  <button
                    onClick={onConfirmTransfer}
                    className="w-full py-5 bg-red-500 text-white rounded-2xl font-black text-lg hover:bg-red-600 transition-all shadow-[0_0_30px_rgba(239,68,68,0.4)] active:scale-95"
                  >
                    YES, TRANSFER CONTROL
                  </button>
                  <button
                    onClick={onCloseTransferConfirmation}
                    className="w-full py-4 bg-white/5 text-muted-text rounded-2xl font-bold hover:bg-white/10 transition-all uppercase tracking-widest text-xs"
                  >
                    Hold on, Cancel!
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Leave/Disband Crew Confirmation Modal */}
      <AnimatePresence>
        {showLeaveConfirm && (
          <div key="leave-crew-modal" className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-navy-950/95 backdrop-blur-xl transition-all duration-500">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-sm bg-navy-900 border border-white/10 rounded-[2.5rem] p-8 relative overflow-hidden shadow-2xl"
            >
              <div className="absolute -top-24 -right-24 w-48 h-48 bg-red-500/10 blur-[100px] rounded-full animate-pulse" />
              
              <div className="flex flex-col items-center text-center relative z-10">
                <div className="w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center mb-6 text-red-500">
                  <LogOut size={32} />
                </div>
                
                <h3 className="text-2xl font-display font-bold text-main-text mb-4">
                  {isDisbanding ? 'Disband Crew' : 'Leave Crew'}?
                </h3>
                
                <p className="text-muted-text text-sm mb-8 leading-relaxed">
                  {isDisbanding 
                    ? "Are you sure? This will permanently delete the crew, all progress, and all history. This action cannot be undone."
                    : "Are you sure you want to leave this crew? You will lose access to team chat and weekly rewards."}
                </p>

                <div className="w-full space-y-3">
                  <button
                    onClick={onConfirmLeave}
                    className="w-full py-4 bg-red-500 text-white rounded-2xl font-bold hover:bg-red-600 transition-all active:scale-95"
                  >
                    YES, {isDisbanding ? 'DISBAND' : 'LEAVE'}
                  </button>
                  <button
                    onClick={onCloseLeaveConfirm}
                    className="w-full py-4 bg-white/5 text-muted-text rounded-2xl font-bold hover:bg-white/10 transition-all"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Crew Detail Modal */}
      <AnimatePresence>
        {showCrewDetailModal && selectedCrew && (
          <div key="crew-detail-modal" className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-main-bg/90 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-md bg-navy-900 border border-white/10 rounded-[2.5rem] p-8 relative overflow-hidden shadow-2xl"
            >
              <button 
                onClick={onCloseCrewDetailModal}
                className="absolute top-6 right-6 text-muted-text hover:text-main-text z-50 p-2 rounded-full hover:bg-white/5"
              >
                <X size={20} />
              </button>

              <div className="flex flex-col items-center text-center relative z-10">
                <div className={cn(
                  "w-24 h-24 rounded-3xl flex items-center justify-center text-5xl border mb-6 shadow-xl overflow-hidden bg-main-text/5",
                  COLOR_MAP[selectedCrew.banner_url || 'bg-blue-500']?.border || 'border-blue-400/20'
                )}>
                  {(selectedCrew.badge_url || selectedCrew.badge) ? (
                    (selectedCrew.badge_url?.startsWith('http') || selectedCrew.badge?.startsWith('http') || selectedCrew.badge_url?.startsWith('/') || selectedCrew.badge?.startsWith('/')) ? (
                      <img 
                        src={selectedCrew.badge_url || selectedCrew.badge} 
                        alt={selectedCrew.name} 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <span>{selectedCrew.badge_url || selectedCrew.badge}</span>
                    )
                  ) : '🛡️'}
                </div>

                <h3 className="text-3xl font-display font-bold text-main-text mb-1">
                  {selectedCrew.name}
                </h3>
                <div className="mb-4">
                  <span className={cn(
                    "text-[10px] font-black uppercase tracking-[0.2em] px-3 py-1 rounded bg-white/5 border border-white/10",
                    COLOR_MAP[selectedCrew.banner_url || 'bg-blue-500']?.text || 'text-blue-400'
                  )}>
                    {selectedCrew.tag}
                  </span>
                </div>
                
                <p className="text-muted-text text-sm italic mb-8 max-w-xs px-4">
                  "{selectedCrew.motto || 'No motto set'}"
                </p>

                <div className="w-full grid grid-cols-2 gap-3 mb-8">
                  <div className="p-4 bg-white/5 rounded-2xl border border-white/10 flex flex-col items-center">
                    <p className="text-[10px] font-bold text-muted-text uppercase tracking-widest mb-1">XP</p>
                    <div className="flex items-center gap-1">
                      <Trophy className="text-gold" size={14} />
                      <span className="text-xl font-display font-bold text-main-text">{selectedCrew.xp?.toLocaleString() || 0}</span>
                    </div>
                  </div>
                  <div className="p-4 bg-white/5 rounded-2xl border border-white/10 flex flex-col items-center">
                    <p className="text-[10px] font-bold text-muted-text uppercase tracking-widest mb-1">Members</p>
                    <div className="flex items-center gap-1">
                      <Users className="text-blue-400" size={14} />
                      <span className="text-xl font-display font-bold text-main-text">
                        {selectedCrew.memberCount !== undefined ? selectedCrew.memberCount : (selectedCrew.members?.length || 0)}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => onJoinCrew(selectedCrew.id)}
                  disabled={joinLoading}
                  className="w-full py-4 bg-gold text-navy-900 rounded-2xl font-bold hover:opacity-90 transition-all flex items-center justify-center gap-2 shadow-lg shadow-gold/20 disabled:opacity-50"
                >
                  {joinLoading ? <Loader2 className="animate-spin" size={18} /> : <Plus size={18} />}
                  Join Crew
                </button>

                {/* Members List Section */}
                {(selectedCrew.members?.length > 0) && (
                  <div className="w-full mt-8 text-left">
                    <h4 className="text-xs font-bold text-muted-text uppercase tracking-widest mb-4 px-2">Crew Members</h4>
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                      {[...(selectedCrew.members || [])].sort((a: any, b: any) => {
                        const priority: Record<string, number> = { 'President': 0, 'Founder': 0, 'Vice President': 1, 'Executive': 2, 'Member': 3, 'member': 3 };
                        const pA = priority[a.role] ?? 99;
                        const pB = priority[b.role] ?? 99;
                        if (pA !== pB) return pA - pB;
                        const aXP = a.user?.xp || a.xp || 0;
                        const bXP = b.user?.xp || b.xp || 0;
                        return bXP - aXP;
                      }).map((member: any) => {
                        const isFriend = friends.some(f => f.id === member.user_id);
                        const isSent = sentRequests.some(r => r.receiver_id === member.user_id && r.status === 'pending');
                        const isSelf = member.user_id === user.id;

                        return (
                          <div 
                            key={member.user_id} 
                            className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/5 hover:border-white/10 transition-all"
                          >
                            <div 
                              className="flex items-center gap-3 cursor-pointer"
                              onClick={() => onSelectUserProfile?.({
                                ...member.user,
                                id: member.user_id,
                                streak_days: member.user?.streak_days || 0,
                                xp: member.user?.xp || 0,
                                crew: {
                                  name: selectedCrew.name,
                                  tag: selectedCrew.tag,
                                  badge_url: selectedCrew.badge_url
                                }
                              })}
                            >
                              <UserAvatar user={member.user} size="sm" />
                              <div>
                                <p className="text-sm font-bold text-main-text leading-none mb-1">
                                  {member.user?.display_name || member.user?.username || 'User'}
                                </p>
                                <div className="flex items-center gap-2">
                                  <p className="text-[10px] text-muted-text uppercase tracking-widest leading-none">{member.role}</p>
                                  {member.user?.streak_days > 0 && (
                                    <div className="flex items-center gap-0.5 px-1.5 py-0.5 bg-orange-500/10 rounded-full">
                                      <Flame size={8} className="fill-orange-500 text-orange-500" />
                                      <span className="text-[8px] font-bold text-orange-500">{member.user.streak_days}</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>

                            {!isFriend && !isSent && !isSelf && (
                              <button
                                onClick={() => onSendFriendRequest(member.user_id)}
                                disabled={actionLoading[member.user_id]}
                                className="p-2 bg-white/5 hover:bg-white/10 rounded-lg text-muted-text hover:text-gold transition-all"
                                title="Add Friend"
                              >
                                {actionLoading[member.user_id] ? (
                                  <Loader2 size={14} className="animate-spin" />
                                ) : (
                                  <Plus size={14} />
                                )}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Referral Modal */}
      <AnimatePresence>
        {showReferralModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-main-bg/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm bg-navy-900 border border-white/10 rounded-[2.5rem] p-8 shadow-2xl relative text-center"
            >
              <button 
                onClick={onCloseReferralModal} 
                className="absolute top-6 right-6 text-muted-text hover:text-main-text"
              >
                <X size={24} />
              </button>
              
              <div className="w-20 h-20 bg-gold/10 rounded-3xl flex items-center justify-center mx-auto mb-6 text-gold">
                <Gift size={40} />
              </div>

              <h3 className="text-2xl font-display font-bold text-main-text mb-2">Invite Friends</h3>
              <p className="text-muted-text text-sm mb-8">
                Share your referral code and get bonuses when your friends join Fundvora!
              </p>

              <div className="bg-white/5 border border-white/10 rounded-2xl p-6 mb-8">
                <span className="text-[10px] font-bold text-muted-text uppercase tracking-[0.2em] block mb-2">Your Referral Code</span>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-3xl font-mono font-bold text-main-text tracking-wider">{referralCode}</span>
                  <button 
                    onClick={onCopyReferral}
                    className="p-3 bg-gold text-navy-900 rounded-xl hover:scale-105 transition-all shadow-lg shadow-gold/20"
                  >
                    <Copy size={20} />
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <button 
                  onClick={onCopyReferral}
                  className="w-full py-4 bg-gold text-navy-900 font-bold rounded-2xl hover:opacity-90 transition-all flex items-center justify-center gap-2"
                >
                  <Share2 size={18} />
                  Share Referral Code
                </button>
                <button 
                  onClick={() => {
                    onCloseReferralModal();
                    // Optional: open the find friends modal
                  }}
                  className="w-full py-4 bg-white/5 text-main-text font-bold rounded-2xl hover:bg-white/10 transition-all"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Invite Friends Modal (Search User) */}
      <AnimatePresence>
        {showInviteModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-main-bg/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-navy-900 border border-white/10 rounded-[2.5rem] p-8 shadow-2xl relative"
            >
              <button onClick={onCloseInviteModal} className="absolute top-6 right-6 text-muted-text hover:text-main-text">
                <X size={24} />
              </button>
              <h3 className="text-2xl font-display font-bold text-main-text mb-6">Find Friends</h3>
              <form onSubmit={onSearch} className="relative mb-8">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-text" size={18} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchQueryChange(e.target.value)}
                  placeholder="Username..."
                  className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-sm text-main-text focus:ring-gold focus:border-gold transition-all"
                />
              </form>
              <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                {searching ? (
                  <div className="flex flex-col items-center py-12 opacity-50">
                    <Loader2 className="animate-spin mb-4" size={32} />
                    <p className="text-sm">Searching for users...</p>
                  </div>
                ) : searchResults.length > 0 ? (
                  searchResults.map(result => (
                    <div key={result.id} className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/10">
                      <div className="flex items-center gap-3">
                        <UserAvatar user={result} size="sm" />
                        <div>
                          <p className="text-sm font-bold text-main-text">{result.display_name || result.username}</p>
                          <p className="text-[10px] text-muted-text">@{result.username}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => onSendFriendRequest(result.id as string)}
                        disabled={actionLoading[result.id as string]}
                        className="px-4 py-2 bg-gold text-navy-900 text-xs font-bold rounded-lg hover:bg-yellow-400 transition-all disabled:opacity-50"
                      >
                        {actionLoading[result.id as string] ? 'Sending...' : 'Add'}
                      </button>
                    </div>
                  ))
                ) : searchQuery.length >= 2 ? (
                  <p className="text-center py-12 text-muted-text text-sm italic">No users found matching "{searchQuery}"</p>
                ) : (
                  <div className="text-center py-12 opacity-20">
                    <Users size={48} className="mx-auto mb-4" />
                    <p className="text-sm font-bold">Search for friends to start competing</p>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Create Crew Modal */}
      <AnimatePresence>
        {showCrewModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-main-bg/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-navy-900 border border-white/10 rounded-[2.5rem] p-8 shadow-2xl relative"
            >
              <button onClick={onCloseCrewModal} className="absolute top-6 right-6 text-muted-text hover:text-main-text">
                <X size={24} />
              </button>
              <h3 className="text-2xl font-display font-bold text-main-text mb-6">Create New Crew</h3>
              <div className="space-y-6">
                <div>
                  <label className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-2">Crew Name</label>
                  <input
                    type="text"
                    value={newCrewName}
                    onChange={(e) => onNewCrewNameChange(e.target.value)}
                    placeholder="The Money Makers"
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-sm text-main-text focus:ring-gold focus:border-gold transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-2">Crew Tag (3-4 letters)</label>
                  <input
                    type="text"
                    value={newCrewTag}
                    onChange={(e) => onNewCrewTagChange(e.target.value.toUpperCase())}
                    placeholder="RICH"
                    maxLength={4}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-sm text-main-text focus:ring-gold focus:border-gold transition-all font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-2">Motto</label>
                  <input
                    type="text"
                    value={newCrewMotto}
                    onChange={(e) => onNewCrewMottoChange(e.target.value)}
                    placeholder="Saving together, winning together."
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-sm text-main-text focus:ring-gold focus:border-gold transition-all"
                  />
                </div>
                <div className="space-y-6">
                  <div>
                    <label className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-2">Icon</label>
                    <div className="flex gap-2 flex-wrap max-h-32 overflow-y-auto p-1 custom-scrollbar">
                      {CREW_ICONS.map(icon => (
                        <button
                          key={icon}
                          onClick={() => onNewCrewIconChange(icon)}
                          className={clsx(
                            "w-10 h-10 rounded-lg flex items-center justify-center text-xl transition-all border border-white/10",
                            newCrewIcon === icon ? "bg-gold text-navy-900 border-gold" : "bg-white/5 hover:bg-white/10"
                          )}
                        >
                          {icon}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-2">Color</label>
                    <div className="flex gap-2 flex-wrap">
                      {CREW_COLORS.map(color => (
                        <button
                          key={color}
                          onClick={() => onNewCrewColorChange(color)}
                          className={clsx(
                            "w-7 h-7 rounded-full transition-all border-2",
                            newCrewColor === color ? "border-gold scale-110 shadow-[0_0_10px_rgba(212,175,55,0.5)]" : "border-white/20",
                            color
                          )}
                        />
                      ))}
                    </div>
                  </div>
                </div>
                <button
                  onClick={onCreateCrew}
                  disabled={!newCrewName || !newCrewTag}
                  className="w-full py-4 bg-gold text-navy-900 font-bold rounded-2xl hover:opacity-90 transition-all shadow-lg shadow-gold/20 disabled:opacity-50"
                >
                  Create Crew
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Crew Modal */}
      <AnimatePresence>
        {showEditCrewModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-main-bg/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-navy-900 border border-white/10 rounded-[2.5rem] p-8 shadow-2xl relative"
            >
              <button onClick={onCloseEditCrewModal} className="absolute top-6 right-6 text-muted-text hover:text-main-text">
                <X size={24} />
              </button>
              <h3 className="text-2xl font-display font-bold text-main-text mb-6">Edit Crew Details</h3>
              <div className="space-y-6">
                <div>
                  <label className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-2">Motto</label>
                  <input
                    type="text"
                    value={editCrewMotto}
                    onChange={(e) => onEditCrewMottoChange(e.target.value)}
                    placeholder="Saving together, winning together."
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-sm text-main-text focus:ring-gold focus:border-gold transition-all"
                  />
                </div>
                <div className="space-y-6">
                  <div>
                    <label className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-2">Icon</label>
                    <div className="flex gap-2 flex-wrap max-h-32 overflow-y-auto p-1 custom-scrollbar">
                      {CREW_ICONS.map(icon => (
                        <button
                          key={icon}
                          onClick={() => onEditCrewIconChange(icon)}
                          className={clsx(
                            "w-12 h-12 rounded-xl flex items-center justify-center text-2xl transition-all border",
                            editCrewIcon === icon ? "bg-white/10 text-white border-gold shadow-lg ring-2 ring-gold/50" : "bg-white/5 hover:bg-white/10 border-white/5"
                          )}
                        >
                          {icon}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-2">Color</label>
                    <div className="flex gap-2 flex-wrap">
                      {CREW_COLORS.map(color => (
                        <button
                          key={color}
                          onClick={() => onEditCrewColorChange(color)}
                          className={clsx(
                            "w-7 h-7 rounded-full transition-all border-2",
                            editCrewColor === color ? "border-gold scale-110 shadow-[0_0_10px_rgba(212,175,55,0.5)]" : "border-white/20",
                            color
                          )}
                        />
                      ))}
                    </div>
                  </div>
                </div>
                <button
                  onClick={onUpdateCrew}
                  className="w-full py-4 bg-gold text-navy-900 font-bold rounded-2xl hover:opacity-90 transition-all shadow-lg shadow-gold/20"
                >
                  Save Changes
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Duel Result Modal */}
      <AnimatePresence>
        {challengeSelector && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-main-bg/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-navy-900 border border-white/10 rounded-[2.5rem] p-8 shadow-2xl relative"
            >
              <button onClick={onCloseChallengeSelector} className="absolute top-6 right-6 text-muted-text hover:text-main-text">
                <X size={24} />
              </button>
              <h3 className="text-2xl font-display font-bold text-main-text mb-2">Challenge Friend</h3>
              <p className="text-muted-text text-sm mb-8">Choose a duel type for <span className="text-gold font-bold">{challengeSelector.friendName}</span></p>
              
              <div className="grid grid-cols-1 gap-4">
                {[
                  { id: 'quiz', label: 'Finance Quiz', icon: Zap, color: 'text-yellow-400', bg: 'bg-yellow-400/10', desc: '5 rapid-fire financial questions' }
                ].map(type => (
                  <button
                    key={type.id}
                    onClick={() => onCreateChallenge(challengeSelector.friendId, type.id as any)}
                    className="flex items-center gap-4 p-4 bg-white/5 border border-white/10 rounded-2xl hover:bg-white/10 transition-all text-left group"
                  >
                    <div className={clsx("w-12 h-12 rounded-xl flex items-center justify-center shrink-0", type.bg, type.color)}>
                      <type.icon size={24} />
                    </div>
                    <div>
                      <p className="font-bold text-main-text group-hover:text-gold transition-colors">{type.label}</p>
                      <p className="text-xs text-muted-text">{type.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Quiz Duel Modal */}
      <AnimatePresence>
        {activeQuiz && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-navy-950/95 backdrop-blur-xl">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="w-full max-w-lg bg-navy-900 border border-white/10 rounded-[3rem] p-10 shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-white/10">
                <motion.div 
                  className="h-full bg-gold"
                  initial={{ width: 0 }}
                  animate={{ width: `${((activeQuiz.currentIndex + 1) / activeQuiz.questions.length) * 100}%` }}
                />
              </div>

              <div className="flex justify-between items-center mb-12">
                <span className="text-xs font-black text-gold uppercase tracking-[0.3em]">Question {activeQuiz.currentIndex + 1}/{activeQuiz.questions.length}</span>
                <span className="text-xs font-black text-emerald-400 uppercase tracking-[0.3em]">Score: {activeQuiz.score}</span>
              </div>

              <h3 className="text-2xl font-display font-bold text-main-text mb-10 leading-tight">
                {activeQuiz.questions[activeQuiz.currentIndex].question || activeQuiz.questions[activeQuiz.currentIndex].q}
              </h3>

              <div className="grid grid-cols-1 gap-4">
                {(activeQuiz.questions[activeQuiz.currentIndex].options || activeQuiz.questions[activeQuiz.currentIndex].a || []).map((option: string, idx: number) => (
                  <button
                    key={idx}
                    onClick={() => onQuizAnswer(idx)}
                    className="p-5 text-left bg-white/5 border border-white/10 rounded-2xl hover:bg-gold hover:text-navy-900 hover:border-gold transition-all font-bold group"
                  >
                    <span className="text-gold group-hover:text-navy-900 mr-4 opacity-50">#</span>
                    {option}
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Taunt Selector Modal */}
      <AnimatePresence>
        {tauntSelector && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-navy-950/95 backdrop-blur-xl">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-md bg-navy-900 border border-white/10 rounded-[3rem] p-10 shadow-2xl text-center"
            >
              <Zap className="mx-auto text-gold mb-6" size={48} />
              <h3 className="text-2xl font-display font-bold text-main-text mb-2">Duel Complete!</h3>
              <p className="text-muted-text mb-8">Your score: <span className="text-gold font-bold">{tauntSelector.score}</span></p>
              
              <div className="space-y-4 mb-8">
                <p className="text-xs font-bold text-muted-text uppercase tracking-widest">Send a Taunt?</p>
                <div className="grid grid-cols-2 gap-3">
                  {userInventory.length > 0 ? (
                    userInventory.map((item: any) => (
                      <button
                        key={item.id}
                        onClick={() => onTauntSelect(item.name)}
                        className="p-3 bg-white/5 border border-white/10 rounded-xl text-xs font-bold text-main-text hover:bg-gold hover:text-navy-900 hover:border-gold transition-all"
                      >
                        {item.name}
                      </button>
                    ))
                  ) : (
                    <p className="col-span-2 text-[10px] text-muted-text italic">No taunts in inventory. Buy some in the shop!</p>
                  )}
                </div>
              </div>

              <button
                onClick={() => onTauntSelect()}
                className="w-full py-4 bg-white/5 text-muted-text font-bold rounded-2xl hover:bg-white/10 transition-all"
              >
                Skip Taunt & Finish
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* User Profile Modal */}
      <AnimatePresence>
        {selectedUserProfile && (
          <div key="user-profile-modal" className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-main-bg/90 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-xs bg-navy-900 border border-white/10 rounded-[2.5rem] p-8 relative overflow-hidden shadow-2xl"
            >
              <div className="absolute -top-24 -right-24 w-48 h-48 bg-gold/20 rounded-full blur-3xl opacity-50" />
              <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-blue-500/20 rounded-full blur-3xl opacity-50" />

              <button 
                onClick={onCloseUserProfile}
                className="absolute top-6 right-6 text-muted-text hover:text-main-text z-50 p-2 rounded-full hover:bg-white/5"
              >
                <X size={20} />
              </button>

              <div className="flex flex-col items-center text-center relative z-10">
                <div className="mb-6">
                  <UserAvatar user={selectedUserProfile} size="xl" />
                </div>

                <h3 className="text-2xl font-display font-bold text-main-text mb-1">
                  {selectedUserProfile.display_name || selectedUserProfile.username}
                </h3>
                {selectedUserProfile.display_name && (
                  <p className="text-xs text-muted-text font-mono mb-4">@{selectedUserProfile.username}</p>
                )}
                
                {selectedUserProfile.current_title && (
                  <div className="px-4 py-1 bg-gold/10 border border-gold/20 rounded-full mb-4">
                    <span className="text-[10px] font-black text-gold uppercase tracking-[0.2em]">
                      {selectedUserProfile.current_title}
                    </span>
                  </div>
                )}

                <div className="flex items-center gap-2 mb-6 bg-orange-500/10 px-4 py-2 rounded-2xl border border-orange-500/20">
                  <Flame className="text-orange-500" size={18} />
                  <span className="text-main-text font-bold">{(selectedUserProfile as any).streak_days || 0} Day Streak</span>
                </div>

                <div className="w-full space-y-4">
                  <div className="grid grid-cols-3 gap-2">
                    <div className="p-3 bg-white/5 rounded-2xl border border-white/10 flex flex-col items-center">
                      <p className="text-[7px] font-bold text-muted-text uppercase tracking-widest mb-1">XP</p>
                      <div className="flex items-center gap-1">
                        <Zap className="text-gold" size={12} />
                        <span className="text-base font-display font-bold text-main-text">{(selectedUserProfile as any).xp?.toLocaleString() || 0}</span>
                      </div>
                    </div>
                    <div className="p-3 bg-white/5 rounded-2xl border border-white/10 flex flex-col items-center">
                      <p className="text-[7px] font-bold text-muted-text uppercase tracking-widest mb-1">Duel Wins</p>
                      <div className="flex items-center gap-1">
                        <Trophy className="text-gold" size={12} />
                        <span className="text-base font-display font-bold text-main-text">{(selectedUserProfile as any).duel_wins || 0}</span>
                      </div>
                    </div>
                    <div className="p-3 bg-white/5 rounded-2xl border border-white/10 flex flex-col items-center">
                      <p className="text-[7px] font-bold text-muted-text uppercase tracking-widest mb-1">Rank</p>
                      <div className="flex items-center gap-1">
                        <Layout className="text-blue-400" size={12} />
                        <span className="text-base font-display font-bold text-main-text">#{(selectedUserProfile as any).rank || '-'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                    <p className="text-[10px] font-bold text-muted-text uppercase tracking-widest mb-2">Current Crew</p>
                    {(selectedUserProfile as any).crew ? (
                      <div className="flex items-center justify-center gap-2">
                        <span className="text-[10px] font-black px-1.5 py-0.5 bg-blue-500/20 text-blue-400 rounded uppercase">
                          {(selectedUserProfile as any).crew.tag}
                        </span>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-text italic">No Crew</p>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => {
                    onSendFriendRequest(String(selectedUserProfile.id));
                    onCloseUserProfile();
                  }}
                  className="w-full mt-8 py-4 bg-gold text-navy-900 rounded-2xl font-bold hover:opacity-90 transition-all flex items-center justify-center gap-2"
                >
                  <UserPlus size={18} />
                  Add Friend
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Weekly Recap Modal */}
      <AnimatePresence>
        {showRecap && weeklyRecap && (
          <WeeklyRecapCard 
            recap={weeklyRecap} 
            onClose={onCloseRecap} 
            currency={currency}
          />
        )}
      </AnimatePresence>

      {/* Duel Result Modal */}
      <AnimatePresence>
        {duelResult && (() => {
          const isDraw = Number(duelResult.sender_score) === Number(duelResult.receiver_score);
          const isUserWinner = duelResult.winner_id === user.id;

          const isSender = duelResult.sender_id === user?.id;
          const myName = isSender 
            ? (duelResult.sender?.username || duelResult.sender_username || user?.username || "You")
            : (duelResult.receiver?.username || duelResult.receiver_username || user?.username || "You");

          const opponentName = isSender
            ? (duelResult.receiver?.username || duelResult.receiver_username || "Opponent")
            : (duelResult.sender?.username || duelResult.sender_username || "Opponent");

          let modalTitle = "Defeat";
          let modalSubtitle = "A valuable lesson learned. Try again!";
          let modalColorClass = "bg-red-500/20 text-red-400 shadow-red-500/20";
          let modalIcon = <Trophy size={40} className="text-red-400 opacity-60" />;
          let glowClass = "shadow-[0_0_50px_rgba(239,68,68,0.25)] border-red-500/20";

          if (isDraw) {
            modalTitle = "Draw!";
            modalSubtitle = "It's a tie! Both of you are evenly matched financial geniuses.";
            modalColorClass = "bg-blue-500/20 text-blue-400 shadow-blue-500/20";
            modalIcon = <Swords size={40} className="text-blue-400" />;
            glowClass = "shadow-[0_0_50px_rgba(59,130,246,0.25)] border-blue-500/20";
          } else if (isUserWinner) {
            modalTitle = "Victory!";
            modalSubtitle = "You proved your financial mastery!";
            modalColorClass = "bg-emerald-500/20 text-emerald-400 shadow-emerald-500/20";
            modalIcon = <Trophy size={40} className="text-emerald-400" />;
            glowClass = "shadow-[0_0_60px_rgba(212,175,55,0.45)] border-gold/40";
          }

          return (
            <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-navy-950/90 backdrop-blur-xl">
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ type: "spring", damping: 25, stiffness: 120 }}
                className={cn(
                  "w-full max-w-md bg-navy-900 border rounded-[2.5rem] p-8 relative overflow-hidden text-center transition-all duration-500",
                  glowClass
                )}
                id="duel-transcript"
              >
                {/* Fixed Overlapping Close Button with higher z-index and easy-click margins */}
                <button 
                  onClick={onCloseDuelResult}
                  className="absolute top-4 right-4 text-muted-text hover:text-main-text p-3 rounded-full hover:bg-white/10 z-[130] transition-all flex items-center justify-center cursor-pointer h-11 w-11"
                  id="close-duel-result-btn"
                >
                  <X size={24} />
                </button>

                <div className="relative z-10 pt-4">
                  <div className={cn(
                    "w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg",
                    modalColorClass
                  )}>
                    {modalIcon}
                  </div>

                  <h3 className="text-3xl font-display font-bold text-main-text mb-2">
                    {modalTitle}
                  </h3>
                  <p className="text-muted-text mb-8">
                    {modalSubtitle}
                  </p>

                  <div className="grid grid-cols-2 gap-4 mb-8">
                    <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                      <span className="text-[10px] font-bold text-muted-text uppercase tracking-widest block mb-1 truncate">{myName}</span>
                      <span className="text-2xl font-display font-bold text-main-text shadow-sm">
                        {duelResult.sender_id === user.id ? duelResult.sender_score : duelResult.receiver_score}
                      </span>
                    </div>
                    <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                      <span className="text-[10px] font-bold text-muted-text uppercase tracking-widest block mb-1 truncate">{opponentName}</span>
                      <span className="text-2xl font-display font-bold text-main-text shadow-sm">
                        {duelResult.sender_id === user.id ? duelResult.receiver_score : duelResult.sender_score}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3">
                    <button
                      onClick={onDownloadResult}
                      className="w-full py-4 bg-gold text-navy-900 rounded-2xl font-bold hover:scale-[1.02] hover:bg-gold/90 transition-all flex items-center justify-center gap-2 h-14"
                    >
                      <Download size={18} />
                      Download Transcript
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          );
        })()}
      </AnimatePresence>
    </>
  );
});

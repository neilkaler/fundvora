import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, Shield, Trophy, Swords, Target, Calendar, 
  Plus, Search, Send, MoreVertical, LogOut, 
  UserPlus, Crown, Star, Zap, Gift, Trash2, Edit2, 
  Check, Info, AlertCircle, Coins, ArrowRight, 
  Plane, ShoppingBag, ShieldAlert, Users, 
  MessageSquare, Settings, Share2, Download, 
  Image as ImageIcon, Loader2, Flame, Layout
} from 'lucide-react';
import { User, UserStats } from '../../types';
import UserAvatar from './UserAvatar';
import { clsx } from 'clsx';
import { cn } from '../../lib/utils';

interface SocialModalsProps {
  user: User;
  userStats: UserStats | null;
  currency: string;
  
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
  
  showCrewInviteModal: boolean;
  onCloseCrewInviteModal: () => void;
  friends: User[];
  myCrew: any;
  onInviteToCrew: (friendId: string | number) => void;
  
  // Challenge Modals
  challengeSelector: { friendId: string | number; friendName: string } | null;
  onCloseChallengeSelector: () => void;
  onCreateChallenge: (friendId: string | number, type: any) => void;
  
  activeQuiz: any;
  onCloseQuiz: () => void;
  onQuizAnswer: (idx: number) => void;
  
  activeBudgetGame: any;
  onCloseBudgetGame: () => void;
  onBudgetSubmit: (score: number) => void;
  onBudgetSelectionToggle: (name: string) => void;
  
  activeSurvivor: any;
  onCloseSurvivor: () => void;
  onSurvivorComplete: (success: boolean) => void;
  
  tauntSelector: any;
  onCloseTauntSelector: () => void;
  userInventory: any[];
  onTauntSelect: (taunt?: string) => void;
  
  // Recap Modal
  showRecap: boolean;
  onCloseRecap: () => void;
  weeklyRecap: any;
  referralCode: string;

  // New Modals
  selectedUserProfile: User | null;
  onCloseUserProfile: () => void;

  duelResult: any;
  onCloseDuelResult: () => void;
  onShareResult?: () => void;
  onDownloadResult?: () => void;
}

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
  
  showCrewInviteModal,
  onCloseCrewInviteModal,
  friends,
  onInviteToCrew,
  
  challengeSelector,
  onCloseChallengeSelector,
  onCreateChallenge,
  
  activeQuiz,
  onCloseQuiz,
  onQuizAnswer,
  
  activeBudgetGame,
  onCloseBudgetGame,
  onBudgetSubmit,
  onBudgetSelectionToggle,
  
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
  duelResult,
  onCloseDuelResult,
  onShareResult,
  onDownloadResult
}: SocialModalsProps) => {
  return (
    <>
      {/* Invite Friends Modal */}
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
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-sm text-main-text focus:ring-purple-500 focus:border-purple-500 transition-all"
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
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-sm text-main-text focus:ring-purple-500 focus:border-purple-500 transition-all font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-2">Motto</label>
                  <input
                    type="text"
                    value={newCrewMotto}
                    onChange={(e) => onNewCrewMottoChange(e.target.value)}
                    placeholder="Saving together, winning together."
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-sm text-main-text focus:ring-purple-500 focus:border-purple-500 transition-all"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-2">Icon</label>
                    <div className="flex gap-2 flex-wrap">
                      {['🛡️', '💰', '🚀', '🦁', '💎', '🔥'].map(icon => (
                        <button
                          key={icon}
                          onClick={() => onNewCrewIconChange(icon)}
                          className={clsx(
                            "w-10 h-10 rounded-lg flex items-center justify-center text-xl transition-all",
                            newCrewIcon === icon ? "bg-purple-500 text-white" : "bg-white/5 hover:bg-white/10"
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
                      {['bg-blue-500', 'bg-emerald-500', 'bg-purple-500', 'bg-amber-500', 'bg-red-500'].map(color => (
                        <button
                          key={color}
                          onClick={() => onNewCrewColorChange(color)}
                          className={clsx(
                            "w-8 h-8 rounded-full transition-all border-2",
                            newCrewColor === color ? "border-white scale-110" : "border-transparent",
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
                  className="w-full py-4 bg-purple-500 text-white font-bold rounded-2xl hover:bg-purple-600 transition-all shadow-lg shadow-purple-500/20 disabled:opacity-50"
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
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-sm text-main-text focus:ring-purple-500 focus:border-purple-500 transition-all"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-2">Icon</label>
                    <div className="flex gap-2 flex-wrap">
                      {['🛡️', '💰', '🚀', '🦁', '💎', '🔥'].map(icon => (
                        <button
                          key={icon}
                          onClick={() => onEditCrewIconChange(icon)}
                          className={clsx(
                            "w-10 h-10 rounded-lg flex items-center justify-center text-xl transition-all",
                            editCrewIcon === icon ? "bg-purple-500 text-white" : "bg-white/5 hover:bg-white/10"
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
                      {['bg-blue-500', 'bg-emerald-500', 'bg-purple-500', 'bg-amber-500', 'bg-red-500'].map(color => (
                        <button
                          key={color}
                          onClick={() => onEditCrewColorChange(color)}
                          className={clsx(
                            "w-8 h-8 rounded-full transition-all border-2",
                            editCrewColor === color ? "border-white scale-110" : "border-transparent",
                            color
                          )}
                        />
                      ))}
                    </div>
                  </div>
                </div>
                <button
                  onClick={onUpdateCrew}
                  className="w-full py-4 bg-purple-500 text-white font-bold rounded-2xl hover:bg-purple-600 transition-all shadow-lg shadow-purple-500/20"
                >
                  Save Changes
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Crew Invite Modal */}
      <AnimatePresence>
        {showCrewInviteModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-main-bg/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-navy-900 border border-white/10 rounded-[2.5rem] p-8 shadow-2xl relative"
            >
              <button onClick={onCloseCrewInviteModal} className="absolute top-6 right-6 text-muted-text hover:text-main-text">
                <X size={24} />
              </button>
              <h3 className="text-2xl font-display font-bold text-main-text mb-6">Add Members</h3>
              <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                {friends.length > 0 ? (
                  friends.map(friend => (
                    <div key={friend.id} className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/10">
                      <div className="flex items-center gap-3">
                        <UserAvatar user={friend} size="sm" />
                        <p className="text-sm font-bold text-main-text">{friend.username}</p>
                      </div>
                      <button
                        onClick={() => onInviteToCrew(friend.id as string)}
                        className="px-4 py-2 bg-purple-500 text-white text-xs font-bold rounded-lg hover:bg-purple-600 transition-all"
                      >
                        Invite
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-12 opacity-20">
                    <Users size={48} className="mx-auto mb-4" />
                    <p className="text-sm font-bold">No friends to invite</p>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Challenge Selector Modal */}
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
                  { id: 'quiz', label: 'Finance Quiz', icon: Zap, color: 'text-yellow-400', bg: 'bg-yellow-400/10', desc: '5 rapid-fire financial questions' },
                  { id: 'budget_showdown', label: 'Budget Showdown', icon: Target, color: 'text-blue-400', bg: 'bg-blue-400/10', desc: 'Manage a random budget scenario' }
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
                {activeQuiz.questions[activeQuiz.currentIndex].question}
              </h3>

              <div className="grid grid-cols-1 gap-4">
                {activeQuiz.questions[activeQuiz.currentIndex].options.map((option: string, idx: number) => (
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

      {/* Budget Showdown Modal */}
      <AnimatePresence>
        {activeBudgetGame && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-navy-950/95 backdrop-blur-xl">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="w-full max-w-2xl bg-navy-900 border border-white/10 rounded-[3rem] p-10 shadow-2xl relative overflow-hidden"
            >
              <div className="flex justify-between items-center mb-8">
                <div>
                  <h3 className="text-2xl font-display font-bold text-main-text">Budget Showdown</h3>
                  <p className="text-muted-text text-sm">Select items to stay within budget</p>
                </div>
                <div className="text-right">
                  <span className="block text-xs font-bold text-red-400 uppercase tracking-widest mb-1">Time Left</span>
                  <span className="text-2xl font-mono font-bold text-main-text">{activeBudgetGame.timeLeft}s</span>
                </div>
              </div>

              <div className="p-6 bg-white/5 rounded-2xl border border-white/10 mb-8 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-muted-text uppercase tracking-widest">Monthly Income</span>
                  <p className="text-3xl font-display font-bold text-emerald-400">{currency}{activeBudgetGame.income.toLocaleString()}</p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold text-muted-text uppercase tracking-widest">Remaining</span>
                  <p className={clsx(
                    "text-3xl font-display font-bold",
                    activeBudgetGame.income - activeBudgetGame.expenses.filter((e: any) => activeBudgetGame.selections.includes(e.name)).reduce((acc: number, e: any) => acc + e.cost, 0) < 0 ? "text-red-400" : "text-main-text"
                  )}>
                    {currency}{(activeBudgetGame.income - activeBudgetGame.expenses.filter((e: any) => activeBudgetGame.selections.includes(e.name)).reduce((acc: number, e: any) => acc + e.cost, 0)).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                {activeBudgetGame.expenses.map((expense: any) => (
                  <button
                    key={expense.name}
                    onClick={() => onBudgetSelectionToggle(expense.name)}
                    className={clsx(
                      "p-4 rounded-2xl border transition-all text-left flex justify-between items-center",
                      activeBudgetGame.selections.includes(expense.name)
                        ? "bg-gold/20 border-gold text-gold"
                        : "bg-white/5 border-white/10 text-main-text hover:bg-white/10"
                    )}
                  >
                    <div>
                      <p className="font-bold">{expense.name}</p>
                      <span className={clsx(
                        "text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded",
                        expense.priority === 'high' ? "bg-red-400/20 text-red-400" : 
                        expense.priority === 'medium' ? "bg-blue-400/20 text-blue-400" : "bg-slate-400/20 text-slate-400"
                      )}>
                        {expense.priority} Priority
                      </span>
                    </div>
                    <span className="font-bold">{currency}{expense.cost}</span>
                  </button>
                ))}
              </div>

              <button
                onClick={() => onBudgetSubmit(85)}
                className="w-full py-4 bg-gold text-navy-900 font-bold rounded-2xl hover:scale-[1.02] transition-all shadow-lg shadow-gold/20"
              >
                Submit Budget
              </button>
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
                        <span className="text-lg">{(selectedUserProfile as any).crew.badge_url || '🛡️'}</span>
                        <span className="font-bold text-main-text">{(selectedUserProfile as any).crew.name}</span>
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

      {/* Duel Result Modal */}
      <AnimatePresence>
        {duelResult && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-main-bg/90 backdrop-blur-xl">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="w-full max-w-md bg-navy-900 border border-white/10 rounded-[2.5rem] p-8 relative overflow-hidden shadow-2xl text-center"
            >
              <button 
                onClick={onCloseDuelResult}
                className="absolute top-6 right-6 text-muted-text hover:text-main-text p-2 rounded-full hover:bg-white/5"
              >
                <X size={20} />
              </button>

              <div className="relative z-10">
                <div className={cn(
                  "w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg",
                  duelResult.winner_id === user.id ? "bg-emerald-500/20 text-emerald-400 shadow-emerald-500/20" : "bg-red-500/20 text-red-400 shadow-red-500/20"
                )}>
                  {duelResult.winner_id === user.id ? <Trophy size={40} /> : <Zap size={40} />}
                </div>

                <h3 className="text-3xl font-display font-bold text-main-text mb-2">
                  {duelResult.winner_id === user.id ? "Victory!" : "Defeat"}
                </h3>
                <p className="text-muted-text mb-8">
                  {duelResult.winner_id === user.id ? "You proved your financial mastery!" : "A valuable lesson learned. Try again!"}
                </p>

                <div className="grid grid-cols-2 gap-4 mb-8">
                  <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                    <span className="text-[10px] font-bold text-muted-text uppercase tracking-widest block mb-1">Your Score</span>
                    <span className="text-2xl font-display font-bold text-main-text">
                      {duelResult.sender_id === user.id ? duelResult.sender_score : duelResult.receiver_score}
                    </span>
                  </div>
                  <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                    <span className="text-[10px] font-bold text-muted-text uppercase tracking-widest block mb-1">Opponent Score</span>
                    <span className="text-2xl font-display font-bold text-main-text">
                      {duelResult.sender_id === user.id ? duelResult.receiver_score : duelResult.sender_score}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  <button
                    onClick={onShareResult}
                    className="w-full py-4 bg-gold text-navy-900 rounded-2xl font-bold hover:scale-[1.02] transition-all flex items-center justify-center gap-2"
                  >
                    <Share2 size={18} />
                    Share Result
                  </button>
                  <button
                    onClick={onDownloadResult}
                    className="w-full py-4 bg-white/5 text-muted-text rounded-2xl font-bold hover:bg-white/10 transition-all flex items-center justify-center gap-2"
                  >
                    <Download size={18} />
                    Download Transcript
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
});

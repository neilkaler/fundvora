import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, Shield, Trophy, Swords, Target, Calendar, 
  Plus, Search, Send, MoreVertical, LogOut, 
  UserPlus, Crown, Star, Zap, Gift, Trash2, Edit2, 
  Check, Info, AlertCircle, Coins, ArrowRight, 
  Plane, ShoppingBag, ShieldAlert, Users, 
  MessageSquare, Settings, Share2, Download, 
  Image as ImageIcon, Loader2
} from 'lucide-react';
import { User, UserStats, SavingsVault } from '../../types';
import { UserAvatar } from './UserAvatar';
import { clsx } from 'clsx';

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
  
  // Vault Modals
  showSavingsVaultModal: boolean;
  onCloseSavingsVaultModal: () => void;
  newVaultName: string;
  onNewVaultNameChange: (name: string) => void;
  newVaultTarget: number;
  onNewVaultTargetChange: (target: number) => void;
  newVaultDeadline: string;
  onNewVaultDeadlineChange: (deadline: string) => void;
  onCreateVault: () => void;
  
  showContributeModal: boolean;
  onCloseContributeModal: () => void;
  selectedVault: SavingsVault | null;
  contributionAmount: number;
  onContributionAmountChange: (amount: number) => void;
  onContributeToVault: () => void;
  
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
  
  showSavingsVaultModal,
  onCloseSavingsVaultModal,
  newVaultName,
  onNewVaultNameChange,
  newVaultTarget,
  onNewVaultTargetChange,
  newVaultDeadline,
  onNewVaultDeadlineChange,
  onCreateVault,
  
  showContributeModal,
  onCloseContributeModal,
  selectedVault,
  contributionAmount,
  onContributionAmountChange,
  onContributeToVault,
  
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
  referralCode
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
                        <p className="text-sm font-bold text-main-text">{result.username}</p>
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
              <h3 className="text-2xl font-display font-bold text-main-text mb-6">Invite to Crew</h3>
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

      {/* New Savings Vault Modal */}
      <AnimatePresence>
        {showSavingsVaultModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-main-bg/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-navy-900 border border-white/10 rounded-[2.5rem] p-8 shadow-2xl relative"
            >
              <button onClick={onCloseSavingsVaultModal} className="absolute top-6 right-6 text-muted-text hover:text-main-text">
                <X size={24} />
              </button>
              <h3 className="text-2xl font-display font-bold text-main-text mb-6">Create New Vault</h3>
              <div className="space-y-6">
                <div>
                  <label className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-2">Vault Name</label>
                  <input
                    type="text"
                    value={newVaultName}
                    onChange={(e) => onNewVaultNameChange(e.target.value)}
                    placeholder="Summer Trip 2024"
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-sm text-main-text focus:ring-gold focus:border-gold transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-2">Target Amount ({currency})</label>
                  <input
                    type="number"
                    value={newVaultTarget}
                    onChange={(e) => onNewVaultTargetChange(Number(e.target.value))}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-sm text-main-text focus:ring-gold focus:border-gold transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-2">Deadline</label>
                  <input
                    type="date"
                    value={newVaultDeadline}
                    onChange={(e) => onNewVaultDeadlineChange(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-sm text-main-text focus:ring-gold focus:border-gold transition-all"
                  />
                </div>
                <button
                  onClick={onCreateVault}
                  disabled={!newVaultName || !newVaultTarget || !newVaultDeadline}
                  className="w-full py-4 bg-gold text-navy-900 font-bold rounded-2xl hover:bg-yellow-400 transition-all shadow-lg shadow-gold/20 disabled:opacity-50"
                >
                  Create Vault
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Contribute to Vault Modal */}
      <AnimatePresence>
        {showContributeModal && selectedVault && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-main-bg/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-navy-900 border border-white/10 rounded-[2.5rem] p-8 shadow-2xl relative"
            >
              <button onClick={onCloseContributeModal} className="absolute top-6 right-6 text-muted-text hover:text-main-text">
                <X size={24} />
              </button>
              <h3 className="text-2xl font-display font-bold text-main-text mb-2">Contribute</h3>
              <p className="text-muted-text text-sm mb-8">Adding funds to <span className="text-gold font-bold">{selectedVault.name}</span></p>
              
              <div className="space-y-6">
                <div>
                  <label className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-2">Amount ({currency})</label>
                  <div className="relative">
                    <span className="absolute left-6 top-1/2 -translate-y-1/2 text-2xl font-bold text-gold">{currency}</span>
                    <input
                      type="number"
                      value={contributionAmount}
                      onChange={(e) => onContributionAmountChange(Number(e.target.value))}
                      autoFocus
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-6 pl-12 pr-6 text-4xl font-display font-bold text-main-text focus:ring-gold focus:border-gold transition-all"
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-3 gap-2">
                  {[10, 20, 50].map(amount => (
                    <button
                      key={amount}
                      onClick={() => onContributionAmountChange(amount)}
                      className="py-3 bg-white/5 border border-white/10 rounded-xl text-sm font-bold text-muted-text hover:bg-white/10 transition-all"
                    >
                      +{currency}{amount}
                    </button>
                  ))}
                </div>

                <button
                  onClick={onContributeToVault}
                  disabled={contributionAmount <= 0}
                  className="w-full py-4 bg-gold text-navy-900 font-bold rounded-2xl hover:bg-yellow-400 transition-all shadow-lg shadow-gold/20 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Coins size={18} />
                  Confirm Contribution
                </button>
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
                  { id: 'budget_showdown', label: 'Budget Showdown', icon: Target, color: 'text-blue-400', bg: 'bg-blue-400/10', desc: 'Manage a random budget scenario' },
                  { id: 'spending_audit', label: 'Spending Audit', icon: Shield, color: 'text-emerald-400', bg: 'bg-emerald-400/10', desc: 'Compare your discipline scores' },
                  { id: 'survivor', label: 'Survivor Challenge', icon: Swords, color: 'text-red-400', bg: 'bg-red-400/10', desc: 'A week-long spending restriction' }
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

      {/* Survivor Challenge Modal */}
      <AnimatePresence>
        {activeSurvivor && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-navy-950/95 backdrop-blur-xl">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="w-full max-w-md bg-navy-900 border border-white/10 rounded-[3rem] p-10 shadow-2xl text-center"
            >
              <Swords className="mx-auto text-red-400 mb-6" size={64} />
              <h3 className="text-2xl font-display font-bold text-main-text mb-4">Survivor Challenge</h3>
              <div className="p-6 bg-red-400/5 border border-red-400/20 rounded-2xl mb-8">
                <p className="text-lg font-bold text-red-400 mb-2">The Rule:</p>
                <p className="text-main-text italic">"{activeSurvivor.rule}"</p>
              </div>
              <p className="text-sm text-muted-text mb-8">
                This challenge lasts for 7 days. If you break the rule, you lose the duel!
              </p>
              <div className="flex gap-4">
                <button
                  onClick={() => onSurvivorComplete(true)}
                  className="flex-1 py-4 bg-emerald-500 text-white font-bold rounded-2xl hover:bg-emerald-600 transition-all"
                >
                  I Accept
                </button>
                <button
                  onClick={onCloseSurvivor}
                  className="flex-1 py-4 bg-white/5 text-muted-text font-bold rounded-2xl hover:bg-white/10 transition-all"
                >
                  Decline
                </button>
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
    </>
  );
});

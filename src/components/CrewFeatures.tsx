import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Swords, 
  Sparkles, 
  Trophy, 
  Users, 
  X, 
  ArrowRight, 
  ChevronRight, 
  CheckCircle2, 
  Target, 
  Flame,
  Award,
  Loader2,
  Check,
  Ban
} from 'lucide-react';
import { CrewDuel, CrewQuest, CrewQuestProgress, Crew } from '../types';
import { clsx } from 'clsx';
import { formatDistanceToNow } from 'date-fns';

interface CrewDuelsModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeDuel: CrewDuel | null;
  history: CrewDuel[];
  invites: CrewDuel[];
  onRespond: (id: string | number, status: 'active' | 'rejected') => Promise<void>;
  myCrewId: string | number;
}

export const CrewDuelsModal: React.FC<CrewDuelsModalProps> = ({ 
  isOpen, 
  onClose, 
  activeDuel, 
  history, 
  invites,
  onRespond,
  myCrewId
}) => {
  const [responding, setResponding] = useState<string | number | null>(null);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-navy-950/80 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-2xl bg-navy-900 border border-white/10 rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
      >
        <div className="p-8 border-b border-white/10 flex items-center justify-between bg-white/5">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-gold/20 rounded-2xl">
              <Swords className="text-gold" size={24} />
            </div>
            <div>
              <h2 className="text-2xl font-display font-bold text-main-text">Crew Duels</h2>
              <p className="text-sm text-muted-text">Challenge other crews and climb the ranks.</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
            <X size={24} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">
          {/* Active Duel */}
          <section>
            <h3 className="text-xs font-bold text-main-text uppercase tracking-[0.2em] mb-4">Active Clash</h3>
            {activeDuel ? (
              <div className="relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-blue-400 to-purple-500 rounded-[2rem] blur opacity-25 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>
                <div className="relative p-6 bg-navy-950 border border-white/10 rounded-[2rem] flex flex-col gap-6">
                  <div className="flex items-center justify-between gap-4">
                    <DuelCrewProfile crew={activeDuel.sender_crew} score={activeDuel.sender_total_score} />
                    <div className="flex flex-col items-center gap-1">
                      <div className="text-2xl font-black text-white/20 italic tracking-tighter">VS</div>
                      <div className="px-3 py-1 bg-white/5 rounded-full border border-white/10">
                        <span className="text-[10px] font-bold text-gold uppercase whitespace-nowrap">
                          {formatDistanceToNow(new Date(activeDuel.ends_at))} left
                        </span>
                      </div>
                    </div>
                    <DuelCrewProfile crew={activeDuel.receiver_crew} score={activeDuel.receiver_total_score} alignment="right" />
                  </div>

                  <div className="h-4 bg-navy-900 rounded-full overflow-hidden border border-white/5 p-1">
                    {activeDuel.sender_total_score + activeDuel.receiver_total_score > 0 ? (
                      <motion.div 
                        initial={{ width: '50%' }}
                        animate={{ width: `${(activeDuel.sender_total_score / (activeDuel.sender_total_score + activeDuel.receiver_total_score)) * 100}%` }}
                        className="h-full bg-gradient-to-r from-blue-400 to-blue-600 rounded-full"
                      />
                    ) : (
                      <div className="h-full w-1/2 bg-blue-400 opacity-20 rounded-full mx-auto" />
                    )}
                  </div>
                  
                  <p className="text-center text-xs text-muted-text italic">
                    Points earned by any crew member contribute to the total score.
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-8 border-2 border-dashed border-white/5 rounded-[2rem] text-center space-y-4">
                <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto">
                  <Users size={32} className="text-muted-text opacity-20" />
                </div>
                <p className="text-muted-text text-sm">No active duels. Find a crew in the search to challenge them!</p>
              </div>
            )}
          </section>

          {/* Pending Requests */}
          {invites.length > 0 && (
            <section>
              <h3 className="text-xs font-bold text-gold uppercase tracking-[0.2em] mb-4">Pending Invitations</h3>
              <div className="space-y-4">
                {invites.map(invite => (
                  <div key={invite.id} className="p-6 bg-gold/5 border border-gold/20 rounded-[2rem] flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-gold/20 flex items-center justify-center font-bold text-gold">
                        {invite.sender_crew?.badge_url || invite.sender_crew?.name.slice(0, 1)}
                      </div>
                      <div>
                        <h4 className="font-bold text-main-text">{invite.sender_crew?.name}</h4>
                        <p className="text-xs text-muted-text">Type: Collective XP Battle</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                       <button 
                        onClick={async () => {
                          setResponding(invite.id);
                          await onRespond(invite.id, 'rejected');
                          setResponding(null);
                        }}
                        disabled={responding === invite.id}
                        className="p-3 rounded-xl bg-white/5 text-muted-text hover:bg-red-500/10 hover:text-red-400 transition-all"
                      >
                        {responding === invite.id ? <Loader2 className="animate-spin" size={20} /> : <Ban size={20} />}
                      </button>
                      <button 
                        onClick={async () => {
                          setResponding(invite.id);
                          await onRespond(invite.id, 'active');
                          setResponding(null);
                        }}
                        disabled={responding === invite.id}
                        className="px-6 py-3 rounded-xl bg-gold text-navy-900 font-bold text-sm hover:scale-105 transition-all shadow-lg shadow-gold/20 flex items-center gap-2"
                      >
                        {responding === invite.id ? <Loader2 className="animate-spin" size={18} /> : <Check size={18} />}
                        Accept
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* History */}
          <section>
            <h3 className="text-xs font-bold text-main-text uppercase tracking-[0.2em] mb-4">Duel History</h3>
            <div className="space-y-3">
              {history.map(duel => {
                const isWinner = String(duel.winner_crew_id) === String(myCrewId);
                const opponent = String(duel.sender_crew_id) === String(myCrewId) ? duel.receiver_crew : duel.sender_crew;
                const myScore = String(duel.sender_crew_id) === String(myCrewId) ? duel.sender_total_score : duel.receiver_total_score;
                const oppScore = String(duel.sender_crew_id) === String(myCrewId) ? duel.receiver_total_score : duel.sender_total_score;

                return (
                  <div key={duel.id} className="p-4 bg-white/5 border border-white/5 rounded-2xl flex items-center justify-between hover:bg-white/10 transition-all">
                    <div className="flex items-center gap-3">
                      <div className={clsx(
                        "p-2 rounded-lg",
                        isWinner ? "bg-emerald-400/20" : "bg-red-400/20"
                      )}>
                        <Award size={16} className={isWinner ? "text-emerald-400" : "text-red-400"} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-main-text">vs {opponent?.name || 'Unknown'}</span>
                          <span className={clsx(
                            "text-[8px] font-bold px-1.5 py-0.5 rounded",
                            isWinner ? "bg-emerald-400/10 text-emerald-400" : "bg-red-400/10 text-red-400"
                          )}>
                            {isWinner ? 'WON' : 'LOST'}
                          </span>
                        </div>
                        <p className="text-[10px] text-muted-text">
                          {duel.completed_at ? new Date(duel.completed_at).toLocaleDateString() : 'Unknown date'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-bold text-main-text">{myScore.toLocaleString()}</span>
                      <span className="text-muted-text text-xs mx-1">-</span>
                      <span className="text-muted-text text-sm">{oppScore.toLocaleString()}</span>
                    </div>
                  </div>
                );
              })}
              {history.length === 0 && (
                <p className="text-center text-xs text-muted-text py-4">No history yet. Start your first duel today!</p>
              )}
            </div>
          </section>
        </div>
      </motion.div>
    </div>
  );
};

interface CrewQuestsModalProps {
  isOpen: boolean;
  onClose: () => void;
  quests: CrewQuest[];
  progress: CrewQuestProgress[];
  loading: boolean;
}

export const CrewQuestsModal: React.FC<CrewQuestsModalProps> = ({ 
  isOpen, 
  onClose, 
  quests, 
  progress,
  loading
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-navy-950/80 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-2xl bg-navy-900 border border-white/10 rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
      >
        <div className="p-8 border-b border-white/10 flex items-center justify-between bg-white/5 relative overflow-hidden">
          {/* Decorative Sparkles */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-400/10 rounded-full blur-3xl -mr-16 -mt-16" />
          
          <div className="flex items-center gap-4 relative z-10">
            <div className="p-3 bg-emerald-400/20 rounded-2xl">
              <Sparkles className="text-emerald-400" size={24} />
            </div>
            <div>
              <h2 className="text-2xl font-display font-bold text-main-text">Weekly Crew Quests</h2>
              <p className="text-sm text-muted-text">Work together to earn massive XP rewards.</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl transition-colors relative z-10">
            <X size={24} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar">
          {loading ? (
            <div className="py-20 text-center">
              <Loader2 className="animate-spin text-emerald-400 mx-auto mb-4" size={48} />
              <p className="text-muted-text">Calculating progress...</p>
            </div>
          ) : (
            quests.map(quest => {
              const questProgress = progress.find(p => String(p.quest_id) === String(quest.id));
              const currentVal = questProgress?.current_value || 0;
              const isCompleted = questProgress?.is_completed || currentVal >= quest.target_percentage;

              return (
                <div key={quest.id} className="p-6 bg-white/5 border border-white/10 rounded-[2rem] space-y-4 hover:border-emerald-400/30 transition-all group">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className={clsx(
                        "p-3 rounded-xl",
                        quest.type === 'savings' ? "bg-orange-400/20 text-orange-400" :
                        quest.type === 'xp' ? "bg-blue-400/20 text-blue-400" :
                        quest.type === 'duels' ? "bg-red-400/20 text-red-400" :
                        "bg-purple-400/20 text-purple-400"
                      )}>
                        {quest.type === 'savings' ? <Target size={20} /> :
                         quest.type === 'xp' ? <Flame size={20} /> :
                         quest.type === 'duels' ? <Swords size={20} /> :
                         <Award size={20} />}
                      </div>
                      <div>
                        <h4 className="font-bold text-lg text-main-text flex items-center gap-2">
                          {quest.name}
                          {isCompleted && <CheckCircle2 size={16} className="text-emerald-400" />}
                        </h4>
                        <p className="text-sm text-muted-text">{quest.description}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="block text-[10px] font-bold text-emerald-400 uppercase tracking-widest">Reward</span>
                      <span className="text-lg font-display font-bold text-main-text">+{quest.reward_xp} XP</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-bold">
                      <span className="text-muted-text">Progress</span>
                      <span className="text-main-text">{Math.min(100, Math.floor((currentVal / quest.target_percentage) * 100))}%</span>
                    </div>
                    <div className="h-2.5 bg-navy-950 rounded-full overflow-hidden border border-white/5">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, (currentVal / quest.target_percentage) * 100)}%` }}
                        className={clsx(
                          "h-full rounded-full transition-all",
                          isCompleted ? "bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.3)]" : "bg-blue-400"
                        )}
                      />
                    </div>
                    <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-widest">
                      <span className="text-muted-text">{currentVal}% achieved</span>
                      <span className="text-muted-text">Target: {quest.target_percentage}%</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
        
        <div className="p-8 border-t border-white/10 bg-white/5 text-center">
          <p className="text-xs text-muted-text">
            Quests reset every Monday at 00:00 UTC. 
            <br />
            Rewards are automatically distributed to the crew XP pool.
          </p>
        </div>
      </motion.div>
    </div>
  );
};

const DuelCrewProfile = ({ crew, score, alignment = 'left' }: { crew?: Crew, score: number, alignment?: 'left' | 'right' }) => (
  <div className={clsx(
    "flex items-center gap-4 flex-1",
    alignment === 'right' && "flex-row-reverse text-right"
  )}>
    <div className={clsx(
      "w-16 h-16 rounded-2xl flex items-center justify-center font-bold text-2xl shadow-xl",
      alignment === 'left' ? "bg-blue-400 text-navy-900" : "bg-purple-500 text-white"
    )}>
      {crew?.badge_url || crew?.name.slice(0, 1) || '?'}
    </div>
    <div className="min-w-0">
      <h4 className="font-display font-bold text-main-text truncate text-lg leading-tight">{crew?.name || 'Unknown'}</h4>
      <div className="flex items-center gap-2 mt-1">
        <span className="text-3xl font-display font-black text-main-text tracking-tighter">{score.toLocaleString()}</span>
        <span className="text-[10px] font-bold text-muted-text uppercase tracking-widest pt-1">PTS</span>
      </div>
    </div>
  </div>
);

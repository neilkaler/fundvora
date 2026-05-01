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
import { CrewDuel, Crew } from '../types';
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
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | number | null>(null);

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
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-bold text-main-text uppercase tracking-[0.2em]">Duel Grounds History</h3>
              <Trophy size={16} className="text-gold" />
            </div>
            
            <div className="space-y-4">
              {history.map(duel => {
                const isWinner = String(duel.winner_crew_id) === String(myCrewId);
                const isDraw = !duel.winner_crew_id && duel.status === 'completed';
                const opponent = String(duel.sender_crew_id) === String(myCrewId) ? duel.receiver_crew : duel.sender_crew;
                const myScore = String(duel.sender_crew_id) === String(myCrewId) ? duel.sender_total_score : duel.receiver_total_score;
                const oppScore = String(duel.sender_crew_id) === String(myCrewId) ? duel.receiver_total_score : duel.sender_total_score;
                const isExpanded = selectedHistoryId === duel.id;

                return (
                  <div key={duel.id} className="flex flex-col gap-2">
                    <motion.button 
                      onClick={() => setSelectedHistoryId(isExpanded ? null : duel.id)}
                      className={clsx(
                        "p-5 border rounded-[1.5rem] flex items-center justify-between transition-all text-left",
                        isExpanded ? "bg-white/10 border-white/20 shadow-xl" : "bg-white/5 border-white/5 hover:border-white/10"
                      )}
                    >
                      <div className="flex items-center gap-4">
                        <div className={clsx(
                          "w-12 h-12 rounded-xl flex items-center justify-center font-bold",
                          isWinner ? "bg-emerald-400/20 text-emerald-400" : isDraw ? "bg-gold/20 text-gold" : "bg-red-400/20 text-red-400"
                        )}>
                          {isWinner ? <CheckCircle2 size={24} /> : isDraw ? <Target size={24} /> : <Flame size={24} />}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-main-text leading-none uppercase tracking-tight">vs {opponent?.name || 'Unknown'}</h4>
                            <span className={clsx(
                                "text-[9px] font-black px-2 py-0.5 rounded-full uppercase",
                                isWinner ? "bg-emerald-400/10 text-emerald-400" : isDraw ? "bg-gold/10 text-gold" : "bg-red-400/10 text-red-400"
                              )}>
                                {isWinner ? 'Victory' : isDraw ? 'Draw' : 'Defeat'}
                              </span>
                          </div>
                          <p className="text-[10px] text-muted-text mt-1 font-mono uppercase">
                             {duel.completed_at ? new Date(duel.completed_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Archived'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <p className="text-lg font-display font-black text-main-text leading-none">{myScore} - {oppScore}</p>
                          <p className="text-[9px] text-muted-text uppercase font-bold tracking-widest mt-1">Final Score</p>
                        </div>
                        <ChevronRight className={clsx("text-muted-text transition-transform", isExpanded && "rotate-90")} size={20} />
                      </div>
                    </motion.button>

                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="mx-6 p-6 bg-navy-950/50 border-x border-b border-white/5 rounded-b-[1.5rem] space-y-6">
                            <div className="grid grid-cols-2 gap-4">
                              <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                                <p className="text-[9px] font-bold text-muted-text uppercase tracking-[0.2em] mb-2">Performance</p>
                                <div className="flex items-center justify-between">
                                  <span className="text-xl font-display font-bold text-emerald-400">+{isWinner ? '250' : '50'}</span>
                                  <span className="text-[10px] font-bold text-muted-text uppercase">Crew XP</span>
                                </div>
                              </div>
                              <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                                <p className="text-[9px] font-bold text-muted-text uppercase tracking-[0.2em] mb-2">MVP Contributor</p>
                                <div className="flex items-center gap-2">
                                  <div className="w-6 h-6 bg-gold/20 rounded-full flex items-center justify-center text-[10px] font-bold text-gold">🥇</div>
                                  <span className="text-sm font-bold text-main-text">Top Earners</span>
                                </div>
                              </div>
                            </div>

                            <div className="space-y-3">
                              <h5 className="text-[10px] font-bold text-muted-text uppercase tracking-[0.2em]">Match Transcript</h5>
                              <div className="p-4 bg-navy-900 border border-white/5 rounded-2xl flex flex-col gap-3">
                                <div className="flex items-center justify-between text-xs">
                                  <span className="text-muted-text italic">The battle was determined by collective XP contributions during the active period.</span>
                                </div>
                                <div className="h-px bg-white/5" />
                                <div className="grid grid-cols-2 gap-4 text-center">
                                  <div>
                                    <p className="text-xs font-bold text-blue-400 uppercase">{duel.sender_crew?.name}</p>
                                    <p className="text-2xl font-display font-black text-main-text">{duel.sender_total_score}</p>
                                  </div>
                                  <div>
                                    <p className="text-xs font-bold text-purple-400 uppercase">{duel.receiver_crew?.name}</p>
                                    <p className="text-2xl font-display font-black text-main-text">{duel.receiver_total_score}</p>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
              {history.length === 0 && (
                <div className="py-12 text-center border border-dashed border-white/5 rounded-[2rem]">
                  <Trophy className="mx-auto text-white/5 mb-3" size={40} />
                  <p className="text-muted-text text-sm italic">No history yet. Start your first duel today!</p>
                </div>
              )}
            </div>
          </section>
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

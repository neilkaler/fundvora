import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { clsx } from 'clsx';
import { cn } from '../lib/utils';
import { api } from '../services/api';
import { User, UserStats, SavingsVault, Transaction } from '../types';
import { 
  Target, 
  Plus, 
  Coins, 
  Trophy, 
  Loader2, 
  X, 
  Plane, 
  ShoppingBag, 
  ShieldAlert, 
  Users, 
  Lock 
} from 'lucide-react';

const VaultVisual = ({ percentage, type, isStruggling }: { percentage: number; type: string; isStruggling: boolean }) => {
  const getVaultColor = () => {
    if (isStruggling) return 'from-red-500 via-red-600 to-red-900';
    if (percentage >= 100) return 'from-gold via-yellow-400 to-amber-600';
    if (percentage >= 75) return 'from-emerald-400 via-emerald-500 to-emerald-700';
    if (percentage >= 50) return 'from-blue-400 via-blue-500 to-blue-700';
    if (percentage > 0) return 'from-slate-400 via-slate-500 to-slate-700';
    return 'from-slate-800 via-slate-900 to-black'; // Empty state
  };

  return (
    <div className="relative w-full aspect-square flex items-center justify-center mb-6">
      {/* Dynamic Glow Effect */}
      <motion.div 
        animate={{ 
          scale: percentage === 0 ? [1, 1.05, 1] : isStruggling ? [1, 1.1, 1] : [1, 1.2, 1],
          opacity: percentage === 0 ? [0.1, 0.2, 0.1] : isStruggling ? [0.3, 0.6, 0.3] : [0.2, 0.5, 0.2],
          filter: isStruggling ? ["blur(40px)", "blur(60px)", "blur(40px)"] : ["blur(30px)", "blur(50px)", "blur(30px)"]
        }}
        transition={{ duration: isStruggling ? 1 : 3, repeat: Infinity, ease: "easeInOut" }}
        className={clsx(
          "absolute inset-0 rounded-full",
          isStruggling ? "bg-red-600/40" : 
          percentage >= 100 ? "bg-gold/50" : 
          percentage > 0 ? "bg-emerald-400/30" : "bg-white/10"
        )}
      />

      {/* The Vault Body (3D Chest Look) */}
      <div className="relative w-40 h-40 flex flex-col items-center justify-center perspective-1000">
        {/* Lid */}
        <motion.div
          animate={{ 
            rotateX: percentage === 0 ? -60 : isStruggling ? [-5, 5, -5] : 0,
            y: percentage === 0 ? -15 : isStruggling ? [-2, 2, -2] : 0,
            scale: isStruggling ? 1.02 : 1
          }}
          transition={{ duration: isStruggling ? 0.2 : 2, repeat: isStruggling ? Infinity : 0 }}
          className={clsx(
            "absolute top-0 w-32 h-14 rounded-t-3xl bg-gradient-to-b border-x-4 border-t-4 border-white/30 z-30 shadow-[0_-10px_20px_rgba(0,0,0,0.5)]",
            getVaultColor()
          )}
          style={{ transformOrigin: 'bottom' }}
        >
          {/* Handle */}
          <div className="absolute top-2 left-1/2 -translate-x-1/2 w-10 h-3 bg-black/40 rounded-full border border-white/10" />
          
          {/* Shine effect on lid */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent skew-x-12 translate-x-[-100%] animate-[shine_3s_infinite]" />
        </motion.div>

        {/* Main Body */}
        <motion.div
          animate={isStruggling ? {
            x: [0, -3, 3, -3, 3, 0],
            rotate: [0, -2, 2, -2, 2, 0],
            filter: ["brightness(1)", "brightness(1.2)", "brightness(1)"]
          } : {
            scale: [1, 1.03, 1],
            y: [0, -2, 0]
          }}
          transition={isStruggling ? { duration: 0.4, repeat: Infinity } : { duration: 4, repeat: Infinity }}
          className={clsx(
            "relative w-32 h-28 rounded-b-3xl bg-gradient-to-br shadow-[0_20px_40px_rgba(0,0,0,0.6)] border-x-4 border-b-4 border-white/30 flex flex-col items-center justify-center overflow-hidden z-20",
            getVaultColor()
          )}
        >
          {/* Metal Texture Overlay */}
          <div className="absolute inset-0 opacity-30 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]" />
          
          {/* Progress Fill (Liquid/Glow Look) */}
          <motion.div 
            initial={{ height: 0 }}
            animate={{ height: `${Math.min(percentage, 100)}%` }}
            className={clsx(
              "absolute bottom-0 left-0 right-0 backdrop-blur-md transition-colors duration-1000",
              isStruggling ? "bg-red-500/40" : "bg-white/20"
            )}
          >
            {/* Liquid Surface Wave */}
            <motion.div 
              animate={{ 
                x: [-40, 40],
                opacity: [0.3, 0.6, 0.3]
              }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -top-3 left-[-50%] w-[200%] h-6 bg-white/20 blur-md rounded-[100%]"
            />
            
            {/* Bubbles for active vaults */}
            {percentage > 0 && (
              <div className="absolute inset-0 overflow-hidden">
                {[...Array(5)].map((_, i) => (
                  <motion.div
                    key={i}
                    animate={{
                      y: [100, -20],
                      opacity: [0, 1, 0],
                      x: [Math.random() * 100, Math.random() * 100]
                    }}
                    transition={{
                      duration: 2 + Math.random() * 2,
                      repeat: Infinity,
                      delay: Math.random() * 2
                    }}
                    className="absolute w-1 h-1 bg-white/40 rounded-full"
                  />
                ))}
              </div>
            )}
          </motion.div>

          {/* Coins visible for 1-25% */}
          {percentage > 0 && percentage <= 25 && (
            <div className="absolute bottom-4 flex gap-1 z-10">
              {[...Array(4)].map((_, i) => (
                <motion.div
                  key={i}
                  initial={{ y: 30, opacity: 0, rotate: Math.random() * 360 }}
                  animate={{ y: 0, opacity: 1 }}
                  className="w-5 h-5 bg-gradient-to-tr from-amber-600 to-gold rounded-full border border-amber-800 shadow-lg flex items-center justify-center"
                >
                  <div className="w-3 h-3 border border-white/20 rounded-full" />
                </motion.div>
              ))}
            </div>
          )}

          {/* More coins for higher progress */}
          {percentage > 25 && (
            <div className="absolute inset-0 flex items-end justify-center pb-6 z-10 pointer-events-none">
              <motion.div
                animate={{ 
                  y: [0, -5, 0],
                  rotate: [0, 5, -5, 0]
                }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <Coins className={clsx(
                  "drop-shadow-[0_0_10px_rgba(255,215,0,0.5)]",
                  isStruggling ? "text-red-200/60" : "text-gold"
                )} size={40} />
              </motion.div>
            </div>
          )}

          {/* Vault Icon based on type */}
          <motion.div 
            animate={isStruggling ? { scale: [1, 1.2, 1] } : {}}
            transition={{ duration: 0.5, repeat: Infinity }}
            className="relative z-10 text-white/90 drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] mt-6"
          >
            {type === 'Trip' && <Plane size={36} />}
            {type === 'Gear' && <ShoppingBag size={36} />}
            {type === 'Emergency' && <ShieldAlert size={36} />}
            {type === 'Squad' && <Users size={36} />}
            {(!type || type === 'Vault') && <Target size={36} />}
          </motion.div>

          {/* Lock Detail */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full border-4 border-white/40 flex items-center justify-center bg-black/60 backdrop-blur-xl z-40 shadow-inner">
            <Lock size={18} className={clsx(
              "transition-colors duration-500",
              percentage >= 100 ? "text-gold animate-pulse" : isStruggling ? "text-red-400" : "text-white"
            )} />
          </div>
        </motion.div>

        {/* Status Text for Empty/Struggling */}
        <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap">
          {percentage === 0 ? (
            <motion.span 
              animate={{ opacity: [0.3, 0.6, 0.3] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="text-[10px] font-black text-white/40 uppercase tracking-[0.4em]"
            >
              Potential
            </motion.span>
          ) : isStruggling ? (
            <motion.span 
              animate={{ scale: [1, 1.1, 1], color: ['#f87171', '#ef4444', '#f87171'] }}
              transition={{ duration: 0.5, repeat: Infinity }}
              className="text-[10px] font-black uppercase tracking-[0.2em]"
            >
              Struggling
            </motion.span>
          ) : percentage >= 100 ? (
            <span className="text-[10px] font-black text-gold uppercase tracking-[0.2em] animate-pulse">
              Completed
            </span>
          ) : null}
        </div>
      </div>

      {/* Floating Particles for high progress */}
      {(percentage >= 75 || isStruggling) && (
        <div className="absolute inset-0 pointer-events-none">
          {[...Array(12)].map((_, i) => (
            <motion.div
              key={i}
              animate={{
                y: isStruggling ? [0, 40] : [-20, -120],
                x: [0, (i % 2 === 0 ? 60 : -60) * (Math.random() + 0.5)],
                opacity: [0, 1, 0],
                scale: [0, isStruggling ? 1 : 2, 0],
                rotate: [0, 360]
              }}
              transition={{
                duration: isStruggling ? 1 : 2.5,
                repeat: Infinity,
                delay: i * 0.2
              }}
              className={clsx(
                "absolute left-1/2 top-1/2 w-2 h-2 rounded-full",
                isStruggling ? "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]" : "bg-gold shadow-[0_0_12px_rgba(212,175,55,0.9)]"
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
};

interface VaultsPageProps {
  user: User;
  userStats: UserStats | null;
  onRefresh: () => void;
  transactions: Transaction[];
}

export default function VaultsPage({ user, userStats, onRefresh, transactions }: VaultsPageProps) {
  const [savingsVaults, setSavingsVaults] = useState<SavingsVault[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSavingsVaultModal, setShowSavingsVaultModal] = useState(false);
  const [showContributeModal, setShowContributeModal] = useState(false);
  const [selectedVault, setSelectedVault] = useState<SavingsVault | null>(null);
  const [contributionAmount, setContributionAmount] = useState<number>(0);
  const [newVaultName, setNewVaultName] = useState('');
  const [newVaultTarget, setNewVaultTarget] = useState(100);
  const [newVaultDeadline, setNewVaultDeadline] = useState('');
  const [newVaultType, setNewVaultType] = useState('Trip');
  const [creatingVault, setCreatingVault] = useState(false);
  const [currency, setCurrency] = useState('$');

  useEffect(() => {
    if (userStats?.currency) {
      setCurrency(userStats.currency);
    }
  }, [userStats]);

  const fetchVaults = async () => {
    try {
      setLoading(true);
      const data = await api.vaults.getSavingsVaults();
      setSavingsVaults(data);
    } catch (err: any) {
      toast.error('Failed to fetch savings vaults');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVaults();
  }, []);

  const handleCreateVault = async () => {
    if (!newVaultName || newVaultTarget <= 0) {
      toast.error('Please enter a valid name and target amount.');
      return;
    }

    if (newVaultDeadline) {
      const selectedDate = new Date(newVaultDeadline);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (selectedDate < today) {
        toast.error('Deadline cannot be in the past.');
        return;
      }
    }

    setCreatingVault(true);
    try {
      await api.vaults.createSavingsVault(newVaultName, newVaultTarget, newVaultType, newVaultDeadline);
      toast.success('Savings Vault created!');
      setShowSavingsVaultModal(false);
      setNewVaultName('');
      setNewVaultTarget(100);
      setNewVaultDeadline('');
      setNewVaultType('Trip');
      fetchVaults();
      onRefresh();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setCreatingVault(false);
    }
  };

  const handleContributeToVault = async (vaultId: string | number, amount: number) => {
    const balance = transactions.reduce((acc, t) => acc + (t.type === 'income' ? t.amount : -t.amount), 0);
    
    if (amount > balance) {
      toast.error('Insufficient balance to contribute this amount.');
      return;
    }

    try {
      await api.transactions.create({
        amount,
        type: 'expense',
        category: 'Savings',
        date: new Date().toISOString().split('T')[0],
        note: `Contribution to Savings Vault`
      });

      await api.vaults.contributeToSavingsVault(vaultId, amount);
      toast.success('Contribution added!');
      setShowContributeModal(false);
      fetchVaults();
      onRefresh();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-main-text mb-2">Savings Vaults</h1>
          <p className="text-muted-text">Save together with friends for big goals.</p>
        </div>
        <button 
          onClick={() => setShowSavingsVaultModal(true)}
          className="bg-emerald-400 text-navy-900 px-8 py-3 rounded-2xl font-bold hover:opacity-90 transition-all shadow-lg shadow-emerald-400/20 flex items-center justify-center gap-2"
        >
          <Plus size={20} />
          Create New Vault
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 className="w-12 h-12 text-emerald-400 animate-spin mb-4" />
          <p className="text-muted-text font-medium">Loading your vaults...</p>
        </div>
      ) : savingsVaults.length === 0 ? (
        <div className="glass rounded-[2rem] p-12 text-center border-dashed border-2 border-main-text/10">
          <div className="w-20 h-20 bg-emerald-400/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <Target size={40} className="text-emerald-400" />
          </div>
          <h3 className="text-2xl font-bold text-main-text mb-2">No Active Vaults</h3>
          <p className="text-muted-text max-w-md mx-auto mb-8">
            Savings vaults allow you and your friends to pool money together for shared goals like trips, gear, or emergencies.
          </p>
          <button 
            onClick={() => setShowSavingsVaultModal(true)}
            className="text-emerald-400 font-bold hover:underline"
          >
            Start your first vault today
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {savingsVaults.map(vault => {
            const percentage = (vault.current_amount / vault.target_amount) * 100;
            const isStruggling = vault.deadline && (() => {
              const deadline = new Date(vault.deadline);
              const created = new Date(vault.created_at || Date.now());
              const now = new Date();
              const totalDuration = deadline.getTime() - created.getTime();
              const elapsed = now.getTime() - created.getTime();
              const timeProgress = elapsed / totalDuration;
              return (timeProgress > 0.7 && percentage < 40) || (now > deadline && percentage < 100);
            })();
            
            return (
              <motion.div 
                key={vault.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-8 bg-main-text/5 rounded-[2.5rem] border border-main-text/5 group hover:border-emerald-400/30 transition-all relative overflow-hidden flex flex-col"
              >
                {isStruggling && (
                  <motion.div 
                    animate={{ opacity: [0.05, 0.15, 0.05] }}
                    transition={{ duration: 1, repeat: Infinity }}
                    className="absolute inset-0 bg-red-500 pointer-events-none"
                  />
                )}

                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-xl font-bold text-main-text">{vault.name}</h4>
                  <span className={cn(
                    "text-xs font-bold px-3 py-1 rounded-full uppercase tracking-widest",
                    percentage >= 100 ? "text-gold bg-gold/10" : "text-emerald-400 bg-emerald-400/10"
                  )}>
                    {Math.round(percentage)}%
                  </span>
                </div>

                <div className="flex items-center gap-2 mb-8">
                  <span className="text-[10px] font-bold text-muted-text uppercase tracking-widest bg-main-text/5 px-2 py-0.5 rounded-md">
                    {vault.type || 'Trip'}
                  </span>
                  {vault.deadline && (
                    <span className={cn(
                      "text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-md",
                      isStruggling ? "text-red-400 bg-red-400/10" : "text-muted-text bg-main-text/5"
                    )}>
                      Ends {new Date(vault.deadline).toLocaleDateString()}
                    </span>
                  )}
                </div>

                <VaultVisual percentage={percentage} type={vault.type || 'Trip'} isStruggling={isStruggling} />

                <div className="flex items-center justify-between mb-8 mt-auto">
                  <div className="flex -space-x-3">
                    {vault.members?.slice(0, 5).map((m: any) => (
                      <div key={m.user_id} className="relative group/avatar">
                        <div className="w-10 h-10 rounded-full border-2 border-navy-950 bg-navy-900 flex items-center justify-center text-xs font-bold text-main-text shadow-lg overflow-hidden">
                          {m.avatar_url ? (
                            <img src={m.avatar_url} alt={m.username} className="w-full h-full object-cover" />
                          ) : (
                            m.username?.slice(0, 1).toUpperCase()
                          )}
                        </div>
                        <svg className="absolute -inset-1 w-12 h-12 -rotate-90 pointer-events-none">
                          <circle
                            cx="24"
                            cy="24"
                            r="22"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeDasharray={138}
                            strokeDashoffset={138 - (138 * (m.contribution_amount / vault.target_amount))}
                            className="text-emerald-400 opacity-40"
                          />
                        </svg>
                      </div>
                    ))}
                    {vault.members && vault.members.length > 5 && (
                      <div className="w-10 h-10 rounded-full border-2 border-navy-950 bg-navy-800 flex items-center justify-center text-xs font-bold text-muted-text shadow-lg">
                        +{vault.members.length - 5}
                      </div>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-muted-text uppercase font-bold tracking-widest">Target</p>
                    <p className="text-lg font-display font-bold text-main-text">{currency}{vault.target_amount.toLocaleString()}</p>
                  </div>
                </div>

                <button 
                  onClick={() => {
                    setSelectedVault(vault);
                    setContributionAmount(0);
                    setShowContributeModal(true);
                  }}
                  className={cn(
                    "w-full py-4 rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-2",
                    percentage >= 100 
                      ? "bg-gold text-navy-900 shadow-lg shadow-gold/20" 
                      : "bg-emerald-400/10 text-emerald-400 border border-emerald-400/20 hover:bg-emerald-400 hover:text-navy-900"
                  )}
                >
                  {percentage >= 100 ? <Trophy size={18} /> : <Coins size={18} />}
                  {percentage >= 100 ? 'Vault Completed!' : 'Contribute Funds'}
                </button>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Create Vault Modal */}
      <AnimatePresence>
        {showSavingsVaultModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="glass w-full max-w-md rounded-[2.5rem] overflow-hidden border border-white/10 shadow-2xl"
            >
              <div className="p-8">
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h3 className="text-2xl font-bold text-main-text">New Savings Vault</h3>
                    <p className="text-muted-text text-sm">Set a goal and start pooling funds.</p>
                  </div>
                  <button 
                    onClick={() => setShowSavingsVaultModal(false)}
                    className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-muted-text hover:bg-white/10 transition-all"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="space-y-6">
                  <div>
                    <label className="block text-[10px] font-bold text-gold uppercase tracking-[0.2em] mb-2 ml-1">Vault Name</label>
                    <input
                      type="text"
                      value={newVaultName}
                      onChange={(e) => setNewVaultName(e.target.value)}
                      placeholder="e.g. Summer Road Trip"
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-main-text focus:outline-none focus:border-emerald-400/50 transition-all"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-gold uppercase tracking-[0.2em] mb-2 ml-1">Target ({currency})</label>
                      <input
                        type="number"
                        value={newVaultTarget}
                        onChange={(e) => setNewVaultTarget(Number(e.target.value))}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-main-text focus:outline-none focus:border-emerald-400/50 transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gold uppercase tracking-[0.2em] mb-2 ml-1">Type</label>
                      <select
                        value={newVaultType}
                        onChange={(e) => setNewVaultType(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-main-text focus:outline-none focus:border-emerald-400/50 transition-all appearance-none"
                      >
                        <option value="Trip">Trip</option>
                        <option value="Gear">Gear</option>
                        <option value="Emergency">Emergency</option>
                        <option value="Squad">Squad</option>
                        <option value="Vault">General</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-gold uppercase tracking-[0.2em] mb-2 ml-1">Deadline (Optional)</label>
                    <input
                      type="date"
                      value={newVaultDeadline}
                      onChange={(e) => setNewVaultDeadline(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-main-text focus:outline-none focus:border-emerald-400/50 transition-all"
                    />
                  </div>

                  <button
                    onClick={handleCreateVault}
                    disabled={creatingVault}
                    className="w-full py-5 rounded-2xl bg-emerald-400 text-navy-900 font-bold hover:opacity-90 transition-all shadow-lg shadow-emerald-400/20 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {creatingVault ? <Loader2 className="animate-spin" size={20} /> : <Plus size={20} />}
                    Create Vault
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Contribution Modal */}
      <AnimatePresence>
        {showContributeModal && selectedVault && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-navy-950/90 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="glass w-full max-w-md rounded-[2.5rem] overflow-hidden border border-white/10 shadow-2xl"
            >
              <div className="p-8">
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h3 className="text-2xl font-bold text-main-text">Contribute Funds</h3>
                    <p className="text-muted-text text-sm">Add to {selectedVault.name}</p>
                  </div>
                  <button 
                    onClick={() => setShowContributeModal(false)}
                    className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-muted-text hover:bg-white/10 transition-all"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="space-y-6">
                  <div className="p-6 bg-emerald-400/5 rounded-3xl border border-emerald-400/10 text-center">
                    <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-[0.2em] mb-2">Available Balance</p>
                    <p className="text-3xl font-display font-bold text-main-text">
                      {currency}{transactions.reduce((acc, t) => acc + (t.type === 'income' ? t.amount : -t.amount), 0).toLocaleString()}
                    </p>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-gold uppercase tracking-[0.2em] mb-2 ml-1">Contribution Amount ({currency})</label>
                    <div className="relative">
                      <input
                        type="number"
                        value={contributionAmount || ''}
                        onChange={(e) => setContributionAmount(Number(e.target.value))}
                        placeholder="0.00"
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-5 text-2xl font-display font-bold text-main-text focus:outline-none focus:border-emerald-400/50 transition-all"
                      />
                      <div className="absolute right-6 top-1/2 -translate-y-1/2 text-emerald-400">
                        <Coins size={24} />
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    {[10, 20, 50, 100].map(amt => (
                      <button
                        key={amt}
                        onClick={() => setContributionAmount(amt)}
                        className="flex-1 py-3 rounded-xl bg-white/5 border border-white/10 text-sm font-bold text-main-text hover:bg-emerald-400/10 hover:border-emerald-400/30 transition-all"
                      >
                        +{amt}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => handleContributeToVault(selectedVault.id, contributionAmount)}
                    disabled={contributionAmount <= 0}
                    className="w-full py-5 rounded-2xl bg-emerald-400 text-navy-900 font-bold hover:opacity-90 transition-all shadow-lg shadow-emerald-400/20 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    Confirm Contribution
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

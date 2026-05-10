import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Target, 
  Calendar, 
  DollarSign, 
  Trash2, 
  X,
  TrendingUp,
  TrendingDown,
  Clock,
  CheckCircle2,
  Loader2
} from 'lucide-react';
import { toast } from 'sonner';
import { toastFriendlyError } from '../utils/errorHandling';
import { Goal, Transaction, UserStats } from '../types';
import { format, differenceInDays } from 'date-fns';
import { api } from '../services/api';
import ConfirmationModal from '../components/ConfirmationModal';
import { formatCurrency } from '../utils/format';

interface GoalsProps {
  goals: Goal[];
  transactions: Transaction[];
  userStats: UserStats | null;
  onRefresh: () => void;
}

export default function Goals({ goals, transactions, userStats, onRefresh }: GoalsProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const totalIncome = transactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
  const totalExpenses = transactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);
  const monthlySavings = (totalIncome - totalExpenses) / (transactions.length > 0 ? 1 : 1); // Simplified monthly estimate

  const [deletingId, setDeletingId] = useState<string | number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | number | null>(null);
  const [allocationAmounts, setAllocationAmounts] = useState<Record<string | number, string>>({});
  const [allocatingId, setAllocatingId] = useState<string | number | null>(null);

  const currentBalance = totalIncome - totalExpenses;

  const handleAllocate = async (goal: Goal) => {
    const amount = Number(allocationAmounts[goal.id]);
    if (isNaN(amount) || amount <= 0) {
      toast.error('Please enter a valid amount to allocate.');
      return;
    }

    if (amount > currentBalance) {
      toast.error('Insufficient balance to allocate this amount.');
      return;
    }

    const remaining = goal.target_amount - goal.current_amount;
    if (amount > remaining) {
      toast.error("Can't allocate more funds than the goal");
      return;
    }

    setAllocatingId(goal.id);
    try {
      // 1. Update goal progress
      const newTotal = goal.current_amount + amount;
      await api.goals.updateProgress(goal.id as any, newTotal);

      // 2. Create a transaction to reflect the deduction from balance
      await api.transactions.create({
        type: 'expense',
        amount: amount,
        category: 'Goals',
        note: `Goal Allocation: ${goal.name}`,
        date: new Date().toISOString()
      });

      toast.success(`Allocated ${formatCurrency(amount, userStats)} to ${goal.name}`);
      // 3. Clear input and refresh
      setAllocationAmounts(prev => ({ ...prev, [goal.id]: '' }));
      await onRefresh();
    } catch (err: any) {
      console.error('Allocation error:', err);
      toastFriendlyError(err, 'Failed to allocate funds');
    } finally {
      setAllocatingId(null);
    }
  };

  const [withdrawingId, setWithdrawingId] = useState<string | number | null>(null);

  const handleWithdraw = async (goal: Goal) => {
    const amount = Number(allocationAmounts[goal.id]);
    if (isNaN(amount) || amount <= 0) {
      toast.error('Please enter a valid amount to withdraw.');
      return;
    }

    if (amount > goal.current_amount) {
      toast.error("Can't withdraw more than you've saved for this goal.");
      return;
    }

    setWithdrawingId(goal.id);
    try {
      // 1. Update goal progress
      const newTotal = goal.current_amount - amount;
      await api.goals.updateProgress(goal.id as any, newTotal);

      // 2. Create a transaction to reflect the addition to balance
      await api.transactions.create({
        type: 'income',
        amount: amount,
        category: 'Goals',
        note: `Goal Withdrawal: ${goal.name}`,
        date: new Date().toISOString()
      });

      toast.success(`Withdrew ${formatCurrency(amount, userStats)} from ${goal.name}`);
      // 3. Clear input and refresh
      setAllocationAmounts(prev => ({ ...prev, [goal.id]: '' }));
      await onRefresh();
    } catch (err: any) {
      console.error('Withdrawal error:', err);
      toastFriendlyError(err, 'Failed to withdraw funds');
    } finally {
      setWithdrawingId(null);
    }
  };

  const handleDelete = async (id: string | number) => {
    if (!id && id !== 0) {
      toast.error('Error: Goal ID is missing.');
      return;
    }
    setConfirmDeleteId(id);
  };

  const executeDelete = async () => {
    if (confirmDeleteId === null) return;
    
    const id = confirmDeleteId;
    setConfirmDeleteId(null);
    setDeletingId(id);
    
    try {
      console.log('Attempting to delete goal:', id);
      await api.goals.delete(id as any);
      console.log('Goal deleted successfully, refreshing data...');
      toast.success('Goal deleted successfully');
      await onRefresh();
    } catch (err: any) {
      console.error('Delete error:', err);
      toastFriendlyError(err, 'Failed to delete goal');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-display font-bold text-main-text">Goals</h2>
          <p className="text-muted-text">Set targets and track your progress towards them.</p>
        </div>
        <button 
          onClick={() => {
            console.log('Goals: Create Goal button clicked');
            setIsModalOpen(true);
          }}
          className="bg-gold text-navy-900 font-bold px-6 py-3 rounded-2xl flex items-center justify-center space-x-2 hover:opacity-90 transition-all"
        >
          <Plus size={20} />
          <span>Create Goal</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {goals.map((goal) => {
          const progress = (goal.current_amount / goal.target_amount) * 100;
          const remaining = goal.target_amount - goal.current_amount;
          const daysLeft = goal.target_date ? differenceInDays(new Date(goal.target_date), new Date()) : null;
          
          // Estimate completion time
          const getTimeEstimation = (remaining: number, monthlySavings: number) => {
            if (remaining <= 0) return 'Completed!';
            if (monthlySavings <= 0) return 'Not currently saving';
            
            const months = Math.ceil(remaining / monthlySavings);
            if (months > 120) return '10+ years';
            if (months > 12) {
              const years = Math.floor(months / 12);
              const remainingMonths = months % 12;
              return `${years}y ${remainingMonths}m`;
            }
            return `${months} ${months === 1 ? 'month' : 'months'}`;
          };

          const estimatedTime = getTimeEstimation(remaining, monthlySavings);

          return (
            <motion.div 
              key={goal.id}
              layout
              className="glass rounded-3xl p-8 relative group border border-gold/20"
            >
              <button 
                onClick={() => handleDelete(goal.id)}
                disabled={deletingId !== null && String(deletingId) === String(goal.id)}
                className="absolute top-6 right-6 p-2 text-muted-text/20 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all opacity-0 group-hover:opacity-100 disabled:opacity-50"
              >
                {deletingId !== null && String(deletingId) === String(goal.id) ? <Loader2 className="animate-spin" size={18} /> : <Trash2 size={18} />}
              </button>

              <div className="flex items-center space-x-4 mb-8">
                <div className="w-14 h-14 rounded-2xl bg-gold/10 flex items-center justify-center text-gold">
                  <Target size={28} />
                </div>
                <div>
                  <h3 className="text-xl font-display font-bold text-main-text">{goal.name}</h3>
                  <p className="text-muted-text text-sm">Target: {formatCurrency(goal.target_amount, userStats)}</p>
                </div>
              </div>

              <div className="space-y-6">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-muted-text">Progress</span>
                    <span className="text-sm font-bold text-gold">{Math.round(progress)}%</span>
                  </div>
                  <div className="h-3 w-full bg-main-text/5 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, progress)}%` }}
                      transition={{ duration: 1, ease: "easeOut" }}
                      className="h-full bg-gradient-to-r from-gold to-orange-accent rounded-full"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-main-text/5 p-4 rounded-2xl border border-white/5">
                    <p className="text-xs text-muted-text uppercase font-bold tracking-wider mb-1">Saved</p>
                    <p className="text-lg font-display font-bold text-teal-accent">{formatCurrency(goal.current_amount, userStats)}</p>
                  </div>
                  <div className="bg-main-text/5 p-4 rounded-2xl border border-white/5">
                    <p className="text-xs text-muted-text uppercase font-bold tracking-wider mb-1">Remaining</p>
                    <p className="text-lg font-display font-bold text-main-text">{formatCurrency(remaining, userStats)}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 pt-4">
                  {goal.target_date && (
                    <div className="flex items-center space-x-2 text-xs text-muted-text">
                      <Calendar size={14} />
                      <span>Due: {format(new Date(goal.target_date), 'MMM dd, yyyy')}</span>
                    </div>
                  )}
                  {daysLeft !== null && daysLeft > 0 && (
                    <div className="flex items-center space-x-2 text-xs text-muted-text">
                      <Clock size={14} />
                      <span>{daysLeft} days left</span>
                    </div>
                  )}
                  {estimatedTime !== 'Completed!' && estimatedTime !== 'Not currently saving' && (
                    <div className="flex items-center space-x-2 text-xs text-gold">
                      <TrendingUp size={14} />
                      <span>Est. {estimatedTime} to go</span>
                    </div>
                  )}
                  {progress >= 100 && (
                    <div className="flex items-center space-x-2 text-xs text-teal-accent">
                      <CheckCircle2 size={14} />
                      <span>Goal achieved!</span>
                    </div>
                  )}
                </div>
                
                  <div className="pt-2 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium text-muted-text">Allocate Funds</label>
                      <span className="text-[10px] font-bold text-gold uppercase tracking-wider">
                        Balance: {formatCurrency(currentBalance, userStats)}
                      </span>
                    </div>
                    <div className="relative w-full">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-text font-bold text-xs">{userStats?.currency || '$'}</span>
                      <input 
                        type="number"
                        placeholder="0.00"
                        value={allocationAmounts[goal.id] || ''}
                        onChange={(e) => setAllocationAmounts(prev => ({ ...prev, [goal.id]: e.target.value }))}
                        className="w-full bg-main-text/5 border border-white/10 rounded-xl py-2 pl-14 pr-3 text-sm focus:outline-none focus:border-gold/50 transition-all text-main-text"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleAllocate(goal)}
                        disabled={allocatingId !== null || withdrawingId !== null || !allocationAmounts[goal.id]}
                        className="flex-1 bg-gold text-navy-900 px-4 py-2.5 rounded-xl text-xs font-bold hover:opacity-90 transition-all disabled:opacity-50 flex items-center justify-center gap-2 whitespace-nowrap"
                      >
                        {allocatingId === goal.id ? (
                          <Loader2 className="animate-spin" size={14} />
                        ) : (
                          <>
                            <TrendingUp size={14} />
                            <span>Allocate</span>
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => handleWithdraw(goal)}
                        disabled={allocatingId !== null || withdrawingId !== null || !allocationAmounts[goal.id]}
                        className="flex-1 bg-red-500/10 text-red-500 border border-red-500/20 px-4 py-2.5 rounded-xl text-xs font-bold hover:bg-red-500/20 transition-all disabled:opacity-50 flex items-center justify-center gap-2 whitespace-nowrap"
                      >
                        {withdrawingId === goal.id ? (
                          <Loader2 className="animate-spin" size={14} />
                        ) : (
                          <>
                            <TrendingDown size={14} />
                            <span>Withdraw</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
              </div>
            </motion.div>
          );
        })}

        {goals.length === 0 && (
          <div className="md:col-span-2 glass rounded-3xl p-20 text-center">
            <div className="w-20 h-20 bg-gold/10 rounded-full flex items-center justify-center text-gold mx-auto mb-6">
              <Target size={40} />
            </div>
            <h3 className="text-2xl font-display font-bold mb-2 text-main-text">No Goals Yet</h3>
            <p className="text-muted-text mb-8">What are you saving for? A new laptop? A car? A trip?</p>
            <button 
              onClick={() => setIsModalOpen(true)}
              className="bg-gold text-navy-900 font-bold px-8 py-4 rounded-2xl hover:opacity-90 transition-all"
            >
              Set Your First Goal
            </button>
          </div>
        )}
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <GoalModal onClose={() => setIsModalOpen(false)} onSave={onRefresh} userStats={userStats} />
        )}
      </AnimatePresence>

      <ConfirmationModal
        isOpen={confirmDeleteId !== null}
        title="Delete Goal"
        message="Are you sure you want to delete this goal? All progress tracking for this goal will be lost."
        confirmLabel="Delete Goal"
        onConfirm={executeDelete}
        onCancel={() => setConfirmDeleteId(null)}
        isDanger={true}
      />
    </div>
  );
}

export function GoalModal({ onClose, onSave, userStats }: any) {
  const [formData, setFormData] = useState({
    name: '',
    target_amount: '',
    target_date: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        ...formData,
        target_amount: Number(formData.target_amount),
        target_date: formData.target_date || null
      };
      await api.goals.create(payload);
      await onSave();
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-main-bg/80 backdrop-blur-sm"
      />
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="relative w-full max-w-md glass rounded-3xl p-8 shadow-2xl"
      >
        <div className="flex items-center justify-between mb-8">
          <h3 className="text-2xl font-display font-bold text-main-text">New Goal</h3>
          <button onClick={onClose} className="p-2 hover:bg-main-text/10 rounded-full transition-colors text-main-text">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-text ml-1">Goal Name</label>
            <div className="relative">
              <Target className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-text" size={18} />
              <input
                type="text"
                required
                className="w-full bg-main-text/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:border-gold/50 transition-all text-main-text"
                placeholder="e.g., New Laptop"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-text ml-1">Target Amount</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-text font-bold">{userStats?.currency || '$'}</span>
              <input
                type="number"
                required
                className="w-full bg-main-text/5 border border-white/10 rounded-2xl py-4 pl-20 pr-4 focus:outline-none focus:border-gold/50 transition-all text-main-text"
                placeholder="0.00"
                value={formData.target_amount}
                onChange={(e) => setFormData({ ...formData, target_amount: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-text ml-1">Target Date (Optional)</label>
            <div className="relative">
              <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-text" size={18} />
              <input
                type="date"
                className="w-full bg-main-text/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:border-gold/50 transition-all text-main-text"
                value={formData.target_date}
                min={format(new Date(), 'yyyy-MM-dd')}
                onChange={(e) => setFormData({ ...formData, target_date: e.target.value })}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gold text-navy-900 font-bold py-4 rounded-2xl hover:opacity-90 transition-all disabled:opacity-50"
          >
            {loading ? 'Creating...' : 'Create Goal'}
          </button>
        </form>
      </motion.div>
    </div>
  );
}

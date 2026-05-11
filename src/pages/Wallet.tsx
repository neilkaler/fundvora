import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { 
  Plus, 
  Search, 
  Filter, 
  Trash2, 
  Edit2, 
  TrendingUp, 
  TrendingDown,
  X,
  Calendar,
  DollarSign,
  Tag,
  FileText,
  Loader2,
  CreditCard,
  RefreshCw
} from 'lucide-react';
import { Transaction, UserStats } from '../types';
import { format, isValid } from 'date-fns';
import { api } from '../services/api';
import ConfirmationModal from '../components/ConfirmationModal';
import { formatCurrency } from '../utils/format';

interface WalletProps {
  transactions: Transaction[];
  userStats: UserStats | null;
  onRefresh: () => void;
}

const categories = {
  income: ['Allowance', 'Job', 'Gift', 'Side Hustle', 'Initial Balance', 'Goals'],
  expense: ['Food', 'Entertainment', 'Transport', 'Shopping', 'Education', 'Goals']
};

export default function Wallet({ transactions, userStats, onRefresh }: WalletProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [loadingSubs, setLoadingSubs] = useState(false);

  const [deletingId, setDeletingId] = useState<string | number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | number | null>(null);

  const [deletingSubId, setDeletingSubId] = useState<string | number | null>(null);
  const [confirmDeleteSubId, setConfirmDeleteSubId] = useState<string | number | null>(null);

  const fetchSubscriptions = async () => {
    setLoadingSubs(true);
    try {
      const data = await api.subscriptions.list();
      setSubscriptions(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingSubs(false);
    }
  };

  React.useEffect(() => {
    fetchSubscriptions();
  }, []);

  const handleDeleteSub = (id: string | number) => {
    setConfirmDeleteSubId(id);
  };

  const executeDeleteSub = async () => {
    if (confirmDeleteSubId === null) return;
    const id = confirmDeleteSubId;
    setConfirmDeleteSubId(null);
    setDeletingSubId(id);
    try {
      await api.subscriptions.delete(id as any);
      await fetchSubscriptions();
    } catch (err) {
      console.error(err);
    } finally {
      setDeletingSubId(null);
    }
  };

  const handleRefreshAll = async () => {
    await onRefresh();
    await fetchSubscriptions();
  };

  const filteredTransactions = transactions.filter(t => {
    const matchesSearch = t.category.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          t.note.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'all' || t.type === filterType;
    return matchesSearch && matchesType;
  });

  const handleDelete = async (id: string | number) => {
    if (!id && id !== 0) {
      toast.error('Error: Transaction ID is missing.');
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
      console.log('Wallet.tsx: Attempting to delete transaction ID:', id);
      await api.transactions.delete(id as any);
      console.log('Wallet.tsx: Delete successful, refreshing data...');
      await onRefresh();
      toast.success('Transaction deleted');
    } catch (err: any) {
      console.error('Wallet.tsx: Delete error details:', err);
      toast.error('Failed to delete transaction', {
        description: err.message || 'Unknown error occurred.'
      });
    } finally {
      setDeletingId(null);
    }
  };

  const handleEdit = (t: Transaction) => {
    setEditingTransaction(t);
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-display font-bold text-main-text">Wallet</h2>
          <p className="text-muted-text">Manage your income and expenses with ease.</p>
        </div>
        <button 
          onClick={() => {
            setEditingTransaction(null);
            setIsModalOpen(true);
          }}
          className="bg-gold text-navy-900 font-bold px-6 py-3 rounded-2xl flex items-center justify-center space-x-2 hover:opacity-90 transition-all"
        >
          <Plus size={20} />
          <span>Add Transaction</span>
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-text" size={18} />
          <input
            type="text"
            placeholder="Search transactions..."
            className="w-full bg-main-text/5 border border-white/10 rounded-2xl py-3 pl-12 pr-4 focus:outline-none focus:border-gold/50 transition-all text-main-text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex bg-main-text/5 p-1 rounded-2xl border border-white/10">
          {(['all', 'income', 'expense'] as const).map((type) => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={`px-6 py-2 rounded-xl text-sm font-medium transition-all ${
                filterType === type ? 'bg-gold text-navy-900' : 'text-muted-text hover:text-main-text'
              }`}
            >
              {type.charAt(0).toUpperCase() + type.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Transactions List */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 glass rounded-3xl overflow-hidden">
          <div className="p-6 border-b border-white/10 flex items-center justify-between">
            <h3 className="text-xl font-display font-bold text-main-text">Transaction History</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="px-6 py-4 text-xs font-bold text-muted-text uppercase tracking-widest">Date</th>
                  <th className="px-6 py-4 text-xs font-bold text-muted-text uppercase tracking-widest">Category</th>
                  <th className="px-6 py-4 text-xs font-bold text-muted-text uppercase tracking-widest">Note</th>
                  <th className="px-6 py-4 text-xs font-bold text-muted-text uppercase tracking-widest text-right">Amount</th>
                  <th className="px-6 py-4 text-xs font-bold text-muted-text uppercase tracking-widest text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.map((t, idx) => {
                  const date = new Date(t.date);
                  const formattedDate = isValid(date) ? format(date, 'MMM dd, yyyy') : 'Invalid Date';
                  return (
                    <tr key={t.id || `wallet-tx-${idx}-${t.date}`} className="hover:bg-main-text/5 transition-colors group">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-main-text/80">
                        {formattedDate}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-3">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                            t.type === 'income' ? 'bg-teal-accent/20 text-teal-accent' : 'bg-orange-accent/20 text-orange-accent'
                          }`}>
                            {t.type === 'income' ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                          </div>
                          <span className="font-medium text-main-text">{t.category}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-text max-w-xs truncate">
                        {t.note || '-'}
                      </td>
                      <td className={`px-6 py-4 whitespace-nowrap text-right font-bold ${
                        t.type === 'income' ? 'text-teal-accent' : 'text-main-text'
                      }`}>
                        {t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount, userStats)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end space-x-2 transition-opacity">
                          <button 
                            onClick={() => handleEdit(t)}
                            disabled={deletingId !== null && String(deletingId) === String(t.id)}
                            className="p-2 hover:bg-main-text/10 rounded-lg text-muted-text hover:text-gold transition-colors disabled:opacity-50"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button 
                            onClick={() => handleDelete(t.id)}
                            disabled={deletingId !== null && String(deletingId) === String(t.id)}
                            className="p-2 hover:bg-red-500/10 rounded-lg text-muted-text hover:text-red-400 transition-colors disabled:opacity-50"
                          >
                            {deletingId !== null && String(deletingId) === String(t.id) ? <Loader2 className="animate-spin" size={16} /> : <Trash2 size={16} />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {filteredTransactions.length === 0 && (
            <div className="text-center py-20 text-muted-text">
              No transactions found matching your criteria.
            </div>
          )}
        </div>

        {/* Subscriptions Sidebar */}
        <div className="space-y-6">
          <div className="glass rounded-3xl p-6 border border-gold/20">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-display font-bold text-main-text flex items-center space-x-2">
                <CreditCard size={20} className="text-gold" />
                <span>Active Subscriptions</span>
              </h3>
              <button 
                onClick={fetchSubscriptions}
                className="p-2 hover:bg-main-text/10 rounded-lg text-muted-text transition-colors"
                disabled={loadingSubs}
              >
                <RefreshCw size={16} className={loadingSubs ? 'animate-spin' : ''} />
              </button>
            </div>
            
            <div className="space-y-4">
              {subscriptions.map((sub) => (
                <div key={sub.id} className="p-4 rounded-2xl bg-main-text/5 border border-white/5 group">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <p className="font-bold text-main-text">{sub.name}</p>
                      <p className="text-xs text-muted-text">Day {sub.billing_day} of month</p>
                    </div>
                    <p className="font-bold text-orange-accent">-{formatCurrency(sub.amount, userStats)}</p>
                  </div>
                  <div className="flex items-center justify-between mt-4">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-muted-text/60 bg-main-text/5 px-2 py-1 rounded">
                      {sub.category}
                    </span>
                    <button 
                      onClick={() => handleDeleteSub(sub.id)}
                      disabled={deletingSubId === sub.id}
                      className="text-xs text-red-400 opacity-0 group-hover:opacity-100 transition-opacity hover:underline"
                    >
                      {deletingSubId === sub.id ? 'Cancelling...' : 'Cancel'}
                    </button>
                  </div>
                </div>
              ))}
              {subscriptions.length === 0 && (
                <div className="text-center py-8 text-muted-text text-sm">
                  No active subscriptions.
                </div>
              )}
            </div>
            
            <div className="mt-6 p-4 rounded-2xl bg-gold/10 border border-gold/20">
              <p className="text-xs text-gold font-medium">
                Subscriptions are automatically processed on their billing day.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Transaction Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <TransactionModal 
            onClose={() => setIsModalOpen(false)} 
            onSave={handleRefreshAll}
            editingTransaction={editingTransaction}
            userStats={userStats}
          />
        )}
      </AnimatePresence>

      <ConfirmationModal
        isOpen={confirmDeleteId !== null}
        title="Delete Transaction"
        message="Are you sure you want to delete this transaction? This action cannot be undone."
        confirmLabel="Delete"
        onConfirm={executeDelete}
        onCancel={() => setConfirmDeleteId(null)}
        isDanger={true}
      />

      <ConfirmationModal
        isOpen={confirmDeleteSubId !== null}
        title="Cancel Subscription"
        message="Are you sure you want to cancel this subscription? It will no longer be automatically deducted from your balance."
        confirmLabel="Cancel Subscription"
        onConfirm={executeDeleteSub}
        onCancel={() => setConfirmDeleteSubId(null)}
        isDanger={true}
      />
    </div>
  );
}

export function TransactionModal({ onClose, onSave, editingTransaction, userStats }: any) {
  const [formData, setFormData] = useState({
    type: editingTransaction?.type || 'expense',
    amount: editingTransaction?.amount || '',
    category: editingTransaction?.category || '',
    customCategory: '',
    date: editingTransaction?.date || format(new Date(), 'yyyy-MM-dd'),
    note: editingTransaction?.note || '',
    billing_day: '1'
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (formData.type === 'subscription') {
        await api.subscriptions.create({
          name: formData.note || 'Unnamed Subscription',
          amount: Number(formData.amount),
          category: formData.category === 'Other' ? formData.customCategory || 'Other' : formData.category,
          billing_day: Number(formData.billing_day)
        });
      } else {
        const transactionData = {
          type: formData.type as 'income' | 'expense',
          amount: Number(formData.amount),
          category: formData.category === 'Other' ? formData.customCategory || 'Other' : formData.category,
          date: formData.date,
          note: formData.note
        };

        if (editingTransaction) {
          await api.transactions.update(editingTransaction.id as any, transactionData);
        } else {
          await api.transactions.create(transactionData);
        }
      }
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
        className="relative w-full max-w-lg glass rounded-3xl p-8 shadow-2xl"
      >
        <div className="flex items-center justify-between mb-8">
          <h3 className="text-2xl font-display font-bold text-main-text">
            {editingTransaction ? 'Edit Transaction' : formData.type === 'subscription' ? 'New Subscription' : 'New Transaction'}
          </h3>
          <button onClick={onClose} className="p-2 hover:bg-main-text/10 rounded-full transition-colors text-main-text">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="flex bg-main-text/5 p-1 rounded-2xl border border-white/10">
            {(['income', 'expense', 'subscription'] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setFormData({ ...formData, type, category: type === 'subscription' ? 'Subscriptions' : '' })}
                className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${
                  formData.type === type 
                    ? type === 'income' ? 'bg-teal-accent text-navy-900' : type === 'expense' ? 'bg-orange-accent text-navy-900' : 'bg-gold text-navy-900'
                    : 'text-muted-text hover:text-main-text'
                }`}
              >
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-text ml-1">Amount</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-text font-bold">{userStats?.currency || '$'}</span>
                <input
                  type="number"
                  required
                  step="0.01"
                  className="w-full bg-main-text/5 border border-white/10 rounded-2xl py-4 pl-20 pr-4 focus:outline-none focus:border-gold/50 transition-all text-main-text"
                  placeholder="0.00"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-text ml-1">
                {formData.type === 'subscription' ? 'Billing Day' : 'Date'}
              </label>
              <div className="relative">
                {formData.type === 'subscription' ? (
                  <select
                    required
                    className="w-full bg-main-text/5 border border-white/10 rounded-2xl py-4 px-6 focus:outline-none focus:border-gold/50 transition-all appearance-none text-main-text"
                    value={formData.billing_day}
                    onChange={(e) => setFormData({ ...formData, billing_day: e.target.value })}
                  >
                    {Array.from({ length: 31 }).map((_, i) => (
                      <option key={i + 1} value={i + 1} className="bg-main-bg text-main-text">Day {i + 1}</option>
                    ))}
                  </select>
                ) : (
                  <>
                    <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-text" size={18} />
                    <input
                      type="date"
                      required
                      className="w-full bg-main-text/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:border-gold/50 transition-all text-main-text"
                      value={formData.date}
                      onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    />
                  </>
                )}
              </div>
            </div>
          </div>

          {formData.type !== 'subscription' && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-text ml-1">Category</label>
              <div className="relative">
                <Tag className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-text" size={18} />
                <select
                  required
                  className="w-full bg-main-text/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:border-gold/50 transition-all appearance-none text-main-text"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                >
                  <option value="" disabled className="bg-main-bg text-main-text">Select category</option>
                  {categories[formData.type as keyof typeof categories]?.map(cat => (
                    <option key={cat} value={cat} className="bg-main-bg text-main-text">{cat}</option>
                  ))}
                  <option value="Other" className="bg-main-bg text-main-text">Other</option>
                </select>
              </div>
            </div>
          )}

          {formData.category === 'Other' && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-text ml-1">Custom Category Name</label>
              <div className="relative">
                <Tag className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-text" size={18} />
                <input
                  type="text"
                  required
                  placeholder="Enter category name"
                  className="w-full bg-main-text/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:border-gold/50 transition-all text-main-text"
                  value={formData.customCategory || ''}
                  onChange={(e) => setFormData({ ...formData, customCategory: e.target.value })}
                />
              </div>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-text ml-1">
              {formData.type === 'subscription' ? 'Subscription Name' : 'Note (Optional)'}
            </label>
            <div className="relative">
              <FileText className="absolute left-4 top-4 text-muted-text" size={18} />
              <textarea
                required={formData.type === 'subscription'}
                className="w-full bg-main-text/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:border-gold/50 transition-all min-h-[100px] text-main-text resize-none"
                placeholder={formData.type === 'subscription' ? "e.g. Netflix, Spotify" : "What was this for?"}
                value={formData.note}
                onChange={(e) => setFormData({ ...formData, note: e.target.value })}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gold text-navy-900 font-bold py-4 rounded-2xl hover:opacity-90 transition-all disabled:opacity-50"
          >
            {loading ? 'Saving...' : editingTransaction ? 'Update Transaction' : formData.type === 'subscription' ? 'Add Subscription' : 'Save Transaction'}
          </button>
        </form>
      </motion.div>
    </div>
  );
}

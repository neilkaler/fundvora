import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  TrendingUp, 
  TrendingDown, 
  Wallet, 
  PiggyBank, 
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  Calendar as CalendarIcon,
  Lock,
  Crown,
  Flame,
  Zap,
  Info
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer
} from 'recharts';
import { Transaction, Goal, UserStats } from '../types';
import { format, startOfMonth, endOfMonth, subMonths, isWithinInterval } from 'date-fns';
import CalendarView from '../components/CalendarView';
import PremiumReport from '../components/PremiumReport';
import { TransactionModal } from './Wallet';
import { formatCurrency } from '../utils/format';

interface DashboardProps {
  transactions: Transaction[];
  goals: Goal[];
  userStats: UserStats | null;
  onAddTransaction: () => void;
  onGoPremium: () => void;
}

export default function Dashboard({ transactions, goals, userStats, onAddTransaction, onGoPremium }: DashboardProps) {
  const isPremium = userStats?.is_premium === 1;
  const [viewMode, setViewMode] = useState<'chart' | 'calendar'>('chart');
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);

  // Time periods
  const now = new Date();
  const currentMonthStart = startOfMonth(now);
  const currentMonthEnd = endOfMonth(now);
  const lastMonthStart = startOfMonth(subMonths(now, 1));
  const lastMonthEnd = endOfMonth(subMonths(now, 1));

  // Filter transactions
  const currentMonthTransactions = transactions.filter(t => {
    const d = new Date(t.date);
    return d >= currentMonthStart && d <= currentMonthEnd;
  });

  const lastMonthTransactions = transactions.filter(t => {
    const d = new Date(t.date);
    return d >= lastMonthStart && d <= lastMonthEnd;
  });

  // Current Month Stats
  const monthlyIncome = currentMonthTransactions
    .filter(t => t.type === 'income')
    .reduce((acc, t) => acc + t.amount, 0);
  
  const monthlyExpenses = currentMonthTransactions
    .filter(t => t.type === 'expense')
    .reduce((acc, t) => acc + t.amount, 0);

  const monthlySavings = monthlyIncome - monthlyExpenses;
  const monthlySavingsRate = monthlyIncome > 0 ? (monthlySavings / monthlyIncome) * 100 : 0;

  // Last Month Stats for Trends
  const lastMonthlyIncome = lastMonthTransactions
    .filter(t => t.type === 'income')
    .reduce((acc, t) => acc + t.amount, 0);
  
  const lastMonthlyExpenses = lastMonthTransactions
    .filter(t => t.type === 'expense')
    .reduce((acc, t) => acc + t.amount, 0);

  const lastMonthlySavings = lastMonthlyIncome - lastMonthlyExpenses;
  const lastMonthlySavingsRate = lastMonthlyIncome > 0 ? (lastMonthlySavings / lastMonthlyIncome) * 100 : 0;

  // Overall Stats
  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((acc, t) => acc + t.amount, 0);
  
  const totalExpenses = transactions
    .filter(t => t.type === 'expense')
    .reduce((acc, t) => acc + t.amount, 0);

  const balance = totalIncome - totalExpenses;

  // Calculate Trends
  const calculateTrend = (current: number, previous: number) => {
    if (previous === 0) {
      return current > 0 ? 'New' : '0%';
    }
    const diff = ((current - previous) / previous) * 100;
    return `${diff >= 0 ? '+' : ''}${diff.toFixed(1)}%`;
  };

  const incomeTrend = calculateTrend(monthlyIncome, lastMonthlyIncome);
  const expenseTrend = calculateTrend(monthlyExpenses, lastMonthlyExpenses);
  const savingsRateTrend = calculateTrend(monthlySavingsRate, lastMonthlySavingsRate);
  
  // Balance trend (current balance vs balance at end of last month)
  const lastMonthEndBalance = transactions
    .filter(t => new Date(t.date) <= lastMonthEnd)
    .reduce((acc, t) => acc + (t.type === 'income' ? t.amount : -t.amount), 0);
  const balanceTrend = calculateTrend(balance, lastMonthEndBalance);

  // Calculate Health Index
  const goalProgress = goals.length > 0 
    ? (goals.reduce((acc, g) => acc + (g.current_amount / g.target_amount), 0) / goals.length) * 100 
    : 0;
  const healthIndex = Math.min(100, Math.max(0, (monthlySavingsRate * 0.6) + (goalProgress * 0.4)));

  // Prepare chart data (last 7 days)
  const chartData = Array.from({ length: 7 }).map((_, i) => {
    const date = format(new Date(Date.now() - (6 - i) * 24 * 60 * 60 * 1000), 'MMM dd');
    const dayTransactions = transactions.filter(t => format(new Date(t.date), 'MMM dd') === date);
    const income = dayTransactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
    const expense = dayTransactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);
    return { name: date, income, expense };
  });

  return (
    <div className="space-y-8">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-display font-bold text-main-text">Dashboard</h2>
          <p className="text-muted-text">Welcome back! Here's your financial overview.</p>
        </div>
        <div className="flex flex-col md:flex-row md:items-center gap-4">
          <div className="flex items-center space-x-4 glass rounded-2xl px-6 py-3 border border-gold/20">
            <div className="w-10 h-10 bg-gold/20 rounded-xl flex items-center justify-center text-gold">
              <Zap size={24} />
            </div>
            <div>
              <p className="text-xs text-muted-text uppercase font-bold tracking-wider">Experience</p>
              <p className="text-xl font-display font-bold text-main-text">{userStats?.xp || 0} XP</p>
            </div>
          </div>
          <div className="flex items-center space-x-4 glass rounded-2xl px-6 py-3 border border-orange-accent/20">
            <div className="relative">
              <StreakFire days={userStats?.streak_days || 0} isActive={userStats?.streak_saver_active === 1} />
            </div>
            <div>
              <p className="text-xs text-muted-text uppercase font-bold tracking-wider">Streak</p>
              <p className="text-xl font-display font-bold text-main-text">{userStats?.streak_days || 0}</p>
            </div>
          </div>
          <button 
            onClick={() => {
              console.log('Dashboard: Add Transaction button clicked');
              setIsTransactionModalOpen(true);
            }}
            className="bg-gold text-navy-900 font-bold px-6 py-3 rounded-2xl flex items-center justify-center space-x-2 hover:opacity-90 transition-all"
          >
            <Plus size={20} />
            <span>Add Transaction</span>
          </button>
        </div>
      </div>

      {/* Main Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Total Balance" 
          value={formatCurrency(balance, userStats)} 
          icon={Wallet} 
          trend={balanceTrend} 
          isPositive={!balanceTrend.startsWith('-')}
          color="gold"
        />
        <StatCard 
          title="Monthly Income" 
          value={formatCurrency(monthlyIncome, userStats)} 
          icon={TrendingUp} 
          trend={incomeTrend} 
          isPositive={!incomeTrend.startsWith('-')}
          color="teal"
        />
        <StatCard 
          title="Monthly Expenses" 
          value={formatCurrency(monthlyExpenses, userStats)} 
          icon={TrendingDown} 
          trend={expenseTrend} 
          isPositive={parseFloat(expenseTrend) <= 0}
          color="orange"
        />
        <StatCard 
          title="Savings Rate" 
          value={`${monthlySavingsRate.toFixed(1)}%` } 
          icon={PiggyBank} 
          trend={savingsRateTrend} 
          isPositive={!savingsRateTrend.startsWith('-')}
          color="teal"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content Area */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex bg-main-text/5 p-1 rounded-xl">
              <button 
                onClick={() => setViewMode('chart')}
                className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${viewMode === 'chart' ? 'bg-gold text-navy-900' : 'text-muted-text hover:text-main-text'}`}
              >
                Trend Chart
              </button>
              <button 
                onClick={() => setViewMode('calendar')}
                className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${viewMode === 'calendar' ? 'bg-gold text-navy-900' : 'text-muted-text hover:text-main-text'}`}
              >
                Money Calendar
              </button>
            </div>
          </div>

          {viewMode === 'chart' ? (
            <div className="glass rounded-3xl p-8 min-h-[400px]">
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-xl font-display font-bold text-main-text">Financial Trend</h3>
                <div className="flex items-center space-x-4 text-sm">
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 rounded-full bg-teal-accent"></div>
                    <span className="text-muted-text">Income</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 rounded-full bg-orange-accent"></div>
                    <span className="text-muted-text">Expenses</span>
                  </div>
                </div>
              </div>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#14b8a6" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f97316" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#f97316" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                    <XAxis dataKey="name" stroke="var(--color-muted-text)" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="var(--color-muted-text)" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value}`} />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'var(--color-bg-secondary)', 
                        border: '1px solid var(--color-gold)', 
                        borderRadius: '12px',
                        color: 'var(--color-text)'
                      }}
                      itemStyle={{ color: 'var(--color-text)' }}
                    />
                    <Area type="monotone" dataKey="income" stroke="#14b8a6" fillOpacity={1} fill="url(#colorIncome)" strokeWidth={3} />
                    <Area type="monotone" dataKey="expense" stroke="#f97316" fillOpacity={1} fill="url(#colorExpense)" strokeWidth={3} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          ) : (
            <div className="relative">
              {!isPremium && (
                <div className="absolute inset-0 z-10 glass-premium rounded-3xl flex flex-col items-center justify-center text-center p-8">
                  <div className="w-12 h-12 bg-premium-purple/20 rounded-full flex items-center justify-center text-premium-purple mb-4">
                    <Lock size={24} />
                  </div>
                  <h4 className="text-xl font-display font-bold mb-2 text-main-text">Money Calendar</h4>
                  <p className="text-muted-text text-xs mb-4">Upgrade to Premium to unlock your Money Calendar.</p>
                  <button 
                    onClick={onGoPremium}
                    className="bg-premium-purple text-white text-xs font-bold px-6 py-2 rounded-xl hover:opacity-90 transition-all"
                  >
                    Unlock Now
                  </button>
                </div>
              )}
              <div className={!isPremium ? 'blur-md pointer-events-none' : ''}>
                <CalendarView transactions={transactions} />
              </div>
            </div>
          )}
        </div>

        {/* Health Index Card */}
        <div className="glass-gold rounded-3xl p-8 flex flex-col items-center justify-center text-center">
          <h3 className="text-xl font-display font-bold mb-6">Financial Health Index</h3>
          <div className="relative w-48 h-48 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="96"
                cy="96"
                r="80"
                stroke="currentColor"
                strokeWidth="12"
                fill="transparent"
                className="text-muted-text/10"
              />
              <circle
                cx="96"
                cy="96"
                r="80"
                stroke="currentColor"
                strokeWidth="12"
                fill="transparent"
                strokeDasharray={502.4}
                strokeDashoffset={502.4 - (502.4 * healthIndex) / 100}
                className="text-gold transition-all duration-1000 ease-out"
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-5xl font-display font-bold text-gold">{Math.round(healthIndex)}</span>
              <span className="text-muted-text text-sm uppercase tracking-widest">Score</span>
            </div>
          </div>
          <p className="mt-6 text-muted-text text-sm">
            {healthIndex > 80 ? "You're a financial rockstar! Keep it up." : 
             healthIndex > 50 ? "Good progress. Focus on increasing your savings rate." : 
             "Time to review your spending habits."}
          </p>

          <div className="mt-8 pt-8 border-t border-gold/10 w-full text-left">
            <div className="flex items-start space-x-3">
              <div className="p-2 bg-gold/10 rounded-lg text-gold shrink-0">
                <Info size={16} />
              </div>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-gold mb-1">How it's calculated</h4>
                <p className="text-[11px] text-muted-text leading-relaxed">
                  Based on your <strong>savings rate</strong>, <strong>consistency</strong>, 
                  <strong>goal progress</strong>, and <strong>emergency buffer</strong>.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="glass rounded-3xl p-8">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-display font-bold text-main-text">Recent Transactions</h3>
          <button className="text-gold text-sm font-medium hover:underline">View All</button>
        </div>
        <div className="space-y-4">
          {transactions.slice(0, 5).map((t) => (
            <div key={t.id} className="flex items-center justify-between p-4 rounded-2xl bg-main-text/5 hover:bg-main-text/10 transition-all">
              <div className="flex items-center space-x-4">
                <div className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center",
                  t.type === 'income' ? "bg-teal-accent/20 text-teal-accent" : "bg-orange-accent/20 text-orange-accent"
                )}>
                  {t.type === 'income' ? <TrendingUp size={20} /> : <TrendingDown size={20} />}
                </div>
                <div>
                  <p className="font-medium text-main-text">{t.category}</p>
                  <p className="text-xs text-muted-text">{format(new Date(t.date), 'MMM dd, yyyy')}</p>
                </div>
              </div>
              <div className="text-right">
                <p className={cn(
                  "font-bold",
                  t.type === 'income' ? "text-teal-accent" : "text-main-text"
                )}>
                  {t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount, userStats)}
                </p>
                <p className="text-xs text-muted-text">{t.note || 'No note'}</p>
              </div>
            </div>
          ))}
          {transactions.length === 0 && (
            <div className="text-center py-10 text-muted-text">
              No transactions yet. Start by adding one!
            </div>
          )}
        </div>
      </div>

      {/* Financial Health Report Section */}
      <PremiumReport 
        transactions={transactions} 
        goals={goals} 
        userStats={userStats} 
        isPremium={isPremium} 
        onGoPremium={onGoPremium} 
      />

      <AnimatePresence>
        {isTransactionModalOpen && (
          <TransactionModal 
            onClose={() => setIsTransactionModalOpen(false)} 
            onSave={onAddTransaction} 
            userStats={userStats}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, trend, isPositive, color }: any) {
  const colorClasses = {
    gold: "text-gold bg-gold/10 border-gold/20",
    teal: "text-teal-accent bg-teal-accent/10 border-teal-accent/20",
    orange: "text-orange-accent bg-orange-accent/10 border-orange-accent/20",
  }[color as 'gold' | 'teal' | 'orange'];

  return (
    <div className="glass rounded-3xl p-6 border border-main-text/5">
      <div className="flex items-center justify-between mb-4">
        <div className={cn("p-3 rounded-2xl border", colorClasses)}>
          <Icon size={24} />
        </div>
        <div className={cn(
          "flex items-center text-xs font-bold px-2 py-1 rounded-lg",
          isPositive ? "text-teal-accent bg-teal-accent/10" : "text-orange-accent bg-orange-accent/10"
        )}>
          {isPositive ? <ArrowUpRight size={14} className="mr-1" /> : <ArrowDownRight size={14} className="mr-1" />}
          {trend}
        </div>
      </div>
      <p className="text-muted-text text-sm font-medium mb-1">{title}</p>
      <h4 className="text-2xl font-display font-bold text-main-text">{value}</h4>
    </div>
  );
}

function StreakFire({ days, isActive }: { days: number, isActive?: boolean }) {
  let color = "text-orange-500";
  let glow = "shadow-orange-500/20";
  let size = 24;
  let extraEffects = "";
  let containerClass = "bg-main-text/5";

  if (days >= 730) {
    // Super strong + yellow color
    color = "text-yellow-400";
    glow = "shadow-yellow-400/80";
    size = 36;
    extraEffects = "animate-pulse drop-shadow-[0_0_20px_rgba(250,204,21,1)]";
    containerClass = "bg-yellow-400/10 border border-yellow-400/30";
  } else if (days >= 365) {
    // Super strong + purple effects
    color = "text-purple-500";
    glow = "shadow-purple-500/80";
    size = 36;
    extraEffects = "animate-pulse drop-shadow-[0_0_20px_rgba(168,85,247,1)]";
    containerClass = "bg-purple-500/10 border border-purple-500/30";
  } else if (days >= 200) {
    // Very strong
    color = "text-red-500";
    glow = "shadow-red-500/60";
    size = 32;
    extraEffects = "animate-bounce drop-shadow-[0_0_12px_rgba(239,68,68,0.8)]";
    containerClass = "bg-red-500/10 border border-red-500/20";
  } else if (days >= 75) {
    // Stronger
    color = "text-orange-600";
    glow = "shadow-orange-600/40";
    size = 28;
    extraEffects = "drop-shadow-[0_0_8px_rgba(234,88,12,0.6)]";
    containerClass = "bg-orange-600/10 border border-orange-600/20";
  }

  return (
    <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-700 relative", containerClass, glow)}>
      <Flame 
        size={size} 
        className={cn(color, extraEffects, "transition-all duration-500")} 
        fill="currentColor"
      />
      {isActive && (
        <motion.div 
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="absolute -top-1 -right-1 bg-navy-900 border border-gold/50 rounded-full p-1 shadow-lg z-10"
        >
          <Lock size={10} className="text-gold" />
        </motion.div>
      )}
    </div>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}

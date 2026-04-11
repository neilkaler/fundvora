import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from 'motion/react';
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
  Coins,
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
import { calculateFinancialMetrics } from '../utils/metrics';

interface DashboardProps {
  transactions: Transaction[];
  goals: Goal[];
  userStats: UserStats | null;
  onAddTransaction: () => void;
  onGoPremium: () => void;
  onNavigate: (page: string) => void;
}

export default function Dashboard({ transactions, goals, userStats, onAddTransaction, onGoPremium, onNavigate }: DashboardProps) {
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

  const metrics = calculateFinancialMetrics(transactions, goals, userStats);
  let healthIndex = metrics.financialHealthIndex.score;
  const displaySavingsRate = metrics.savingsRate;

  // Calculate Trends
  const calculateTrend = (current: number, previous: number) => {
    if (previous === 0) {
      if (current === 0) return '0%';
      return current > 0 ? '+100%' : '-100%';
    }
    const diff = ((current - previous) / previous) * 100;
    return `${diff >= 0 ? '+' : ''}${diff.toFixed(1)}%`;
  };

  const incomeTrend = calculateTrend(monthlyIncome, lastMonthlyIncome);
  const expenseTrend = calculateTrend(monthlyExpenses, lastMonthlyExpenses);
  const savingsRateTrend = calculateTrend(displaySavingsRate, lastMonthlySavingsRate);
  
  // Balance trend (current balance vs balance at end of last month)
  const lastMonthEndBalance = transactions
    .filter(t => new Date(t.date) <= lastMonthEnd)
    .reduce((acc, t) => acc + (t.type === 'income' ? t.amount : -t.amount), 0);
  const balanceTrend = calculateTrend(balance, lastMonthEndBalance);

  // Prepare chart data (last 7 days)
  const chartData = Array.from({ length: 7 }).map((_, i) => {
    const date = format(new Date(Date.now() - (6 - i) * 24 * 60 * 60 * 1000), 'MMM dd');
    const dayTransactions = transactions.filter(t => format(new Date(t.date), 'MMM dd') === date);
    const income = dayTransactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
    const expense = dayTransactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);
    return { name: date, income, expense };
  });

  const expenseToIncomeRatio = monthlyIncome > 0 ? (monthlyExpenses / monthlyIncome) * 100 : 0;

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
              <Coins size={24} />
            </div>
            <div>
              <p className="text-xs text-muted-text uppercase font-bold tracking-wider">Balance</p>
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
      <div className="space-y-6">
        <BigBalanceCard 
          balance={balance}
          userStats={userStats}
          healthIndex={healthIndex}
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard 
            title="Monthly Income" 
            value={formatCurrency(monthlyIncome, userStats)} 
            icon={TrendingUp} 
            color="teal"
            subtitle="Total earnings this month"
          />
          <StatCard 
            title="Monthly Expenses" 
            value={formatCurrency(monthlyExpenses, userStats)} 
            icon={TrendingDown} 
            trend={`${expenseToIncomeRatio.toFixed(1)}%`}
            isPositive={expenseToIncomeRatio <= 50}
            color="orange"
            subtitle="Percentage of income spent"
          />
          <StatCard 
            title="Savings Rate" 
            value={`${displaySavingsRate.toFixed(1)}%` } 
            icon={PiggyBank} 
            trend="20% Target"
            isPositive={displaySavingsRate >= 20}
            color="teal"
            subtitle={monthlyIncome > 0 ? "Current vs recommended" : "Previous month's rate (Pending new income)"}
          />
        </div>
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
                    <YAxis 
                      stroke="var(--color-muted-text)" 
                      fontSize={12} 
                      tickLine={false} 
                      axisLine={false} 
                      tickFormatter={(value) => formatCurrency(value, userStats)} 
                    />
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
                <CalendarView transactions={transactions} userStats={userStats} />
              </div>
            </div>
          )}
        </div>

        {/* Health Index Card */}
        <div className="relative glass-gold rounded-3xl p-8 flex flex-col items-center justify-center text-center overflow-hidden">
          <div>
            <h3 className="text-xl font-display font-bold mb-6">Financial Health Index</h3>
            <div className="relative w-48 h-48 flex items-center justify-center mx-auto">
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
      </div>

      {/* Recent Transactions */}
      <div className="glass rounded-3xl p-8 border border-gold/20">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-display font-bold text-main-text">Recent Transactions</h3>
          <button 
            onClick={() => onNavigate('wallet')}
            className="text-gold text-sm font-medium hover:underline"
          >
            View All
          </button>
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

function BigBalanceCard({ balance, userStats, healthIndex }: { balance: number, userStats: any, healthIndex: number }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const mouseXSpring = useSpring(x);
  const mouseYSpring = useSpring(y);

  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], ["3deg", "-3deg"]);
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], ["-3deg", "3deg"]);

  const getHealthStatus = (index: number) => {
    if (index >= 80) return { text: 'Excellent', color: 'text-teal-accent', dot: 'bg-teal-accent', shadow: 'rgba(20,184,166,0.8)' };
    if (index >= 50) return { text: 'Stable', color: 'text-gold', dot: 'bg-gold', shadow: 'rgba(212,175,55,0.8)' };
    if (index >= 20) return { text: 'Warning', color: 'text-orange-accent', dot: 'bg-orange-accent', shadow: 'rgba(249,115,22,0.8)' };
    return { text: 'Critical', color: 'text-red-500', dot: 'bg-red-500', shadow: 'rgba(239,68,68,0.8)' };
  };

  const health = getHealthStatus(healthIndex);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    const xPct = mouseX / width - 0.5;
    const yPct = mouseY / height - 0.5;
    x.set(xPct);
    y.set(yPct);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <div className="perspective-[1000px] w-full">
      <motion.div
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          rotateY,
          rotateX,
          transformStyle: "preserve-3d",
        }}
        className="relative w-full h-72 rounded-[2.5rem] overflow-hidden group cursor-pointer"
      >
        {/* Background with shiny effect */}
        <div className="absolute inset-0 bg-gradient-to-br from-navy-800 via-navy-900 to-black border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)]" />
        
        {/* Animated Shine Overlay */}
        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none overflow-hidden">
          <motion.div 
            className="absolute inset-[-100%] bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.05)_0%,transparent_70%)]"
            style={{
              x: useTransform(mouseXSpring, [-0.5, 0.5], ["-25%", "25%"]),
              y: useTransform(mouseYSpring, [-0.5, 0.5], ["-25%", "25%"]),
            }}
          />
        </div>

        {/* Content */}
        <div 
          style={{ transform: "translateZ(80px)" }}
          className="relative h-full flex flex-col items-center justify-center p-8 text-center"
        >
          <div className="w-20 h-20 bg-white/5 rounded-3xl flex items-center justify-center text-gold mb-6 shadow-[0_0_30px_rgba(255,255,255,0.1)] border border-white/10">
            <Wallet size={40} />
          </div>
          <p className="text-gold/60 uppercase tracking-[0.3em] text-[10px] font-black mb-2">Total Net Worth</p>
          <h2 className="text-7xl font-display font-black text-white tracking-tighter drop-shadow-2xl">
            {formatCurrency(balance, userStats)}
          </h2>
          
          <div className="mt-8 flex items-center space-x-3 bg-white/5 backdrop-blur-md px-6 py-2.5 rounded-2xl border border-white/10">
            <div className={`w-2 h-2 rounded-full ${health.dot} animate-pulse`} style={{ boxShadow: `0 0 10px ${health.shadow}` }} />
            <span className="text-xs font-bold text-white/80 tracking-wide">Overall Financial Health: <span className={health.color}>{health.text}</span></span>
          </div>
        </div>

        {/* Decorative elements */}
        <div className="absolute -bottom-10 -right-10 opacity-5 pointer-events-none">
          <Wallet size={300} className="text-gold" />
        </div>
        
        {/* Corner Accents */}
        <div className="absolute top-0 left-0 w-32 h-32 bg-gradient-to-br from-gold/10 to-transparent opacity-50" />
        <div className="absolute bottom-0 right-0 w-32 h-32 bg-gradient-to-tl from-gold/10 to-transparent opacity-50" />
      </motion.div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, trend, isPositive, color, subtitle }: any) {
  const colorClasses = {
    gold: "text-gold bg-gold/10 border-gold/20",
    teal: "text-teal-accent bg-teal-accent/10 border-teal-accent/20",
    orange: "text-orange-accent bg-orange-accent/10 border-orange-accent/20",
  }[color as 'gold' | 'teal' | 'orange'];

  return (
    <div className="glass rounded-3xl p-6 border border-white/5">
      <div className="flex items-center justify-between mb-4">
        <div className={cn("p-3 rounded-2xl border", colorClasses)}>
          <Icon size={24} />
        </div>
        {trend && (
          <div className={cn(
            "flex items-center text-[10px] font-bold px-2 py-1 rounded-lg",
            isPositive ? "text-teal-accent bg-teal-accent/10" : "text-orange-accent bg-orange-accent/10"
          )}>
            {trend.includes('%') && !trend.includes('Target') && (
              trend.startsWith('-') ? <ArrowDownRight size={12} className="mr-1" /> : <ArrowUpRight size={12} className="mr-1" />
            )}
            {trend}
          </div>
        )}
      </div>
      <p className="text-muted-text text-sm font-medium mb-1">{title}</p>
      <h4 className="text-2xl font-display font-bold text-main-text">{value}</h4>
      {subtitle && <p className="text-[10px] text-muted-text mt-2 font-medium">{subtitle}</p>}
    </div>
  );
}

function StreakFire({ days, isActive }: { days: number, isActive?: boolean }) {
  let color = "text-orange-500";
  let glow = "shadow-orange-500/20";
  let size = 24;
  let extraEffects = "";
  let containerClass = "bg-main-text/5";
  let particleCount = 0;

  if (days >= 730) {
    color = "text-yellow-400";
    glow = "shadow-yellow-400/80";
    size = 36;
    extraEffects = "animate-pulse drop-shadow-[0_0_20px_rgba(250,204,21,1)]";
    containerClass = "bg-yellow-400/10 border border-yellow-400/30";
    particleCount = 15;
  } else if (days >= 365) {
    color = "text-purple-500";
    glow = "shadow-purple-500/80";
    size = 36;
    extraEffects = "animate-pulse drop-shadow-[0_0_20px_rgba(168,85,247,1)]";
    containerClass = "bg-purple-500/10 border border-purple-500/30";
    particleCount = 12;
  } else if (days >= 100) {
    // Purple Tier: 100+ days
    color = "text-purple-500";
    glow = "shadow-purple-500/40";
    size = 32;
    extraEffects = "animate-pulse drop-shadow-[0_0_10px_rgba(168,85,247,0.6)]";
    containerClass = "bg-purple-500/10 border border-purple-500/20";
    // Particles low to high (e.g., 3 to 10)
    particleCount = Math.min(10, Math.floor(3 + (days - 100) / 10));
  } else if (days >= 50) {
    // Red Tier: 50-99 days
    color = "text-red-500";
    glow = "shadow-red-500/40";
    size = 30;
    extraEffects = "animate-pulse drop-shadow-[0_0_8px_rgba(239,68,68,0.5)]";
    containerClass = "bg-red-500/10 border border-red-500/20";
    // Particles low to high (e.g., 2 to 8)
    particleCount = Math.min(8, Math.floor(2 + (days - 50) / 8));
  } else if (days >= 10) {
    // Orange Tier: 10-49 days
    color = "text-orange-500";
    glow = "shadow-orange-500/30";
    size = 26;
    extraEffects = "animate-pulse drop-shadow-[0_0_5px_rgba(249,115,22,0.4)]";
    containerClass = "bg-orange-500/5 border border-orange-500/10";
    // Particles low to high (e.g., 1 to 5)
    particleCount = Math.min(5, Math.floor(1 + (days - 10) / 10));
  }

  const particleColor = color.replace('text-', 'bg-');

  return (
    <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-700 relative", containerClass, glow)}>
      {particleCount > 0 && (
        <div className="absolute inset-0 pointer-events-none rounded-2xl">
          {[...Array(particleCount)].map((_, i) => (
            <motion.div
              key={i}
              className={cn("absolute w-1 h-1 rounded-full", particleColor)}
              initial={{ 
                left: "50%",
                bottom: "30%",
                opacity: 0, 
                scale: 0 
              }}
              animate={{ 
                bottom: ["30%", "130%"],
                left: ["50%", `${20 + Math.random() * 60}%`],
                opacity: [0, 1, 1, 0],
                scale: [0, 1.2, 0.8, 0]
              }}
              transition={{ 
                duration: 2 + Math.random() * 2, 
                repeat: Infinity, 
                repeatDelay: Math.random() * 5,
                delay: Math.random() * 4,
                ease: "easeOut"
              }}
            />
          ))}
        </div>
      )}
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

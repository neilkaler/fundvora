import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  PieChart as PieChartIcon, 
  TrendingUp, 
  TrendingDown, 
  Brain,
  Info,
  Activity,
  Sparkles,
  Crown,
  Lock,
  Loader2,
  ArrowRight,
  Clock
} from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip,
  Legend,
  CartesianGrid
} from 'recharts';
import { Transaction, Goal, UserStats } from '../types';
import { format, startOfMonth, subMonths, differenceInCalendarDays } from 'date-fns';
import { GoogleGenAI } from "@google/genai";
import { api } from '../services/api';
import { formatCurrency } from '../utils/format';
import { calculateFinancialMetrics } from '../utils/metrics';
import { clsx } from 'clsx';

interface InsightsProps {
  transactions: Transaction[];
  goals: Goal[];
  userStats: UserStats | null;
  onGoPremium: () => void;
}

const COLORS = ['#d4af37', '#14b8a6', '#f97316', '#ef4444', '#8b5cf6', '#ec4899', '#3b82f6'];
const INCOME_COLORS = ['#10b981', '#3b82f6', '#06b6d4', '#84cc16', '#6366f1', '#8b5cf6', '#0ea5e9', '#14b8a6', '#a855f7', '#22c55e'];

export default function Insights({ transactions, goals, userStats, onGoPremium }: InsightsProps) {
  const [aiPersonality, setAiPersonality] = useState<{ name: string; description: string } | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [activeTab, setActiveTab] = useState<'spending' | 'income'>('spending');

  const isPremium = userStats?.is_premium === 1;

  useEffect(() => {
    // Track that the user is reading insights
    api.userStats.trackInsights().catch(console.error);
  }, []);

  // Spending by Category
  const expenseTransactions = transactions.filter(t => t.type === 'expense');
  const expenseCategories = Array.from(new Set(expenseTransactions.map(t => t.category)));
  const spendingData = expenseCategories.map(cat => ({
    name: cat,
    value: expenseTransactions.filter(t => t.category === cat).reduce((acc, t) => acc + t.amount, 0)
  })).sort((a, b) => b.value - a.value);

  // Income by Category
  const incomeTransactions = transactions.filter(t => t.type === 'income');
  const incomeCategories = Array.from(new Set(incomeTransactions.map(t => t.category)));
  const incomeData = incomeCategories.map(cat => ({
    name: cat,
    value: incomeTransactions.filter(t => t.category === cat).reduce((acc, t) => acc + t.amount, 0)
  })).sort((a, b) => b.value - a.value);

  const activePieData = activeTab === 'spending' ? spendingData : incomeData;
  const activeColor = activeTab === 'spending' ? 'text-gold' : 'text-teal-accent';
  const activeIconColor = activeTab === 'spending' ? '#d4af37' : '#14b8a6';

  const oldestTransaction = transactions.length > 0 
    ? new Date(Math.min(...transactions.map(t => new Date(t.date).getTime())))
    : new Date();
  const monthsOfData = differenceInCalendarDays(new Date(), oldestTransaction) / 30;
  const hasInsufficientData = monthsOfData < 3;

  // Monthly Comparison (Last 6 months + 1 projected)
  const monthlyData = Array.from({ length: 7 }).map((_, i) => {
    const isProjected = i === 6;
    const now = new Date();
    // Offset by 1 for projection to be for NEXT month
    const monthDate = subMonths(now, isProjected ? -1 : 5 - i); 
    const monthStr = format(monthDate, 'MMM');
    
    if (isProjected) {
      if (hasInsufficientData) {
        return { name: `${monthStr}*`, income: 0, expense: 0, isProjected: true, insufficientData: true };
      }

      // Calculate average of last 3 months for projection (excluding current month if it's incomplete)
      const last3CompletedMonths = transactions.filter(t => {
        const d = new Date(t.date);
        const threeMonthsAgo = startOfMonth(subMonths(now, 3));
        const currentMonthStart = startOfMonth(now);
        return d >= threeMonthsAgo && d < currentMonthStart;
      });
      
      const avgIncome = last3CompletedMonths.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0) / 3;
      const avgExpense = last3CompletedMonths.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0) / 3;
      
      return { name: `${monthStr}*`, income: Math.round(avgIncome), expense: Math.round(avgExpense), isProjected: true };
    }

    const monthTransactions = transactions.filter(t => {
      const d = new Date(t.date);
      return d.getMonth() === monthDate.getMonth() && d.getFullYear() === monthDate.getFullYear();
    });
    const income = monthTransactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
    const expense = monthTransactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);
    return { name: monthStr, income, expense, isProjected: false };
  });

  useEffect(() => {
    // Load personality from cache
    if (userStats?.user_id) {
      const cached = localStorage.getItem(`fundvora_ai_personality_${userStats.user_id}`);
      if (cached) {
        try {
          setAiPersonality(JSON.parse(cached));
        } catch (e) {
          console.error('Failed to parse cached personality');
        }
      }
    }

    if (isPremium && transactions.length > 10 && !aiPersonality) {
      const lastFetchTime = localStorage.getItem(`fundvora_ai_personality_time_${userStats?.user_id}`);
      const oneHourAgo = Date.now() - (60 * 60 * 1000);
      
      if (!lastFetchTime || parseInt(lastFetchTime) < oneHourAgo) {
        fetchAiInsights();
      }
    }
  }, [isPremium, transactions.length, !!userStats?.user_id, !!aiPersonality]);

  const fetchAiInsights = async (retryCount = 0) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error('Gemini API key is not configured.');
      return;
    }

    setLoadingAi(true);
    try {
      // Add a small delay for retries
      if (retryCount > 0) {
        await new Promise(resolve => setTimeout(resolve, 1000 * retryCount));
      }

      const ai = new GoogleGenAI({ apiKey });
      const currency = userStats?.currency || '$';
      const prompt = `Based on these financial habits, provide a simple "Spender Personality" name and a 1-sentence overview:
      Total Income: ${transactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0)}
      Total Expenses: ${transactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0)}
      Top Spending Category: ${spendingData[0]?.name || 'None'}
      Top Income Category: ${incomeData[0]?.name || 'None'}
      Currency: ${currency}
      
      IMPORTANT: Use the currency symbol "${currency}" for any monetary values in the description.
      Format as JSON: { "personality": { "name": "...", "description": "..." } }`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: { responseMimeType: "application/json" }
      });

      const data = JSON.parse(response.text || '{}');
      if (data.personality) {
        setAiPersonality(data.personality);
        localStorage.setItem(`fundvora_ai_personality_${userStats?.user_id}`, JSON.stringify(data.personality));
        localStorage.setItem(`fundvora_ai_personality_time_${userStats?.user_id}`, Date.now().toString());
      }
    } catch (err: any) {
      console.error('AI Personality Error:', err);
      
      // If quota exhausted, don't retry aggressively and use fallback if possible
      if (err?.message?.includes('429') || err?.message?.includes('RESOURCE_EXHAUSTED')) {
        console.warn('Gemini Quota Exhausted. Using fallback personality.');
        localStorage.setItem(`fundvora_gemini_quota_exhausted`, Date.now().toString());
        setLoadingAi(false);
        return;
      }

      if (retryCount < 2) {
        return fetchAiInsights(retryCount + 1);
      }
    } finally {
      setLoadingAi(false);
    }
  };

  // Financial Metrics
  const metrics = calculateFinancialMetrics(transactions, goals, userStats);
  const currentSavingsRate = metrics.savingsRate;

  // Fallback personality logic if not premium or AI fails
  const fallbackPersonality = () => {
    const savingsRate = currentSavingsRate;

    if (savingsRate >= 50) {
      return { 
        name: "The Wealth Architect", 
        description: "You're building a fortress. Your high savings rate is setting you up for massive long-term freedom." 
      };
    } else if (savingsRate >= 30) {
      return { 
        name: "The Strategist", 
        description: "You balance your spending and savings with precision, ensuring growth while enjoying the present." 
      };
    } else if (savingsRate >= 15) {
      return { 
        name: "The Steady Climber", 
        description: "You're making consistent progress. A solid foundation that will grow steadily over time." 
      };
    } else if (savingsRate > 0) {
      return { 
        name: "The Experience Seeker", 
        description: "You live in the moment. While you enjoy your experiences, consider boosting your buffer for future adventures." 
      };
    } else if (savingsRate === 0 && transactions.filter(t => t.type === 'income').length > 0) {
      return { 
        name: "The Break-Even Artist", 
        description: "You're perfectly balanced, but have no margin for error. Try to find small wins to start your stack." 
      };
    } else {
      return { 
        name: "The Spender", 
        description: "Your expenses are outpacing your income. It's time to audit your habits and reclaim your financial power." 
      };
    }
  };

  const personality = aiPersonality || fallbackPersonality();

  const isQuotaExhausted = () => {
    const lastExhausted = localStorage.getItem(`fundvora_gemini_quota_exhausted`);
    if (!lastExhausted) return false;
    const fourHoursAgo = Date.now() - (4 * 60 * 60 * 1000);
    return parseInt(lastExhausted) > fourHoursAgo;
  };

  return (
    <div className="space-y-8">
      {isQuotaExhausted() && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-2xl flex items-center gap-4"
        >
          <div className="w-10 h-10 bg-amber-500/20 rounded-full flex items-center justify-center text-amber-500 shrink-0">
            <Info size={20} />
          </div>
          <div>
            <p className="text-sm font-bold text-amber-500 uppercase tracking-widest">AI Services Limited</p>
            <p className="text-xs text-amber-400/80">Our AI coach is currently processing a high volume of requests. Using pre-calculated insights until capacity returns.</p>
          </div>
        </motion.div>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-display font-bold text-main-text">Insights</h2>
          <p className="text-muted-text">Deep dive into your financial behavior and patterns.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Personality Card */}
        <div className="lg:col-span-1 glass-gold rounded-3xl p-8 flex flex-col items-center text-center relative overflow-hidden">
          {loadingAi && (
            <div className="absolute inset-0 bg-main-bg/60 backdrop-blur-sm z-10 flex items-center justify-center">
              <Loader2 className="animate-spin text-gold" size={32} />
            </div>
          )}
          <div className="w-20 h-20 bg-gold/20 rounded-full flex items-center justify-center text-gold mb-6">
            <Brain size={40} />
          </div>
          <h3 className="text-sm uppercase tracking-widest text-gold font-bold mb-2 flex items-center gap-2">
            <span>Spender Personality</span>
          </h3>
          <h4 className="text-2xl font-display font-bold mb-4 text-main-text">{personality.name}</h4>
          <p className="text-muted-text text-sm leading-relaxed">
            {personality.description}
          </p>
          
          {!isPremium && (
            <div className="mt-8 pt-8 w-full">
              <p className="text-[10px] text-muted-text uppercase font-bold tracking-widest mb-4">Basic Analysis</p>
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs text-muted-text uppercase font-bold">Savings Rate</span>
                <span className="text-gold font-bold">
                  {currentSavingsRate.toFixed(1)}%
                </span>
              </div>
              <div className="h-2 w-full bg-main-text/5 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gold rounded-full transition-all duration-1000" 
                  style={{ width: `${Math.max(0, Math.min(100, currentSavingsRate))}%` }} 
                />
              </div>
            </div>
          )}
        </div>

        {/* Breakdown Breakdown */}
        <div className="lg:col-span-2 glass rounded-3xl p-8 h-full flex flex-col">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <h3 className="text-xl font-display font-bold flex items-center space-x-2 text-main-text">
              <PieChartIcon className={activeColor} size={24} />
              <span>Breakdown</span>
            </h3>
            
            <div className="flex p-1 bg-main-text/5 rounded-xl self-start">
              <button 
                onClick={() => setActiveTab('spending')}
                className={clsx(
                  "px-4 py-1.5 rounded-lg text-xs font-bold transition-all relative",
                  activeTab === 'spending' ? "text-main-bg" : "text-muted-text hover:text-main-text"
                )}
              >
                {activeTab === 'spending' && (
                  <motion.div 
                    layoutId="activeTab"
                    className="absolute inset-0 bg-gold rounded-lg"
                    transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                  />
                )}
                <span className="relative z-10">Spending</span>
              </button>
              <button 
                onClick={() => setActiveTab('income')}
                className={clsx(
                  "px-4 py-1.5 rounded-lg text-xs font-bold transition-all relative",
                  activeTab === 'income' ? "text-main-bg" : "text-muted-text hover:text-main-text"
                )}
              >
                {activeTab === 'income' && (
                  <motion.div 
                    layoutId="activeTab"
                    className="absolute inset-0 bg-teal-accent rounded-lg"
                    transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                  />
                )}
                <span className="relative z-10">Income</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center flex-1">
            <div className="h-[250px] w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <PieChart key={`${activeTab}-${activePieData.length}`}>
                  <Pie
                    data={activePieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                    isAnimationActive={true}
                    animationDuration={800}
                    nameKey="name"
                  >
                    {activePieData.map((entry, index) => (
                      <Cell key={`cell-${activeTab}-${entry.name}-${index}`} fill={activeTab === 'spending' ? COLORS[index % COLORS.length] : INCOME_COLORS[index % INCOME_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'var(--color-bg-secondary)', 
                      border: `1px solid ${activeIconColor}`, 
                      borderRadius: '12px',
                      color: 'var(--color-text)'
                    }}
                    itemStyle={{ color: 'var(--color-text)' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-4 max-h-[250px] overflow-y-auto pr-2 custom-scrollbar">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-4"
                >
                  {activePieData.map((item, index) => (
                    <div key={`legend-${activeTab}-${item.name}-${index}`} className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: activeTab === 'spending' ? COLORS[index % COLORS.length] : INCOME_COLORS[index % INCOME_COLORS.length] }} />
                        <span className="text-sm text-main-text">{item.name}</span>
                      </div>
                      <span className="text-sm font-bold text-main-text">{formatCurrency(item.value, userStats)}</span>
                    </div>
                  ))}
                  {activePieData.length === 0 && (
                    <div className="text-center py-10 text-muted-text">
                      No {activeTab} logged yet.
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      <SavingsOptimizer 
        goals={goals} 
        monthlySavings={transactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0) - transactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0)} 
        userStats={userStats} 
        transactions={transactions} 
        isPremium={isPremium}
      />

      {/* Advanced Analytics Section (Premium Only) */}
      <div className="relative">
        {!isPremium && (
          <div className="absolute inset-0 z-10 glass-premium rounded-3xl flex flex-col items-center justify-center text-center p-8">
            <div className="w-16 h-16 bg-premium-purple/20 rounded-full flex items-center justify-center text-premium-purple mb-4">
              <Lock size={32} />
            </div>
            <h4 className="text-2xl font-display font-bold mb-2 text-main-text">Advanced Analytics</h4>
            <p className="text-muted-text mb-6 max-w-md">Unlock predictive trends, weekly breakdowns, and AI-driven spending forecasts.</p>
            <button 
              onClick={onGoPremium}
              className="bg-premium-purple text-white font-bold px-8 py-3 rounded-2xl hover:opacity-90 transition-all premium-glow"
            >
              Upgrade to Premium
            </button>
          </div>
        )}
        
        <div className={`glass rounded-3xl p-8 ${!isPremium ? 'blur-md pointer-events-none' : ''}`}>
          <h3 className="text-xl font-display font-bold mb-4 flex items-center space-x-2 text-main-text">
            <Activity className="text-teal-accent" size={24} />
            <span>Predictive Trends</span>
          </h3>
          <p className="text-xs text-muted-text mb-6">
            Historical data comparison with a <span className="text-teal-accent font-bold">Projected (*)</span> forecast for next month based on your average behavior. 
            {hasInsufficientData && <span className="ml-2 text-orange-accent">(Needs at least 3 months of data for accuracy)</span>}
          </p>
          
          {hasInsufficientData && (
            <div className="mb-6 p-4 bg-orange-accent/5 border border-orange-accent/20 rounded-2xl flex items-start gap-3">
              <div className="w-10 h-10 bg-orange-accent/10 rounded-xl flex items-center justify-center text-orange-accent shrink-0">
                <Clock size={20} />
              </div>
              <div className="flex-1">
                <p className="text-sm font-bold text-main-text">More Data Needed</p>
                <p className="text-xs text-muted-text leading-relaxed">
                  We need at least 3 months of financial history to generate accurate predictive trends and forecasts. 
                  Keep tracking your transactions to unlock personalized insights!
                </p>
              </div>
            </div>
          )}

          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                <XAxis dataKey="name" stroke="var(--color-muted-text)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--color-muted-text)" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => formatCurrency(value, userStats)} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'var(--color-bg-secondary)', 
                    border: '1px solid var(--color-gold)', 
                    borderRadius: '12px',
                    color: 'var(--color-text)'
                  }}
                  itemStyle={{ color: 'var(--color-text)' }}
                  cursor={{ fill: 'var(--color-text)', opacity: 0.05 }}
                />
                <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                <Bar dataKey="income" fill="#14b8a6" radius={[4, 4, 0, 0]} name="Income" />
                <Bar dataKey="expense" fill="#f97316" radius={[4, 4, 0, 0]} name="Expenses" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* AI Financial Coach Section */}
      <div className="pt-4">
        <AIFinancialCoach 
          isPremium={isPremium} 
          transactions={transactions} 
          goals={goals} 
          userStats={userStats}
          onGoPremium={onGoPremium} 
        />
      </div>
    </div>
  );
}

function AIFinancialCoach({ isPremium, transactions, goals, userStats, onGoPremium }: { isPremium: boolean, transactions: Transaction[], goals: Goal[], userStats: UserStats | null, onGoPremium: () => void }) {
  const [advice, setAdvice] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const getAdvice = async (retryCount = 0) => {
    if (!isPremium) return;
    
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return;

    setLoading(true);
    try {
      // Add a small delay for retries
      if (retryCount > 0) {
        await new Promise(resolve => setTimeout(resolve, 1000 * retryCount));
      }

      const ai = new GoogleGenAI({ apiKey });
      const currency = userStats?.currency || '$';
      const prompt = `You are a world-class elite financial coach focusing on maximum wealth performance.
      Review the user's financial audit:
      Recent History: ${JSON.stringify(transactions.slice(0, 40))}
      Active Objectives: ${JSON.stringify(goals)}
      Currency: ${currency}
      
      Provide 5 highly sophisticated, actionable, and diverse financial optimization strategies.
      Instructions:
      1. Specific luxury/discretionary spend audit
      2. High-performance saving behavior hack
      3. Strategic allocation for existing assets
      4. Targeted goal acceleration tactic
      5. Psychological framework for sustainable wealth
      
      Keep each strategy under 25 words. Use direct and authoritative language.
      IMPORTANT: Use the currency symbol "${currency}" for any monetary values in the tips.
      Format as JSON: { "tips": ["...", "...", "...", "...", "..."] }`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: { responseMimeType: "application/json" }
      });

      const data = JSON.parse(response.text || '{}');
      if (data.tips) {
        setAdvice(data.tips);
        localStorage.setItem(`fundvora_ai_coach_${userStats?.user_id}`, JSON.stringify(data.tips));
        localStorage.setItem(`fundvora_ai_coach_time_${userStats?.user_id}`, Date.now().toString());
      }
    } catch (err: any) {
      console.error('AI Coach Error:', err);
      
      if (err?.message?.includes('429') || err?.message?.includes('RESOURCE_EXHAUSTED')) {
        console.warn('Gemini Quota Exhausted for AI Coach.');
        localStorage.setItem(`fundvora_gemini_quota_exhausted`, Date.now().toString());
        return;
      }

      if (retryCount < 2) {
        return getAdvice(retryCount + 1);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userStats?.user_id) {
      const cached = localStorage.getItem(`fundvora_ai_coach_${userStats.user_id}`);
      if (cached) {
        try {
          setAdvice(JSON.parse(cached));
        } catch (e) {}
      }
    }
  }, [userStats?.user_id]);

  return (
    <div className="relative">
      {!isPremium && (
        <div className="absolute inset-0 z-10 glass-premium rounded-[2.5rem] flex flex-col items-center justify-center text-center p-8">
          <div className="w-16 h-16 bg-premium-purple/20 rounded-full flex items-center justify-center text-premium-purple mb-4">
            <Lock size={32} />
          </div>
          <h4 className="text-2xl font-display font-bold mb-2 text-main-text">AI Financial Coach</h4>
          <p className="text-muted-text mb-6 max-w-md">Get personalized, AI-driven strategies to optimize your wealth and reach your goals 2x faster.</p>
          <button 
            onClick={onGoPremium}
            className="bg-premium-purple text-white font-bold px-8 py-3 rounded-2xl hover:opacity-90 transition-all premium-glow"
          >
            Upgrade to Premium
          </button>
        </div>
      )}
      
      <div className={`glass rounded-[2.5rem] p-10 border border-premium-purple/20 relative overflow-hidden ${!isPremium ? 'blur-md pointer-events-none' : ''}`}>
        <div className="absolute top-0 right-0 w-64 h-64 bg-premium-purple/5 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/2" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10 relative z-10">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 bg-premium-purple/10 rounded-2xl flex items-center justify-center text-premium-purple">
              <Brain size={32} />
            </div>
            <div>
              <h4 className="text-2xl font-display font-bold text-main-text">AI Financial Coach</h4>
              <p className="text-muted-text text-sm">Real-time wealth optimization</p>
            </div>
          </div>
          
          <button 
            onClick={() => getAdvice(0)}
            disabled={loading}
            className="bg-main-text/5 hover:bg-main-text/10 px-6 py-3 rounded-2xl font-bold text-sm transition-all flex items-center space-x-2 disabled:opacity-50 text-main-text"
          >
            {loading ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} className="text-premium-purple" />}
            <span>{advice.length > 0 ? 'Refresh Strategy' : 'Generate Strategy'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10">
          {advice.length > 0 ? (
            advice.map((tip, i) => (
              <motion.div 
                key={`advice-tip-${tip.substring(0, 10)}-${i}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="bg-main-text/5 p-6 rounded-3xl hover:border-premium-purple/30 transition-all"
              >
                <div className="w-8 h-8 bg-premium-purple/10 rounded-lg flex items-center justify-center text-premium-purple mb-4 font-bold text-xs">
                  0{i + 1}
                </div>
                <p className="text-main-text/80 leading-relaxed">{tip}</p>
              </motion.div>
            ))
          ) : (
            <div className="col-span-3 py-12 text-center rounded-3xl">
              <p className="text-muted-text font-medium">Click generate to receive your personalized wealth strategy.</p>
            </div>
          )}
        </div>

        <div className="mt-10 pt-6 border-t border-white/5 text-center relative z-10">
          <p className="text-[10px] text-muted-text/50 italic uppercase tracking-widest max-w-2xl mx-auto leading-relaxed">
            Disclaimer: The AI Financial Coach provides automated insights based on your transaction history. These suggestions are for educational purposes only and do not constitute professional financial, investment, or legal advice. Fundvora is not responsible for any financial outcomes resulting from these strategies.
          </p>
        </div>
      </div>
    </div>
  );
}

function SavingsOptimizer({ goals, monthlySavings, userStats, transactions, isPremium }: { goals: Goal[], monthlySavings: number, userStats: UserStats | null, transactions: Transaction[], isPremium: boolean }) {
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(goals[0]?.id ? String(goals[0].id) : null);
  const activeGoal = goals.find(g => String(g.id) === selectedGoalId) || goals[0];
  const [activeSuggestions, setActiveSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (goals.length > 0 && !selectedGoalId) {
      setSelectedGoalId(String(goals[0].id));
    }
  }, [goals]);

  useEffect(() => {
    if (activeGoal && userStats?.user_id) {
      const today = new Date().toISOString().split('T')[0];
      const cached = localStorage.getItem(`fundvora_ai_optimizer_${userStats.user_id}_${activeGoal.id}`);
      const cachedDate = localStorage.getItem(`fundvora_ai_optimizer_date_${userStats.user_id}_${activeGoal.id}`);
      
      // Global restriction: Has any optimization been generated today?
      const globalLastRunStr = localStorage.getItem(`fundvora_ai_optimizer_global_last_run_${userStats.user_id}`);
      const hasGeneratedToday = globalLastRunStr === today;

      if (cached && cachedDate === today) {
        try {
          setActiveSuggestions(JSON.parse(cached));
        } catch (e) {}
      } else if (!hasGeneratedToday) {
        // Only trigger if we haven't generated anything at all today
        getAiSuggestions();
      } else {
        // Daily limit reached for new generations, show fallback or empty if no cache
        setActiveSuggestions([]);
      }
    }
  }, [selectedGoalId, !!userStats?.user_id]);

  const getAiSuggestions = async (retryCount = 0) => {
    if (!activeGoal) return;
    
    // Safety check again inside the function
    const today = new Date().toISOString().split('T')[0];
    const globalLastRunStr = localStorage.getItem(`fundvora_ai_optimizer_global_last_run_${userStats?.user_id}`);
    if (globalLastRunStr === today && !localStorage.getItem(`fundvora_ai_optimizer_${userStats?.user_id}_${activeGoal.id}`)) {
      setActiveSuggestions([]);
      return;
    }
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      // Fallback to static logic if no API key
      setActiveSuggestions(getFallbackSuggestions());
      return;
    }

    setLoading(true);
    try {
      // Add a small delay for retries or initial load to avoid transient proxy issues
      if (retryCount > 0) {
        await new Promise(resolve => setTimeout(resolve, 1000 * retryCount));
      } else {
        // Small initial delay to ensure network is stable
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      const ai = new GoogleGenAI({ apiKey });
      const currency = userStats?.currency || '$';
      const remaining = activeGoal.target_amount - activeGoal.current_amount;
      const currentSavings = Math.max(0, monthlySavings);
      
      const prompt = `You are a financial optimization engine. 
      Goal: ${activeGoal.name}
      Target Amount: ${activeGoal.target_amount}
      Current Amount: ${activeGoal.current_amount}
      Remaining: ${remaining}
      Current Monthly Savings: ${currentSavings}
      Recent Transactions: ${JSON.stringify(transactions.slice(0, 10))}
      Currency: ${currency}

      Provide 2 highly specific, creative, and varied suggestions to reach this goal faster. 
      One should be about increasing income or savings rate, and one should be a behavioral or spending hack based on their transactions.
      Keep each suggestion under 15 words.
      IMPORTANT: Use the currency symbol "${currency}" for any monetary values in the suggestions.
      Format as JSON: { "suggestions": ["...", "..."] }`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: { responseMimeType: "application/json" }
      });

      const data = JSON.parse(response.text || '{}');
      if (data.suggestions) {
        const today = new Date().toISOString().split('T')[0];
        setActiveSuggestions(data.suggestions);
        localStorage.setItem(`fundvora_ai_optimizer_${userStats?.user_id}_${activeGoal.id}`, JSON.stringify(data.suggestions));
        localStorage.setItem(`fundvora_ai_optimizer_date_${userStats?.user_id}_${activeGoal.id}`, today);
        localStorage.setItem(`fundvora_ai_optimizer_time_${userStats?.user_id}_${activeGoal.id}`, Date.now().toString());
        
        // Lock in the daily generation
        localStorage.setItem(`fundvora_ai_optimizer_global_last_run_${userStats?.user_id}`, today);
      } else {
        setActiveSuggestions(getFallbackSuggestions());
      }
    } catch (err: any) {
      console.error('AI Optimizer Error:', err);
      
      if (err?.message?.includes('429') || err?.message?.includes('RESOURCE_EXHAUSTED')) {
        console.warn('Gemini Quota Exhausted for Savings Optimizer.');
        localStorage.setItem(`fundvora_gemini_quota_exhausted`, Date.now().toString());
        setActiveSuggestions(getFallbackSuggestions());
        return;
      }

      if (retryCount < 2) {
        return getAiSuggestions(retryCount + 1);
      }
      setActiveSuggestions(getFallbackSuggestions());
    } finally {
      setLoading(false);
    }
  };

  const getFallbackSuggestions = () => {
    if (!activeGoal) return [];
    
    const remaining = activeGoal.target_amount - activeGoal.current_amount;
    const currentSavings = Math.max(0, monthlySavings);
    const monthsToGoal = currentSavings > 0 ? remaining / currentSavings : Infinity;
    
    const suggestions: string[] = [];

    const boostAmount = Math.max(25, Math.round(currentSavings * 0.2 / 5) * 5 || 50);
    const newSavings = currentSavings + boostAmount;
    const newMonths = remaining / newSavings;
    const monthsSaved = isFinite(monthsToGoal) ? Math.floor(monthsToGoal - newMonths) : 0;
    
    if (monthsSaved > 0) {
      suggestions.push(`Increase savings by ${formatCurrency(boostAmount, userStats)}/mo to save ${monthsSaved} months`);
    } else {
      suggestions.push(`Start saving at least ${formatCurrency(boostAmount, userStats)}/mo to reach this goal`);
    }

    const expenses = transactions.filter(t => t.type === 'expense');
    const categorySpending: Record<string, number> = {};
    expenses.forEach(t => {
      categorySpending[t.category] = (categorySpending[t.category] || 0) + t.amount;
    });
    
    const topCategory = Object.entries(categorySpending).sort((a, b) => b[1] - a[1])[0];
    if (topCategory) {
      suggestions.push(`Cut ${topCategory[0]} by 20% to reach goal faster`);
    } else {
      suggestions.push(`Automate a small weekly transfer to boost your speed`);
    }

    return suggestions.slice(0, 2);
  };

  useEffect(() => {
    if (activeGoal && !activeSuggestions.length) {
      getAiSuggestions();
    }
  }, [activeGoal?.id]);

  const getTimeEstimation = () => {
    if (!activeGoal) return 'N/A';
    const remaining = activeGoal.target_amount - activeGoal.current_amount;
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

  return (
    <div className="glass rounded-3xl p-8 relative overflow-hidden">
      {loading && (
        <div className="absolute inset-0 bg-main-bg/20 backdrop-blur-[2px] z-10 flex items-center justify-center">
          <Loader2 className="animate-spin text-gold" size={24} />
        </div>
      )}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <h4 className="text-lg font-display font-bold text-main-text">Savings Speed Optimizer</h4>
        
        {goals.length > 1 && (
          <select
            value={selectedGoalId || ''}
            onChange={(e) => setSelectedGoalId(e.target.value)}
            className="bg-main-text/5 border border-main-text/10 rounded-xl py-1.5 px-3 focus:outline-none focus:border-gold/50 transition-all text-main-text text-xs font-bold cursor-pointer"
          >
            {goals.map((goal) => (
              <option key={goal.id} value={goal.id} className="bg-navy-900 text-main-text">
                {goal.name}
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="space-y-6">
        {!activeGoal ? (
          <p className="text-muted-text/40 text-center py-8">Create a goal first to use this optimizer.</p>
        ) : (
          <>
            <div className="p-4 bg-gold/5 border border-gold/10 rounded-2xl">
              <p className="text-sm text-gold font-bold mb-1">Target: {activeGoal.name}</p>
              <p className="text-xs text-muted-text">Remaining: {formatCurrency(activeGoal.target_amount - activeGoal.current_amount, userStats)}</p>
            </div>
            <div className="space-y-4">
              <div className="flex justify-between">
                <span className="text-muted-text">Current Monthly Saving</span>
                <span className="font-bold text-main-text">{formatCurrency(Math.max(0, monthlySavings), userStats)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-text">Time to Completion</span>
                <span className="font-bold text-gold">
                  {getTimeEstimation()}
                </span>
              </div>
            </div>
            <div className="pt-4">
              <p className="text-xs text-muted-text/40 mb-3 uppercase font-bold">Optimization Suggestions</p>
              <div className="space-y-3">
                {activeSuggestions.length > 0 ? (
                  activeSuggestions.map((suggestion, idx) => (
                    <motion.div 
                      key={idx} 
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.1 }}
                      className="flex items-start space-x-2 text-sm text-teal-accent"
                    >
                      <ArrowRight size={14} className="mt-1 shrink-0" />
                      <span>{suggestion}</span>
                    </motion.div>
                  ))
                ) : !loading && localStorage.getItem(`fundvora_ai_optimizer_global_last_run_${userStats?.user_id}`) === new Date().toISOString().split('T')[0] ? (
                  <div className="p-4 bg-amber-500/5 rounded-2xl border border-dashed border-amber-500/20 text-center">
                    <Clock size={20} className="text-amber-500 mx-auto mb-2 opacity-50" />
                    <p className="text-[10px] text-amber-500/80 font-bold uppercase tracking-widest">Daily Limit Reached</p>
                    <p className="text-[10px] text-muted-text mt-1">One optimization cycle allowed per day. Check back tomorrow for new hacks!</p>
                  </div>
                ) : (
                  <div className="py-4 text-center">
                    <p className="text-xs text-muted-text italic">Optimizing Sequence...</p>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

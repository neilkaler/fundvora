import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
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
  Loader2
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
import { format, startOfMonth, subMonths } from 'date-fns';
import { GoogleGenAI } from "@google/genai";
import { api } from '../services/api';

interface InsightsProps {
  transactions: Transaction[];
  goals: Goal[];
  userStats: UserStats | null;
  onGoPremium: () => void;
}

const COLORS = ['#d4af37', '#14b8a6', '#f97316', '#ef4444', '#8b5cf6', '#ec4899', '#3b82f6'];

export default function Insights({ transactions, goals, userStats, onGoPremium }: InsightsProps) {
  const [aiPersonality, setAiPersonality] = useState<{ name: string; description: string } | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);

  const isPremium = userStats?.is_premium === 1;

  useEffect(() => {
    // Track that the user is reading insights
    api.userStats.trackInsights().catch(console.error);
  }, []);

  // Spending by Category
  const expenseTransactions = transactions.filter(t => t.type === 'expense');
  const categories = Array.from(new Set(expenseTransactions.map(t => t.category)));
  const pieData = categories.map(cat => ({
    name: cat,
    value: expenseTransactions.filter(t => t.category === cat).reduce((acc, t) => acc + t.amount, 0)
  })).sort((a, b) => b.value - a.value);

  // Monthly Comparison (Last 6 months + 1 projected)
  const monthlyData = Array.from({ length: 7 }).map((_, i) => {
    const isProjected = i === 6;
    const monthDate = subMonths(new Date(), 5 - i + 1); // Adjust to include next month
    const monthStr = format(monthDate, 'MMM');
    
    if (isProjected) {
      // Calculate average of last 3 months for projection
      const last3Months = transactions.filter(t => {
        const d = new Date(t.date);
        const threeMonthsAgo = subMonths(new Date(), 3);
        return d >= threeMonthsAgo;
      });
      const avgIncome = last3Months.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0) / 3;
      const avgExpense = last3Months.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0) / 3;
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
    if (isPremium && transactions.length > 0) {
      fetchAiInsights();
    }
  }, [isPremium, transactions.length]);

  const fetchAiInsights = async () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error('Gemini API key is not configured.');
      return;
    }

    setLoadingAi(true);
    try {
      const ai = new GoogleGenAI({ apiKey });
      const prompt = `Based on these financial habits, provide a simple "Spender Personality" name and a 1-sentence overview:
      Total Income: ${transactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0)}
      Total Expenses: ${transactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0)}
      Top Category: ${pieData[0]?.name || 'None'}
      
      Format as JSON: { "personality": { "name": "...", "description": "..." } }`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: { responseMimeType: "application/json" }
      });

      const data = JSON.parse(response.text || '{}');
      setAiPersonality(data.personality);
    } catch (err) {
      console.error('AI Error:', err);
    } finally {
      setLoadingAi(false);
    }
  };

  // Fallback personality logic if not premium or AI fails
  const fallbackPersonality = () => {
    let personality = "The Strategist";
    let description = "You balance your spending and savings with precision.";
    
    const totalIncome = transactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
    const totalExpense = transactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);
    const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome) * 100 : 0;

    if (savingsRate > 50) {
      personality = "The Wealth Builder";
      description = "You prioritize your future self with a high savings rate.";
    } else if (savingsRate < 10) {
      personality = "The Experience Seeker";
      description = "You live in the moment and enjoy your experiences.";
    }
    return { name: personality, description };
  };

  const personality = aiPersonality || fallbackPersonality();

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-display font-bold text-main-text">Insights</h2>
          <p className="text-muted-text">Deep dive into your financial behavior and patterns.</p>
        </div>
        {!isPremium && (
          <button 
            onClick={onGoPremium}
            className="flex items-center space-x-2 bg-premium-purple/20 text-premium-purple border border-premium-purple/30 px-4 py-2 rounded-xl text-sm font-bold hover:bg-premium-purple/30 transition-all"
          >
            <Crown size={16} />
            <span>Premium Insights Available</span>
          </button>
        )}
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
            {isPremium && <Sparkles size={14} className="text-gold" />}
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
                  {(transactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0) > 0 
                    ? ((transactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0) - transactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0)) / transactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0)) * 100 
                    : 0).toFixed(1)}%
                </span>
              </div>
              <div className="h-2 w-full bg-main-text/5 rounded-full overflow-hidden">
                <div className="h-full bg-gold rounded-full" style={{ width: '30%' }} />
              </div>
            </div>
          )}
        </div>

        {/* Spending Breakdown */}
        <div className="lg:col-span-2">
          <div className="glass rounded-3xl p-8 h-full">
            <h3 className="text-xl font-display font-bold mb-8 flex items-center space-x-2 text-main-text">
              <PieChartIcon className="text-gold" size={24} />
              <span>Spending Breakdown</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <div className="h-[250px] w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                  <PieChart key={pieData.length}>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                      isAnimationActive={false}
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'var(--color-bg-secondary)', 
                        border: '1px solid var(--color-gold)', 
                        borderRadius: '12px',
                        color: 'var(--color-text)'
                      }}
                      itemStyle={{ color: 'var(--color-text)' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-4 max-h-[250px] overflow-y-auto pr-2 custom-scrollbar">
                {pieData.map((item, index) => (
                  <div key={item.name} className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                      <span className="text-sm text-main-text">{item.name}</span>
                    </div>
                    <span className="text-sm font-bold text-main-text">${item.value.toLocaleString()}</span>
                  </div>
                ))}
                {pieData.length === 0 && (
                  <div className="text-center py-10 text-muted-text">
                    No expenses logged yet.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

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
          </p>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
              <BarChart data={monthlyData}>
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

      {/* Health Index Explanation */}
      <div className="glass rounded-3xl p-8 border border-main-text/5">
        <div className="flex items-start space-x-4">
          <div className="p-3 bg-gold/10 rounded-2xl text-gold">
            <Info size={24} />
          </div>
          <div>
            <h3 className="text-lg font-display font-bold mb-2 text-main-text">How your Health Index is calculated</h3>
            <p className="text-muted-text text-sm leading-relaxed max-w-2xl">
              Your Financial Health Index is a real-time score based on four key metrics: 
              your <strong>savings rate</strong>, your <strong>consistency</strong> in logging transactions, 
              your <strong>goal progress</strong>, and your <strong>emergency buffer</strong>. 
            </p>
          </div>
        </div>
      </div>

      {/* AI Financial Coach Section */}
      <div className="pt-4">
        <AIFinancialCoach 
          isPremium={isPremium} 
          transactions={transactions} 
          goals={goals} 
          onGoPremium={onGoPremium} 
        />
      </div>
    </div>
  );
}

function AIFinancialCoach({ isPremium, transactions, goals, onGoPremium }: { isPremium: boolean, transactions: Transaction[], goals: Goal[], onGoPremium: () => void }) {
  const [advice, setAdvice] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const getAdvice = async () => {
    if (!isPremium) return;
    
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return;

    setLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey });
      const prompt = `You are an elite financial coach for a high-achiever. 
      Analyze these transactions: ${JSON.stringify(transactions.slice(0, 20))}
      And these goals: ${JSON.stringify(goals)}
      
      Provide 3 highly specific, actionable, and slightly aggressive financial tips to reach their goals faster.
      Keep each tip under 20 words.
      Format as JSON: { "tips": ["...", "...", "..."] }`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: { responseMimeType: "application/json" }
      });

      const data = JSON.parse(response.text || '{}');
      setAdvice(data.tips || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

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
            onClick={getAdvice}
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
                key={i}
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
      </div>
    </div>
  );
}

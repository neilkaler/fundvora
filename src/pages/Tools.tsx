import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  ShoppingCart, 
  Coffee, 
  Calculator, 
  ShieldAlert, 
  Zap, 
  Gauge,
  ArrowRight,
  TrendingUp,
  Info,
  Lock,
  Crown,
  Brain,
  Sparkles,
  Loader2,
  Users,
  Handshake,
  Trash2
} from 'lucide-react';
import { Transaction, Goal, UserStats } from '../types';
import { api } from '../services/api';
import { formatCurrency } from '../utils/format';

interface ToolsProps {
  transactions: Transaction[];
  goals: Goal[];
  userStats: UserStats | null;
  onGoPremium: () => void;
}

export default function Tools({ transactions, goals, userStats, onGoPremium }: ToolsProps) {
  const isPremium = userStats?.is_premium === 1;
  const currency = userStats?.currency || '$';
  const totalIncome = transactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
  const totalExpenses = transactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);
  const balance = totalIncome - totalExpenses;

  useEffect(() => {
    // Track that the user is exploring tools
    api.userStats.trackTool().catch(console.error);
  }, []);

  return (
    <div className="space-y-12">
      <div>
        <h2 className="text-3xl font-display font-bold text-main-text">Financial Tools</h2>
        <p className="text-muted-text">Smart calculators to help you make better decisions.</p>
      </div>

      {/* Spending Tools */}
      <section className="space-y-6">
        <h3 className="text-xl font-display font-bold flex items-center space-x-2">
          <ShoppingCart className="text-gold" size={24} />
          <span>Spending Tools</span>
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <AffordabilityTool balance={balance} goals={goals} userStats={userStats} />
          <HabitCostTool userStats={userStats} />
        </div>
      </section>

      {/* Planning Tools */}
      <section className="space-y-6">
        <h3 className="text-xl font-display font-bold flex items-center space-x-2">
          <Calculator className="text-teal-accent" size={24} />
          <span>Planning Tools</span>
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <FutureSimulationEngine balance={balance} income={totalIncome} expenses={totalExpenses} userStats={userStats} />
          <BudgetBuilder income={totalIncome} expenses={totalExpenses} userStats={userStats} />
        </div>
      </section>

      {/* Optimization & Social Tools */}
      <section className="space-y-6 pb-20">
        <h3 className="text-xl font-display font-bold flex items-center space-x-2">
          <Zap className="text-orange-accent" size={24} />
          <span>Optimization & Social Tools</span>
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <SavingsOptimizer goals={goals} monthlySavings={totalIncome - totalExpenses} userStats={userStats} transactions={transactions} />
          <BillSplitter userStats={userStats} />
          <DebtTracker userStats={userStats} />
          <div className="relative">
            {!isPremium && (
              <div className="absolute inset-0 z-10 glass-premium rounded-3xl flex flex-col items-center justify-center text-center p-6">
                <Lock size={24} className="text-premium-purple mb-2" />
                <h4 className="text-sm font-bold mb-1">Financial Risk Meter</h4>
                <button onClick={onGoPremium} className="text-[10px] bg-premium-purple px-3 py-1 rounded-lg font-bold">Unlock</button>
              </div>
            )}
            <div className={!isPremium ? 'blur-sm pointer-events-none' : ''}>
              <RiskMeter balance={balance} expenses={totalExpenses} monthlySavings={totalIncome - totalExpenses} />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function AffordabilityTool({ balance, goals, userStats }: { balance: number, goals: Goal[], userStats: UserStats | null }) {
  const [price, setPrice] = useState('');
  const itemPrice = Number(price);
  const projectedBalance = balance - itemPrice;
  const currency = userStats?.currency || '$';
  
  let recommendation = "Safe";
  let color = "text-teal-accent";
  
  if (projectedBalance < 0) {
    recommendation = "Not Ideal";
    color = "text-red-400";
  } else if (projectedBalance < balance * 0.2) {
    recommendation = "Risky";
    color = "text-orange-accent";
  }

  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPrice(e.target.value);
    if (e.target.value) {
      api.userStats.trackCalculator().catch(console.error);
    }
  };

  return (
    <div className="glass border-none rounded-3xl p-8">
      <h4 className="text-lg font-display font-bold mb-6">Can I Afford This?</h4>
      <div className="space-y-6">
        <div className="space-y-2">
          <label className="text-sm text-muted-text">Item Price</label>
          <div className="relative">
            <span className="absolute left-6 top-1/2 -translate-y-1/2 text-muted-text/40">{currency}</span>
            <input 
              type="number"
              className="w-full bg-main-text/5 border border-white/10 rounded-2xl py-4 pl-20 pr-6 focus:outline-none focus:border-gold/50 transition-all text-main-text"
              placeholder="0.00"
              value={price}
              onChange={handlePriceChange}
            />
          </div>
        </div>
        {price && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4 pt-4">
            <div className="flex justify-between">
              <span className="text-muted-text">Projected Balance</span>
              <span className="font-bold text-main-text">{formatCurrency(projectedBalance, userStats)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-text">Recommendation</span>
              <span className={`font-bold px-3 py-1 rounded-lg bg-main-text/5 ${color}`}>{recommendation}</span>
            </div>
            <p className="text-xs text-muted-text italic">
              * This purchase would take away {((itemPrice / balance) * 100).toFixed(1)}% of your current liquid cash.
            </p>
          </motion.div>
        )}
      </div>
    </div>
  );
}

function HabitCostTool({ userStats }: { userStats: UserStats | null }) {
  const [cost, setCost] = useState('');
  const [freq, setFreq] = useState('7'); // days per week
  const currency = userStats?.currency || '$';
  
  const weekly = Number(cost) * Number(freq);
  const monthly = weekly * 4.33;
  const annual = weekly * 52;

  return (
    <div className="glass border-none rounded-3xl p-8">
      <h4 className="text-lg font-display font-bold mb-2 flex items-center space-x-2">
        <Coffee size={20} className="text-gold" />
        <span>Habit Cost Analyzer</span>
      </h4>
      <p className="text-xs text-muted-text mb-6">Enter the cost of your habit and how many days a week you spend that amount to see the long-term impact.</p>
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm text-muted-text">Cost per habit</label>
            <div className="relative">
              <span className="absolute left-6 top-1/2 -translate-y-1/2 text-muted-text/40">{currency}</span>
              <input 
                type="number"
                className="w-full bg-main-text/5 border border-white/10 rounded-2xl py-4 pl-20 pr-6 focus:outline-none focus:border-gold/50 transition-all text-main-text"
                placeholder="0.00"
                value={cost}
                onChange={(e) => {
                  setCost(e.target.value);
                  if (e.target.value) api.userStats.trackCalculator().catch(console.error);
                }}
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm text-muted-text">Frequency (days/week)</label>
            <select 
              className="w-full bg-main-text/5 border border-white/10 rounded-2xl py-4 px-6 focus:outline-none focus:border-gold/50 transition-all appearance-none text-main-text"
              value={freq}
              onChange={(e) => setFreq(e.target.value)}
            >
              {[1,2,3,4,5,6,7].map(d => <option key={d} value={d} className="bg-main-bg text-main-text">{d} days</option>)}
            </select>
          </div>
        </div>
        {cost && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-2 gap-4 pt-4">
            <div className="bg-main-text/5 p-4 rounded-2xl">
              <p className="text-xs text-muted-text mb-1 uppercase font-bold">Monthly Impact</p>
              <p className="text-xl font-display font-bold text-orange-accent">{formatCurrency(monthly, userStats)}</p>
            </div>
            <div className="bg-main-text/5 p-4 rounded-2xl">
              <p className="text-xs text-muted-text mb-1 uppercase font-bold">Annual Impact</p>
              <p className="text-xl font-display font-bold text-red-400">{formatCurrency(annual, userStats)}</p>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}

function FutureSimulationEngine({ balance, income, expenses, userStats }: { balance: number, income: number, expenses: number, userStats: UserStats | null }) {
  const [monthlySavings, setMonthlySavings] = useState((income - expenses).toFixed(2));
  const [interestRate, setInterestRate] = useState('5');
  const currency = userStats?.currency || '$';
  
  const savings = Number(monthlySavings) || 0;
  const rate = (Number(interestRate) || 0) / 100 / 12;
  const months = 12;
  
  // Future Value Formula: FV = P * (1 + r)^n + PMT * [((1 + r)^n - 1) / r]
  const futureValue = balance * Math.pow(1 + rate, months) + 
                     savings * ((Math.pow(1 + rate, months) - 1) / rate);

  return (
    <div className="glass rounded-3xl p-8 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-32 h-32 bg-gold/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
      
      <h4 className="text-lg font-display font-bold mb-6 flex items-center space-x-2 relative z-10">
        <Zap size={20} className="text-gold" />
        <span>Future Simulation Engine</span>
      </h4>
      
      <div className="space-y-6 relative z-10">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-xs text-muted-text uppercase font-bold">Monthly Savings</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-text/40 text-xs">{currency}</span>
              <input 
                type="number"
                className="w-full bg-main-text/5 border border-white/10 rounded-2xl py-3 pl-16 pr-4 focus:outline-none focus:border-gold/50 transition-all text-sm text-main-text"
                value={monthlySavings}
                onChange={(e) => {
                  setMonthlySavings(e.target.value);
                  if (e.target.value) api.userStats.trackCalculator().catch(console.error);
                }}
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-xs text-muted-text uppercase font-bold">APY (%)</label>
            <input 
              type="number"
              className="w-full bg-main-text/5 border border-white/10 rounded-2xl py-3 px-4 focus:outline-none focus:border-gold/50 transition-all text-sm text-main-text"
              value={interestRate}
              onChange={(e) => setInterestRate(e.target.value)}
            />
          </div>
        </div>

        <div className="p-6 rounded-[2rem] bg-gold/10 border border-gold/20 text-center">
          <p className="text-muted-text text-sm mb-2">If you continue this, in 12 months you’ll have</p>
          <p className="text-4xl font-display font-bold text-gold">{formatCurrency(Math.round(futureValue), userStats)}</p>
          <div className="mt-4 flex items-center justify-center space-x-2 text-[10px] text-teal-accent font-bold uppercase tracking-widest">
            <TrendingUp size={12} />
            <span>+{formatCurrency(Math.round(futureValue - balance), userStats)} Growth</span>
          </div>
        </div>

        <p className="text-[10px] text-muted-text/20 italic text-center">
          * Calculation assumes monthly compounding and consistent contributions.
        </p>
      </div>
    </div>
  );
}

function BudgetBuilder({ income, expenses, userStats }: { income: number, expenses: number, userStats: UserStats | null }) {
  const [savingsPercent, setSavingsPercent] = useState(20);
  
  const targetSavings = income * (savingsPercent / 100);
  const remainingForSpending = income - targetSavings - expenses;

  return (
    <div className="glass rounded-3xl p-8 border border-gold/20">
      <h4 className="text-lg font-display font-bold mb-6">Smart Budget Builder</h4>
      <div className="space-y-6">
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <label className="text-sm text-muted-text">Desired Savings %</label>
            <span className="text-gold font-bold">{savingsPercent}%</span>
          </div>
          <input 
            type="range"
            min="0"
            max="100"
            value={savingsPercent}
            onChange={(e) => {
              setSavingsPercent(Number(e.target.value));
              api.userStats.trackCalculator().catch(console.error);
            }}
            className="w-full h-2 bg-main-text/20 rounded-lg appearance-none cursor-pointer accent-gold"
          />
        </div>
        <div className="space-y-4 pt-4">
          <div className="flex justify-between">
            <span className="text-muted-text">Suggested Savings</span>
            <span className="font-bold text-teal-accent">{formatCurrency(targetSavings, userStats)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-text">Fixed Expenses</span>
            <span className="font-bold text-orange-accent">{formatCurrency(expenses, userStats)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-text">Flexible Spending</span>
            <span className={`font-bold ${remainingForSpending < 0 ? 'text-red-400' : 'text-main-text'}`}>
              {formatCurrency(remainingForSpending, userStats)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function EmergencyFundTool({ expenses, balance, userStats }: { expenses: number, balance: number, userStats: UserStats | null }) {
  const [monthlyEssential, setMonthlyEssential] = useState(expenses.toString());
  const essential = Number(monthlyEssential) || 0;
  const recommended = essential * 6; // 6 months
  const progress = recommended > 0 ? (balance / recommended) * 100 : 0;
  const currency = userStats?.currency || '$';

  return (
    <div className="glass rounded-3xl p-8">
      <h4 className="text-lg font-display font-bold mb-6">Emergency Fund Calculator</h4>
      <div className="space-y-6">
        <div className="space-y-2">
          <label className="text-sm text-muted-text">Monthly Essential Expenses</label>
          <div className="relative">
            <span className="absolute left-6 top-1/2 -translate-y-1/2 text-muted-text/40">{currency}</span>
            <input 
              type="number"
              className="w-full bg-main-text/5 border border-white/10 rounded-2xl py-4 pl-20 pr-6 focus:outline-none focus:border-gold/50 transition-all text-main-text"
              placeholder="0.00"
              value={monthlyEssential}
              onChange={(e) => setMonthlyEssential(e.target.value)}
            />
          </div>
        </div>
        <div className="space-y-4 pt-4">
          <div className="flex justify-between">
            <span className="text-muted-text">Recommended Buffer (6 mo)</span>
            <span className="font-bold text-gold">{formatCurrency(recommended, userStats)}</span>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-muted-text/40">Current Buffer Progress</span>
              <span className="text-muted-text/40">{Math.min(100, Math.round(progress))}%</span>
            </div>
            <div className="h-2 w-full bg-main-text/5 rounded-full overflow-hidden">
              <div className="h-full bg-gold rounded-full" style={{ width: `${Math.min(100, progress)}%` }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SavingsOptimizer({ goals, monthlySavings, userStats, transactions }: { goals: Goal[], monthlySavings: number, userStats: UserStats | null, transactions: Transaction[] }) {
  const activeGoal = goals[0]; // Just use the first goal for simplicity in the tool

  const getOptimizationSuggestions = () => {
    if (!activeGoal) return [];
    
    const remaining = activeGoal.target_amount - activeGoal.current_amount;
    const currentSavings = Math.max(0, monthlySavings);
    const monthsToGoal = currentSavings > 0 ? remaining / currentSavings : Infinity;
    
    const suggestions: string[] = [];

    // 1. Suggest increasing monthly savings by a specific amount
    const boostAmount = Math.max(25, Math.round(currentSavings * 0.2 / 5) * 5 || 50);
    const newSavings = currentSavings + boostAmount;
    const newMonths = remaining / newSavings;
    const monthsSaved = isFinite(monthsToGoal) ? Math.floor(monthsToGoal - newMonths) : 0;
    
    if (monthsSaved > 0) {
      suggestions.push(`Increase savings by ${formatCurrency(boostAmount, userStats)}/mo to save ${monthsSaved} ${monthsSaved === 1 ? 'month' : 'months'}`);
    } else if (!isFinite(monthsToGoal)) {
      suggestions.push(`Start saving at least ${formatCurrency(boostAmount, userStats)}/mo to reach this goal in ${Math.ceil(remaining / boostAmount)} months`);
    }

    // 2. Suggest cutting a specific category
    const expenses = transactions.filter(t => t.type === 'expense');
    const categorySpending: Record<string, number> = {};
    expenses.forEach(t => {
      categorySpending[t.category] = (categorySpending[t.category] || 0) + t.amount;
    });
    
    const topCategory = Object.entries(categorySpending).sort((a, b) => b[1] - a[1])[0];
    if (topCategory) {
      const cutAmount = topCategory[1] * 0.2;
      const savingsWithCut = currentSavings + cutAmount;
      const monthsWithCut = remaining / savingsWithCut;
      const monthsSavedWithCut = isFinite(monthsToGoal) ? Math.floor(monthsToGoal - monthsWithCut) : 0;
      
      if (monthsSavedWithCut > 0) {
        suggestions.push(`Cut ${topCategory[0]} by 20% to reach goal ${monthsSavedWithCut} ${monthsSavedWithCut === 1 ? 'month' : 'months'} earlier`);
      } else {
        suggestions.push(`Reducing ${topCategory[0]} spending could help you start saving for this goal`);
      }
    }

    // 3. General suggestions if we need more
    if (suggestions.length < 2) {
      suggestions.push(`Switch to a high-yield savings account for faster growth`);
      suggestions.push(`Automate a small weekly transfer to boost your speed`);
    }

    return suggestions.slice(0, 2);
  };

  const [activeSuggestions, setActiveSuggestions] = useState<string[]>([]);

  useEffect(() => {
    if (activeGoal) {
      setActiveSuggestions(getOptimizationSuggestions());
    }
  }, [activeGoal, monthlySavings, transactions]);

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
    <div className="glass rounded-3xl p-8">
      <div className="flex items-center justify-between mb-6">
        <h4 className="text-lg font-display font-bold">Savings Speed Optimizer</h4>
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
                {activeSuggestions.map((suggestion, idx) => (
                  <div key={idx} className="flex items-start space-x-2 text-sm text-teal-accent">
                    <ArrowRight size={14} className="mt-1 shrink-0" />
                    <span>{suggestion}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function RiskMeter({ balance, expenses, monthlySavings }: { balance: number, expenses: number, monthlySavings: number }) {
  // Survival months is how long the current balance lasts if income stops
  const survivalMonths = expenses > 0 ? Math.max(0, balance / expenses) : (balance > 0 ? 12 : 0);
  
  // Risk score calculation (0-100, lower is better)
  // Factors: 
  // 1. Survival months (0-6 months is high risk)
  // 2. Savings rate (negative savings is high risk)
  
  let riskLevel = "Low";
  let riskScore = 20; // Base score
  let color = "text-teal-accent";
  let bg = "bg-teal-accent/10";
  let advice = "Your financial position is stable. Keep maintaining your buffer.";

  if (survivalMonths < 1 || monthlySavings < -500 || balance < 0) {
    riskLevel = "Critical";
    riskScore = 90;
    color = "text-red-400";
    bg = "bg-red-400/10";
    advice = "Immediate action needed: Reduce non-essential spending and build an emergency fund.";
  } else if (survivalMonths < 3 || monthlySavings < 0) {
    riskLevel = "High";
    riskScore = 70;
    color = "text-orange-accent";
    bg = "bg-orange-accent/10";
    advice = "Your buffer is thin. Focus on increasing your monthly savings rate.";
  } else if (survivalMonths < 6) {
    riskLevel = "Moderate";
    riskScore = 45;
    color = "text-gold";
    bg = "bg-gold/10";
    advice = "Good progress. Aim for 6 months of survival buffer for total peace of mind.";
  }

  return (
    <div className="glass rounded-3xl p-8">
      <h4 className="text-lg font-display font-bold mb-6 flex items-center space-x-2">
        <Gauge size={20} className="text-orange-accent" />
        <span>Financial Risk Meter</span>
      </h4>
      <div className="flex flex-col items-center text-center space-y-6">
        <div className={`px-6 py-2 rounded-full font-bold uppercase tracking-widest text-sm ${bg} ${color}`}>
          {riskLevel} Risk
        </div>
        
        <div className="grid grid-cols-2 gap-8 w-full">
          <div className="space-y-1">
            <p className="text-3xl font-display font-bold text-main-text">{survivalMonths.toFixed(1)}</p>
            <p className="text-muted-text text-[10px] uppercase font-bold">Survival Months</p>
          </div>
          <div className="space-y-1">
            <p className={`text-3xl font-display font-bold ${monthlySavings >= 0 ? 'text-teal-accent' : 'text-red-400'}`}>
              {monthlySavings >= 0 ? 'Positive' : 'Negative'}
            </p>
            <p className="text-muted-text text-[10px] uppercase font-bold">Cash Flow</p>
          </div>
        </div>

        <div className="w-full h-2 bg-main-text/5 rounded-full overflow-hidden">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${riskScore}%` }}
            className={`h-full ${bg.replace('/10', '')}`}
          />
        </div>

        <p className="text-xs text-muted-text/60 italic">
          "{advice}"
        </p>
      </div>
    </div>
  );
}

function BillSplitter({ userStats }: { userStats: UserStats | null }) {
  const [amount, setAmount] = useState('');
  const [people, setPeople] = useState('2');
  const currency = userStats?.currency || '$';
  
  const total = Number(amount) || 0;
  const count = Number(people) || 1;
  const perPerson = total / count;

  return (
    <div className="glass rounded-3xl p-8">
      <h4 className="text-lg font-display font-bold mb-2 flex items-center space-x-2">
        <Users size={20} className="text-premium-purple" />
        <span>Bill Splitter</span>
      </h4>
      <p className="text-xs text-muted-text mb-6">Quickly split dinner, Ubers, or trips with friends.</p>
      
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-xs text-muted-text uppercase font-bold">Total Bill</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-text/40 text-xs">{currency}</span>
              <input 
                type="number"
                className={`w-full bg-main-text/5 border border-white/10 rounded-2xl py-3 ${currency.length > 1 ? 'pl-16' : 'pl-12'} pr-4 focus:outline-none focus:border-premium-purple/50 transition-all text-sm text-main-text`}
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-xs text-muted-text uppercase font-bold">People</label>
            <input 
              type="number"
              min="1"
              className="w-full bg-main-text/5 border border-white/10 rounded-2xl py-3 px-4 focus:outline-none focus:border-premium-purple/50 transition-all text-sm text-main-text"
              value={people}
              onChange={(e) => setPeople(e.target.value)}
            />
          </div>
        </div>

        {total > 0 && (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="p-6 rounded-[2rem] bg-premium-purple/10 border border-premium-purple/20 text-center">
            <p className="text-muted-text text-sm mb-1">Each person owes</p>
            <p className="text-4xl font-display font-bold text-premium-purple">{formatCurrency(perPerson, userStats)}</p>
          </motion.div>
        )}
      </div>
    </div>
  );
}

function DebtTracker({ userStats }: { userStats: UserStats | null }) {
  const [debts, setDebts] = useState<{ id: string, person: string, amount: number, type: 'owe' | 'owed' }[]>(() => {
    const saved = localStorage.getItem('fundvora_debts');
    return saved ? JSON.parse(saved) : [];
  });
  const [newPerson, setNewPerson] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newType, setNewType] = useState<'owe' | 'owed'>('owe');
  const currency = userStats?.currency || '$';

  useEffect(() => {
    localStorage.setItem('fundvora_debts', JSON.stringify(debts));
  }, [debts]);

  const addDebt = () => {
    if (!newPerson || !newAmount) return;
    const debt = {
      id: Math.random().toString(36).substring(7),
      person: newPerson,
      amount: Number(newAmount),
      type: newType
    };
    setDebts([debt, ...debts]);
    setNewPerson('');
    setNewAmount('');
  };

  const removeDebt = (id: string) => {
    setDebts(debts.filter(d => d.id !== id));
  };

  return (
    <div className="glass rounded-3xl p-8">
      <h4 className="text-lg font-display font-bold mb-2 flex items-center space-x-2">
        <Handshake size={20} className="text-teal-accent" />
        <span>Debt & Loan Tracker</span>
      </h4>
      <p className="text-xs text-muted-text mb-6">Keep track of who owes you and who you owe.</p>

      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4">
          <div className="flex gap-2">
            <input 
              type="text"
              className="flex-1 bg-main-text/5 border border-white/10 rounded-xl py-2 px-4 focus:outline-none focus:border-teal-accent/50 transition-all text-sm text-main-text"
              placeholder="Person's name"
              value={newPerson}
              onChange={(e) => setNewPerson(e.target.value)}
            />
            <div className="relative w-32 shrink-0">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-text/40 text-xs">{currency}</span>
              <input 
                type="number"
                className={`w-full bg-main-text/5 border border-white/10 rounded-xl py-2 ${currency.length > 1 ? 'pl-14' : 'pl-10'} pr-4 focus:outline-none focus:border-teal-accent/50 transition-all text-sm text-main-text`}
                placeholder="0.00"
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => setNewType('owe')}
              className={`flex-1 py-2 rounded-xl text-[10px] font-bold transition-all ${newType === 'owe' ? 'bg-orange-accent text-white' : 'bg-main-text/5 text-muted-text'}`}
            >
              I Owe Them
            </button>
            <button 
              onClick={() => setNewType('owed')}
              className={`flex-1 py-2 rounded-xl text-[10px] font-bold transition-all ${newType === 'owed' ? 'bg-teal-accent text-white' : 'bg-main-text/5 text-muted-text'}`}
            >
              They Owe Me
            </button>
            <button 
              onClick={addDebt}
              className="bg-gold text-navy-900 px-6 py-2 rounded-xl text-xs font-bold hover:opacity-90 active:scale-95 transition-all shadow-lg shadow-gold/20"
            >
              Add
            </button>
          </div>
        </div>

        <div className="space-y-3 max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
          {debts.length === 0 ? (
            <p className="text-center text-muted-text/40 text-xs py-4">No active debts or loans.</p>
          ) : (
            debts.map(debt => (
              <div key={debt.id} className="flex items-center justify-between p-3 bg-main-text/5 rounded-2xl group">
                <div>
                  <p className="text-sm font-bold text-main-text">{debt.person}</p>
                  <p className={`text-[10px] uppercase font-bold ${debt.type === 'owe' ? 'text-orange-accent' : 'text-teal-accent'}`}>
                    {debt.type === 'owe' ? 'You owe' : 'Owes you'}
                  </p>
                </div>
                <div className="flex items-center space-x-4">
                  <span className={`font-bold ${debt.type === 'owe' ? 'text-orange-accent' : 'text-teal-accent'}`}>
                    {formatCurrency(debt.amount, userStats)}
                  </span>
                  <button 
                    onClick={() => removeDebt(debt.id)}
                    className="opacity-0 group-hover:opacity-100 text-muted-text/40 hover:text-red-400 transition-all"
                    title="Delete debt"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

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
  Loader2
} from 'lucide-react';
import { Transaction, Goal, UserStats } from '../types';
import { api } from '../services/api';

interface ToolsProps {
  transactions: Transaction[];
  goals: Goal[];
  userStats: UserStats | null;
  onGoPremium: () => void;
}

export default function Tools({ transactions, goals, userStats, onGoPremium }: ToolsProps) {
  const isPremium = userStats?.is_premium === 1;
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
          <AffordabilityTool balance={balance} goals={goals} />
          <HabitCostTool />
        </div>
      </section>

      {/* Planning Tools */}
      <section className="space-y-6">
        <h3 className="text-xl font-display font-bold flex items-center space-x-2">
          <Calculator className="text-teal-accent" size={24} />
          <span>Planning Tools</span>
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <FutureSimulationEngine balance={balance} income={totalIncome} expenses={totalExpenses} />
          <BudgetBuilder income={totalIncome} expenses={totalExpenses} />
        </div>
      </section>

      {/* Optimization Tools */}
      <section className="space-y-6 pb-20">
        <h3 className="text-xl font-display font-bold flex items-center space-x-2">
          <Zap className="text-orange-accent" size={24} />
          <span>Optimization Tools</span>
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <SavingsOptimizer goals={goals} monthlySavings={totalIncome - totalExpenses} />
          <div className="relative">
            {!isPremium && (
              <div className="absolute inset-0 z-10 glass-premium rounded-3xl flex flex-col items-center justify-center text-center p-6">
                <Lock size={24} className="text-premium-purple mb-2" />
                <h4 className="text-sm font-bold mb-1">Financial Risk Meter</h4>
                <button onClick={onGoPremium} className="text-[10px] bg-premium-purple px-3 py-1 rounded-lg font-bold">Unlock</button>
              </div>
            )}
            <div className={!isPremium ? 'blur-sm pointer-events-none' : ''}>
              <RiskMeter balance={balance} expenses={totalExpenses} />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function AffordabilityTool({ balance, goals }: { balance: number, goals: Goal[] }) {
  const [price, setPrice] = useState('');
  const itemPrice = Number(price);
  const projectedBalance = balance - itemPrice;
  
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
          <input 
            type="number"
            className="w-full bg-main-text/5 border border-main-text/10 rounded-2xl py-4 px-6 focus:outline-none focus:border-gold/50 transition-all text-main-text"
            placeholder="Enter price..."
            value={price}
            onChange={handlePriceChange}
          />
        </div>
        {price && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4 pt-4">
            <div className="flex justify-between">
              <span className="text-muted-text">Projected Balance</span>
              <span className="font-bold text-main-text">${projectedBalance.toLocaleString()}</span>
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

function HabitCostTool() {
  const [cost, setCost] = useState('');
  const [freq, setFreq] = useState('7'); // days per week
  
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
            <input 
              type="number"
              className="w-full bg-main-text/5 border border-main-text/10 rounded-2xl py-4 px-6 focus:outline-none focus:border-gold/50 transition-all text-main-text"
              placeholder="$0.00"
              value={cost}
              onChange={(e) => {
                setCost(e.target.value);
                if (e.target.value) api.userStats.trackCalculator().catch(console.error);
              }}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-muted-text">Frequency (days/week)</label>
            <select 
              className="w-full bg-main-text/5 border border-main-text/10 rounded-2xl py-4 px-6 focus:outline-none focus:border-gold/50 transition-all appearance-none text-main-text"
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
              <p className="text-xl font-display font-bold text-orange-accent">${monthly.toFixed(2)}</p>
            </div>
            <div className="bg-main-text/5 p-4 rounded-2xl">
              <p className="text-xs text-muted-text mb-1 uppercase font-bold">Annual Impact</p>
              <p className="text-xl font-display font-bold text-red-400">${annual.toFixed(2)}</p>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}

function FutureSimulationEngine({ balance, income, expenses }: { balance: number, income: number, expenses: number }) {
  const [monthlySavings, setMonthlySavings] = useState((income - expenses).toString());
  const [interestRate, setInterestRate] = useState('5');
  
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
            <input 
              type="number"
              className="w-full bg-main-text/5 border border-main-text/10 rounded-2xl py-3 px-4 focus:outline-none focus:border-gold/50 transition-all text-sm text-main-text"
              value={monthlySavings}
              onChange={(e) => {
                setMonthlySavings(e.target.value);
                if (e.target.value) api.userStats.trackCalculator().catch(console.error);
              }}
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs text-muted-text uppercase font-bold">APY (%)</label>
            <input 
              type="number"
              className="w-full bg-main-text/5 border border-main-text/10 rounded-2xl py-3 px-4 focus:outline-none focus:border-gold/50 transition-all text-sm text-main-text"
              value={interestRate}
              onChange={(e) => setInterestRate(e.target.value)}
            />
          </div>
        </div>

        <div className="p-6 rounded-[2rem] bg-gold/10 border border-gold/20 text-center">
          <p className="text-muted-text text-sm mb-2">If you continue this, in 12 months you’ll have</p>
          <p className="text-4xl font-display font-bold text-gold">${Math.round(futureValue).toLocaleString()}</p>
          <div className="mt-4 flex items-center justify-center space-x-2 text-[10px] text-teal-accent font-bold uppercase tracking-widest">
            <TrendingUp size={12} />
            <span>+${Math.round(futureValue - balance).toLocaleString()} Growth</span>
          </div>
        </div>

        <p className="text-[10px] text-muted-text/20 italic text-center">
          * Calculation assumes monthly compounding and consistent contributions.
        </p>
      </div>
    </div>
  );
}

function BudgetBuilder({ income, expenses }: { income: number, expenses: number }) {
  const [savingsPercent, setSavingsPercent] = useState(20);
  
  const targetSavings = income * (savingsPercent / 100);
  const remainingForSpending = income - targetSavings - expenses;

  return (
    <div className="glass rounded-3xl p-8">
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
            className="w-full h-2 bg-main-text/5 rounded-lg appearance-none cursor-pointer accent-gold"
          />
        </div>
        <div className="space-y-4 pt-4">
          <div className="flex justify-between">
            <span className="text-muted-text">Suggested Savings</span>
            <span className="font-bold text-teal-accent">${targetSavings.toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-text">Fixed Expenses</span>
            <span className="font-bold text-orange-accent">${expenses.toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-text">Flexible Spending</span>
            <span className={`font-bold ${remainingForSpending < 0 ? 'text-red-400' : 'text-main-text'}`}>
              ${remainingForSpending.toLocaleString()}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function EmergencyFundTool({ expenses, balance }: { expenses: number, balance: number }) {
  const [monthlyEssential, setMonthlyEssential] = useState(expenses.toString());
  const essential = Number(monthlyEssential) || 0;
  const recommended = essential * 6; // 6 months
  const progress = recommended > 0 ? (balance / recommended) * 100 : 0;

  return (
    <div className="glass rounded-3xl p-8">
      <h4 className="text-lg font-display font-bold mb-6">Emergency Fund Calculator</h4>
      <div className="space-y-6">
        <div className="space-y-2">
          <label className="text-sm text-muted-text">Monthly Essential Expenses</label>
          <input 
            type="number"
            className="w-full bg-main-text/5 border border-main-text/10 rounded-2xl py-4 px-6 focus:outline-none focus:border-gold/50 transition-all text-main-text"
            placeholder="$0.00"
            value={monthlyEssential}
            onChange={(e) => setMonthlyEssential(e.target.value)}
          />
        </div>
        <div className="space-y-4 pt-4">
          <div className="flex justify-between">
            <span className="text-muted-text">Recommended Buffer (6 mo)</span>
            <span className="font-bold text-gold">${recommended.toLocaleString()}</span>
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

function SavingsOptimizer({ goals, monthlySavings }: { goals: Goal[], monthlySavings: number }) {
  const activeGoal = goals[0]; // Just use the first goal for simplicity in the tool

  const getOptimizationSuggestions = () => {
    const suggestions = [
      "Increase savings by $50/mo to save 2 months",
      "Cut dining out by 20% to reach goal 1 month earlier",
      "Switch to a high-yield savings account for 4% more growth",
      "Automate a $10 weekly transfer to boost speed by 15%",
      "Review subscriptions to find an extra $15/mo for this goal",
      "Use cashback rewards specifically for this goal"
    ];
    return [...suggestions].sort(() => 0.5 - Math.random()).slice(0, 2);
  };

  const [activeSuggestions, setActiveSuggestions] = useState(getOptimizationSuggestions());

  return (
    <div className="glass rounded-3xl p-8">
      <div className="flex items-center justify-between mb-6">
        <h4 className="text-lg font-display font-bold">Savings Speed Optimizer</h4>
        <button 
          onClick={() => setActiveSuggestions(getOptimizationSuggestions())}
          className="p-2 hover:bg-main-text/5 rounded-xl transition-colors text-muted-text hover:text-gold"
          title="Refresh Suggestions"
        >
          <Zap size={16} />
        </button>
      </div>
      <div className="space-y-6">
        {!activeGoal ? (
          <p className="text-muted-text/40 text-center py-8">Create a goal first to use this optimizer.</p>
        ) : (
          <>
            <div className="p-4 bg-gold/5 border border-gold/10 rounded-2xl">
              <p className="text-sm text-gold font-bold mb-1">Target: {activeGoal.name}</p>
              <p className="text-xs text-muted-text">Remaining: ${(activeGoal.target_amount - activeGoal.current_amount).toLocaleString()}</p>
            </div>
            <div className="space-y-4">
              <div className="flex justify-between">
                <span className="text-muted-text">Current Monthly Saving</span>
                <span className="font-bold text-main-text">${Math.max(0, monthlySavings).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-text">Time to Completion</span>
                <span className="font-bold text-gold">
                  {monthlySavings > 0 ? `${Math.ceil((activeGoal.target_amount - activeGoal.current_amount) / monthlySavings)} months` : 'Infinity'}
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

function RiskMeter({ balance, expenses }: { balance: number, expenses: number }) {
  const survivalMonths = expenses > 0 ? balance / expenses : 12;
  
  let riskLevel = "Low";
  let color = "text-teal-accent";
  let bg = "bg-teal-accent/10";

  if (survivalMonths < 1) {
    riskLevel = "Critical";
    color = "text-red-400";
    bg = "bg-red-400/10";
  } else if (survivalMonths < 3) {
    riskLevel = "High";
    color = "text-orange-accent";
    bg = "bg-orange-accent/10";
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
        <div className="space-y-1">
          <p className="text-4xl font-display font-bold text-main-text">{survivalMonths.toFixed(1)}</p>
          <p className="text-muted-text text-sm">Survival Months</p>
        </div>
        <p className="text-xs text-muted-text/40 max-w-[200px]">
          Based on your current balance and monthly spending habits.
        </p>
      </div>
    </div>
  );
}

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
          <BNPLCalculator monthlySavings={totalIncome - totalExpenses} userStats={userStats} />
          <BreakEvenFinder monthlySavings={totalIncome - totalExpenses} userStats={userStats} />
        </div>
      </section>

      {/* Planning Tools */}
      <section className="space-y-6">
        <h3 className="text-xl font-display font-bold flex items-center space-x-2">
          <Calculator className="text-teal-accent" size={24} />
          <span>Planning Tools</span>
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <FutureSimulationEngine balance={balance} userStats={userStats} />
          <BudgetBuilder income={totalIncome} expenses={totalExpenses} userStats={userStats} />
          <EmergencyFundTool expenses={totalExpenses} balance={balance} userStats={userStats} />
        </div>
      </section>

      {/* Social Tools */}
      <section className="space-y-6 pb-20">
        <h3 className="text-xl font-display font-bold flex items-center space-x-2">
          <Users className="text-orange-accent" size={24} />
          <span>Social Tools</span>
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <BillSplitter userStats={userStats} />
          <DebtTracker userStats={userStats} />
          <RiskMeter 
            balance={balance} 
            expenses={totalExpenses} 
            monthlySavings={totalIncome - totalExpenses} 
            isPremium={isPremium} 
            onGoPremium={onGoPremium} 
          />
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

function FutureSimulationEngine({ balance, userStats }: { balance: number, userStats: UserStats | null }) {
  const [startBalance, setStartBalance] = useState(balance.toString());
  const [monthlySavings, setMonthlySavings] = useState('0');
  const [interestRate, setInterestRate] = useState('5');
  const [years, setYears] = useState('5');
  const currency = userStats?.currency || '$';
  
  const initial = Number(startBalance) || 0;
  const savings = Number(monthlySavings) || 0;
  const rate = (Number(interestRate) || 0) / 100 / 12;
  const totalMonths = Number(years) * 12;
  
  // Future Value Formula: FV = P * (1 + r)^n + PMT * [((1 + r)^n - 1) / r]
  const futureValue = rate > 0 
    ? initial * Math.pow(1 + rate, totalMonths) + savings * ((Math.pow(1 + rate, totalMonths) - 1) / rate)
    : initial + (savings * totalMonths);

  return (
    <div className="glass rounded-3xl p-8 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-32 h-32 bg-gold/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
      
      <h4 className="text-lg font-display font-bold mb-6 flex items-center space-x-2 relative z-10">
        <Zap size={20} className="text-gold" />
        <span>Future Simulation Engine</span>
      </h4>
      
      <div className="space-y-6 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-xs text-muted-text uppercase font-bold">Starting Balance</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-text/40 text-xs">{currency}</span>
              <input 
                type="number"
                className="w-full bg-main-text/5 border border-white/10 rounded-2xl py-3 pl-12 pr-4 focus:outline-none focus:border-gold/50 transition-all text-sm text-main-text"
                value={startBalance}
                onChange={(e) => setStartBalance(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-xs text-muted-text uppercase font-bold">Monthly Addition</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-text/40 text-xs">{currency}</span>
              <input 
                type="number"
                className="w-full bg-main-text/5 border border-white/10 rounded-2xl py-3 pl-12 pr-4 focus:outline-none focus:border-gold/50 transition-all text-sm text-main-text"
                value={monthlySavings}
                onChange={(e) => {
                  setMonthlySavings(e.target.value);
                  if (e.target.value) api.userStats.trackCalculator().catch(console.error);
                }}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-xs text-muted-text uppercase font-bold">Growth Rate (%)</label>
            <input 
              type="number"
              className="w-full bg-main-text/5 border border-white/10 rounded-2xl py-3 px-4 focus:outline-none focus:border-gold/50 transition-all text-sm text-main-text"
              value={interestRate}
              onChange={(e) => setInterestRate(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs text-muted-text uppercase font-bold">Years</label>
            <input 
              type="number"
              className="w-full bg-main-text/5 border border-white/10 rounded-2xl py-3 px-4 focus:outline-none focus:border-gold/50 transition-all text-sm text-main-text"
              value={years}
              onChange={(e) => setYears(e.target.value)}
            />
          </div>
        </div>

        <div className="p-6 rounded-[2rem] bg-gold/10 border border-gold/20 text-center">
          <p className="text-muted-text text-sm mb-2">In {years} years, your portfolio could grow to</p>
          <p className="text-4xl font-display font-bold text-gold">{formatCurrency(Math.round(futureValue), userStats)}</p>
          <div className="mt-4 flex items-center justify-center space-x-2 text-[10px] text-teal-accent font-bold uppercase tracking-widest">
            <TrendingUp size={12} />
            <span>+{formatCurrency(Math.round(futureValue - initial), userStats)} Total Growth</span>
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
            className="w-full h-3 rounded-full appearance-none cursor-pointer accent-gold"
            style={{
              background: `linear-gradient(to right, #856404 0%, #856404 ${savingsPercent}%, #4B5563 ${savingsPercent}%, #4B5563 100%)`,
              outline: 'none'
            }}
          />
        </div>
        <div className="space-y-4 pt-4">
          <div className="flex justify-between">
            <span className="text-muted-text">Suggested Savings</span>
            <span className="font-bold text-teal-accent">{formatCurrency(targetSavings, userStats)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-text">Flexible Spending</span>
            <span className={`font-bold ${remainingForSpending < 0 ? 'text-red-400' : 'text-main-text'}`}>
              {formatCurrency(remainingForSpending, userStats)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-text">Committed Spending</span>
            <span className="font-bold text-orange-accent">{formatCurrency(expenses, userStats)}</span>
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

function BNPLCalculator({ monthlySavings, userStats }: { monthlySavings: number, userStats: UserStats | null }) {
  const [price, setPrice] = useState('');
  const [payment, setPayment] = useState('');
  const [numPayments, setNumPayments] = useState('4');
  const [frequency, setFrequency] = useState('weekly');
  const currency = userStats?.currency || '$';

  const totalCost = Number(payment) * Number(numPayments);
  const premium = totalCost - Number(price);
  const waitTimeMonths = monthlySavings > 0 ? Number(price) / monthlySavings : Infinity;

  return (
    <div className="glass rounded-3xl p-8 border border-orange-accent/20">
      <h4 className="text-lg font-display font-bold mb-2 flex items-center space-x-2">
        <ShieldAlert size={20} className="text-orange-accent" />
        <span>BNPL True Cost Calculator</span>
      </h4>
      <p className="text-xs text-muted-text mb-6">See the hidden cost of "Buy Now, Pay Later" offers.</p>
      
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-xs text-muted-text uppercase font-bold">Item Price</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-text/40 text-xs">{currency}</span>
              <input 
                type="number"
                className="w-full bg-main-text/5 border border-white/10 rounded-2xl py-3 pl-12 pr-4 focus:outline-none focus:border-orange-accent/50 transition-all text-sm text-main-text"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-xs text-muted-text uppercase font-bold">Payment Amount</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-text/40 text-xs">{currency}</span>
              <input 
                type="number"
                className="w-full bg-main-text/5 border border-white/10 rounded-2xl py-3 pl-12 pr-4 focus:outline-none focus:border-orange-accent/50 transition-all text-sm text-main-text"
                value={payment}
                onChange={(e) => setPayment(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-xs text-muted-text uppercase font-bold"># of Payments</label>
            <input 
              type="number"
              className="w-full bg-main-text/5 border border-white/10 rounded-2xl py-3 px-4 focus:outline-none focus:border-orange-accent/50 transition-all text-sm text-main-text"
              value={numPayments}
              onChange={(e) => setNumPayments(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs text-muted-text uppercase font-bold">Frequency</label>
            <select 
              className="w-full bg-main-text/5 border border-white/10 rounded-2xl py-3 px-4 focus:outline-none focus:border-orange-accent/50 transition-all text-sm text-main-text appearance-none"
              value={frequency}
              onChange={(e) => setFrequency(e.target.value)}
            >
              <option value="weekly" className="bg-main-bg">Weekly</option>
              <option value="biweekly" className="bg-main-bg">Bi-weekly</option>
              <option value="monthly" className="bg-main-bg">Monthly</option>
            </select>
          </div>
        </div>

        {Number(price) > 0 && Number(payment) > 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="p-4 bg-orange-accent/10 border border-orange-accent/20 rounded-2xl">
              <div className="flex justify-between mb-2">
                <span className="text-xs text-muted-text">Total You Pay</span>
                <span className="font-bold text-orange-accent">{formatCurrency(totalCost, userStats)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-xs text-muted-text">Premium Over Retail</span>
                <span className={`font-bold ${premium > 0 ? 'text-red-400' : 'text-teal-accent'}`}>
                  {formatCurrency(premium, userStats)} ({((premium / Number(price)) * 100).toFixed(1)}%)
                </span>
              </div>
            </div>
            <div className="p-4 bg-teal-accent/10 border border-teal-accent/20 rounded-2xl">
              <p className="text-[10px] text-teal-accent font-bold uppercase tracking-widest mb-1">Better Move</p>
              <p className="text-xs text-main-text leading-relaxed">
                Wait {isFinite(waitTimeMonths) ? Math.ceil(waitTimeMonths * 4.33) : '∞'} weeks to buy outright at your current savings rate. You'll save {formatCurrency(premium, userStats)} in fees.
              </p>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}

function BreakEvenFinder({ monthlySavings, userStats }: { monthlySavings: number, userStats: UserStats | null }) {
  const [price, setPrice] = useState('');
  const currency = userStats?.currency || '$';
  
  const dailySavings = monthlySavings / 30.44;
  const daysToRecover = dailySavings > 0 ? Number(price) / dailySavings : Infinity;

  return (
    <div className="glass rounded-3xl p-8 border border-teal-accent/20">
      <h4 className="text-lg font-display font-bold mb-2 flex items-center space-x-2">
        <TrendingUp size={20} className="text-teal-accent" />
        <span>Break Even Finder</span>
      </h4>
      <p className="text-xs text-muted-text mb-6">Calculate how many days of work it takes to "recover" a spend.</p>
      
      <div className="space-y-6">
        <div className="space-y-2">
          <label className="text-xs text-muted-text uppercase font-bold">Purchase Price</label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-text/40 text-xs">{currency}</span>
            <input 
              type="number"
              className="w-full bg-main-text/5 border border-white/10 rounded-2xl py-3 pl-12 pr-4 focus:outline-none focus:border-teal-accent/50 transition-all text-sm text-main-text"
              placeholder="0.00"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </div>
        </div>

        {Number(price) > 0 && (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="p-6 rounded-[2rem] bg-teal-accent/10 border border-teal-accent/20 text-center">
            <p className="text-muted-text text-sm mb-1">Recovery Time</p>
            <p className="text-4xl font-display font-bold text-teal-accent">
              {isFinite(daysToRecover) ? Math.ceil(daysToRecover) : '∞'} Days
            </p>
            <p className="mt-4 text-[10px] text-muted-text/60 italic leading-relaxed">
              Buying this today means {Math.ceil(daysToRecover)} days until your net worth is back where it was before the purchase.
            </p>
          </motion.div>
        )}
      </div>
    </div>
  );
}

function RiskMeter({ balance, expenses, monthlySavings, isPremium, onGoPremium }: { balance: number, expenses: number, monthlySavings: number, isPremium: boolean, onGoPremium: () => void }) {
  // Calculations
  const survivalMonths = expenses > 0 ? Math.max(0, balance / expenses) : (balance > 0 ? 24 : 0);
  const income = monthlySavings + expenses;
  const savingsRate = income > 0 ? (monthlySavings / income) * 100 : (monthlySavings > 0 ? 100 : 0);
  const burnRate = income > 0 ? (expenses / income) * 100 : (expenses > 0 ? 100 : 0);
  
  // Stability Score (0-100)
  // 40% Survival Months (capped at 12 months)
  // 30% Savings Rate (capped at 50%)
  // 30% Cash Flow Health
  const survivalPoints = Math.min(40, (survivalMonths / 12) * 40);
  const savingsPoints = Math.max(0, Math.min(30, (savingsRate / 50) * 30));
  const cashFlowPoints = monthlySavings > 0 ? 30 : (monthlySavings > -500 ? 10 : 0);
  const stabilityScore = Math.min(100, Math.round(survivalPoints + savingsPoints + cashFlowPoints));
  
  // Risk Score is inverse of stability
  const riskScore = 100 - stabilityScore;

  let riskLevel = "Low";
  let color = "text-teal-accent";
  let bg = "bg-teal-accent/10";
  let advice = "Your financial position is stable. Keep maintaining your buffer.";

  if (riskScore > 80 || survivalMonths < 1 || balance < 0) {
    riskLevel = "Critical";
    color = "text-red-400";
    bg = "bg-red-400/10";
    advice = "Immediate action needed: Reduce non-essential spending and build an emergency fund.";
  } else if (riskScore > 60 || survivalMonths < 3 || monthlySavings < 0) {
    riskLevel = "High";
    color = "text-orange-accent";
    bg = "bg-orange-accent/10";
    advice = "Your buffer is thin. Focus on increasing your monthly savings rate.";
  } else if (riskScore > 30 || survivalMonths < 6) {
    riskLevel = "Moderate";
    color = "text-gold";
    bg = "bg-gold/10";
    advice = "Good progress. Aim for 6 months of survival buffer for total peace of mind.";
  }

  return (
    <div className="relative">
      {!isPremium && (
        <div className="absolute inset-0 z-10 glass-premium rounded-3xl flex flex-col items-center justify-center text-center p-6 bg-navy-950/40 backdrop-blur-md">
          <div className="w-12 h-12 bg-premium-purple/20 rounded-full flex items-center justify-center text-premium-purple mb-3">
            <Lock size={24} />
          </div>
          <h4 className="text-lg font-display font-bold mb-1 text-main-text">Financial Risk Meter</h4>
          <p className="text-[10px] text-muted-text mb-4 max-w-[200px]">Analyze your financial stability and survival buffer with premium risk assessment.</p>
          <button 
            onClick={onGoPremium}
            className="bg-premium-purple text-white text-[10px] font-bold px-4 py-2 rounded-xl hover:opacity-90 transition-all premium-glow"
          >
            Upgrade to Premium
          </button>
        </div>
      )}
      
      <div className={`glass rounded-3xl p-8 ${!isPremium ? 'blur-sm pointer-events-none' : ''}`}>
        <div className="flex justify-between items-start mb-4">
          <h4 className="text-lg font-display font-bold flex items-center space-x-2">
            <Gauge size={20} className="text-blue-400" />
            <span>Financial Risk Meter</span>
          </h4>
          <div className={`px-4 py-1.5 rounded-full font-bold uppercase tracking-widest text-[10px] ${bg} ${color}`}>
            {riskLevel} Risk
          </div>
        </div>

        <div className="flex flex-col items-center text-center">
          {/* Gauge Visualization */}
          <div className="relative w-full max-w-[320px] aspect-[2/1.2] flex flex-col items-center justify-center overflow-hidden">
            <svg viewBox="0 0 200 120" className="w-full overflow-visible">
              {/* Background Path (Gray) */}
              <path
                d="M 20,100 A 80,80 0 0,1 180,100"
                fill="none"
                className="stroke-white/5"
                strokeWidth="12"
                strokeLinecap="round"
              />
              {/* Gradient Path */}
              <defs>
                <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#ef4444" />
                  <stop offset="50%" stopColor="#eab308" />
                  <stop offset="100%" stopColor="#10b981" />
                </linearGradient>
                <filter id="needleGlow" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="2" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
              </defs>
              {/* Stability Fill */}
              <motion.path
                d="M 20,100 A 80,80 0 0,1 180,100"
                fill="none"
                stroke="url(#gaugeGradient)"
                strokeWidth="12"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: stabilityScore / 100 }}
                transition={{ duration: 1.5, ease: "easeOut" }}
              />

              {/* Ticks */}
              {[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((tick) => {
                const isMain = tick % 25 === 0;
                const angle = 180 + (tick / 100) * 180;
                const rad = (angle * Math.PI) / 180;
                const innerRad = isMain ? 86 : 89;
                const x1 = 100 + Math.cos(rad) * innerRad;
                const y1 = 100 + Math.sin(rad) * innerRad;
                const x2 = 100 + Math.cos(rad) * 94;
                const y2 = 100 + Math.sin(rad) * 94;
                return (
                  <line
                    key={tick}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="currentColor"
                    className={isMain ? "text-white/30" : "text-white/10"}
                    strokeWidth={isMain ? "1.5" : "1"}
                  />
                );
              })}

            </svg>

            {/* Score Label */}
            <div className="absolute bottom-8 flex flex-col items-center">
              <span className="text-4xl lg:text-5xl font-display font-bold text-main-text drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]">
                {stabilityScore}
              </span>
              <span className="text-[10px] font-bold text-muted-text uppercase tracking-[0.2em] mt-1">Stability Index</span>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-3 w-full mt-4">
            <div className="bg-white/5 p-4 rounded-2xl border border-white/5 group hover:border-white/10 transition-all">
              <p className="text-2xl font-display font-bold text-main-text transition-all group-hover:scale-110 origin-left">
                {survivalMonths >= 24 ? '24+' : survivalMonths.toFixed(1)}
              </p>
              <p className="text-muted-text text-[8px] uppercase font-bold tracking-widest mt-1">Survival Buffer</p>
            </div>
            <div className="bg-white/5 p-4 rounded-2xl border border-white/5 group hover:border-white/10 transition-all">
              <p className={`text-2xl font-display font-bold transition-all group-hover:scale-110 origin-left ${monthlySavings >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {monthlySavings >= 0 ? 'Surplus' : 'Deficit'}
              </p>
              <p className="text-muted-text text-[8px] uppercase font-bold tracking-widest mt-1">Cash Flow Status</p>
            </div>
            <div className="bg-white/5 p-4 rounded-2xl border border-white/5 group hover:border-white/10 transition-all">
              <p className={`text-2xl font-display font-bold transition-all group-hover:scale-110 origin-left ${savingsRate > 20 ? 'text-emerald-400' : (savingsRate > 0 ? 'text-gold' : 'text-red-400')}`}>
                {savingsRate.toFixed(0)}%
              </p>
              <p className="text-muted-text text-[8px] uppercase font-bold tracking-widest mt-1">Savings Velocity</p>
            </div>
            <div className="bg-white/5 p-4 rounded-2xl border border-white/5 group hover:border-white/10 transition-all">
              <p className={`text-2xl font-display font-bold transition-all group-hover:scale-110 origin-left ${burnRate < 70 ? 'text-emerald-400' : (burnRate < 90 ? 'text-gold' : 'text-red-400')}`}>
                {burnRate.toFixed(0)}%
              </p>
              <p className="text-muted-text text-[8px] uppercase font-bold tracking-widest mt-1">Expense Burn</p>
            </div>
          </div>

          <div className="mt-8 space-y-4 w-full">
            <div className="flex justify-between text-[10px] uppercase font-bold tracking-wider">
              <span className="text-muted-text">Risk Exposure</span>
              <span className={color}>{riskScore}%</span>
            </div>
            <div className="w-full h-2 bg-main-text/5 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${riskScore}%` }}
                className={`h-full ${bg.replace('/10', '')}`}
              />
            </div>
          </div>

          <p className="text-xs text-muted-text/80 leading-relaxed max-w-[280px]">
            "{advice}"
          </p>
        </div>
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

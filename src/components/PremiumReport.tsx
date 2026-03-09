import React from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { FileText, Download, Lock, Crown, Shield, Zap, Target, Eye, Brain, Check, X, TrendingUp, BarChart3, Activity, Gauge, TrendingDown } from 'lucide-react';
import { Transaction, Goal, UserStats } from '../types';
import { format } from 'date-fns';

interface PremiumReportProps {
  transactions: Transaction[];
  goals: Goal[];
  userStats: UserStats | null;
  isPremium: boolean;
  onGoPremium: () => void;
}

export default function PremiumReport({ transactions, goals, userStats, isPremium, onGoPremium }: PremiumReportProps) {
  const generatePDF = () => {
    if (!isPremium) return;

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    
    // Header
    doc.setFontSize(22);
    doc.setTextColor(18, 26, 46); // Navy
    doc.text('FundVora Financial Health Report', pageWidth / 2, 20, { align: 'center' });
    
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated on: ${format(new Date(), 'MMMM dd, yyyy HH:mm')}`, pageWidth / 2, 28, { align: 'center' });

    // Summary Section
    doc.setFontSize(16);
    doc.setTextColor(18, 26, 46);
    doc.text('1. Financial Summary', 20, 45);
    
    const totalIncome = transactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
    const totalExpenses = transactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);
    const balance = totalIncome - totalExpenses;
    
    autoTable(doc, {
      startY: 50,
      head: [['Metric', 'Value']],
      body: [
        ['Total Income', `$${totalIncome.toLocaleString()}`],
        ['Total Expenses', `$${totalExpenses.toLocaleString()}`],
        ['Net Balance', `$${balance.toLocaleString()}`],
        ['Active Goals', goals.length.toString()],
      ],
      theme: 'striped',
      headStyles: { fillColor: [18, 26, 46] }
    });

    // Advanced Metrics Section
    const finalY = (doc as any).lastAutoTable.finalY || 80;
    doc.setFontSize(16);
    doc.text('2. Behavioral Analysis (Premium)', 20, finalY + 15);
    
    const metrics = calculateMetrics(transactions, goals, userStats);
    
    autoTable(doc, {
      startY: finalY + 20,
      head: [['Metric', 'Score/Rating', 'Analysis']],
      body: [
        ['Risk Profile', metrics.riskProfile.rating, metrics.riskProfile.description],
        ['Impulse Score', `${metrics.impulseScore.score}/100`, metrics.impulseScore.description],
        ['Discipline Index', `${metrics.disciplineIndex.score}/100`, metrics.disciplineIndex.description],
        ['Long-Term Rating', metrics.longTermRating.rating, metrics.longTermRating.description],
        ['Financial Blind Spots', metrics.blindSpots.count.toString(), metrics.blindSpots.description],
        ['Cash Flow Stability', metrics.cashFlowStability.rating, metrics.cashFlowStability.description],
        ['Expense Concentration', metrics.expenseConcentration.rating, metrics.expenseConcentration.description],
        ['Spending Volatility', metrics.spendingVolatility.rating, metrics.spendingVolatility.description],
        ['Financial Awareness', metrics.financialAwareness.rating, metrics.financialAwareness.description],
        ['Lifestyle Inflation', metrics.lifestyleInflation.rating, metrics.lifestyleInflation.description],
      ],
      theme: 'grid',
      headStyles: { fillColor: [212, 175, 55] } // Gold
    });

    // Detailed Transactions
    const finalY2 = (doc as any).lastAutoTable.finalY || 150;
    doc.addPage();
    doc.setFontSize(16);
    doc.text('3. Detailed Transaction History', 20, 20);
    
    autoTable(doc, {
      startY: 25,
      head: [['Date', 'Category', 'Type', 'Amount', 'Note']],
      body: transactions.map(t => [
        format(new Date(t.date), 'yyyy-MM-dd'),
        t.category,
        t.type.toUpperCase(),
        `$${t.amount.toLocaleString()}`,
        t.note || '-'
      ]),
      theme: 'striped',
      headStyles: { fillColor: [18, 26, 46] }
    });

    doc.save('FundVora_Financial_Report.pdf');
  };

  const metrics = calculateMetrics(transactions, goals, userStats);

  return (
    <div className="relative overflow-hidden glass rounded-3xl p-8">
      {!isPremium && (
        <div className="absolute inset-0 z-10 glass-premium flex flex-col items-center justify-center text-center p-8">
          <div className="w-16 h-16 bg-premium-purple/20 rounded-full flex items-center justify-center text-premium-purple mb-4">
            <Lock size={32} />
          </div>
          <h3 className="text-2xl font-display font-bold mb-2 text-main-text">Financial Health Report</h3>
          <p className="text-muted-text max-w-md mb-6">
            Unlock deep insights into your financial behavior and behavior patterns with our comprehensive health analysis.
          </p>

          <button 
            onClick={onGoPremium}
            className="bg-premium-purple text-white font-bold px-8 py-3 rounded-2xl flex items-center space-x-2 hover:opacity-90 transition-all shadow-lg shadow-premium-purple/20"
          >
            <Crown size={20} />
            <span>Upgrade to Premium</span>
          </button>
        </div>
      )}

      <div className={!isPremium ? 'blur-xl pointer-events-none' : ''}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gold/10 rounded-2xl flex items-center justify-center text-gold">
              <FileText size={24} />
            </div>
            <div>
              <h3 className="text-xl font-display font-bold text-main-text">Financial Health Report</h3>
              <p className="text-muted-text text-sm">Comprehensive analysis of your spending & behavior.</p>
            </div>
          </div>
          <button 
            onClick={generatePDF}
            className="bg-main-text/5 hover:bg-main-text/10 text-main-text font-bold px-6 py-3 rounded-2xl flex items-center justify-center space-x-2 transition-all"
          >
            <Download size={20} />
            <span>Export PDF Report</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <MetricCard 
            icon={Shield} 
            title="Risk Profile" 
            value={metrics.riskProfile.rating} 
            description={metrics.riskProfile.description}
            color="teal"
          />
          <MetricCard 
            icon={Zap} 
            title="Impulse Score" 
            value={`${metrics.impulseScore.score}/100`} 
            description={metrics.impulseScore.description}
            color="orange"
          />
          <MetricCard 
            icon={Brain} 
            title="Discipline Index" 
            value={`${metrics.disciplineIndex.score}/100`} 
            description={metrics.disciplineIndex.description}
            color="gold"
          />
          <MetricCard 
            icon={Target} 
            title="Long-Term Thinking" 
            value={metrics.longTermRating.rating} 
            description={metrics.longTermRating.description}
            color="teal"
          />
          <MetricCard 
            icon={Eye} 
            title="Blind Spots" 
            value={metrics.blindSpots.count.toString()} 
            description={metrics.blindSpots.description}
            color="orange"
          />
          <MetricCard 
            icon={Activity} 
            title="Cash Flow Stability" 
            value={metrics.cashFlowStability.rating} 
            description={metrics.cashFlowStability.description}
            color="teal"
          />
          <MetricCard 
            icon={BarChart3} 
            title="Expense Concentration" 
            value={metrics.expenseConcentration.rating} 
            description={metrics.expenseConcentration.description}
            color="orange"
          />
          <MetricCard 
            icon={TrendingUp} 
            title="Spending Volatility" 
            value={metrics.spendingVolatility.rating} 
            description={metrics.spendingVolatility.description}
            color="gold"
          />
          <MetricCard 
            icon={Gauge} 
            title="Financial Awareness" 
            value={metrics.financialAwareness.rating} 
            description={metrics.financialAwareness.description}
            color="teal"
          />
          <MetricCard 
            icon={TrendingDown} 
            title="Lifestyle Inflation" 
            value={metrics.lifestyleInflation.rating} 
            description={metrics.lifestyleInflation.description}
            color="orange"
          />
        </div>
      </div>
    </div>
  );
}

function MetricCard({ icon: Icon, title, value, description, color }: any) {
  const colors = {
    teal: "text-teal-accent bg-teal-accent/10 border-teal-accent/20",
    orange: "text-orange-accent bg-orange-accent/10 border-orange-accent/20",
    gold: "text-gold bg-gold/10 border-gold/20",
  }[color as 'teal' | 'orange' | 'gold'];

  return (
    <div className="bg-main-text/5 rounded-2xl p-6 border border-main-text/5 hover:border-main-text/10 transition-all">
      <div className="flex items-center space-x-3 mb-4">
        <div className={`p-2 rounded-lg ${colors}`}>
          <Icon size={20} />
        </div>
        <h4 className="font-bold text-main-text/80">{title}</h4>
      </div>
      <div className="mb-2">
        <span className="text-2xl font-display font-bold text-main-text">{value}</span>
      </div>
      <p className="text-xs text-muted-text leading-relaxed">{description}</p>
    </div>
  );
}

function calculateMetrics(transactions: Transaction[], goals: Goal[], userStats: UserStats | null) {
  const expenses = transactions.filter(t => t.type === 'expense');
  const income = transactions.filter(t => t.type === 'income');
  const totalExpense = expenses.reduce((acc, t) => acc + t.amount, 0);
  const totalIncome = income.reduce((acc, t) => acc + t.amount, 0);

  // Helper to group by week
  const getWeekNumber = (date: Date) => {
    const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
    const pastDaysOfYear = (date.getTime() - firstDayOfYear.getTime()) / 86400000;
    return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
  };

  const weeklyData: Record<string, { income: number; expense: number }> = {};
  transactions.forEach(t => {
    const d = new Date(t.date);
    const weekKey = `${d.getFullYear()}-W${getWeekNumber(d)}`;
    if (!weeklyData[weekKey]) weeklyData[weekKey] = { income: 0, expense: 0 };
    if (t.type === 'income') weeklyData[weekKey].income += t.amount;
    else weeklyData[weekKey].expense += t.amount;
  });

  const weeks = Object.values(weeklyData).slice(-8); // Last 8 weeks

  // 1. Risk Profile
  const highRiskCategories = ['Entertainment', 'Shopping', 'Dining Out', 'Travel'];
  const highRiskSpending = expenses
    .filter(t => highRiskCategories.includes(t.category))
    .reduce((acc, t) => acc + t.amount, 0);
  
  const riskRatio = totalExpense > 0 ? highRiskSpending / totalExpense : 0;
  let riskRating = "Conservative";
  let riskDesc = "You prioritize stability and essential spending.";
  if (riskRatio > 0.6) {
    riskRating = "Aggressive";
    riskDesc = "High allocation to discretionary spending. Consider increasing safety nets.";
  } else if (riskRatio > 0.3) {
    riskRating = "Balanced";
    riskDesc = "Healthy mix of essential and lifestyle spending.";
  }

  // 2. Impulse Score (0-100, lower is better)
  const smallTransactions = expenses.filter(t => t.amount < 20).length;
  const impulseScore = Math.min(100, (smallTransactions / Math.max(1, transactions.length)) * 200);
  let impulseDesc = "Very controlled spending habits.";
  if (impulseScore > 70) impulseDesc = "Frequent small purchases detected. Try the 24-hour rule.";
  else if (impulseScore > 40) impulseDesc = "Moderate impulse spending. Keep an eye on daily 'latte' factors.";

  // 3. Discipline Index (0-100, higher is better)
  const goalProgress = goals.length > 0 
    ? (goals.reduce((acc, g) => acc + (g.current_amount / g.target_amount), 0) / goals.length) * 100 
    : 0;
  const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome) * 100 : 0;
  const disciplineScore = Math.min(100, Math.max(0, (savingsRate * 0.5) + (goalProgress * 0.5)));
  let disciplineDesc = "Exceptional financial discipline and goal focus.";
  if (disciplineScore < 40) disciplineDesc = "Struggling with consistency. Focus on automated savings.";
  else if (disciplineScore < 70) disciplineDesc = "Good discipline, but room for more aggressive goal setting.";

  // 4. Long-Term Thinking Rating
  const longTermRatio = goals.length / Math.max(1, expenses.length / 10);
  let longTermRating = "Visionary";
  let longTermDesc = "Strong focus on future wealth and major milestones.";
  if (longTermRatio < 0.5) {
    longTermRating = "Short-Sighted";
    longTermDesc = "Focus is primarily on immediate needs. Try setting 5-year goals.";
  } else if (longTermRatio < 1.5) {
    longTermRating = "Pragmatic";
    longTermDesc = "Balanced view of current lifestyle and future needs.";
  }

  // 5. Financial Blind Spots
  const categorySpending: Record<string, number> = {};
  expenses.forEach(t => {
    categorySpending[t.category] = (categorySpending[t.category] || 0) + t.amount;
  });
  const avgSpending = totalExpense / Math.max(1, Object.keys(categorySpending).length);
  const blindSpots = Object.entries(categorySpending).filter(([_, amt]) => amt > avgSpending * 1.5);

  // 6. Cash Flow Stability
  const negativeWeeks = weeks.filter(w => w.expense > w.income).length;
  let cashFlowRating = "Strong";
  if (negativeWeeks >= 4) cashFlowRating = "Critical";
  else if (negativeWeeks >= 2) cashFlowRating = "Moderate";
  
  const cashFlowDesc = `Your expenses exceed income in ${negativeWeeks} out of the last ${weeks.length} weeks. People often feel fine but actually run negative cash flow.`;

  // 7. Expense Concentration
  const sortedCategories = Object.entries(categorySpending).sort((a, b) => b[1] - a[1]);
  const topCategory = sortedCategories[0] || ["None", 0];
  const concentrationRatio = totalExpense > 0 ? (topCategory[1] / totalExpense) * 100 : 0;
  let concentrationRating = "Low";
  if (concentrationRatio > 60) concentrationRating = "Extreme";
  else if (concentrationRatio > 40) concentrationRating = "High";
  else if (concentrationRatio > 25) concentrationRating = "Moderate";

  const concentrationDesc = `${Math.round(concentrationRatio)}% of spending is on ${topCategory[0]}. High concentration can create financial vulnerability.`;

  // 8. Spending Volatility
  let volatilityRating = "Stable";
  let avgVolatility = 0;
  if (weeks.length > 1) {
    const changes = [];
    for (let i = 1; i < weeks.length; i++) {
      const prev = weeks[i-1].expense;
      const curr = weeks[i].expense;
      if (prev > 0) changes.push(Math.abs(curr - prev) / prev);
    }
    avgVolatility = changes.length > 0 ? (changes.reduce((a, b) => a + b, 0) / changes.length) * 100 : 0;
    if (avgVolatility > 50) volatilityRating = "High";
    else if (avgVolatility > 25) volatilityRating = "Moderate";
  }
  const volatilityDesc = `Your spending varies by ${Math.round(avgVolatility)}% week to week. High volatility usually means poor planning.`;

  // 9. Financial Awareness Score
  let awarenessRating = "Basic";
  const toolsUsed = userStats?.tools_used_count || 0;
  const insightsViewed = userStats?.insights_viewed_count || 0;
  const awarenessScore = Math.min(100, (transactions.length * 2) + (toolsUsed * 10) + (insightsViewed * 5));
  
  if (awarenessScore > 80) awarenessRating = "Master";
  else if (awarenessScore > 60) awarenessRating = "Strong";
  else if (awarenessScore > 30) awarenessRating = "Active";

  const awarenessDesc = `You review your financial dashboard frequently and engage with tools. Awareness is the first step to wealth.`;

  // 10. Lifestyle Inflation Score
  // Compare last 30 days with previous 30 days
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

  const currentMonthExpenses = expenses.filter(t => new Date(t.date) >= thirtyDaysAgo).reduce((a, b) => a + b.amount, 0);
  const prevMonthExpenses = expenses.filter(t => new Date(t.date) >= sixtyDaysAgo && new Date(t.date) < thirtyDaysAgo).reduce((a, b) => a + b.amount, 0);
  const currentMonthIncome = income.filter(t => new Date(t.date) >= thirtyDaysAgo).reduce((a, b) => a + b.amount, 0);
  const prevMonthIncome = income.filter(t => new Date(t.date) >= sixtyDaysAgo && new Date(t.date) < thirtyDaysAgo).reduce((a, b) => a + b.amount, 0);

  let inflationRating = "Stable";
  let inflationDesc = "Your spending is well-aligned with your income levels.";

  if (prevMonthIncome > 0 && prevMonthExpenses > 0) {
    const incomeChange = (currentMonthIncome - prevMonthIncome) / prevMonthIncome;
    const expenseChange = (currentMonthExpenses - prevMonthExpenses) / prevMonthExpenses;

    if (incomeChange > 0.05 && expenseChange > 0.05) {
      inflationRating = "Rising";
      inflationDesc = `Your spending increased ${Math.round(expenseChange * 100)}% after income increased ${Math.round(incomeChange * 100)}%. This is a key behavioral insight.`;
    }
  }

  return {
    riskProfile: { rating: riskRating, description: riskDesc },
    impulseScore: { score: Math.round(impulseScore), description: impulseDesc },
    disciplineIndex: { score: Math.round(disciplineScore), description: disciplineDesc },
    longTermRating: { rating: longTermRating, description: longTermDesc },
    blindSpots: { 
      count: blindSpots.length, 
      description: blindSpots.length > 0 
        ? `High spending in ${blindSpots.map(b => b[0]).join(', ')} might be overlooked.` 
        : "No significant spending outliers detected." 
    },
    cashFlowStability: { rating: cashFlowRating, description: cashFlowDesc },
    expenseConcentration: { rating: concentrationRating, description: concentrationDesc },
    spendingVolatility: { rating: volatilityRating, description: volatilityDesc },
    financialAwareness: { rating: awarenessRating, description: awarenessDesc },
    lifestyleInflation: { rating: inflationRating, description: inflationDesc }
  };
}

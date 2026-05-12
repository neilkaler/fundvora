import { Transaction, Goal, UserStats } from '../types';

export function calculateFinancialMetrics(transactions: Transaction[], goals: Goal[], userStats: UserStats | null) {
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
  const currentDate = new Date();
  const currentMonth = currentDate.getMonth();
  const currentYear = currentDate.getFullYear();

  // Helper to get calendar month data
  const getMonthData = (m: number, y: number) => {
    const monthTransactions = transactions.filter(t => {
      const d = new Date(t.date);
      return d.getMonth() === m && d.getFullYear() === y;
    });
    const mIncome = monthTransactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
    const mExpense = monthTransactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);
    return { income: mIncome, expense: mExpense };
  };

  const currentMonthData = getMonthData(currentMonth, currentYear);
  
  // Savings Rate Logic: Don't update until new income is added in a new month
  let effectiveSavingsRate = 0;
  if (currentMonthData.income > 0) {
    effectiveSavingsRate = ((currentMonthData.income - currentMonthData.expense) / currentMonthData.income) * 100;
  } else {
    // No income this month yet. Look for the most recent month with income.
    let lookbackMonth = currentMonth;
    let lookbackYear = currentYear;
    let found = false;
    
    // Look back up to 6 months
    for (let i = 0; i < 6; i++) {
      lookbackMonth--;
      if (lookbackMonth < 0) {
        lookbackMonth = 11;
        lookbackYear--;
      }
      const data = getMonthData(lookbackMonth, lookbackYear);
      if (data.income > 0) {
        effectiveSavingsRate = ((data.income - data.expense) / data.income) * 100;
        found = true;
        break;
      }
    }
    
    if (!found) {
      // Fallback to lifetime if no monthly data found
      effectiveSavingsRate = totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome) * 100 : 0;
    }
  }

  const savingsRate = effectiveSavingsRate;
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
  const volatilityDesc = `Your spending varies by ${Math.round(avgVolatility)}% week to week. Stability in spending is key to predictable growth.`;

  // 9. Financial Awareness Score
  let awarenessRating = "Basic";
  const toolsUsed = userStats?.tools_used_count || 0;
  const insightsViewed = userStats?.insights_viewed_count || 0;
  const awarenessScore = Math.min(100, (transactions.length * 2) + (toolsUsed * 10) + (insightsViewed * 5));
  
  if (awarenessScore > 80) awarenessRating = "Master";
  else if (awarenessScore > 60) awarenessRating = "Strong";
  else if (awarenessScore > 30) awarenessRating = "Active";

  const awarenessDesc = `You review your financial dashboard frequently and engage with tools. Awareness is the first step to wealth.`;

  // 10. Lifestyle Inflation Score (Lifetime Comparison)
  const lifetimeIncomeAvg = totalIncome / Math.max(1, transactions.length);
  const lifetimeExpenseAvg = totalExpense / Math.max(1, transactions.length);

  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const currentMonthExpenses = expenses.filter(t => new Date(t.date) >= thirtyDaysAgo).reduce((a, b) => a + b.amount, 0);
  const currentMonthIncome = income.filter(t => new Date(t.date) >= thirtyDaysAgo).reduce((a, b) => a + b.amount, 0);

  let inflationRating = "Stable";
  let inflationDesc = "Your spending is well-aligned with your long-term income averages.";

  if (lifetimeIncomeAvg > 0) {
    const currentOverLife = (currentMonthExpenses / Math.max(1, currentMonthIncome)) / (totalExpense / Math.max(1, totalIncome));
    if (currentOverLife > 1.2) {
      inflationRating = "Rising";
      inflationDesc = `Your recent expansion of expenses exceeds your lifetime spending rhythm. Careful of lifestyle inflation.`;
    }
  }

  const lifetimeSavingsRateValue = totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome) * 100 : 0;
  // Discipline index now weighted heavily on lifetime progress
  const lifetimeDisciplineScore = Math.min(100, Math.max(0, (lifetimeSavingsRateValue * 0.7) + (goalProgress * 0.3)));

  // Cash flow rating based on lifetime income vs expense consistency
  const lifetimeCashFlowRating = totalIncome > totalExpense ? "Strong" : "Critical";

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
    lifestyleInflation: { rating: inflationRating, description: inflationDesc },
    financialHealthIndex: {
      score: Math.round(
        (lifetimeDisciplineScore * 0.7) + // Increased weight (70%) on lifetime discipline
        ((lifetimeCashFlowRating === "Strong" ? 100 : 20) * 0.1) + // 10% on overall cash flow
        (awarenessScore * 0.1) + // 10% on awareness
        ((100 - impulseScore) * 0.1) // 10% on impulse control
      )
    },
    savingsRate: Math.round(savingsRate * 10) / 10,
    lifetimeSavingsRate: Math.round(lifetimeSavingsRateValue * 10) / 10,
    monthlySavingsRate: Math.round((currentMonthData.income > 0 ? ((currentMonthData.income - currentMonthData.expense) / currentMonthData.income) * 100 : 0) * 10) / 10
  };
}

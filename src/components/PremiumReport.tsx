import React from 'react';
import { calculateFinancialMetrics } from '../utils/metrics';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { FileText, Download, Lock, Crown, Shield, Zap, Target, Eye, Brain, Check, X, TrendingUp, BarChart3, Activity, Gauge, TrendingDown } from 'lucide-react';
import { Transaction, Goal, UserStats } from '../types';
import { format } from 'date-fns';
import { formatCurrency } from '../utils/format';

interface PremiumReportProps {
  transactions: Transaction[];
  goals: Goal[];
  userStats: UserStats | null;
  isPremium: boolean;
  onGoPremium: () => void;
}

export default function PremiumReport({ transactions, goals, userStats, isPremium, onGoPremium }: PremiumReportProps) {
  const metrics = calculateFinancialMetrics(transactions, goals, userStats);

  const generatePDF = () => {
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
        ['Financial Health Index', `${metrics.financialHealthIndex.score}/100`],
        ['Total Income', formatCurrency(totalIncome, userStats)],
        ['Total Expenses', formatCurrency(totalExpenses, userStats)],
        ['Net Balance', formatCurrency(balance, userStats)],
        ['Active Goals', goals.length.toString()],
      ],
      theme: 'striped',
      headStyles: { fillColor: [18, 26, 46] }
    });

    // Advanced Metrics Section
    const finalY = (doc as any).lastAutoTable.finalY || 80;
    doc.setFontSize(16);
    doc.text('2. Behavioral Analysis', 20, finalY + 15);
    
    autoTable(doc, {
      startY: finalY + 20,
      head: [['Metric', 'Score/Rating', 'Analysis']],
      body: [
        ['Risk Profile', metrics.riskProfile.rating, metrics.riskProfile.description],
        ['Impulse Score', `${metrics.impulseScore.score}/100`, metrics.impulseScore.description],
        ['Financial Blind Spots', metrics.blindSpots.count.toString(), metrics.blindSpots.description],
        ['Cash Flow Stability', metrics.cashFlowStability.rating, metrics.cashFlowStability.description],
        ['Expense Concentration', metrics.expenseConcentration.rating, metrics.expenseConcentration.description],
        ['Spending Volatility', metrics.spendingVolatility.rating, metrics.spendingVolatility.description],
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
        formatCurrency(t.amount, userStats),
        t.note || '-'
      ]),
      theme: 'striped',
      headStyles: { fillColor: [18, 26, 46] }
    });

    doc.save('FundVora_Financial_Report.pdf');
  };

  return (
    <div className="relative overflow-hidden glass rounded-3xl p-8">
      {!isPremium && (
        <div className="absolute inset-0 z-10 glass-premium rounded-3xl flex flex-col items-center justify-center text-center p-8">
          <div className="w-16 h-16 bg-premium-purple/20 rounded-full flex items-center justify-center text-premium-purple mb-6">
            <Crown size={32} />
          </div>
          <h3 className="text-2xl font-display font-bold mb-3 text-main-text">Financial Health Report</h3>
          <p className="text-muted-text text-base mb-8 max-w-md">
            Get a deep-dive analysis of your spending habits, risk profile, and behavioral patterns with our AI-powered report.
          </p>
          <button 
            onClick={onGoPremium}
            className="bg-premium-purple text-white font-bold px-10 py-4 rounded-2xl hover:opacity-90 transition-all premium-glow flex items-center space-x-3"
          >
            <Zap size={20} />
            <span>Unlock Premium Report</span>
          </button>
        </div>
      )}
      
      <div className={!isPremium ? 'blur-xl pointer-events-none opacity-50' : ''}>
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
            icon={Gauge} 
            title="Overall Health Index" 
            value={`${metrics.financialHealthIndex.score}/100`} 
            description="Your master score based on discipline, stability, awareness, and behavior."
            color="gold"
          />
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
    <div className="bg-white/5 rounded-2xl p-6 border border-white/5 hover:border-white/10 transition-all">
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


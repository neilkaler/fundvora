import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Crown, 
  CheckCircle2, 
  Zap, 
  LineChart, 
  Brain, 
  FileText, 
  Palette,
  ArrowRight,
  Sparkles,
  Loader2,
  Check,
  X
} from 'lucide-react';
import { api } from '../services/api';
import { clsx } from 'clsx';

interface PremiumPageProps {
  isPremium: boolean;
  onUpgrade: () => void;
}

export default function PremiumPage({ isPremium, onUpgrade }: PremiumPageProps) {
  const [loading, setLoading] = useState(false);

  const handleUpgrade = async () => {
    setLoading(true);
    try {
      await api.userStats.upgradeToPremium();
      onUpgrade();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-12 max-w-5xl mx-auto">
      <div className="text-center space-y-4">
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="inline-block p-4 bg-premium-purple/20 rounded-full text-premium-purple mb-4"
        >
          <Crown size={48} />
        </motion.div>
        <h2 className="text-5xl font-display font-extrabold text-main-text">
          Unlock <span className="text-premium-purple">Premium</span>
        </h2>
        <p className="text-muted-text text-xl max-w-2xl mx-auto">
          Take your financial game to the next level with professional tools and AI-driven insights.
        </p>
      </div>

      <div className="glass rounded-[40px] overflow-hidden">
        <div className="p-8 md:p-12">
          <h3 className="text-3xl font-display font-bold text-center text-main-text">Plan Comparison</h3>
          <p className="text-muted-text text-center mt-2">See why thousands are upgrading to Wealth Architect status.</p>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr>
                <th className="p-4 md:p-6 text-muted-text font-medium uppercase tracking-widest text-xs"></th>
                <th className="p-4 md:p-6 text-center text-muted-text font-medium uppercase tracking-widest text-xs">Free</th>
                <th className="p-4 md:p-6 text-center text-premium-purple font-bold uppercase tracking-widest text-xs bg-premium-purple/5">Premium</th>
              </tr>
            </thead>
            <tbody>
              <ComparisonSection title="Dashboard & Core" />
              <ComparisonRow title="Basic Financial Overview" free={true} premium={true} />
              <ComparisonRow title="Financial Trend Charts" free={true} premium={true} />
              <ComparisonRow title="Financial Health Index" free={true} premium={true} />
              <ComparisonRow title="Money Calendar" free={false} premium={true} />
              <ComparisonRow title="Financial Health Report" free={false} premium={true} />
              
              <ComparisonSection title="Insights & AI" />
              <ComparisonRow title="Spending Breakdown" free={true} premium={true} />
              <ComparisonRow title="AI Spender Personality" free={true} premium={true} />
              <ComparisonRow title="Predictive Spending Trends" free={false} premium={true} />
              <ComparisonRow title="AI Financial Coach" free={false} premium={true} />
              
              <ComparisonSection title="Tools & Calculators" />
              <ComparisonRow title="Affordability & Habit Analyzers" free={true} premium={true} />
              <ComparisonRow title="Budget Builder & Savings Optimizer" free={true} premium={true} />
              <ComparisonRow title="Risk Meter Analysis" free={false} premium={true} />
              
              <ComparisonSection title="Social" />
              <ComparisonRow title="Friend Requests" free={true} premium={true} />
              <ComparisonRow title="Daily Financial Duels" free="5 / day" premium="20 / day" />
              <ComparisonRow title="Exclusive Wealth Architect Badge" free={false} premium={true} />
              
              <ComparisonSection title="Customization" />
              <ComparisonRow title="Original, Dark, & Light Themes" free={false} premium={true} />
              <ComparisonRow title="Priority Support" free={false} premium={true} />
            </tbody>
          </table>
        </div>
      </div>

      <div className="glass-premium rounded-[40px] p-12 text-center relative overflow-hidden">
        <div className="relative z-10">
          <h3 className="text-3xl font-display font-bold mb-6 text-main-text">Ready to become a Wealth Architect?</h3>
          <div className="flex flex-col md:flex-row items-center justify-center gap-8 mb-10">
            <div className="text-left">
              <p className="text-muted-text/40 text-sm uppercase font-bold tracking-widest">Monthly Plan</p>
              <p className="text-4xl font-display font-bold text-main-text">$4.99<span className="text-lg text-muted-text/40">/mo</span></p>
            </div>
            <div className="w-px h-12 bg-main-text/10 hidden md:block" />
            <div className="text-left">
              <p className="text-muted-text/40 text-sm uppercase font-bold tracking-widest">Annual Plan (Save 20%)</p>
              <p className="text-4xl font-display font-bold text-main-text">$39.99<span className="text-lg text-muted-text/40">/yr</span></p>
            </div>
          </div>
          
          {isPremium ? (
            <div className="bg-premium-purple/20 text-premium-purple font-bold py-6 px-12 rounded-3xl inline-flex items-center space-x-3">
              <CheckCircle2 size={24} />
              <span className="text-xl">Premium Active</span>
            </div>
          ) : (
            <button 
              onClick={handleUpgrade}
              disabled={loading}
              className="bg-premium-purple text-white font-bold py-6 px-12 rounded-3xl text-xl hover:opacity-90 transition-all premium-glow flex items-center space-x-3 mx-auto disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="animate-spin" size={24} />
              ) : (
                <>
                  <span>Upgrade Now</span>
                  <ArrowRight size={24} />
                </>
              )}
            </button>
          )}
          <p className="mt-6 text-muted-text/20 text-sm italic">Cancel anytime. No hidden fees.</p>
          <p className="mt-2 text-[10px] text-muted-text/30 uppercase tracking-widest">Billing day is the day of the month you started your subscription</p>
        </div>
        
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/2 w-64 h-64 bg-premium-purple/20 blur-[100px] rounded-full" />
        <div className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/2 w-64 h-64 bg-premium-purple/20 blur-[100px] rounded-full" />
      </div>
    </div>
  );
}

function PremiumFeatureCard({ icon: Icon, title, description }: any) {
  return (
    <div className="glass rounded-3xl p-8 hover:border-premium-purple/30 transition-all group">
      <div className="w-14 h-14 rounded-2xl bg-premium-purple/10 flex items-center justify-center text-premium-purple mb-6 group-hover:scale-110 transition-transform">
        <Icon size={28} />
      </div>
      <h4 className="text-xl font-display font-bold mb-3 text-main-text">{title}</h4>
      <p className="text-muted-text text-sm leading-relaxed">{description}</p>
    </div>
  );
}

function ComparisonSection({ title }: { title: string }) {
  return (
    <tr>
      <td colSpan={3} className="px-6 md:px-8 pt-4 pb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-gold/60">
        {title}
      </td>
    </tr>
  );
}

function ComparisonRow({ title, free, premium }: { title: string; free: boolean | string; premium: boolean | string }) {
  const renderValue = (val: boolean | string, isPremiumCol: boolean) => {
    if (typeof val === 'string') {
      return <span className={clsx("text-sm font-bold", isPremiumCol ? "text-premium-purple" : "text-main-text/60")}>{val}</span>;
    }
    if (val) {
      return <Check className={clsx("mx-auto", isPremiumCol ? "text-premium-purple" : "text-emerald-400")} size={isPremiumCol ? 24 : 20} strokeWidth={isPremiumCol ? 3 : 2} />;
    }
    return <X className="mx-auto text-main-text/10" size={20} />;
  };

  return (
    <tr className="hover:bg-main-text/5 transition-colors group">
      <td className="p-4 md:p-6 font-medium text-main-text/80 group-hover:text-main-text">{title}</td>
      <td className="p-4 md:p-6 text-center">
        {renderValue(free, false)}
      </td>
      <td className="p-4 md:p-6 text-center bg-premium-purple/5">
        {renderValue(premium, true)}
      </td>
    </tr>
  );
}

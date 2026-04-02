import React from 'react';
import { motion } from 'motion/react';
import { Globe } from '../components/ui/interactive-globe';
import { Hero } from '../components/ui/animated-hero';
import { 
  TrendingUp, 
  Shield, 
  Trophy, 
  Users, 
  ArrowRight,
  Crown,
  CheckCircle2,
  Zap,
  Check,
  X,
  Sparkles,
  Globe as GlobeIcon,
  Mail,
  Linkedin,
  Twitter,
  Github
} from 'lucide-react';
import { useInView } from 'motion/react';
import { useRef } from 'react';
import { clsx } from 'clsx';

interface LandingPageProps {
  onGetStarted: () => void;
  onNavigate: (page: string) => void;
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

export default function LandingPage({ onGetStarted, onNavigate }: LandingPageProps) {
  const featuresRef = useRef<HTMLDivElement>(null);
  const pricingRef = useRef<HTMLDivElement>(null);
  const aboutRef = useRef<HTMLDivElement>(null);

  const scrollTo = (ref: React.RefObject<HTMLDivElement | null>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-main-bg relative overflow-hidden">
      {/* Background Layers */}
      <div className="absolute inset-0 z-0 overflow-hidden" style={{ perspective: '1500px' }}>
        {/* Vortex Stars (Background) */}
        <div className="relative z-0 w-full h-full">
          <div className="vortex-layer pointer-events-none" />
          <div className="vortex-layer pointer-events-none" />
          <div className="vortex-layer pointer-events-none" />
          <div className="vortex-layer pointer-events-none" />
        </div>
        
        {/* Interactive Globe (Above Stars) */}
        <div className="absolute top-[680px] left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-70 z-10">
          <Globe size={1000} autoRotateSpeed={0.0005} />
        </div>

        <div className="absolute inset-0 bg-gradient-to-b from-main-bg/50 via-transparent to-main-bg pointer-events-none z-20" />
      </div>

      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 px-6 py-6 flex items-center justify-center pointer-events-none">
        <div className="glass rounded-full px-6 py-2 flex items-center space-x-8 pointer-events-auto border border-white/10 shadow-2xl backdrop-blur-2xl">
          <div className="flex items-center space-x-3 cursor-pointer group" onClick={() => onNavigate('home')}>
            <div className="w-8 h-8 flex items-center justify-center overflow-hidden transition-transform group-hover:scale-110">
              <img 
                src="/fundvora.png" 
                alt="Logo" 
                className="w-full h-full object-contain border border-gold/40 rounded-full p-1"
                onError={(e) => {
                  console.warn('LandingPage: Logo failed to load, using fallback');
                  (e.target as HTMLImageElement).src = 'https://picsum.photos/seed/fundvora/100/100';
                }}
                referrerPolicy="no-referrer"
              />
            </div>
            <span className="text-lg font-display font-extrabold tracking-tighter text-main-text">
              FUNDVORA
            </span>
          </div>

          <div className="hidden md:flex items-center space-x-1">
            <button onClick={() => scrollTo(featuresRef)} className="glass-nav-item text-xs font-bold text-main-text/80 hover:text-main-text">
              Features
            </button>
            <button onClick={() => scrollTo(aboutRef)} className="glass-nav-item text-xs font-bold text-main-text/80 hover:text-main-text">
              About
            </button>
            <button onClick={() => onNavigate('premium')} className="glass-nav-item text-xs font-bold text-premium-purple hover:text-premium-purple/80">
              Premium
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="relative z-10 max-w-7xl mx-auto px-6 pt-2 pb-32 text-center pointer-events-none">
        <Hero onGetStarted={onGetStarted} />
        
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.5 }}
          className="pointer-events-auto"
        >
          <div className="mt-12 flex flex-col items-center space-y-4">
            <div className="flex -space-x-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="w-12 h-12 rounded-full border-2 border-main-bg bg-main-bg flex items-center justify-center overflow-hidden">
                  <img 
                    src={`https://picsum.photos/seed/user${i}/100/100`} 
                    alt="User" 
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
              ))}
            </div>
            <p className="text-muted-text text-base">
              <span className="text-main-text font-bold">1,200+</span> teens already building wealth
            </p>
          </div>
        </motion.div>
      </main>

      {/* Features Grid */}
      <section ref={featuresRef} className="relative z-10 max-w-7xl mx-auto px-6 py-32 pointer-events-none">
        <motion.div 
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="text-center mb-20"
        >
          <h2 className="text-4xl md:text-6xl font-display font-bold text-main-text mb-6">Everything You Need to Level Up</h2>
          <p className="text-muted-text text-lg max-w-2xl mx-auto">Powerful tools designed specifically for the way you live and spend today.</p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {[
            { icon: <TrendingUp className="text-teal-accent" />, title: "Smart Tracking", desc: "Log every dollar with ease and see where your money goes." },
            { icon: <Trophy className="text-gold" />, title: "Epic Goals", desc: "Save for that new setup, concert, or your first car." },
            { icon: <Users className="text-blue-400" />, title: "Social Duels", desc: "Challenge friends to financial quizzes and climb the leaderboard." },
            { icon: <Shield className="text-emerald-400" />, title: "Secure & Private", desc: "Your data is yours. We keep your financial life locked down." }
          ].map((feature, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.8, delay: i * 0.1 }}
              whileHover={{ y: -10 }}
              className="glass p-10 rounded-[2.5rem] border border-main-text/5 hover:border-main-text/20 transition-all group pointer-events-auto"
            >
              <div className="w-14 h-14 bg-main-text/5 rounded-2xl flex items-center justify-center mb-8 group-hover:scale-110 transition-transform">
                {feature.icon}
              </div>
              <h3 className="text-2xl font-bold text-main-text mb-4 block">{feature.title}</h3>
              <p className="text-muted-text text-base leading-relaxed block">{feature.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Pricing Section (Premium Content) */}
      <section ref={pricingRef} className="relative z-10 max-w-7xl mx-auto px-6 py-32">
        <div className="text-center space-y-4 mb-20">
          <motion.div 
            initial={{ scale: 0.8, opacity: 0 }}
            whileInView={{ scale: 1, opacity: 1 }}
            viewport={{ once: true }}
            className="inline-block p-4 bg-premium-purple/20 rounded-full text-premium-purple mb-4"
          >
            <Crown size={48} />
          </motion.div>
          <h2 className="text-5xl md:text-7xl font-display font-extrabold text-main-text">
            Unlock <span className="text-premium-purple">Premium</span>
          </h2>
          <p className="text-muted-text text-xl max-w-2xl mx-auto">
            Take your financial game to the next level with professional tools and AI-driven insights.
          </p>
        </div>

        <div className="glass rounded-[40px] overflow-hidden mb-12">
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
                <ComparisonRow title="Financial Health Report" free={true} premium={true} />
                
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
            
            <button 
              onClick={onGetStarted}
              className="bg-premium-purple text-white font-bold py-6 px-12 rounded-3xl text-xl hover:opacity-90 transition-all premium-glow flex items-center space-x-3 mx-auto"
            >
              <span>Upgrade Now</span>
              <ArrowRight size={24} />
            </button>
            <p className="mt-6 text-muted-text/20 text-sm italic">Cancel anytime. No hidden fees.</p>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section ref={aboutRef} className="relative z-10 max-w-7xl mx-auto px-6 py-32">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <div className="inline-flex items-center space-x-2 text-gold px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest mb-6 border border-gold/20 backdrop-blur-sm">
              <Sparkles size={14} />
              <span>Meet the Founder</span>
            </div>
            <h2 className="text-5xl md:text-7xl font-display font-extrabold text-main-text mb-8 leading-tight">
              Building the Future of <span className="text-gold">Teen Wealth.</span>
            </h2>
            <div className="space-y-6 text-muted-text text-lg leading-relaxed">
              <p>
                Hi, I'm the founder of Fundvora. I started this journey with a simple realization: the financial tools available to my generation were outdated, boring, and disconnected from our reality.
              </p>
              <p>
                We live in a world of instant gratification, but wealth building is a marathon. Fundvora was born from the desire to bridge that gap—making financial literacy as engaging as a game and as social as a group chat.
              </p>
              <p>
                Based in the heart of Doha, we're building a global community of teens who are taking control of their futures. We're not just an app; we're a movement to empower the next generation of wealth architects.
              </p>
            </div>
            
            <div className="mt-10 flex items-center space-x-6">
              <a href="#" className="w-12 h-12 rounded-2xl bg-main-text/5 flex items-center justify-center text-muted-text hover:text-gold hover:bg-gold/10 transition-all">
                <Twitter size={20} />
              </a>
              <a href="#" className="w-12 h-12 rounded-2xl bg-main-text/5 flex items-center justify-center text-muted-text hover:text-gold hover:bg-gold/10 transition-all">
                <Linkedin size={20} />
              </a>
              <a href="#" className="w-12 h-12 rounded-2xl bg-main-text/5 flex items-center justify-center text-muted-text hover:text-gold hover:bg-gold/10 transition-all">
                <Github size={20} />
              </a>
              <a href="#" className="w-12 h-12 rounded-2xl bg-main-text/5 flex items-center justify-center text-muted-text hover:text-gold hover:bg-gold/10 transition-all">
                <Mail size={20} />
              </a>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="relative"
          >
            <div className="aspect-square rounded-[3rem] overflow-hidden border border-white/10 shadow-2xl relative z-10">
              <img 
                src="https://picsum.photos/seed/founder/800/800" 
                alt="Founder" 
                className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-700"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
              <div className="absolute bottom-8 left-8">
                <p className="text-2xl font-display font-bold text-white">Founder & CEO</p>
                <p className="text-gold font-medium">Fundvora</p>
              </div>
            </div>
            
            {/* Decorative Blobs */}
            <div className="absolute -top-10 -right-10 w-64 h-64 bg-gold/20 blur-[100px] rounded-full animate-pulse" />
            <div className="absolute -bottom-10 -left-10 w-64 h-64 bg-teal-accent/20 blur-[100px] rounded-full animate-pulse delay-1000" />
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 py-16 pointer-events-none">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-10">
          <div className="flex items-center space-x-3 opacity-50 pointer-events-auto cursor-pointer" onClick={() => onNavigate('home')}>
            <img 
              src="/fundvora.png" 
              alt="Fundvora Logo" 
              className="w-8 h-8 object-contain"
              referrerPolicy="no-referrer"
              crossOrigin="anonymous"
            />
            <span className="font-display font-bold text-xl tracking-tight text-main-text">FUNDVORA</span>
          </div>
          <p className="text-muted-text/60 text-base">© 2026 Fundvora. Built for the future.</p>
          <div className="flex space-x-8 text-muted-text text-base pointer-events-auto">
            <button onClick={() => onNavigate('privacy')} className="hover:text-gold transition-colors">Privacy</button>
            <button onClick={() => onNavigate('terms')} className="hover:text-gold transition-colors">Terms</button>
          </div>
        </div>
      </footer>
    </div>
  );
}

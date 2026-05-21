import React, { useState, useRef, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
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
  Link2,
  Camera,
  LineChart,
  Target,
  Swords,
  Fingerprint,
  ShoppingBag,
  BrainCircuit,
  ChevronDown,
  ChevronUp,
  Building2
} from 'lucide-react';
import { useInView, useScroll, useTransform, useMotionValueEvent } from 'motion/react';
const fundvoraLogo = 'https://humdpngflnkhmcnbhtvg.supabase.co/storage/v1/object/public/public-assets/fundvora.png';
const dashboardPreview = 'https://humdpngflnkhmcnbhtvg.supabase.co/storage/v1/object/public/public-assets/dashboard_preview.png';
import { clsx } from 'clsx';
import ContactModal from '../components/ContactModal';

interface LandingPageProps {
  onGetStarted: () => void;
  onNavigate: (page: string) => void;
}

export default function LandingPage({ onGetStarted, onNavigate }: LandingPageProps) {
  const { scrollY } = useScroll();
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [showContactModal, setShowContactModal] = useState(false);
  
  // Header transformations
  const headerWidth = useTransform(scrollY, [0, 150], ["100%", "70%"]);
  const headerRadius = useTransform(scrollY, [0, 150], ["0px", "100px"]);
  const headerTop = useTransform(scrollY, [0, 150], ["0px", "20px"]);
  const headerPaddingX = useTransform(scrollY, [0, 150], ["64px", "24px"]);
  const headerPaddingY = useTransform(scrollY, [0, 150], ["28px", "12px"]);
  const headerBg = useTransform(scrollY, [0, 150], ["rgba(10, 10, 15, 0)", "rgba(15, 15, 20, 0.4)"]);
  const headerBorderColor = useTransform(scrollY, [0, 150], ["rgba(255, 255, 255, 0)", "rgba(255, 255, 255, 0.1)"]);
  const headerBorderWidth = useTransform(scrollY, [0, 150], [0, 1]);
  const headerShadow = useTransform(scrollY, [0, 150], ["0px 0px 0px rgba(0,0,0,0)", "0px 10px 30px rgba(0,0,0,0.3)"]);
  const headerBlur = useTransform(scrollY, [0, 150], [0, 16]);

  const featuresRef = useRef<HTMLDivElement>(null);
  const pricingRef = useRef<HTMLDivElement>(null);
  const aboutRef = useRef<HTMLDivElement>(null);
  const faqRef = useRef<HTMLDivElement>(null);
  const mockupRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress: mockupScroll } = useScroll({
    target: mockupRef,
    offset: ["start end", "center center"]
  });

  const mockupRotateX = useTransform(mockupScroll, [0, 1], [45, 0]);
  const mockupScale = useTransform(mockupScroll, [0, 1], [0.85, 1]);
  const mockupOpacity = useTransform(mockupScroll, [0, 0.5], [0, 1]);
  const mockupRadius = useTransform(mockupScroll, [0, 1], ["12px", "24px"]);

  const { scrollYProgress: aboutScroll } = useScroll({
    target: aboutRef,
    offset: ["start start", "end end"]
  });

  const aboutParts = useMemo(() => [
    "Financial Freedom.",
    "Fundvora is more than just a tracking app, it's a comprehensive financial ecosystem built for the next generation. We believe that financial literacy shouldn't be a chore, but an empowering journey.",
    "Our platform combines advanced AI insights with engaging social features to help you master your money. Track every cent, optimize your savings, and get personalized advice tailored to your unique financial journey.",
    "Join a financial crew, compete with friends in real-time challenges, and earn exclusive rewards as you build the habits that will define your future. Success is better when you're winning together.",
    "We believe that managing money should be as exciting as spending it, transforming complex data into clear, actionable power that puts you in control of your destiny.",
    "We're committed to transparency, security, and innovation. Every tool we build is designed to give you the confidence to master your money and build a lasting legacy."
  ], []);

  // Create transforms for each part's visibility and typing (6 parts)
  // Evenly distributed non-overlapping ranges across the 0-1 scroll progress
  // Part 0: Hook (0.00 - 0.08)
  const part0Progress = useTransform(aboutScroll, [0, 0.04], [1, aboutParts[0].length]);
  const part0Opacity = useTransform(aboutScroll, [0, 0.04, 0.06, 0.08], [1, 1, 0, 0]);
  const part0Y = useTransform(aboutScroll, [0.06, 0.08], [0, -40]);

  // Part 1: ecosystem (0.10 - 0.26)
  const part1Progress = useTransform(aboutScroll, [0.12, 0.20], [0, aboutParts[1].length]);
  const part1Opacity = useTransform(aboutScroll, [0.10, 0.12, 0.23, 0.26], [0, 1, 1, 0]);
  const part1Y = useTransform(aboutScroll, [0.10, 0.12, 0.23, 0.26], [40, 0, 0, -40]);

  // Part 2: AI & Social (0.28 - 0.44)
  const part2Progress = useTransform(aboutScroll, [0.30, 0.38], [0, aboutParts[2].length]);
  const part2Opacity = useTransform(aboutScroll, [0.28, 0.30, 0.41, 0.44], [0, 1, 1, 0]);
  const part2Y = useTransform(aboutScroll, [0.28, 0.30, 0.41, 0.44], [40, 0, 0, -40]);

  // Part 3: Crew & Challenges (0.46 - 0.62)
  const part3Progress = useTransform(aboutScroll, [0.48, 0.56], [0, aboutParts[3].length]);
  const part3Opacity = useTransform(aboutScroll, [0.46, 0.48, 0.59, 0.62], [0, 1, 1, 0]);
  const part3Y = useTransform(aboutScroll, [0.46, 0.48, 0.59, 0.62], [40, 0, 0, -40]);

  // Part 4: Managing Money (0.64 - 0.80)
  const part4Progress = useTransform(aboutScroll, [0.66, 0.74], [0, aboutParts[4].length]);
  const part4Opacity = useTransform(aboutScroll, [0.64, 0.66, 0.77, 0.80], [0, 1, 1, 0]);
  const part4Y = useTransform(aboutScroll, [0.64, 0.66, 0.77, 0.80], [40, 0, 0, -40]);

  // Part 5: Legacy (0.82 - 1.00)
  const part5Progress = useTransform(aboutScroll, [0.84, 0.92], [0, aboutParts[5].length]);
  const part5Opacity = useTransform(aboutScroll, [0.82, 0.84, 0.98, 1.00], [0, 1, 1, 1]);
  const part5Y = useTransform(aboutScroll, [0.82, 0.84], [40, 0]);

  const [text0, setText0] = useState("");
  const [text1, setText1] = useState("");
  const [text2, setText2] = useState("");
  const [text3, setText3] = useState("");
  const [text4, setText4] = useState("");
  const [text5, setText5] = useState("");

  useMotionValueEvent(part0Progress, "change", (latest) => setText0(aboutParts[0].slice(0, Math.max(0, Math.floor(latest)))));
  useMotionValueEvent(part1Progress, "change", (latest) => setText1(aboutParts[1].slice(0, Math.max(0, Math.floor(latest)))));
  useMotionValueEvent(part2Progress, "change", (latest) => setText2(aboutParts[2].slice(0, Math.max(0, Math.floor(latest)))));
  useMotionValueEvent(part3Progress, "change", (latest) => setText3(aboutParts[3].slice(0, Math.max(0, Math.floor(latest)))));
  useMotionValueEvent(part4Progress, "change", (latest) => setText4(aboutParts[4].slice(0, Math.max(0, Math.floor(latest)))));
  useMotionValueEvent(part5Progress, "change", (latest) => setText5(aboutParts[5].slice(0, Math.max(0, Math.floor(latest)))));

  const progressBarScale = useTransform(aboutScroll, [0, 0.98], [0, 1]);

  const scrollTo = (ref: React.RefObject<HTMLDivElement | null>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-main-bg relative">
      {/* Background Layers */}
      <div className="fixed inset-0 z-0 overflow-hidden" style={{ perspective: '1500px' }}>
        {/* Vortex Stars (Background) */}
        <div className="relative z-0 w-full h-full">
          <div className="vortex-layer pointer-events-none" />
          <div className="vortex-layer pointer-events-none" />
          <div className="vortex-layer pointer-events-none" />
          <div className="vortex-layer pointer-events-none" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-main-bg/50 via-transparent to-main-bg pointer-events-none z-20" />
      </div>

      {/* Scrolling Globe Layer */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        {/* Interactive Globe (Above Stars, Scrolls with Page) */}
        <div className="absolute top-[680px] left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-70">
          <Globe size={1000} autoRotateSpeed={0.0005} />
        </div>
      </div>

      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-center pointer-events-none w-full">
        <motion.div 
          style={{
            width: headerWidth,
            borderRadius: headerRadius,
            marginTop: headerTop,
            paddingLeft: headerPaddingX,
            paddingRight: headerPaddingX,
            paddingTop: headerPaddingY,
            paddingBottom: headerPaddingY,
            backgroundColor: headerBg,
            borderColor: headerBorderColor,
            borderWidth: headerBorderWidth,
            boxShadow: headerShadow,
            backdropFilter: useTransform(headerBlur, (v) => `blur(${v}px)`),
          }}
          className="flex items-center justify-between pointer-events-auto border-solid relative overflow-hidden"
        >
          {/* Left: Logo */}
          <div className="flex-1 flex justify-start items-center z-10">
            <div className="flex items-center space-x-4 cursor-pointer group" onClick={() => onNavigate('dashboard')}>
              <div className="w-10 h-10 flex items-center justify-center overflow-hidden transition-transform group-hover:scale-110">
                <img 
                  src={fundvoraLogo} 
                  alt="Logo" 
                  className="w-full h-full object-contain border border-gold/40 rounded-full p-1"
                  referrerPolicy="no-referrer"
                />
              </div>
              <span className="text-xl font-display font-extrabold tracking-tighter text-main-text whitespace-nowrap">
                FUNDVORA
              </span>
            </div>
          </div>

          {/* Center: Links */}
          <div className="hidden md:flex items-center justify-center space-x-8 flex-none z-10">
            <button onClick={() => scrollTo(featuresRef)} className="text-sm font-bold text-main-text/70 hover:text-main-text transition-colors whitespace-nowrap">
              Features
            </button>
            <button onClick={() => scrollTo(pricingRef)} className="text-sm font-bold text-main-text/70 hover:text-main-text transition-colors whitespace-nowrap">
              Pricing
            </button>
            <button onClick={() => scrollTo(faqRef)} className="text-sm font-bold text-main-text/70 hover:text-main-text transition-colors whitespace-nowrap">
              FAQ
            </button>
            <button onClick={() => scrollTo(aboutRef)} className="text-sm font-bold text-main-text/70 hover:text-main-text transition-colors whitespace-nowrap">
              About
            </button>
          </div>

          {/* Right: Button */}
          <div className="flex-1 flex justify-end items-center z-10">
            <button 
              onClick={onGetStarted}
              className="bg-gold text-main-bg font-bold py-2 px-6 rounded-full text-sm hover:opacity-90 transition-all shadow-lg whitespace-nowrap"
            >
              Get Started
            </button>
          </div>
        </motion.div>
      </nav>

      {/* Hero Section */}
      <main className="relative z-10 max-w-7xl mx-auto px-6 pt-32 pb-32 text-center pointer-events-none">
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

      {/* Dashboard Mockup Section */}
      <section ref={mockupRef} className="relative z-10 max-w-7xl mx-auto px-6 py-20 pointer-events-none">
        <div style={{ perspective: "2000px" }}>
          <motion.div
            style={{
              rotateX: mockupRotateX,
              scale: mockupScale,
              opacity: mockupOpacity,
              borderRadius: mockupRadius,
              transformStyle: "preserve-3d",
              willChange: "transform, opacity, border-radius",
            }}
            className="w-full bg-main-text/5 border border-main-text/10 shadow-2xl overflow-hidden relative group pointer-events-auto transform-gpu"
          >
            {/* Mockup Image */}
            <img 
              src={dashboardPreview} 
              alt="Dashboard Mockup" 
              className="w-full h-auto opacity-95 transition-opacity duration-700 block"
              referrerPolicy="no-referrer"
            />

            {/* Subtle Overlay Gradient (Optional, but helps with depth) */}
            <div className="absolute inset-0 bg-gradient-to-t from-main-bg/20 via-transparent to-transparent pointer-events-none" />
          </motion.div>
        </div>
      </section>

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
            { icon: <LineChart className="text-teal-accent" />, title: "Smart Tracking", desc: "Log every dollar with ease and see where your money goes." },
            { icon: <Target className="text-gold" />, title: "Epic Goals", desc: "Save for that new setup, concert, or your first car." },
            { icon: <Swords className="text-blue-400" />, title: "Social Duels", desc: "Challenge friends to financial quizzes and climb the leaderboard." },
            { icon: <Fingerprint className="text-emerald-400" />, title: "Secure & Private", desc: "Your data is yours. We keep your financial life locked down." },
            { icon: <ShoppingBag className="text-purple-400" />, title: "XP Shop", desc: "Unlock exclusive avatars, titles, and items with your savings XP." },
            { icon: <BrainCircuit className="text-pink-400" />, title: "AI Insights", desc: "Get personalized spending advice and predictive trend analysis." },
            { icon: <Users className="text-indigo-400" />, title: "Financial Crews", desc: "Join or create a crew to dominate the financial leaderboards together." }
          ].map((feature, i) => (
            <motion.div
              key={i}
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
        <div className="text-center space-y-4 mb-16">
          <motion.div 
            initial={{ scale: 0.8, opacity: 0 }}
            whileInView={{ scale: 1, opacity: 1 }}
            viewport={{ once: true }}
            className="inline-block p-4 bg-premium-purple/20 rounded-full text-premium-purple mb-4"
          >
            <Crown size={48} />
          </motion.div>
          <h2 className="text-5xl md:text-7xl font-display font-extrabold text-main-text">
            Choose Your <span className="text-premium-purple">Path</span>
          </h2>
          <p className="text-muted-text text-xl max-w-2xl mx-auto">
            Whether you're just starting or building an empire, we have the tools you need.
          </p>
        </div>

        {/* Billing Toggle */}
        <div className="flex justify-center mb-12">
          <div className="bg-main-text/5 p-1 rounded-2xl flex items-center border border-main-text/10 relative">
            <button 
              onClick={() => setBillingCycle('monthly')}
              className={clsx(
                "relative z-10 px-8 py-3 rounded-xl font-bold text-sm transition-colors duration-300",
                billingCycle === 'monthly' ? "text-black" : "text-muted-text hover:text-main-text"
              )}
            >
              Monthly
              {billingCycle === 'monthly' && (
                <motion.div 
                  layoutId="active-billing"
                  className="absolute inset-0 bg-white rounded-xl -z-10 shadow-lg"
                  transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                />
              )}
            </button>
            <button 
              onClick={() => setBillingCycle('yearly')}
              className={clsx(
                "relative z-10 px-8 py-3 rounded-xl font-bold text-sm transition-colors duration-300 flex items-center space-x-2",
                billingCycle === 'yearly' ? "text-white" : "text-muted-text hover:text-main-text"
              )}
            >
              <span>Yearly</span>
              <span className={clsx(
                "text-[10px] px-2 py-0.5 rounded-full transition-colors",
                billingCycle === 'yearly' ? "bg-white/20 text-white" : "bg-premium-purple/20 text-premium-purple"
              )}>
                Save 20%
              </span>
              {billingCycle === 'yearly' && (
                <motion.div 
                  layoutId="active-billing"
                  className="absolute inset-0 bg-premium-purple rounded-xl -z-10 shadow-lg"
                  transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                />
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Free Plan */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="glass p-10 rounded-[40px] border border-main-text/5 flex flex-col"
          >
            <div className="mb-8">
              <h3 className="text-2xl font-bold text-main-text mb-2">Free</h3>
              <p className="text-muted-text text-sm">Perfect for getting started.</p>
            </div>
            <div className="mb-8">
              <span className="text-5xl font-display font-bold text-main-text">$0</span>
              <span className="text-muted-text ml-2">/forever</span>
            </div>
            <div className="space-y-4 mb-10 flex-1">
              {[
                "Basic Financial Overview",
                "Financial Trend Charts",
                "Financial Health Index",
                "Breakdown (Spending & Income)",
                "AI Spender Personality",
                "Affordability & Habit Analyzers",
                "Budget Builder & Savings Optimizer",
                "Friend Requests",
                "5 Daily Financial Duels"
              ].map((feature, i) => (
                <div key={i} className="flex items-start space-x-3">
                  <CheckCircle2 className="text-emerald-400 mt-0.5 shrink-0" size={18} />
                  <span className="text-muted-text text-sm">{feature}</span>
                </div>
              ))}
            </div>
            <button 
              onClick={onGetStarted}
              className="w-full py-4 rounded-2xl border border-main-text/10 text-main-text font-bold hover:bg-main-text/5 transition-all"
            >
              Get Started
            </button>
          </motion.div>

          {/* Premium Plan */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="glass-premium p-10 rounded-[40px] border-2 border-premium-purple relative flex flex-col scale-105 z-10"
          >
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-premium-purple text-white text-xs font-bold uppercase tracking-widest px-4 py-1.5 rounded-full shadow-xl">
              Most Popular
            </div>
            <div className="mb-8">
              <h3 className="text-2xl font-bold text-main-text mb-2">Premium</h3>
              <p className="text-muted-text text-sm">For serious wealth builders.</p>
            </div>
            <div className="mb-8 overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.div
                  key={billingCycle}
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -20, opacity: 0 }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                  className="flex items-baseline"
                >
                  <span className="text-5xl font-display font-bold text-main-text">
                    {billingCycle === 'monthly' ? '$4.99' : '$39.99'}
                  </span>
                  <span className="text-muted-text ml-2">/{billingCycle === 'monthly' ? 'mo' : 'yr'}</span>
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="space-y-4 mb-10 flex-1">
              <p className="text-premium-purple font-bold text-sm mb-2">Everything in Free, plus:</p>
              {[
                "Money Calendar",
                "Financial Health Report",
                "Predictive Spending Trends",
                "AI Financial Coach",
                "Risk Meter Analysis",
                "20 Daily Financial Duels",
                "Exclusive Wealth Architect Badge",
                "Original, Dark, & Light Themes",
                "Priority Support"
              ].map((feature, i) => (
                <div key={i} className="flex items-start space-x-3">
                  <CheckCircle2 className="text-premium-purple mt-0.5 shrink-0" size={18} />
                  <span className="text-main-text text-sm font-medium">{feature}</span>
                </div>
              ))}
            </div>
            <button 
              onClick={onGetStarted}
              className="w-full py-4 rounded-2xl bg-premium-purple text-white font-bold hover:opacity-90 transition-all premium-glow shadow-xl"
            >
              Upgrade Now
            </button>
          </motion.div>

          {/* Contact Us Plan */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="glass p-10 rounded-[40px] border border-main-text/5 flex flex-col"
          >
            <div className="mb-8">
              <h3 className="text-2xl font-bold text-main-text mb-2">Contact Us</h3>
              <p className="text-muted-text text-sm">For schools and organizations.</p>
            </div>
            <div className="mb-8">
              <span className="text-4xl font-display font-bold text-main-text">Custom</span>
            </div>
            <div className="space-y-4 mb-10 flex-1">
              {[
                "Custom Dashboards",
                "Bulk User Management",
                "Advanced Analytics",
                "Dedicated Support",
                "API Access",
                "White-label Options"
              ].map((feature, i) => (
                <div key={i} className="flex items-start space-x-3">
                  <Building2 className="text-gold mt-0.5 shrink-0" size={18} />
                  <span className="text-muted-text text-sm">{feature}</span>
                </div>
              ))}
            </div>
            <button 
              onClick={() => setShowContactModal(true)}
              className="w-full py-4 rounded-2xl border border-gold/20 text-gold font-bold hover:bg-gold/5 transition-all"
            >
              Contact Us
            </button>
          </motion.div>
        </div>
      </section>

      {/* FAQ Section */}
      <section ref={faqRef} className="relative z-10 max-w-4xl mx-auto px-6 py-32">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-display font-bold text-main-text mb-4">Frequently Asked Questions</h2>
          <p className="text-muted-text">Everything you need to know about Fundvora.</p>
        </div>

        <div className="space-y-4">
          {[
            { q: "Is Fundvora free to use?", a: "Yes! Our core features including basic tracking, goals, and social duels are completely free. We offer a Premium plan for those who want advanced AI insights and professional tools." },
            { q: "How secure is my data?", a: "Security is our top priority. We use industry-standard encryption and never sell your personal information. Your financial data is yours alone." },
            { q: "Can I use Fundvora with my friends?", a: "Absolutely! Fundvora is built to be social. You can challenge friends to duels, join crews, and climb the leaderboards together." },
            { q: "What is the XP Shop?", a: "As you save money and complete challenges, you earn XP. You can spend this XP in our shop to unlock exclusive avatars, titles, and profile frames." },
            { q: "Does Fundvora connect to my bank?", a: "To keep things simple and secure for teens, Fundvora currently uses manual tracking. This helps you build the habit of being mindful of every dollar you spend." },
            { q: "Can parents see my spending?", a: "Fundvora is designed for your personal growth. While we encourage talking to parents about money, your account and data are private to you." },
            { q: "How do I earn XP?", a: "You earn XP by logging expenses, reaching savings goals, winning duels, and maintaining a daily streak. The more consistent you are, the faster you level up!" }
          ].map((faq, i) => (
            <div
              key={i}
              className="bg-main-text/[0.03] rounded-3xl border border-zinc-800 overflow-hidden transition-colors hover:bg-main-text/[0.05]"
            >
              <button 
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                className="w-full p-6 flex items-center justify-between text-left transition-colors"
              >
                <h4 className="text-xl font-bold text-main-text">{faq.q}</h4>
                <motion.div
                  animate={{ rotate: openFaq === i ? 180 : 0 }}
                  transition={{ duration: 0.3, ease: "easeInOut" }}
                >
                  <ChevronDown className={clsx(openFaq === i ? "text-gold" : "text-muted-text")} />
                </motion.div>
              </button>
              <AnimatePresence initial={false}>
                {openFaq === i && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ 
                      height: { duration: 0.3, ease: [0.04, 0.62, 0.23, 0.98] },
                      opacity: { duration: 0.2 }
                    }}
                  >
                    <div className="px-6 pb-6 text-muted-text leading-relaxed border-t border-zinc-800 pt-4">
                      {faq.a}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </section>

      {/* About Section (Storytelling Sticky Scroll) */}
      <section ref={aboutRef} className="relative z-10 h-[500vh]">
        <div className="sticky top-0 h-screen flex items-center justify-center overflow-hidden">
          {/* Storytelling Background Glow */}
          <motion.div 
            style={{ 
              opacity: useTransform(aboutScroll, [0, 0.5, 0.9], [0, 0.2, 0]),
              scale: useTransform(aboutScroll, [0, 0.5, 0.9], [0.8, 1.3, 0.8]),
              filter: "blur(120px)"
            }}
            className="absolute inset-0 bg-gold/10 rounded-full pointer-events-none"
          />

          <div className="max-w-4xl mx-auto px-6 text-center relative z-10 w-full">
            <motion.div 
              style={{ opacity: useTransform(aboutScroll, [0, 0.05], [1, 0]) }}
              className="absolute top-10 left-1/2 -translate-x-1/2 flex flex-col items-center space-y-2"
            >
              <span className="text-gold/50 text-xs font-bold uppercase tracking-[0.2em]">Scroll to begin story</span>
              <motion.div 
                animate={{ y: [0, 10, 0] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="w-px h-12 bg-gradient-to-b from-gold/50 to-transparent"
              />
            </motion.div>

            <div className="inline-flex items-center space-x-2 text-gold px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest mb-12 border border-gold/20 backdrop-blur-sm">
              <span>About Us</span>
            </div>

            <div className="relative min-h-[500px] w-full flex items-center justify-center">
              {/* Part 0: The Hook */}
              <motion.div 
                style={{ opacity: part0Opacity, y: part0Y }}
                className="absolute inset-0 flex items-center justify-center pointer-events-none"
              >
                <h2 className="text-4xl md:text-7xl font-display font-extrabold text-main-text leading-tight w-full max-w-4xl">
                  The Future of <span className="text-gold">{text0}</span>
                </h2>
              </motion.div>

              {/* Story Paragraphs - Absolute stack to prevent layout shifts */}
              <motion.div 
                style={{ opacity: part1Opacity, y: part1Y }}
                className="absolute inset-0 flex items-center justify-center pointer-events-none"
              >
                <p className="text-2xl md:text-4xl text-main-text font-medium leading-relaxed max-w-3xl px-4 w-full">
                  <span>{text1}</span>
                </p>
              </motion.div>

              <motion.div 
                style={{ opacity: part2Opacity, y: part2Y }}
                className="absolute inset-0 flex items-center justify-center pointer-events-none"
              >
                <p className="text-2xl md:text-4xl text-main-text font-medium leading-relaxed max-w-3xl px-4 w-full">
                  <span>{text2}</span>
                </p>
              </motion.div>

              <motion.div 
                style={{ opacity: part3Opacity, y: part3Y }}
                className="absolute inset-0 flex items-center justify-center pointer-events-none"
              >
                <p className="text-2xl md:text-4xl text-main-text font-medium leading-relaxed max-w-3xl px-4 w-full">
                  <span>{text3}</span>
                </p>
              </motion.div>

              <motion.div 
                style={{ opacity: part4Opacity, y: part4Y }}
                className="absolute inset-0 flex items-center justify-center pointer-events-none"
              >
                <p className="text-2xl md:text-4xl text-main-text font-medium leading-relaxed max-w-3xl px-4 w-full">
                  <span>{text4}</span>
                </p>
              </motion.div>

              <motion.div 
                style={{ opacity: part5Opacity, y: part5Y }}
                className="absolute inset-0 flex items-center justify-center pointer-events-none"
              >
                <p className="text-2xl md:text-4xl text-main-text font-medium leading-relaxed max-w-3xl px-4 w-full">
                  <span>{text5}</span>
                </p>
              </motion.div>
            </div>
            
            {/* Scroll Progress Indicator */}
            <div className="absolute bottom-10 left-1/2 -translate-x-1/2 w-48 h-1 bg-main-text/10 rounded-full overflow-hidden">
              <motion.div 
                style={{ scaleX: progressBarScale }}
                className="h-full bg-gold origin-left"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 py-20 pointer-events-none">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-2 gap-y-8 items-center">
          {/* Row 1 Left: Logo & Name */}
          <div className="flex items-center space-x-3 opacity-50 pointer-events-auto cursor-pointer" onClick={() => onNavigate('dashboard')}>
            <img 
              src={fundvoraLogo} 
              alt="Fundvora Logo" 
              className="w-8 h-8 object-contain"
              onError={(e) => {
                // Silently fallback without cluttering console with warnings
                (e.target as HTMLImageElement).src = 'https://picsum.photos/seed/fundvora/100/100';
              }}
              referrerPolicy="no-referrer"
            />
            <span className="font-display font-bold text-xl tracking-tight text-main-text uppercase">FUNDVORA</span>
          </div>

          {/* Row 1 Right: Privacy & Terms */}
          <div className="flex md:justify-end space-x-8 text-muted-text text-sm font-bold pointer-events-auto">
            <button onClick={() => onNavigate('privacy')} className="hover:text-gold transition-colors uppercase tracking-widest">Privacy</button>
            <button onClick={() => onNavigate('terms')} className="hover:text-gold transition-colors uppercase tracking-widest">Terms</button>
          </div>

          {/* Row 2 Left: Social Links */}
          <div className="flex items-center space-x-4 pointer-events-auto">
            <a 
              href="https://www.linkedin.com/company/fundvora/" 
              target="_blank" 
              rel="noopener noreferrer"
              className="w-10 h-10 rounded-xl bg-main-text/5 flex items-center justify-center text-muted-text hover:text-gold hover:bg-gold/10 transition-all"
              title="LinkedIn"
            >
              <Link2 size={18} />
            </a>
            <a 
              href="https://instagram.com/tryfundvora" 
              target="_blank" 
              rel="noopener noreferrer"
              className="w-10 h-10 rounded-xl bg-main-text/5 flex items-center justify-center text-muted-text hover:text-gold hover:bg-gold/10 transition-all"
              title="Instagram"
            >
              <Camera size={18} />
            </a>
            <button 
              onClick={() => setShowContactModal(true)}
              className="w-10 h-10 rounded-xl bg-main-text/5 flex items-center justify-center text-muted-text hover:text-gold hover:bg-gold/10 transition-all"
              title="Email"
            >
              <Mail size={18} />
            </button>
          </div>

          {/* Row 2 Right: Copyright */}
          <div className="flex md:justify-end">
            <p className="text-muted-text/30 text-xs font-medium uppercase tracking-widest">© 2026 Fundvora. Built for the future.</p>
          </div>
        </div>
      </footer>
      <ContactModal 
        isOpen={showContactModal} 
        onClose={() => setShowContactModal(false)} 
      />
    </div>
  );
}

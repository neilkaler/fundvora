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
} from 'lucide-react';
import { useInView } from 'motion/react';

interface LandingPageProps {
  onGetStarted: () => void;
  onNavigate: (page: string) => void;
}

export default function LandingPage({ onGetStarted, onNavigate }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-main-bg relative overflow-hidden">
      {/* Vortex Background */}
      <div className="absolute inset-0 z-0 overflow-hidden" style={{ perspective: '1500px' }}>
        <div className="vortex-layer pointer-events-none" />
        <div className="vortex-layer pointer-events-none" />
        <div className="vortex-layer pointer-events-none" />
        <div className="vortex-layer pointer-events-none" />
        
        {/* Interactive Globe in Background */}
        <div className="absolute top-[40%] left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-40">
          <Globe size={1000} autoRotateSpeed={0.0005} />
        </div>

        <div className="absolute inset-0 bg-gradient-to-b from-main-bg/50 via-transparent to-main-bg pointer-events-none" />
      </div>

      {/* Navigation */}
      <nav className="relative z-10 px-6 pt-6 pb-2 flex items-center justify-between max-w-7xl mx-auto pointer-events-none">
        <div className="flex items-center space-x-3 pointer-events-auto cursor-pointer" onClick={() => onNavigate('home')}>
          <div className="w-10 h-10 flex items-center justify-center overflow-hidden">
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
          <span className="text-2xl font-display font-extrabold tracking-tighter text-main-text">
            FUNDVORA
          </span>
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
      <section className="relative z-10 max-w-7xl mx-auto px-6 py-32 pointer-events-none">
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

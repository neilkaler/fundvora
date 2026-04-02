import React from 'react';
import { motion, AnimatePresence, LayoutGroup } from 'motion/react';
import { 
  LayoutDashboard, 
  Wallet, 
  Target, 
  Wrench, 
  LineChart, 
  User, 
  LogOut,
  Menu,
  X,
  Crown,
  Bell,
  Trophy,
  Users,
  ShoppingBag
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Badge, UserStats, Transaction, Goal } from '../types';
import StarBackground from './StarBackground';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface LayoutProps {
  children: React.ReactNode;
  activePage: string;
  setActivePage: (page: string) => void;
  user: any;
  userStats: UserStats | null;
  onLogout: () => void;
  isPremium?: boolean;
}

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'wallet', label: 'Wallet', icon: Wallet },
  { id: 'goals', label: 'Goals', icon: Target },
  { id: 'tools', label: 'Tools', icon: Wrench },
  { id: 'insights', label: 'Insights', icon: LineChart },
  { id: 'social', label: 'Social', icon: Users },
  { id: 'gamification', label: 'Achievements', icon: Trophy },
  { id: 'shop', label: 'XP Shop', icon: ShoppingBag },
  { id: 'profile', label: 'Profile', icon: User },
];

export default function Layout({ children, activePage, setActivePage, user, userStats, onLogout, isPremium }: LayoutProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);

  return (
    <div className="flex min-h-screen relative">
      <StarBackground />
      
      {/* Sidebar - Desktop */}
      <aside className="hidden md:flex flex-col w-64 glass border-r border-main-text/10 sticky top-0 h-screen z-20">
        <div className="p-8 flex items-center space-x-3">
          <div className="w-8 h-8 flex items-center justify-center overflow-hidden border border-gold/40 rounded-full p-0.5">
            <img 
              src="/fundvora.png" 
              alt="Logo" 
              className="w-full h-full object-contain"
              onError={(e) => {
                console.warn('Layout: Logo failed to load, using fallback');
                (e.target as HTMLImageElement).src = 'https://picsum.photos/seed/fundvora/100/100';
              }}
              referrerPolicy="no-referrer"
            />
          </div>
          <h1 className="text-2xl font-display font-bold text-gradient-gold">FUNDVORA</h1>
        </div>
        
        <nav className="flex-1 px-4 space-y-2 relative">
          <LayoutGroup>
            {navItems.map((item) => (
              <motion.button
                key={item.id}
                whileTap={{ scale: 0.98 }}
                onClick={() => setActivePage(item.id)}
                className={cn(
                  "w-full flex items-center space-x-3 px-4 py-3 rounded-xl relative group outline-none",
                  activePage === item.id 
                    ? "text-gold" 
                    : "text-muted-text hover:bg-main-text/5 hover:text-main-text"
                )}
              >
                {activePage === item.id && (
                  <motion.div
                    layoutId="sidebar-indicator"
                    className="absolute left-0 w-1 h-6 bg-gold rounded-r-full shadow-[0_0_10px_rgba(255,215,0,0.5)]"
                    transition={{
                      type: "spring",
                      stiffness: 500,
                      damping: 30,
                    }}
                  />
                )}
                <item.icon size={20} className={cn(
                  "transition-transform duration-200",
                  activePage === item.id ? "scale-110" : "group-hover:scale-110"
                )} />
                <span className="font-medium">{item.label}</span>
              </motion.button>
            ))}
          </LayoutGroup>
        </nav>

        <div className="p-4 space-y-2">
          <div className="flex items-center space-x-3 px-4 py-3 mb-2">
            <div className="w-10 h-10 rounded-full bg-gold/20 border border-gold/30 flex items-center justify-center relative">
              {userStats?.current_avatar ? (
                userStats.current_avatar.startsWith('http') ? (
                  <img src={userStats.current_avatar} alt={user?.username} className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                ) : (
                  <span className="text-2xl select-none">{userStats.current_avatar}</span>
                )
              ) : (
                <span className="text-main-text font-bold">{(user?.display_name || user?.username)?.[0]?.toUpperCase()}</span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-main-text truncate">{user?.display_name || user?.username}</p>
              <p className="text-[10px] text-gold font-bold uppercase tracking-wider">{userStats?.xp || 0} XP</p>
            </div>
          </div>
          <button 
            onClick={() => setActivePage('premium')}
            className={cn(
              "w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 relative overflow-hidden group",
              isPremium 
                ? "bg-premium-purple/20 text-premium-purple border border-premium-purple/30" 
                : "bg-premium-purple text-white shadow-[0_0_20px_rgba(139,92,246,0.5)] hover:shadow-[0_0_30px_rgba(139,92,246,0.8)] hover:opacity-90"
            )}
          >
            <Crown size={20} className="relative z-10" />
            <span className="font-bold relative z-10">{isPremium ? 'Premium' : 'Go Premium'}</span>
          </button>

          <button 
            onClick={onLogout}
            className="w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-muted-text hover:bg-red-500/10 hover:text-red-400 transition-all duration-200"
          >
            <LogOut size={20} />
            <span className="font-medium">Log out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-16 glass z-50 flex items-center justify-between px-6">
        <div className="flex items-center space-x-2">
          <img 
            src="/fundvora.png" 
            alt="Fundvora Logo" 
            className="w-6 h-6 object-contain border border-gold/40 rounded-full p-0.5"
            referrerPolicy="no-referrer"
            crossOrigin="anonymous"
          />
          <h1 className="text-xl font-display font-bold text-gradient-gold">FUNDVORA</h1>
        </div>
        <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="text-main-text">
          {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="md:hidden fixed inset-0 z-40 bg-main-bg pt-20 px-6"
        >
          <nav className="space-y-4">
            {navItems.map((item) => (
              <motion.button
                key={item.id}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  setActivePage(item.id);
                  setIsMobileMenuOpen(false);
                }}
                className={cn(
                  "w-full flex items-center space-x-4 px-6 py-4 rounded-2xl transition-all",
                  activePage === item.id 
                    ? "bg-gold/10 text-gold border border-gold/20" 
                    : "text-muted-text"
                )}
              >
                <item.icon size={24} />
                <span className="text-lg font-medium">{item.label}</span>
              </motion.button>
            ))}
            <button 
              onClick={onLogout}
              className="w-full flex items-center space-x-4 px-6 py-4 rounded-2xl text-red-400"
            >
              <LogOut size={24} />
              <span className="text-lg font-medium">Log out</span>
            </button>
          </nav>
        </motion.div>
      )}

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-10 pt-24 md:pt-10 overflow-x-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={activePage}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="max-w-7xl mx-auto"
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

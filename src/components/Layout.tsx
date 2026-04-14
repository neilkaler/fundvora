import React from 'react';
import { motion, AnimatePresence, LayoutGroup } from 'motion/react';
import { useNavigate, useLocation } from 'react-router-dom';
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
  ShoppingBag,
  UserPlus,
  Swords,
  Check,
  Loader2,
  Trash2,
  AlertCircle,
  Sparkles
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { toast } from 'sonner';
import { Badge, UserStats, Transaction, Goal, FriendRequest, Challenge, Alert } from '../types';
import StarBackground from './StarBackground';
import UserAvatar from './Social/UserAvatar';
const fundvoraLogo = 'https://humdpngflnkhmcnbhtvg.supabase.co/storage/v1/object/public/public-assets/fundvora.png';
import { api } from '../services/api';
import { supabase } from '../lib/supabase';
import NotificationModal from './NotificationModal';

function NotificationBadge() {
  const [hasUnread, setHasUnread] = React.useState(false);
  const [schemaErrorDetected, setSchemaErrorDetected] = React.useState(false);

  React.useEffect(() => {
    let isMounted = true;

    const checkNotifications = async () => {
      try {
        const [requests, challenges, invites, customNotifications] = await Promise.all([
          api.social.getRequests(),
          api.challenges.list(),
          api.social.getCrewInvites(),
          api.notifications.list()
        ]);

        if (!isMounted) return;

        const lastViewed = localStorage.getItem('fundvora_last_notifications_view');
        const lastViewedDate = lastViewed ? new Date(lastViewed) : new Date(0);

        const hasNew = [
          ...requests.filter((r: any) => r.status === 'pending'),
          ...challenges.filter((c: any) => c.status === 'pending'),
          ...invites.filter((i: any) => i.status === 'pending'),
          ...customNotifications.filter((n: any) => !n.is_read)
        ].some(item => new Date(item.created_at || item.timestamp) > lastViewedDate);

        setHasUnread(hasNew);
        setSchemaErrorDetected(false);
      } catch (err: any) {
        const msg = err.message || String(err);
        if (msg.includes('Database schema mismatch')) {
          if (!schemaErrorDetected) {
            console.error('Schema mismatch detected:', msg);
            toast.error('Database setup required. Please run the SQL setup script provided in the chat.', {
              duration: 10000,
              id: 'schema-mismatch-toast'
            });
            setSchemaErrorDetected(true);
          }
        } else {
          console.warn('Failed to check notifications:', err);
        }
      }
    };

    checkNotifications();

    // Set up real-time subscription for notifications
    const channel = supabase
      .channel('notifications-badge')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications' },
        () => {
          checkNotifications();
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'friend_requests' },
        () => {
          checkNotifications();
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'challenges' },
        () => {
          checkNotifications();
        }
      )
      .subscribe();

    const interval = setInterval(checkNotifications, 30000); // Fallback check every 30s
    
    return () => {
      isMounted = false;
      clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, []);

  if (!hasUnread) return null;

  return (
    <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border border-navy-950 shadow-[0_0_5px_rgba(239,68,68,0.5)]" />
  );
}

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface LayoutProps {
  children: React.ReactNode;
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
];

export default function Layout({ children, user, userStats, onLogout, isPremium }: LayoutProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const [showNotifications, setShowNotifications] = React.useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const activePage = location.pathname.split('/')[1] || 'dashboard';

  const handleNavigate = (page: string) => {
    navigate(`/${page}`);
    setIsMobileMenuOpen(false);
  };

  return (
    <div className="flex min-h-screen relative">
      <StarBackground />
      
      {/* Sidebar - Desktop */}
      <aside className="hidden md:flex flex-col w-64 glass border-r border-main-text/10 sticky top-0 h-screen z-20">
        <div className="p-8 flex items-center space-x-3">
          <div className="w-8 h-8 flex items-center justify-center overflow-hidden border border-gold/40 rounded-full p-0.5">
            <img 
              src={fundvoraLogo} 
              alt="Logo" 
              className="w-full h-full object-contain"
              referrerPolicy="no-referrer"
            />
          </div>
          <h1 className="text-2xl font-display font-bold text-gradient-gold">FUNDVORA</h1>
        </div>
        
        <nav className="px-4 space-y-3 relative">
          <LayoutGroup>
            {navItems.map((item) => (
              <motion.button
                key={item.id}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleNavigate(item.id)}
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

        <div className="p-4 space-y-2 mt-8 border-t border-black/40">
          <div className="flex items-center space-x-3 px-4 py-3 mb-2 relative group cursor-pointer" onClick={() => handleNavigate('profile')}>
            <UserAvatar 
              user={{
                username: user?.username,
                display_name: user?.display_name,
                current_avatar: userStats?.current_avatar,
                current_frame: userStats?.current_frame
              }}
              size="sm"
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-main-text truncate group-hover:text-gold transition-colors">{user?.display_name || user?.username}</p>
              <p className="text-[10px] text-gold font-bold uppercase tracking-wider">{userStats?.xp || 0} XP</p>
            </div>
            
            {/* Notification Bell */}
            <div className="relative">
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setShowNotifications(true);
                }}
                className={cn(
                  "p-2 rounded-xl transition-all relative",
                  showNotifications ? "bg-gold/20 text-gold" : "text-muted-text hover:bg-main-text/5 hover:text-main-text"
                )}
              >
                <Bell size={18} />
                <NotificationBadge />
              </button>
            </div>
          </div>
          <button 
            onClick={() => handleNavigate('premium')}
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
            src={fundvoraLogo} 
            alt="Fundvora Logo" 
            className="w-6 h-6 object-contain border border-gold/40 rounded-full p-0.5"
            onError={(e) => {
              console.warn('Layout: Mobile logo failed to load, using fallback');
              (e.target as HTMLImageElement).src = 'https://picsum.photos/seed/fundvora/100/100';
            }}
            referrerPolicy="no-referrer"
          />
          <h1 className="text-xl font-display font-bold text-gradient-gold">FUNDVORA</h1>
        </div>
        <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="text-main-text">
          {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
        
        {/* Mobile Notification Bell */}
        <div className="relative">
          <button 
            onClick={() => setShowNotifications(true)}
            className={cn(
              "p-2 rounded-xl transition-all relative ml-2",
              showNotifications ? "text-gold" : "text-muted-text"
            )}
          >
            <Bell size={24} />
            <NotificationBadge />
          </button>
        </div>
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
                  handleNavigate(item.id);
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
            key={location.pathname}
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

      <NotificationModal 
        isOpen={showNotifications} 
        onClose={() => setShowNotifications(false)} 
        userEmail={user?.email}
      />
    </div>
  );
}

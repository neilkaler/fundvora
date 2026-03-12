import React, { useState, useEffect } from 'react';
import Layout from './components/Layout';
import Auth from './components/Auth';
import LandingPage from './pages/LandingPage';
import Dashboard from './pages/Dashboard';
import Wallet from './pages/Wallet';
import Goals from './pages/Goals';
import Tools from './pages/Tools';
import Insights from './pages/Insights';
import Profile from './pages/Profile';
import GamificationPage from './pages/GamificationPage';
import PremiumPage from './pages/PremiumPage';
import SocialPage from './pages/SocialPage';
import XPShop from './pages/XPShop';
import PrivacyPage from './pages/PrivacyPage';
import TermsPage from './pages/TermsPage';
import { api } from './services/api';
import { Transaction, Goal, User, UserStats, Subscription } from './types';
import { Loader2 } from 'lucide-react';
import { Toaster } from 'sonner';
import { useAchievements } from './hooks/useAchievements';

export default function App() {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('fundvora_user');
    try {
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState<string | null>(localStorage.getItem('fundvora_token'));
  const [activePage, setActivePage] = useState(() => {
    return localStorage.getItem('fundvora_active_page') || 'dashboard';
  });
  const [showAuth, setShowAuth] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [userStats, setUserStats] = useState<UserStats | null>(() => {
    const saved = localStorage.getItem('fundvora_user_stats');
    try {
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useAchievements(transactions, goals, userStats, subscriptions, () => fetchData());

  useEffect(() => {
    localStorage.setItem('fundvora_active_page', activePage);
    window.scrollTo(0, 0);
  }, [activePage]);

  const isSupabaseConfigured = !!(import.meta as any).env?.VITE_SUPABASE_URL && 
                                 !!(import.meta as any).env?.VITE_SUPABASE_ANON_KEY &&
                                 (import.meta as any).env?.VITE_SUPABASE_URL.startsWith('http');

  useEffect(() => {
    if (isSupabaseConfigured) {
      api.shop.seedShop().catch(console.error);
    }
  }, [isSupabaseConfigured]);

  useEffect(() => {
    let isMounted = true;
    const checkSession = async () => {
      if (!isSupabaseConfigured && !token) {
        setFetchError("Supabase configuration missing. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Settings > Secrets.");
      }

      if (isSupabaseConfigured) {
        try {
          const res = await api.auth.me();
          if (!isMounted) return;
          setUser(res.user);
          localStorage.setItem('fundvora_user', JSON.stringify(res.user));
        } catch (err) {
          if (!isMounted) return;
          const msg = (err as Error).message;
          
          if (msg.includes('Lock broken')) {
            console.warn('Supabase lock issue in checkSession. Ignoring...');
            return;
          }

          console.log('Supabase session check failed:', msg);
          
          const isNetworkError = msg.includes('Failed to fetch') || 
                                msg.includes('net::ERR') || 
                                msg.includes('Disconnected') ||
                                msg.includes('Network error');
          
          if (!isNetworkError) {
            console.log('Auth error detected in Supabase check, logging out...');
            handleLogout();
          }
        }
      } else if (token && !user) {
        try {
          const res = await api.auth.me();
          if (!isMounted) return;
          setUser(res.user);
          localStorage.setItem('fundvora_user', JSON.stringify(res.user));
        } catch (err) {
          if (!isMounted) return;
          const msg = (err as Error).message;
          console.error('Session check failed:', msg);
          const isAuthError = msg.toLowerCase().includes('401') || 
                             msg.toLowerCase().includes('403') || 
                             msg.toLowerCase().includes('unauthorized') || 
                             msg.toLowerCase().includes('forbidden');
          
          const isProxyError = msg.includes('<html>') || msg.includes('nginx') || msg.includes('Failed to fetch');
          
          if (isAuthError && !isProxyError) {
            console.log('Auth error detected, logging out...');
            handleLogout();
          }
        }
      }
      if (isMounted) setLoading(false);
    };
    checkSession();
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    if (user && token) {
      fetchData();
    }
  }, [user, token]);

  useEffect(() => {
    const isPublicPage = !user || activePage === 'privacy' || activePage === 'terms' || showAuth;
    
    if (isPublicPage) {
      document.body.className = ''; // Always original theme for public/landing pages
    } else if (userStats?.current_theme) {
      document.body.className = userStats.current_theme;
    } else {
      document.body.className = '';
    }
  }, [userStats?.current_theme, user, activePage, showAuth]);

  const fetchData = async () => {
    const currentToken = localStorage.getItem('fundvora_token');
    if (!currentToken && !isSupabaseConfigured) return;

    setFetchError(null);
    try {
      const [tData, gData, sData, uData, subData] = await Promise.all([
        api.transactions.list(),
        api.goals.list(),
        api.userStats.get(),
        api.auth.me(),
        api.subscriptions.list()
      ]);
      
      // Check if we are still logged in with the same session
      if (localStorage.getItem('fundvora_token') !== currentToken && !isSupabaseConfigured) return;

      setTransactions(tData);
      setGoals(gData);
      setSubscriptions(subData);
      setUserStats(sData);
      localStorage.setItem('fundvora_user_stats', JSON.stringify(sData));
      setUser(uData.user);
      localStorage.setItem('fundvora_user', JSON.stringify(uData.user));
    } catch (err) {
      const msg = (err as Error).message;
      
      const isLockError = msg.includes('Lock broken');
      if (isLockError) {
        console.warn('Supabase lock issue in fetchData (likely cross-tab sync). Ignoring...');
        return;
      }

      console.error('Error fetching data:', msg);
      
      const isNetworkError = msg.includes('Failed to fetch') || 
                            msg.includes('net::ERR') || 
                            msg.includes('Disconnected') ||
                            msg.includes('Network error');
      
      if (!isSupabaseConfigured) {
        setFetchError("Could not connect to the server. Please ensure the backend is running.");
      } else {
        setFetchError("Could not connect to Supabase. Please check your network connection.");
      }

      // Only logout if it's a definitive authentication error from our API
      const isAuthError = msg.toLowerCase().includes('401') || 
                         msg.toLowerCase().includes('403') || 
                         msg.toLowerCase().includes('unauthorized') || 
                         msg.toLowerCase().includes('forbidden') ||
                         msg.toLowerCase().includes('expired') ||
                         msg.toLowerCase().includes('login again');
      
      // If it looks like a proxy error (HTML response) or a network error, don't logout
      const isProxyError = msg.includes('<html>') || msg.includes('nginx') || msg.includes('Failed to fetch');

      if (isAuthError && !isProxyError) {
        console.log('Auth error in fetchData, logging out...');
        handleLogout();
      }
    }
  };

  const handleAuthSuccess = (user: User, token: string) => {
    setUser(user);
    setToken(token);
    localStorage.setItem('fundvora_token', token);
    localStorage.setItem('fundvora_user', JSON.stringify(user));
  };

  const handleLogout = () => {
    // Clear state
    setUser(null);
    setToken(null);
    setTransactions([]);
    setGoals([]);
    setUserStats(null);
    setShowAuth(false);
    
    // Clear localStorage
    localStorage.removeItem('fundvora_token');
    localStorage.removeItem('fundvora_user');
    localStorage.removeItem('fundvora_user_stats');
    localStorage.removeItem('fundvora_active_page');
    
    // Reset page
    setActivePage('dashboard');
    
    // Clear body class
    document.body.className = '';
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-main-bg">
        <Loader2 className="animate-spin text-gold" size={48} />
      </div>
    );
  }

  if (!user) {
    if (showAuth) {
      return <Auth onAuthSuccess={handleAuthSuccess} onBack={() => setShowAuth(false)} />;
    }
    if (activePage === 'privacy') {
      return <PrivacyPage onBack={() => setActivePage('dashboard')} />;
    }
    if (activePage === 'terms') {
      return <TermsPage onBack={() => setActivePage('dashboard')} />;
    }
    return (
      <LandingPage 
        onGetStarted={() => setShowAuth(true)} 
        onNavigate={(page) => setActivePage(page)}
      />
    );
  }

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return (
          <Dashboard 
            transactions={transactions} 
            goals={goals} 
            userStats={userStats}
            onAddTransaction={fetchData} 
            onGoPremium={() => setActivePage('premium')}
          />
        );
      case 'wallet':
        return <Wallet transactions={transactions} userStats={userStats} onRefresh={fetchData} />;
      case 'goals':
        return <Goals goals={goals} transactions={transactions} userStats={userStats} onRefresh={fetchData} />;
      case 'tools':
        return (
          <Tools 
            transactions={transactions} 
            goals={goals} 
            userStats={userStats}
            onGoPremium={() => setActivePage('premium')}
          />
        );
      case 'insights':
        return (
          <Insights 
            transactions={transactions} 
            goals={goals} 
            userStats={userStats} 
            onGoPremium={() => setActivePage('premium')} 
          />
        );
      case 'social':
        return <SocialPage user={user} userStats={userStats} onRefresh={fetchData} />;
      case 'shop':
        return <XPShop userStats={userStats} onUpdateStats={fetchData} />;
      case 'profile':
        return <Profile user={user} userStats={userStats} onRefresh={fetchData} onLogout={handleLogout} onNavigate={setActivePage} />;
      case 'gamification':
        return (
          <GamificationPage 
            transactions={transactions} 
            goals={goals} 
            userStats={userStats} 
            onRefresh={fetchData}
          />
        );
      case 'premium':
        return (
          <PremiumPage 
            isPremium={userStats?.is_premium === 1} 
            onUpgrade={fetchData} 
          />
        );
      case 'privacy':
        return <PrivacyPage onBack={() => setActivePage('dashboard')} />;
      case 'terms':
        return <TermsPage onBack={() => setActivePage('dashboard')} />;
      default:
        return (
          <Dashboard 
            transactions={transactions} 
            goals={goals} 
            userStats={userStats}
            onAddTransaction={fetchData} 
            onGoPremium={() => setActivePage('premium')}
          />
        );
    }
  };

  return (
    <Layout 
      activePage={activePage} 
      setActivePage={setActivePage} 
      user={user} 
      userStats={userStats}
      onLogout={handleLogout}
      isPremium={userStats?.is_premium === 1}
    >
      {fetchError && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 w-full max-w-md px-4">
          <div className="bg-orange-accent/90 backdrop-blur-md text-white px-6 py-4 rounded-2xl shadow-2xl border border-white/20 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                <Loader2 className="animate-spin" size={16} />
              </div>
              <p className="text-sm font-medium">{fetchError}</p>
            </div>
            <button 
              onClick={() => fetchData()}
              className="bg-white text-orange-accent px-4 py-1.5 rounded-xl text-xs font-bold hover:bg-opacity-90 transition-all"
            >
              Retry
            </button>
          </div>
        </div>
      )}
      <Toaster position="top-center" richColors />
      {renderPage()}
    </Layout>
  );
}

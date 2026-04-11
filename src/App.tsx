import React, { useState, useEffect, useRef } from 'react';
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
import { supabase } from './lib/supabase';
import { isDeleting } from './services/supabaseService';
import { Transaction, Goal, User, UserStats, Subscription } from './types';
import { Loader2 } from 'lucide-react';
import { Toaster } from 'sonner';
import { useAchievements } from './hooks/useAchievements';
import { ErrorBoundary } from './components/ErrorBoundary';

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
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem('fundvora_transactions');
    try {
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [goals, setGoals] = useState<Goal[]>(() => {
    const saved = localStorage.getItem('fundvora_goals');
    try {
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [subscriptions, setSubscriptions] = useState<Subscription[]>(() => {
    const saved = localStorage.getItem('fundvora_subscriptions');
    try {
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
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
  const [isSessionExpired, setIsSessionExpired] = useState(false);
  const [isFetching, setIsFetching] = useState(false);
  const lastFetchedRef = useRef<number>(0);

  useAchievements(transactions, goals, userStats, subscriptions, () => fetchData());

  useEffect(() => {
    localStorage.setItem('fundvora_active_page', activePage);
    window.scrollTo(0, 0);
  }, [activePage]);

  const isSupabaseConfigured = !!(import.meta as any).env?.VITE_SUPABASE_URL && 
                                 !!(import.meta as any).env?.VITE_SUPABASE_ANON_KEY &&
                                 (import.meta as any).env?.VITE_SUPABASE_URL.startsWith('http');

  useEffect(() => {
    // Seeding is now handled by the backend on startup and by the XPShop page if needed
  }, [isSupabaseConfigured]);

  useEffect(() => {
    let isMounted = true;
    const checkSession = async () => {
      const today = new Date().toISOString().split('T')[0];
      const explicitLogoutDate = localStorage.getItem('fundvora_explicit_logout');
      
      if (explicitLogoutDate === today) {
        console.log('Explicit logout detected for today. Skipping auto-login.');
        setLoading(false);
        return;
      }

      if (!isSupabaseConfigured && !token) {
        setFetchError("Supabase configuration missing. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Settings > Secrets.");
      }

      if (isSupabaseConfigured) {
        try {
          // Use getSession first as it's faster and more resilient to network blips
          const { data: { session } } = await supabase.auth.getSession();
          if (!session) {
            if (isMounted) setLoading(false);
            return;
          }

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
                                msg.includes('Network error') ||
                                msg.includes('Load failed') ||
                                msg.includes('Aborted') ||
                                msg.includes('connection') ||
                                msg.includes('timeout') ||
                                msg.includes('unreachable');
          
          // Only logout if it's a definitive auth error, not a network error
          const isAuthError = msg.toLowerCase().includes('401') || 
                             msg.toLowerCase().includes('403') || 
                             msg.toLowerCase().includes('unauthorized') || 
                             msg.toLowerCase().includes('forbidden') ||
                             msg.toLowerCase().includes('expired') ||
                             msg.toLowerCase().includes('deleted') ||
                             msg.toLowerCase().includes('invalid') ||
                             msg.toLowerCase().includes('login again');

          if (isAuthError && !isNetworkError) {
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
    const handleGlobalError = (event: PromiseRejectionEvent) => {
      const msg = (event.reason?.message || String(event.reason)).toLowerCase();
      if (msg.includes('failed to fetch') || msg.includes('network error') || msg.includes('load failed') || msg.includes('aborted') || msg.includes('connection')) {
        console.warn('Caught global network error:', msg);
        setFetchError("Connection unstable. Retrying...");
        fetchData();
      }
    };

    window.addEventListener('unhandledrejection', handleGlobalError);
    return () => window.removeEventListener('unhandledrejection', handleGlobalError);
  }, []);

  useEffect(() => {
    if (user && (token || isSupabaseConfigured)) {
      fetchData();
    }
  }, [user, token, isSupabaseConfigured]);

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

  const fetchData = async (retryCount = 0, force = false) => {
    if (isDeleting) return;
    const currentToken = localStorage.getItem('fundvora_token');
    if (!currentToken && !isSupabaseConfigured) return;
    
    // Throttle fetches to once every 10 seconds unless forced
    const now = Date.now();
    if (!force && now - lastFetchedRef.current < 10000 && retryCount === 0) {
      return;
    }

    if (isFetching && retryCount === 0) return;

    setIsFetching(true);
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
      if (localStorage.getItem('fundvora_token') !== currentToken && !isSupabaseConfigured) {
        setIsFetching(false);
        return;
      }

      setTransactions(tData);
      setGoals(gData);
      setSubscriptions(subData);
      setUserStats(sData);
      
      // Update cache
      localStorage.setItem('fundvora_transactions', JSON.stringify(tData));
      localStorage.setItem('fundvora_goals', JSON.stringify(gData));
      localStorage.setItem('fundvora_subscriptions', JSON.stringify(subData));
      localStorage.setItem('fundvora_user_stats', JSON.stringify(sData));
      setUser(uData.user);
      localStorage.setItem('fundvora_user', JSON.stringify(uData.user));
      
      lastFetchedRef.current = Date.now();
      setIsFetching(false);
      setLoading(false);
    } catch (err) {
      const msg = ((err as Error).message || String(err)).toLowerCase();
      
      const isLockError = msg.includes('lock broken');
      if (isLockError) {
        console.warn('Supabase lock issue in fetchData (likely cross-tab sync). Ignoring...');
        setIsFetching(false);
        return;
      }

      const isNetworkError = msg.includes('failed to fetch') || 
                            msg.includes('net::err') || 
                            msg.includes('disconnected') ||
                            msg.includes('network error') || 
                            msg.includes('load failed') ||
                            msg.includes('aborted') ||
                            msg.includes('connection') ||
                            msg.includes('timeout') ||
                            msg.includes('unreachable') ||
                            msg.includes('dns') ||
                            msg.includes('proxy') ||
                            msg.includes('socket');

      // Auto-retry network errors up to 5 times with exponential backoff
      if (isNetworkError && retryCount < 5) {
        const delay = Math.min(1000 * Math.pow(1.5, retryCount), 8000);
        console.warn(`Network error in fetchData, retrying in ${delay}ms (${retryCount + 1}/5)... Error: ${msg}`);
        setTimeout(() => fetchData(retryCount + 1), delay);
        return;
      }

      console.error('Error fetching data:', msg);
      setIsFetching(false);
      
      // Only logout if it's a definitive authentication error from our API
      const isAuthError = msg.includes('401') || 
                         msg.includes('403') || 
                         msg.includes('unauthorized') || 
                         msg.includes('forbidden') ||
                         msg.includes('expired') ||
                         msg.includes('login again') ||
                         msg.includes('session_not_found') ||
                         msg.includes('invalid refresh token');
      
      if (isAuthError) {
        setIsSessionExpired(true);
        setFetchError('Your session has expired. Please log in again.');
        setLoading(false);
        return;
      }

      setFetchError(msg);
      setLoading(false);
                           msg.includes('failed to fetch') || msg.includes('network error') || 
                           msg.includes('load failed') || msg.includes('unreachable') || 
                           msg.includes('connection') || msg.includes('bad gateway') ||
                           msg.includes('502') || msg.includes('503') || msg.includes('504');

      if (isAuthError && !isProxyError) {
        console.log('Auth error in fetchData, logging out...');
        setFetchError("Session expired. Please log in again.");
        handleLogout();
      } else if (msg.includes('currency')) {
        setFetchError("Database schema mismatch detected (missing 'currency' column). Please refresh the page.");
      } else if (isNetworkError || isProxyError) {
        setFetchError("Connection unstable. Please check your internet connection.");
      } else {
        setFetchError((err as Error).message || String(err));
      }

      setLoading(false);
    }
  };

  const handleAuthSuccess = (user: User, token: string) => {
    setUser(user);
    setToken(token);
    localStorage.setItem('fundvora_token', token);
    localStorage.setItem('fundvora_user', JSON.stringify(user));
  };

  const handleLogout = async () => {
    // Call API logout if needed
    try {
      await api.auth.logout();
    } catch (err) {
      console.error('Error during API logout:', err);
    }

    // Set explicit logout flag for today
    const today = new Date().toISOString().split('T')[0];
    localStorage.setItem('fundvora_explicit_logout', today);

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
            onNavigate={setActivePage}
          />
        );
      case 'wallet':
        return <Wallet transactions={transactions} userStats={userStats} onRefresh={() => fetchData(0, true)} />;
      case 'goals':
        return <Goals goals={goals} transactions={transactions} userStats={userStats} onRefresh={() => fetchData(0, true)} />;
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
        return <SocialPage user={user} userStats={userStats} transactions={transactions} onRefresh={() => fetchData(0, true)} />;
      case 'shop':
        return <XPShop userStats={userStats} onUpdateStats={() => fetchData(0, true)} />;
      case 'profile':
        return <Profile user={user} userStats={userStats} onRefresh={() => fetchData(0, true)} onLogout={handleLogout} onNavigate={setActivePage} />;
      case 'gamification':
        return (
          <GamificationPage 
            transactions={transactions} 
            goals={goals} 
            userStats={userStats} 
            onRefresh={() => fetchData(0, true)}
          />
        );
      case 'premium':
        return (
          <PremiumPage 
            isPremium={userStats?.is_premium === 1} 
            onUpgrade={() => fetchData(0, true)} 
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
            onNavigate={setActivePage}
          />
        );
    }
  };

  return (
    <ErrorBoundary>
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
                  <Loader2 className={cn("animate-spin", isSessionExpired ? "text-red-400" : "text-white")} size={16} />
                </div>
                <p className="text-sm font-medium">{fetchError}</p>
              </div>
              <div className="flex gap-2">
                {isSessionExpired ? (
                  <button 
                    onClick={() => {
                      handleLogout();
                      setShowAuth(true);
                    }}
                    className="bg-white text-orange-accent px-4 py-1.5 rounded-xl text-xs font-bold hover:bg-opacity-90 transition-all"
                  >
                    Log In
                  </button>
                ) : (
                  <button 
                    onClick={() => fetchData(0, true)}
                    className="bg-white text-orange-accent px-4 py-1.5 rounded-xl text-xs font-bold hover:bg-opacity-90 transition-all"
                  >
                    Retry
                  </button>
                )}
              </div>
            </div>
            
            {!isSupabaseConfigured && window.location.hostname.includes('vercel.app') && (
              <div className="mt-4 p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl text-left backdrop-blur-md">
                <p className="text-[10px] font-bold text-amber-500 uppercase tracking-widest mb-1">Developer Note</p>
                <p className="text-[10px] text-amber-400/80 leading-relaxed">
                  Supabase is not configured. If you are the developer, please ensure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set in your Vercel environment variables.
                </p>
              </div>
            )}
          </div>
        )}
        <Toaster position="top-center" richColors />
        
        {/* Background Sync Indicator */}
        {isFetching && !loading && !fetchError && (
          <div className="fixed bottom-24 right-6 z-40">
            <div className="bg-main-bg/80 backdrop-blur-md border border-main-text/10 px-4 py-2 rounded-full shadow-lg flex items-center gap-2">
              <Loader2 className="animate-spin text-gold" size={14} />
              <span className="text-[10px] font-bold text-muted-text uppercase tracking-widest">Syncing</span>
            </div>
          </div>
        )}

        {renderPage()}
      </Layout>
    </ErrorBoundary>
  );
}

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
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
import { cn } from './lib/utils';
import { supabase } from './lib/supabase';
import { isDeleting } from './services/supabaseService';
import { Transaction, Goal, User, UserStats, Subscription } from './types';
import { Loader2, ArrowUpRight, Check, X, Coins, Brain } from 'lucide-react';
import { Toaster, toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';
import { useAchievements } from './hooks/useAchievements';
import { ErrorBoundary } from './components/ErrorBoundary';
import { getFriendlyErrorMessage } from './utils/errorHandling';

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('fundvora_user');
    try {
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState<string | null>(localStorage.getItem('fundvora_token'));
  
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
  const [hasAttemptedFetch, setHasAttemptedFetch] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const lastFetchedRef = useRef<number>(0);

    // Enforce using the Express backend /api endpoints on the client to avoid CORS,
  // ad-blocker, and iframe sandbox issues (Failed to fetch) when calling Supabase directly.
  // However, allow client-side direct Supabase communication when hosted on static hosting services
  // like Vercel (where there's no Express backend) and the keys are supplied.
  const isSupabaseConfigured = (() => {
    const hasKeys = !!import.meta.env?.VITE_SUPABASE_URL && 
                    !!import.meta.env?.VITE_SUPABASE_ANON_KEY &&
                    import.meta.env?.VITE_SUPABASE_URL.startsWith('http');
    
    if (!hasKeys) return false;
    
    // If we are in the Google AI Studio container sandbox/preview (run.app or similar),
    // we route through /api to avoid sandbox/CORS/adblock blocks on direct Supabase connections.
    // Otherwise, we connect directly to Supabase.
    const isAistudioPreview = typeof window !== 'undefined' && (
      window.location.hostname.includes('.run.app') ||
      window.location.hostname.includes('aistudio.google')
    );
    
    return !isAistudioPreview;
  })();

  const fetchData = useCallback(async (retryCount = 0, force = false) => {
    if (isDeleting) return;
    const currentToken = localStorage.getItem('fundvora_token');
    if (!currentToken && !isSupabaseConfigured) return;
    
    // Throttle fetches to once every 10 seconds unless forced
    const now = Date.now();
    if (!force && (now - lastFetchedRef.current < 5000) && retryCount === 0) {
      return;
    }

    if (isFetching && retryCount === 0) return;

    setIsFetching(true);
    // Don't clear fetchError immediately on retry to avoid flickering the UI
    if (retryCount === 0) setFetchError(null);

    try {
      // Use individual try-catches or selective fetching to be more resilient
      const results = await Promise.allSettled([
        api.transactions.list(),
        api.goals.list(),
        api.userStats.get(),
        api.auth.me(),
        api.subscriptions.list()
      ]);

      const [tRes, gRes, stRes, meRes, subRes] = results;

      if (user?.email === 'kalerneil@gmail.com') {
        const statsValue = stRes.status === 'fulfilled' ? stRes.value : null;
        // Keep support logs but combine into a single silent check
        (window as any).__neil_debug = {
          transactions: tRes.status,
          stats: stRes.status,
          me: meRes.status,
          statsCurrency: statsValue ? (statsValue as any).currency : 'GBP'
        };
      }

      // Apply successful results first so UI shows data even if one call fails
      if (tRes.status === 'fulfilled') {
        setTransactions(tRes.value);
        localStorage.setItem('fundvora_transactions', JSON.stringify(tRes.value));
      }
      if (gRes.status === 'fulfilled') {
        setGoals(gRes.value);
        localStorage.setItem('fundvora_goals', JSON.stringify(gRes.value));
      }
      if (subRes.status === 'fulfilled') {
        setSubscriptions(subRes.value);
        localStorage.setItem('fundvora_subscriptions', JSON.stringify(subRes.value));
      }
      if (stRes.status === 'fulfilled') {
        setUserStats(stRes.value);
        localStorage.setItem('fundvora_user_stats', JSON.stringify(stRes.value));
      }

      // meRes failing is critical but we handle it after applying other data
      if (meRes.status === 'rejected') {
        const meErr = (meRes.reason as Error)?.message || String(meRes.reason);
        const meLower = meErr.toLowerCase();
        const isMeNetwork = meLower.includes('fetch') || 
                           meLower.includes('network') || 
                           meLower.includes('timeout') || 
                           meLower.includes('lock broken') ||
                           meLower.includes('connection') ||
                           meLower.includes('sync') ||
                           meLower.includes('synchronization') ||
                           meLower.includes('unauthorized') ||
                           meLower.includes('logged out');
        
        if (!isMeNetwork) {
          // Technical issue with me() call
          // console.warn('App: me() check encountered a technical error:', meErr);
        } else {
          // Expected sync skipping
        }
      } else {
        const fullResponse = meRes.value as any;
        const newUser = fullResponse?.user || fullResponse; 
        
        if (newUser && typeof newUser === 'object' && 'id' in newUser) {
          setUser(prev => {
            if (!prev || JSON.stringify(prev) !== JSON.stringify(newUser)) {
              localStorage.setItem('fundvora_user', JSON.stringify(newUser));
              return newUser;
            }
            return prev;
          });
        }
      }

      // Check if we are still logged in with the same session
      if (localStorage.getItem('fundvora_token') !== currentToken && !isSupabaseConfigured) {
        setIsFetching(false);
        return;
      }

      // If at least one successful fetch, count it as a partial success
      const successfulCount = results.filter(r => r.status === 'fulfilled').length;
      if (successfulCount > 0) {
        lastFetchedRef.current = Date.now();
        setIsFetching(false);
        setLoading(false);
        setHasAttemptedFetch(true);
      } else {
        // Complete sync/fetch failure - resolve loading anyway so the user doesn't get stuck on a blank screen
        console.warn('All synchronizations/fetches failed. Resolving loading gracefully.');
        setIsFetching(false);
        setLoading(false);
        setHasAttemptedFetch(true);
        
        // Setup a temporary connection error notice
        const authMeResult = results[3];
        const reason = authMeResult && authMeResult.status === 'rejected' 
          ? ((authMeResult.reason as Error)?.message || String(authMeResult.reason)) 
          : "Network connection offline";
        
        if (reason.toLowerCase().includes('database connection not configured') || reason.toLowerCase().includes('supabase is not configured')) {
          setFetchError("Database configuration is missing. Please check your system settings or credentials.");
        } else {
          setFetchError("Synchronization is offline. You are browsing a cached offline session.");
        }
      }

      // If some failed, log them for debugging but don't necessarily break the UI
      results.forEach((r, i) => {
        if (r.status === 'rejected') {
          const endpoints = ['transactions', 'goals', 'userStats', 'authMe', 'subscriptions'];
          console.warn(`Partial sync failure for ${endpoints[i]}:`, r.reason);
        }
      });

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
                         msg.includes('sign in again') ||
                         msg.includes('login required') ||
                         msg.includes('sign-in required') ||
                         msg.includes('not authenticated') ||
                         msg.includes('authentication failed') ||
                         msg.includes('authentication required') ||
                         msg.includes('session_not_found') ||
                         msg.includes('invalid refresh token') ||
                         msg.includes('session data temporarily missing') ||
                         msg.includes('synchronization needed');
      
      const isProxyError = msg.includes('<html>') || msg.includes('nginx') || msg.includes('cloudflare') || msg.includes('vercel');

      if (isAuthError && !isProxyError) {
        console.warn('Auth session missing or invalid during fetch. Logging out...');
        handleLogout();
        setIsSessionExpired(true);
        setFetchError('Your session has expired. Please log in again.');
        setLoading(false);
        setHasAttemptedFetch(true);
        return;
      }

      const friendlyMsg = getFriendlyErrorMessage(err);
      if (msg.includes('currency')) {
        setFetchError("Database schema mismatch detected (missing 'currency' column). Please refresh the page.");
      } else if (isNetworkError || isProxyError || msg.includes('failed to fetch')) {
        setFetchError("Connection unstable: The database server is temporarily unreachable. Please check your internet or refresh the page.");
      } else {
        setFetchError(friendlyMsg);
      }

      setLoading(false);
      setHasAttemptedFetch(true);
    }
  }, [isSupabaseConfigured, isDeleting]);

  useEffect(() => {
    // Check if we should show onboarding
    if (!loading && !fetchError && user && hasAttemptedFetch) {
      const storageKey = `fundvora_onboarding_new_${user.id}`;
      const skipped = localStorage.getItem(storageKey) === 'true';
      const completedLocalStorage = localStorage.getItem('fundvora_onboarding_completed') === 'true';
      const hasTransactions = (transactions.length > 0) || (userStats?.transactions_logged > 0);
      
      const isNeil = user.email === 'kalerneil@gmail.com';
      if (!skipped && !completedLocalStorage && !hasTransactions && !isNeil && !isFetching) {
        setShowOnboarding(true);
      }
    }
  }, [user, transactions.length, loading, fetchError, hasAttemptedFetch]);

  const handleOnboardingComplete = async (amount: number, category: string) => {
    try {
      await api.transactions.create({
        type: 'income',
        amount,
        category,
        note: 'Starting Balance',
        date: new Date().toISOString()
      });
      localStorage.setItem('fundvora_onboarding_completed', 'true');
      setShowOnboarding(false);
      toast.success("Balance seeded! Welcome to Fundvora.");
      fetchData(0, true);
    } catch (err: any) {
      toast.error("Failed to seed balance: " + err.message);
    }
  };

  const handleOnboardingSkip = () => {
    if (user) {
      const storageKey = `fundvora_onboarding_new_${user.id}`;
      localStorage.setItem(storageKey, 'true');
    }
    setShowOnboarding(false);
  };

  const handleRefresh = useCallback(() => {
    fetchData(0, true);
  }, [fetchData]);

  useAchievements(user, transactions, goals, userStats, subscriptions, handleRefresh);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log(`Supabase Auth Event: ${event}`);
      
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION') {
        if (session) {
          setToken(session.access_token);
          localStorage.setItem('fundvora_token', session.access_token);
          // Force a fresh fetch when the session changes significantly
          fetchData(0, true);
        }
      } else if (event === 'SIGNED_OUT') {
        setUser(null);
        setToken(null);
        localStorage.removeItem('fundvora_user');
        localStorage.removeItem('fundvora_token');
        setIsSessionExpired(true);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [isSupabaseConfigured]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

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

      if (isSupabaseConfigured) {
        try {
          // Use getSession first as it's faster
          const { data: { session } } = await supabase.auth.getSession();
          if (!session) {
            console.log('No active Supabase session found.');
            // Clear zombie state if we have local user but no Supabase session
            if (localStorage.getItem('fundvora_user')) {
              console.log('Clearing zombie session state...');
              localStorage.removeItem('fundvora_user');
              localStorage.removeItem('fundvora_token');
              setUser(null);
            }
            if (isMounted) setLoading(false);
            return;
          }

          const res = await api.auth.me();
          if (!isMounted) return;
          setUser(res.user);
          localStorage.setItem('fundvora_user', JSON.stringify(res.user));
          // Update token just in case it rotated
          const { data: { session: refreshedSession } } = await supabase.auth.getSession();
          if (refreshedSession) {
            localStorage.setItem('fundvora_token', refreshedSession.access_token);
          }
        } catch (err) {
          if (!isMounted) return;
          const msg = (err as Error).message;
          console.log('Supabase session check failed:', msg);
          
          if (msg.includes('Lock broken')) {
            if (isMounted) setLoading(false);
            return;
          }

          // Only logout if it's a definitive auth error
          const isNetworkError = msg.includes('fetch') || msg.includes('network');
          const lMsg = msg.toLowerCase();
          const isAuthError = lMsg.includes('expired') || 
                             lMsg.includes('unauthorized') || 
                             lMsg.includes('login again') ||
                             lMsg.includes('sign in again') ||
                             lMsg.includes('not authenticated') ||
                             lMsg.includes('login required') ||
                             lMsg.includes('sign-in required') ||
                             lMsg.includes('authentication failed');

          if (isAuthError && !isNetworkError) {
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
    // Global notification removal handled elsewhere
  }, [user?.id, location.pathname]);

  const userId = user?.id;
  useEffect(() => {
    if (userId && (token || isSupabaseConfigured)) {
      fetchData();
    }
  }, [userId, token, isSupabaseConfigured, fetchData]);

  useEffect(() => {
    const activePage = location.pathname.split('/')[1] || 'dashboard';
    const isPublicPage = !user || activePage === 'privacy' || activePage === 'terms' || showAuth || location.pathname === '/';
    
    if (isPublicPage) {
      document.body.className = ''; // Always original theme for public/landing pages
    } else if (userStats?.current_theme) {
      document.body.className = userStats.current_theme;
    } else {
      document.body.className = '';
    }
  }, [userStats?.current_theme, user, location.pathname, showAuth]);

  useEffect(() => {
    if (!user?.id) return;
    
    console.log('App.tsx: Setting up global notification listener for user:', user.id);
    const channel = supabase
      .channel(`user-notifications-${user.id}`)
      .on(
        'postgres_changes',
        { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'notifications'
        },
        (payload) => {
          const notification = payload.new;
          if (notification.user_id && notification.user_id !== user.id) {
            return;
          }
          console.log('App.tsx: Received global notification for you:', notification);
          
          const notifMsg = notification.message || notification.content;
          
          if (notification.type === 'update' && (notification.title === 'Duel Taunt!' || (notification.category === 'duels' && String(notifMsg).includes('says:')))) {
            toast(notifMsg || "Your opponent sent a taunt!", {
              icon: '🗣️',
              duration: 8000,
            });
            // If we are on social page, we might want to refresh data
            if (location.pathname === '/social') {
              fetchData();
            }
          } else if (notification.type === 'update' && notification.title === 'Duel Finished!') {
            toast.success(notifMsg || "Duel Finished!");
            fetchData();
          } else if (notification.category === 'duels' || notification.type === 'challenge') {
            toast.info(notifMsg || "New Challenge Update");
            fetchData();
          }
        }
      )
      .subscribe((status) => {
        console.log('App.tsx: Global notification channel status:', status);
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, location.pathname]);

  const handleAuthSuccess = (user: User, token: string) => {
    setUser(user);
    setToken(token);
    localStorage.setItem('fundvora_token', token);
    localStorage.setItem('fundvora_user', JSON.stringify(user));
    setShowAuth(false);
    navigate('/dashboard');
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
    
    // Clear body class
    document.body.className = '';

    navigate('/');
  };

  useEffect(() => {
      if (user?.email === 'kalerneil@gmail.com') {
        (window as any).__neil_session = {
          userId: user?.id,
          hasStats: !!userStats,
          statsCurrency: userStats?.currency,
          transactionsCount: transactions.length,
          isFetching
        };
      }
  }, [user, userStats, transactions.length, isFetching]);

  // MOVE CONDITIONAL RETURNS HERE - AFTER ALL HOOKS
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-main-bg">
        <Toaster position="top-center" richColors />
        <Loader2 className="animate-spin text-gold" size={48} />
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <Toaster position="top-center" richColors />
        <Routes>
          <Route path="/privacy" element={<PrivacyPage onBack={() => navigate('/')} />} />
          <Route path="/terms" element={<TermsPage onBack={() => navigate('/')} />} />
          <Route path="/auth" element={<Auth onAuthSuccess={handleAuthSuccess} onBack={() => navigate('/')} />} />
          <Route path="/" element={
            <LandingPage 
              onGetStarted={() => navigate('/auth')} 
              onNavigate={(page) => navigate(`/${page}`)}
            />
          } />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </>
    );
  }

  return (
    <ErrorBoundary>
      <Layout 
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
                      navigate('/auth');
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

        <Routes>
          <Route path="/dashboard" element={
            <Dashboard 
              transactions={transactions} 
              goals={goals} 
              userStats={userStats}
              onAddTransaction={fetchData} 
              onGoPremium={() => navigate('/premium')}
              onNavigate={(page) => navigate(`/${page}`)}
            />
          } />
          <Route path="/wallet" element={<Wallet transactions={transactions} userStats={userStats} onRefresh={() => fetchData(0, true)} />} />
          <Route path="/goals" element={<Goals goals={goals} transactions={transactions} userStats={userStats} onRefresh={() => fetchData(0, true)} />} />
          <Route path="/tools" element={
            <Tools 
              transactions={transactions} 
              goals={goals} 
              userStats={userStats}
              onGoPremium={() => navigate('/premium')}
            />
          } />
          <Route path="/insights" element={
            <Insights 
              transactions={transactions} 
              goals={goals} 
              userStats={userStats} 
              onGoPremium={() => navigate('/premium')} 
            />
          } />
          <Route path="/social" element={<SocialPage user={user} userStats={userStats} transactions={transactions} onRefresh={() => fetchData(0, true)} />} />
          <Route path="/shop" element={<XPShop userStats={userStats} onUpdateStats={() => fetchData(0, true)} />} />
          <Route path="/profile" element={<Profile user={user} userStats={userStats} onRefresh={() => fetchData(0, true)} onLogout={handleLogout} onNavigate={(page) => navigate(`/${page}`)} />} />
          <Route path="/gamification" element={
            <GamificationPage 
              transactions={transactions} 
              goals={goals} 
              userStats={userStats} 
              onRefresh={() => fetchData(0, true)}
            />
          } />
          <Route path="/premium" element={
            <PremiumPage 
              isPremium={userStats?.is_premium === 1} 
              onUpgrade={() => fetchData(0, true)} 
            />
          } />
          <Route path="/privacy" element={<PrivacyPage onBack={() => navigate('/dashboard')} />} />
          <Route path="/terms" element={<TermsPage onBack={() => navigate('/dashboard')} />} />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>

        <AnimatePresence>
          {showOnboarding && (
            <InitialBalanceModal 
              onComplete={handleOnboardingComplete}
              onSkip={handleOnboardingSkip}
              userStats={userStats}
            />
          )}
        </AnimatePresence>
      </Layout>
    </ErrorBoundary>
  );
}

function InitialBalanceModal({ 
  onComplete, 
  onSkip, 
  userStats 
}: { 
  onComplete: (amount: number, category: string) => void, 
  onSkip: () => void,
  userStats: any 
}) {
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Initial Balance');
  const currency = userStats?.currency || localStorage.getItem('fundvora_currency') || '$';

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }} 
        animate={{ opacity: 1 }} 
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-navy-950/90 backdrop-blur-xl" 
      />
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="relative w-full max-w-lg glass-gold rounded-[2.5rem] p-8 md:p-12 overflow-hidden border-2 border-gold/30 shadow-[0_0_50px_rgba(212,175,55,0.2)]"
      >
        <div className="absolute top-0 right-0 p-8 opacity-10">
          <Coins size={120} className="text-gold" />
        </div>

        <div className="relative z-10 space-y-8">
          <div className="space-y-3">
            <div className="flex items-center gap-3 text-gold font-bold uppercase tracking-[0.2em] text-xs">
              Welcome to Fundvora
            </div>
            <h2 className="text-4xl font-display font-bold text-main-text leading-tight">
              Let's seed your <span className="text-gold">financial garden.</span>
            </h2>
            <p className="text-muted-text text-lg pr-12">
              What is your current real-life balance? We'll log this as your starting income.
            </p>
          </div>

          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-xs font-bold text-muted-text uppercase tracking-widest ml-1">Current Balance</label>
              <div className="relative group">
                <span className="absolute left-6 top-1/2 -translate-y-1/2 text-2xl font-display font-bold text-gold group-focus-within:scale-110 transition-transform">{currency}&nbsp;</span>
                <input 
                   type="number"
                   value={amount}
                   onChange={(e) => setAmount(e.target.value)}
                   placeholder="0.00"
                   autoFocus
                   className={cn(
                     "w-full bg-white/5 border-2 border-white/10 rounded-2xl pr-6 py-5 text-3xl font-display font-bold text-main-text focus:outline-none focus:border-gold/50 transition-all placeholder:text-white/10",
                     currency.length > 1 ? "pl-24" : "pl-16"
                   )}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-muted-text uppercase tracking-widest ml-1">Category</label>
              <div className="grid grid-cols-2 gap-3">
                {['Initial Balance', 'Job', 'Allowance', 'Gift', 'Side Hustle'].map(cat => (
                  <button
                    key={cat}
                    onClick={() => setCategory(cat)}
                    className={cn(
                      "py-3 rounded-xl text-sm font-bold transition-all border",
                      category === cat 
                        ? "bg-gold text-navy-900 border-gold shadow-lg shadow-gold/20" 
                        : "bg-white/5 text-muted-text border-white/5 hover:bg-white/10 hover:border-white/10"
                    )}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button 
            onClick={() => onComplete(Number(amount), category)}
            disabled={!amount || Number(amount) <= 0}
            className="w-full py-5 rounded-2xl bg-gold text-navy-900 font-bold text-lg hover:bg-gold/90 transition-all shadow-xl shadow-gold/20 active:scale-95 disabled:opacity-50 flex items-center justify-center gap-3"
          >
            Get Started
            <ArrowUpRight size={24} />
          </button>

          <button 
            onClick={onSkip}
            className="w-full py-3 text-[10px] font-bold text-muted-text uppercase tracking-widest hover:text-white transition-colors"
          >
            I'll do this later
          </button>
        </div>
      </motion.div>
    </div>
  );
}

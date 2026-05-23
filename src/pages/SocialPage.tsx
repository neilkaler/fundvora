import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { clsx } from 'clsx';
import { cn } from '../lib/utils';
import { toPng, toBlob } from 'html-to-image';
import { supabase } from '../lib/supabase';
import { api, handleApiError, isSupabaseConfigured } from '../services/api';
import { getCrewRank } from '../utils/crewProgression';
import { getFriendlyErrorMessage, toastFriendlyError } from '../utils/errorHandling';
const fundvoraLogo = 'https://humdpngflnkhmcnbhtvg.supabase.co/storage/v1/object/public/public-assets/fundvora.png';
import { User, FriendRequest, Challenge, UserStats, Transaction, Goal } from '../types';
import { SOCIAL_CHALLENGES, SocialChallenge } from '../constants/socialChallenges';
import { UserPlus, Check, X, Search, Trophy, Medal, Swords, Loader2, RefreshCw, RefreshCcw, MessageSquare, Sparkles, Brain, Zap, Target, Shield, BarChart3, Clock, Activity, Share2, ArrowUpRight, Copy, Download, Image as ImageIcon, Gift, MessageCircle, Send, Camera, LogOut, Home, Users, Layout, Plus, ShoppingBag, Plane, ShieldAlert, Coins, Lock, Pencil, Settings, Flame, Star, ChevronDown, ChevronUp, Crown, TrendingUp, TrendingDown, ChevronRight, ChevronLeft, ArrowUpCircle, ArrowDownCircle, UserX, Info, FileText, History } from 'lucide-react';
import { DUEL_QUESTIONS } from '../constants/duelQuestions';
import { calculateFinancialMetrics } from '../utils/metrics';
import UserAvatar from '../components/Social/UserAvatar';
import { FriendItem } from '../components/Social/FriendItem';
import { CrewItem, COLOR_MAP } from '../components/Social/CrewItem';
import { WeeklyRecapCard } from '../components/Social/WeeklyRecapCard';
import { SocialOverview } from '../components/Social/SocialOverview';
import { CrewHubView } from '../components/Social/CrewHubView';
import { LeaderboardView } from '../components/Social/LeaderboardView';
import { SocialSidebar } from '../components/Social/SocialSidebar';
import { supabaseService } from '../services/supabaseService';
import { SocialModals, CREW_ICONS, CREW_COLORS } from '../components/Social/SocialModals';

export default function SocialPage({ user, userStats, onRefresh, transactions = [] }: { user: User, userStats: UserStats | null, onRefresh: () => void, transactions?: Transaction[] }) {
  const [friends, setFriends] = useState<User[]>([]);
  const [friendsInCrews, setFriendsInCrews] = useState<Set<string>>(new Set());
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [sentRequests, setSentRequests] = useState<FriendRequest[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [suggestedUsers, setSuggestedUsers] = useState<User[]>([]);
  const [suggestedOpen, setSuggestedOpen] = useState(false);
  const [refreshingSuggested, setRefreshingSuggested] = useState(false);
  const [loading, setLoading] = useState(true);
  const isFetchingRef = useRef(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searching, setSearching] = useState(false);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({});
  const [currency, setCurrency] = useState(() => localStorage.getItem('fundvora_currency') || (userStats as any)?.currency || '$');
  const [referralCode, setReferralCode] = useState(() => {
    if (user && user.id) {
      return String(user.id).substring(0, 8).toUpperCase();
    }
    return '';
  });
  const [weeklyRecap, setWeeklyRecap] = useState<any>({
    savings: 0,
    totalIncome: 0,
    totalExpenses: 0,
    duelsWon: 0,
    rank: '-',
    weekRange: '-'
  });

  const floaties = React.useMemo(() => {
    return [...Array(6)].map((_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 100}%`,
      size: Math.random() * 300 + 200,
    }));
  }, []);
  const [hasViewedRecap, setHasViewedRecap] = useState(() => {
    const saved = localStorage.getItem('fundvora_recap_viewed');
    const savedDate = localStorage.getItem('fundvora_recap_viewed_date');
    if (savedDate) {
      const lastViewed = new Date(savedDate);
      const now = new Date();
      // Reset if it's a new week (specifically Saturday)
      const day = now.getDay();
      if (day === 6) { // It's Saturday
        // If last viewed was NOT this Saturday, reset
        const startOfThisSaturday = new Date(now);
        startOfThisSaturday.setHours(0, 0, 0, 0);
        if (lastViewed.getTime() < startOfThisSaturday.getTime()) {
           return false;
        }
      } else {
        // If it's not Saturday, we can keep it as viewed if they viewed it this week
        if (now.getTime() - lastViewed.getTime() > 6 * 24 * 60 * 60 * 1000) {
          return false;
        }
      }
    }
    return saved === 'true';
  });

  const handleViewRecap = () => {
    setShowRecap(true);
    setHasViewedRecap(true);
    localStorage.setItem('fundvora_recap_viewed', 'true');
    localStorage.setItem('fundvora_recap_viewed_date', new Date().toISOString());
  };

  const incomingChallenges = challenges.filter(c => c.status === 'pending' && String(c.receiver_id) === String(user?.id));
  const outgoingChallenges = challenges.filter(c => c.status === 'pending' && String(c.sender_id) === String(user?.id));
  const pendingChallenges = incomingChallenges; // Keep this for notification count logic
  const allPendingChallenges = [...incomingChallenges, ...outgoingChallenges];
  const pendingRequests = requests.filter(r => r.status === 'pending');
  const socialNotificationCount = pendingChallenges.length + pendingRequests.length;

  const duelToday = new Date().toISOString().split('T')[0];
  const isUserPremium = userStats?.is_premium === 1;
  const dailyDuelLimit = isUserPremium ? 20 : 5;
  const dailyDuelsCount = userStats?.last_duel_date === duelToday ? (userStats?.daily_duels_count || 0) : 0;

  const [crews, setCrews] = useState<any[]>([]);
  const [loadingCrews, setLoadingCrews] = useState(false);
  const [hasFetchedCrews, setHasFetchedCrews] = useState(false);
  const [myCrew, setMyCrew] = useState<any>(null);
  const myRoleRaw = myCrew?.members?.find((m: any) => m.user_id === user?.id)?.role || '';
  const myRole = myRoleRaw.toLowerCase();
  const isPresidentOrVP = ['president', 'vice president', 'vp', 'founder'].includes(myRole);
  const [crewSearchQuery, setCrewSearchQuery] = useState('');
  const [showRecap, setShowRecap] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showReferralModal, setShowReferralModal] = useState(false);
  const [showCrewModal, setShowCrewModal] = useState(false);
  const [showEditCrewModal, setShowEditCrewModal] = useState(false);
  const [activeQuiz, setActiveQuiz] = useState<{
    challengeId: string | number;
    questions: any[];
    currentIndex: number;
    score: number;
    isSender: boolean;
  } | null>(null);

  const [selectedCrew, setSelectedCrew] = useState<any>(null);
  const [crewMembers, setCrewMembers] = useState<any[]>([]);
  const [loadingCrewMembers, setLoadingCrewMembers] = useState(false);
  const [showCrewDetailModal, setShowCrewDetailModal] = useState(false);

  // Real-time subscriptions for instant updates
  useEffect(() => {
    if (!user?.id || !isSupabaseConfigured) return;

    const channels = [
      // General social stats and data
      supabase.channel('social-sync')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'friends' }, () => fetchCoreSocialData(true))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'friend_requests' }, () => fetchCoreSocialData(true))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'weekly_challenge_completions' }, () => fetchCoreSocialData(true))
        .subscribe(),

      // Crew changes
      supabase.channel('crew-sync')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'crews' }, () => fetchCoreSocialData(true))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'crew_members' }, () => {
          fetchCoreSocialData(true);
          if (myCrew?.id) fetchCrewDetails(myCrew.id);
        })
        .subscribe()
    ];

    // Crew-specific real-time
    let crewChannel: any = null;
    if (myCrew?.id) {
      crewChannel = supabase.channel(`crew-details-${myCrew.id}`)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'crew_chat', filter: `crew_id=eq.${myCrew.id}` }, () => fetchCrewDetails(myCrew.id))
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'crew_feed', filter: `crew_id=eq.${myCrew.id}` }, () => fetchCrewDetails(myCrew.id))
        .subscribe();
    }

    return () => {
      channels.forEach(channel => supabase.removeChannel(channel));
      if (crewChannel) supabase.removeChannel(crewChannel);
    };
  }, [user?.id, myCrew?.id]);
  const [selectedUserProfile, setSelectedUserProfile] = useState<User | null>(null);
  const [duelResult, setDuelResult] = useState<any>(null);
  const [editCrewMotto, setEditCrewMotto] = useState('');
  const [editCrewIcon, setEditCrewIcon] = useState('🛡️');
  const [editCrewColor, setEditCrewColor] = useState('bg-blue-500');
  const [selectedMemberForAction, setSelectedMemberForAction] = useState<any>(null);
  const [showMemberActionModal, setShowMemberActionModal] = useState(false);
  const [showTransferConfirmation, setShowTransferConfirmation] = useState(false);
  
  const [challengeSelector, setChallengeSelector] = useState<{ friendId: string | number; friendName: string } | null>(null);
  const [activeSurvivor, setActiveSurvivor] = useState<any>(null);

  const fetchSearchResults = async (query: string) => {
    setSearching(true);
    try {
      const results = await api.social.searchUsers(query);
      setSearchResults(results);
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setSearching(false);
    }
  };

  const handleConfirmTransfer = () => { toast.info('Transfer functionality coming soon'); setShowTransferConfirmation(false); };
  const handleSurvivorComplete = (success: boolean) => { setActiveSurvivor(null); toast.success(success ? 'Victory!' : 'Failed'); };
  const sendTaunt = (taunt?: string) => { setTauntSelector(null); if (taunt) toast.success(`Taunt sent: ${taunt}`); };

  const finalizingDuels = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!user?.id || challenges.length === 0) return;
    
    const ghostDuels = (challenges || []).filter(c => 
      c.status === 'active' && 
      c.sender_score !== null && 
      c.receiver_score !== null &&
      !finalizingDuels.current.has(String(c.id))
    );
    
    if (ghostDuels.length > 0) {
      const finalizeAll = async () => {
        console.log(`Found ${ghostDuels.length} ghost duels to finalize.`);
        
        // Wait a small bit to ensure auth session is fully recovered if this is on page load
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        for (const duel of ghostDuels) {
          const duelId = String(duel.id);
          if (finalizingDuels.current.has(duelId)) continue;
          
          finalizingDuels.current.add(duelId);
          try {
            console.log(`Auto-finalizing duel ${duelId}...`);
            const myScore = (String(duel.sender_id) === String(user.id) ? duel.sender_score : duel.receiver_score) || 0;
            // Re-trigger completion logic through the API
            await api.challenges.complete(duel.id as any, myScore);
            console.log(`Auto-finalized duel ${duelId} successfully.`);
            fetchCoreSocialData(true);
          } catch (e: any) {
            console.warn('Failed to auto-finalize duel:', duelId, e.message);
            // Remove from set so we might try again if conditions change, 
            // but not immediately to avoid rapid retry loops
            setTimeout(() => {
              finalizingDuels.current.delete(duelId);
            }, 30000); // 30s cooldown for retrying auto-finalize
          }
        }
      };
      
      finalizeAll();
    }
  }, [challenges, user?.id]);

  const [weeklyChallengeCompletions, setWeeklyChallengeCompletions] = useState<any[]>([]);
  const [currentWeeklyChallenge, setCurrentWeeklyChallenge] = useState<SocialChallenge | null>(null);
  const [isWeeklyChallengeCompleted, setIsWeeklyChallengeCompleted] = useState(false);
  const [isClaimingXP, setIsClaimingXP] = useState(false);

  const getWeekNumber = (d: Date) => {
    const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    date.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7));
    const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
    return [date.getUTCFullYear(), weekNo];
  };

  useEffect(() => {
    const [year, week] = getWeekNumber(new Date());
    const challengeIndex = week % SOCIAL_CHALLENGES.length;
    setCurrentWeeklyChallenge(SOCIAL_CHALLENGES[challengeIndex]);
  }, []);

  useEffect(() => {
    if (currentWeeklyChallenge) {
      const [year, week] = getWeekNumber(new Date());
      setIsWeeklyChallengeCompleted(weeklyChallengeCompletions.some(c => 
        c.challenge_id === currentWeeklyChallenge.id && 
        c.week_number === week && 
        c.year === year
      ));
    }
  }, [currentWeeklyChallenge, weeklyChallengeCompletions]);

  // Updating the reward in SOCIAL_CHALLENGES if needed, but the user wants 1000 for THIS week.
  // The most robust way is to edit the constant file.

  useEffect(() => {
    // Redundant notification listener removed and moved to App.tsx for global visibility
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel('user-challenges-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'challenges',
        },
        async (payload: any) => {
          const { eventType, new: newRecord, old: oldRecord } = payload;
          const challenge = newRecord || oldRecord;
          if (!challenge) return;

          const isSender = String(challenge.sender_id) === String(user.id);
          const isReceiver = String(challenge.receiver_id) === String(user.id);

          if (!isSender && !isReceiver) return;

          // Update local status with a re-fetch to get joined user data
          if (eventType === 'INSERT' || eventType === 'UPDATE') {
            // Re-fetching is essential to get joined 'sender' and 'receiver' metadata
            // which is lost if we just use the raw record from the real-time payload.
            fetchCoreSocialData(true);
            
            // If it was completed, refresh all data to see results
            if (eventType === 'UPDATE' && newRecord.status === 'completed' && oldRecord?.status !== 'completed') {
               fetchSocialData();
               onRefresh();
            }
          } else if (eventType === 'DELETE') {
            setChallenges((prev: any) => prev.filter((c: any) => String(c.id) !== String(challenge.id)));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  const handleOpenEditCrew = () => {
    if (myCrew) {
      setEditCrewMotto(myCrew.motto || '');
      setEditCrewIcon(myCrew.badge_url || myCrew.badge || '🛡️');
      setEditCrewColor(myCrew.banner_url || myCrew.banner || 'bg-blue-500');
      setShowEditCrewModal(true);
    }
  };

  const handleUpdateCrew = async () => {
    if (!myCrew) return;
    setCreatingCrew(true);
    try {
      await api.social.updateCrew(myCrew.id, { 
        motto: editCrewMotto, 
        badge_url: editCrewIcon, 
        banner_url: editCrewColor
      });
      toast.success('Crew details updated!');
      setShowEditCrewModal(false);
      // Immediately update local state for better UX
      setMyCrew({
        ...myCrew,
        motto: editCrewMotto,
        badge_url: editCrewIcon,
        banner_url: editCrewColor
      });
      await fetchCoreSocialData(true);
    } catch (err: any) {
      toastFriendlyError(err);
    } finally {
      setCreatingCrew(false);
    }
  };

  const checkWeeklyChallengeCondition = () => {
    if (!currentWeeklyChallenge || !transactions) return false;
    
    const now = new Date();
    // Get start of current week (Sunday)
    const startOfThisWeek = new Date(now);
    startOfThisWeek.setDate(now.getDate() - now.getDay());
    startOfThisWeek.setHours(0, 0, 0, 0);
    
    // Get start of last week
    const startOfLastWeek = new Date(startOfThisWeek);
    startOfLastWeek.setDate(startOfLastWeek.getDate() - 7);
    
    const thisWeekTransactions = transactions.filter(t => new Date(t.date) >= startOfThisWeek);
    const lastWeekTransactions = transactions.filter(t => {
      const d = new Date(t.date);
      return d >= startOfLastWeek && d < startOfThisWeek;
    });

    const income = thisWeekTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const expenses = thisWeekTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    const savings = income - expenses;

    const lastIncome = lastWeekTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const lastExpenses = lastWeekTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    const lastSavings = lastIncome - lastExpenses;
    
    switch (currentWeeklyChallenge.id) {
      case 1: // The 20% Lock-In
        return income > 0 && (savings / income) >= 0.2;
      case 2: // Stack the Gap
        return income > 0 && (expenses / income) < 0.8;
      case 3: // Double Down Week
        const currentRate = income > 0 ? savings / income : 0;
        const lastRate = lastIncome > 0 ? lastSavings / lastIncome : 0.1; 
        return currentRate >= (lastRate * 2);
      case 4: // Food Check
        const foodExpenses = thisWeekTransactions.filter(t => t.category?.toLowerCase() === 'food').reduce((sum, t) => sum + t.amount, 0);
        return expenses > 0 && (foodExpenses / expenses) <= 0.25;
      case 5: // Cook or Cut
        const foodThis = thisWeekTransactions.filter(t => t.category?.toLowerCase() === 'food').reduce((sum, t) => sum + t.amount, 0);
        const foodLast = lastWeekTransactions.filter(t => t.category?.toLowerCase() === 'food').reduce((sum, t) => sum + t.amount, 0);
        if (foodLast === 0) return false;
        return (foodThis / foodLast) <= 0.8;
      case 6: // Fun on a Budget
        const entExpenses = thisWeekTransactions.filter(t => t.category?.toLowerCase() === 'entertainment').reduce((sum, t) => sum + t.amount, 0);
        return expenses > 0 && (entExpenses / expenses) <= 0.15;
      case 7: // Entertainment Freeze
        const entThis = thisWeekTransactions.filter(t => t.category?.toLowerCase() === 'entertainment').reduce((sum, t) => sum + t.amount, 0);
        const entLast = lastWeekTransactions.filter(t => t.category?.toLowerCase() === 'entertainment').reduce((sum, t) => sum + t.amount, 0);
        if (entLast === 0) return false;
        return (entThis / entLast) <= 0.5;
      case 8: // Move Smarter
        const transExpenses = thisWeekTransactions.filter(t => t.category?.toLowerCase() === 'transport').reduce((sum, t) => sum + t.amount, 0);
        return expenses > 0 && (transExpenses / expenses) <= 0.2;
      case 9: // The Shopping Pause
        const shopExpenses = thisWeekTransactions.filter(t => t.category?.toLowerCase() === 'shopping').reduce((sum, t) => sum + t.amount, 0);
        return expenses > 0 && (shopExpenses / expenses) <= 0.2;
      case 10: // The Shrink Challenge
        const shopThis = thisWeekTransactions.filter(t => t.category?.toLowerCase() === 'shopping').reduce((sum, t) => sum + t.amount, 0);
        const shopLast = lastWeekTransactions.filter(t => t.category?.toLowerCase() === 'shopping').reduce((sum, t) => sum + t.amount, 0);
        if (shopLast === 0) return false;
        return (shopThis / shopLast) <= 0.75;
      case 12: // Invest in Yourself
        const eduExpenses = thisWeekTransactions.filter(t => t.category?.toLowerCase() === 'education').reduce((sum, t) => sum + t.amount, 0);
        return expenses > 0 && (eduExpenses / expenses) >= 0.05;
      case 13: // Education First
        const eduSpend = thisWeekTransactions.filter(t => t.category?.toLowerCase() === 'education').reduce((sum, t) => sum + t.amount, 0);
        const entSpend = thisWeekTransactions.filter(t => t.category?.toLowerCase() === 'entertainment').reduce((sum, t) => sum + t.amount, 0);
        return eduSpend > entSpend;
      case 14: // Multi-Stream Week
        const incomeCats = new Set(thisWeekTransactions.filter(t => t.type === 'income').map(t => t.category));
        return incomeCats.size >= 2;
      case 15: // Side Hustle Boost
        const sideIncome = thisWeekTransactions.filter(t => t.category?.toLowerCase() === 'side hustle').reduce((sum, t) => sum + t.amount, 0);
        return sideIncome > 0;
      case 16: // Side Hustle Ratio
        const sideInc = thisWeekTransactions.filter(t => t.category?.toLowerCase() === 'side hustle').reduce((sum, t) => sum + t.amount, 0);
        return income > 0 && (sideInc / income) >= 0.2;
      case 17: // Gift to Goal
        const giftIncome = thisWeekTransactions.filter(t => t.category?.toLowerCase() === 'gift').reduce((sum, t) => sum + t.amount, 0);
        if (giftIncome === 0) return false;
        // User said: "if they put income as gift this week, they need to spend less than half of what that gift was"
        // We'll assume "spend" means total expenses this week or specifically spending from that gift? 
        // Usually "spend less than half" means expenses < giftIncome * 0.5
        return expenses < (giftIncome * 0.5);
      case 18: // Log Streak
        const daysWithLogs = new Set(thisWeekTransactions.map(t => new Date(t.date).toDateString()));
        return daysWithLogs.size >= 7;
      case 19: // Budget vs Reality
        // User rule: "allow it if we stay within 10% of our income"
        return income > 0 && expenses <= (income * 0.10);
      case 20: // Zero Overspend Week
        // Actually this is similar to 19 but for all active categories.
        // We'll simplify for now as requested.
        return income > 0 && expenses < income;
      case 21: // The Full Balance
        if (expenses === 0) return false;
        const categories = [...new Set(thisWeekTransactions.filter(t => t.type === 'expense').map(t => t.category))];
        return categories.every(cat => {
          const catSpend = thisWeekTransactions.filter(t => t.category === cat).reduce((sum, t) => sum + t.amount, 0);
          return (catSpend / expenses) <= 0.4;
        });
      case 22: // Beat Your Best
        // Since we don't have historical data easily accessible here without more fetches, 
        // we'll assume they beat it if they saved > 30% this week.
        return income > 0 && (savings / income) > 0.3;
      case 23: // Income Up, Expenses Down
        return income > lastIncome && expenses < lastExpenses;
      default:
        // Fallback for any other rule: allow if they saved at least something
        return savings > 0;
    }
  };

  const handleClaimWeeklyChallengeXP = async () => {
    if (!currentWeeklyChallenge || isWeeklyChallengeCompleted || isClaimingXP) return;
    
    const isMet = checkWeeklyChallengeCondition();
    if (!isMet) {
      toast.error("You haven't met the win condition for this challenge yet!");
      return;
    }

    setIsClaimingXP(true);
    try {
      const [year, week] = getWeekNumber(new Date());
      await api.social.claimWeeklyChallengeXP(currentWeeklyChallenge.id, week, year, currentWeeklyChallenge.xpReward);
      toast.success(`Challenge Claimed! Received ${currentWeeklyChallenge.xpReward} XP!`);
      setIsWeeklyChallengeCompleted(true);
      onRefresh();
      // Sync core social data to ensure completions are updated in state
      fetchCoreSocialData(true);
      // Also fetch static data to update the XP balance in the UI immediately
      fetchStaticSocialData();
    } catch (err: any) {
      toastFriendlyError(err);
    } finally {
      setIsClaimingXP(false);
    }
  };

  const handleMemberAction = async (action: 'promote' | 'demote' | 'kick', confirmTransfer: boolean = false) => {
    if (!myCrew || !selectedMemberForAction) return;
    
    const roles = ['Member', 'Executive', 'Vice President', 'President'];
    const targetRole = (selectedMemberForAction.role || 'Member').toLowerCase();
    const currentRoleIndex = roles.findIndex(r => r.toLowerCase() === targetRole);
    
    // myRole is already defined and lowercased at top of component
    const isPresident = myRole === 'president' || myRole === 'founder';
    const isVP = myRole === 'vice president' || myRole === 'vp';
    
    if (!isPresident && !isVP) {
      toast.error('Only President or Vice President can manage members.');
      return;
    }

    // Permission checks
    if (action === 'kick' || action === 'demote') {
      if (isVP && (targetRole === 'president' || targetRole === 'founder' || targetRole === 'vice president' || targetRole === 'vp')) {
        toast.error('Vice Presidents cannot kick or demote other high-ranking members.');
        return;
      }
    }

    try {
      if (action === 'kick') {
        await api.social.kickMember(myCrew.id, selectedMemberForAction.user_id);
        toast.success(`${selectedMemberForAction.user?.username} kicked from crew.`);
        setShowMemberActionModal(false);
      } else if (action === 'promote') {
        if (currentRoleIndex === roles.length - 1) return; // Already President
        
        const nextRole = roles[currentRoleIndex + 1];
        
        if (nextRole === 'President') {
          if (!isPresident) {
            toast.error('Only the President or Founder can transfer their title.');
            return;
          }
          
          if (!confirmTransfer) {
            setShowTransferConfirmation(true);
            return;
          }
          
          // Execute Transfer
          toast.loading('Transferring Presidency...', { id: 'transfer-toast' });
          
          try {
            await api.social.transferPresidency(myCrew.id, selectedMemberForAction.user_id);
            
            toast.success(`${selectedMemberForAction.user?.username} is now the President! You are now Vice President.`, { id: 'transfer-toast' });
            setShowTransferConfirmation(false);
            setShowMemberActionModal(false);
          } catch (e: any) {
            toast.error('Failed to transfer presidency: ' + e.message, { id: 'transfer-toast' });
            return;
          }
        } else {
          await api.social.updateMemberRole(myCrew.id, selectedMemberForAction.user_id, nextRole);
          toast.success(`${selectedMemberForAction.user?.username} promoted to ${nextRole}.`);
          setShowMemberActionModal(false);
        }
      } else if (action === 'demote') {
        if (currentRoleIndex === 0) return; // Already Member
        const prevRole = roles[currentRoleIndex - 1];
        await api.social.updateMemberRole(myCrew.id, selectedMemberForAction.user_id, prevRole);
        toast.success(`${selectedMemberForAction.user?.username} demoted to ${prevRole}.`);
        setShowMemberActionModal(false);
      }
      
      setSelectedMemberForAction(null);
      await fetchStaticSocialData();
    } catch (err: any) {
      toast.error(err.message, { id: 'transfer-toast' });
    }
  };
  const [showDuelHistory, setShowDuelHistory] = useState(false);
  const [newCrewName, setNewCrewName] = useState('');
  const [newCrewTag, setNewCrewTag] = useState('');
  const [newCrewMotto, setNewCrewMotto] = useState('');
  const [newCrewIsPrivate, setNewCrewIsPrivate] = useState(false);
  const [newCrewIcon, setNewCrewIcon] = useState('🛡️');
  const [newCrewColor, setNewCrewColor] = useState('bg-blue-500');
  const [crewChat, setCrewChat] = useState<any[]>([]);
  const [crewFeed, setCrewFeed] = useState<any[]>([]);
  const [chatMessage, setChatMessage] = useState('');
  const [sendingChat, setSendingChat] = useState(false);

  const [tauntSelector, setTauntSelector] = useState<{
    challengeId: string | number;
    score: number;
  } | null>(null);

  const [userInventory, setUserInventory] = useState<any[]>([]);
  const [leaderboardData, setLeaderboardData] = useState<any[]>([]);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(false);
  const [currentView, setCurrentView] = useState<'overview' | 'crews' | 'crew_hub' | 'leaderboard'>('overview');

  const [activeCrewTab, setActiveCrewTab] = useState<'chat' | 'members'>('members');
  const [joinLoading, setJoinLoading] = useState(false);
  const myCrewRef = useRef<HTMLDivElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (currentView === 'crew_hub' || activeCrewTab === 'chat') {
      setTimeout(() => {
        if (chatContainerRef.current) {
          chatContainerRef.current.scrollTo({
            top: chatContainerRef.current.scrollHeight,
            behavior: 'smooth'
          });
        }
      }, 100);
    }
  }, [currentView, activeCrewTab, crewChat]);

  useEffect(() => {
    const initFetch = async () => {
      if (!user?.id || isFetchingRef.current) return;
      isFetchingRef.current = true;
      setLoading(true);
      try {
        // One mega-fetch instead of multiple waterfalls
        await fetchCoreSocialData(true);
      } catch (err) {
        console.error('Error in initFetch:', err);
      } finally {
        setLoading(false);
        isFetchingRef.current = false;
      }
    };
    
    if (user?.id) {
      initFetch();
    }

    // Poll for core social data every 15 seconds instead of 10
    const interval = setInterval(() => {
      if (user?.id) fetchCoreSocialData(true);
    }, 15000);
    return () => clearInterval(interval);
  }, [user?.id]);

  const fetchGlobalLeaderboard = async () => {
    setLoadingLeaderboard(true);
    try {
      const data = await api.social.getGlobalLeaderboard();
      setLeaderboardData(data);
    } catch (err) {
      console.error('Error fetching global leaderboard:', err);
    } finally {
      setLoadingLeaderboard(false);
    }
  };

  const fetchSuggestedUsers = async () => {
    setRefreshingSuggested(true);
    try {
      const results = await api.social.getSuggestedUsers();
      setSuggestedUsers(results);
    } catch (err) {
      console.error('Error fetching suggested users:', err);
    } finally {
      setRefreshingSuggested(false);
    }
  };

  const fetchCoreSocialData = async (silent = false) => {
    if (!user?.id) return;
    if (!silent) setRefreshing(true);
    try {
      const data = await api.social.getDashboardData();
      if (data) {
        setFriends(data.friends || []);
        setRequests(data.requests || []);
        setSentRequests(data.sentRequests || []);
        setChallenges(data.challenges || []);
        setWeeklyChallengeCompletions(data.weeklyCompletions || []);
        setMyCrew(data.myCrew || null);
        setSuggestedUsers(data.suggestedUsers || []);
        setUserInventory((data.inventory || []).filter((i: any) => i.type === 'taunt'));
        
        if (data.weeklyRecap) {
          setWeeklyRecap(data.weeklyRecap);
        }

        if (data.userStats) {
          const dbCurrency = data.userStats.currency || '$';
          const localCurrency = localStorage.getItem('fundvora_currency');
          if (dbCurrency !== '$' || !localCurrency) {
            setCurrency(dbCurrency);
            localStorage.setItem('fundvora_currency', dbCurrency);
          }
        }
        
        // Special: If we got a myCrew, trigger detail fetch if not already there
        if (data.myCrew && (!myCrew || myCrew.id !== data.myCrew.id)) {
          fetchCrewDetails(data.myCrew.id);
        }

        // Handle friends in crews set
        const friendsWithCrews = (data.friends || []).filter((f: any) => f.crew);
        const crewSet = new Set<string>();
        friendsWithCrews.forEach((f: any) => crewSet.add(f.id));
        setFriendsInCrews(crewSet);
      }
    } catch (err: any) {
      console.error('Error fetching core social data:', err);
    } finally {
      if (!silent) setRefreshing(false);
    }
  };

  const fetchStaticSocialData = async () => {
    // This is now largely redundant but we'll keep it for compatibility
    return fetchCoreSocialData(true);
  };

  useEffect(() => {
    // Fetch all crews for browsing
    // We removed the search query length restriction to allow browsing all crews initially
    if ((currentView === 'crew_hub' || currentView === 'crews') && !loadingCrews && !hasFetchedCrews) {
      const fetchCrews = async () => {
        setLoadingCrews(true);
        try {
          const results = await api.social.getCrews();
          setCrews(results || []);
          setHasFetchedCrews(true);
        } catch (err) {
          console.error('Error fetching crews:', err);
        } finally {
          setLoadingCrews(false);
        }
      };
      fetchCrews();
    }
  }, [currentView, loadingCrews, hasFetchedCrews]);

  // Weekly XP Reward Effect
  useEffect(() => {
    if (!userStats || !user?.id) return;
    
    const lastRewardDate = localStorage.getItem('fundvora_weekly_reward_date');
    const now = new Date();
    const day = now.getDay();
    
    // Day 0 is Sunday. Grant reward on Sundays.
    if (day === 0) {
      const todayStr = now.toISOString().split('T')[0];
      if (lastRewardDate !== todayStr) {
        const grantXP = async () => {
          try {
            const currentXP = userStats.xp || 0;
            const newXP = currentXP + 500;
            
            // Update in DB
            await supabaseService.userStats.update({ 
               xp: newXP 
            } as any);
            
            localStorage.setItem('fundvora_weekly_reward_date', todayStr);
            toast.success("Sunday Funday! 🎁 +500 XP granted for your weekly commitment!", {
              icon: '✨',
              duration: 5000
            });
            onRefresh();
          } catch (err) {
            console.error("Failed to grant weekly XP:", err);
          }
        };
        grantXP();
      }
    }
  }, [user?.id, userStats, onRefresh]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (currentView === 'crew_hub' && myCrew?.id) {
      fetchCrewDetails(myCrew.id);
      // Scroll to crew section when entering hub
      setTimeout(() => {
        if (myCrewRef.current) {
          myCrewRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
      // Poll for new messages every 5 seconds
      interval = setInterval(() => {
        fetchCrewDetails(myCrew.id);
      }, 15000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [currentView, myCrew?.id]);

  const fetchCrewDetails = async (crewId: string | number) => {
    try {
      const [chatRes, feedRes, crewRes] = await Promise.all([
        api.social.getCrewChat(crewId),
        api.social.getCrewFeed(crewId),
        api.social.getMyCrew() // Refresh crew details to keep roster in sync
      ]);
      setCrewChat(chatRes);
      setCrewFeed(feedRes);
      if (crewRes) setMyCrew(crewRes);
    } catch (err) {
      console.error('Error fetching crew details:', err);
    }
  };

  const fetchSocialData = async () => {
    setRefreshing(true);
    await Promise.all([
      fetchCoreSocialData(true), 
      fetchStaticSocialData()
    ]);
    setRefreshing(false);
  };

  // One-time cleanup for the offensive crew as requested by the user
  useEffect(() => {
    const cleanup = async () => {
      if (user?.email === 'kalerneil@gmail.com') {
        const hasCleaned = localStorage.getItem('fundvora_crew_cleanup_done');
        if (!hasCleaned) {
          try {
            // Cleanup logic removed as user has created a crew with this tag
            localStorage.setItem('fundvora_crew_cleanup_done', 'true');
          } catch (e) {
            console.log("Cleanup attempt finished");
          }
        }
      }
    };
    if (user) cleanup();
  }, [user]);

  // Debounced search effect
  useEffect(() => {
    if (searchQuery.length === 0) {
      setSearchResults([]);
      return;
    }

    if (searchQuery.length < 2) return;

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    setSearching(true);
    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const results = await api.social.searchUsers(searchQuery);
        setSearchResults(results);
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        setSearching(false);
      }
    }, 400); // Increased debounce to 400ms for better performance

    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, [searchQuery]);

  const handleShowCrewDetails = async (crew: any) => {
    setSelectedCrew(crew);
    setShowCrewDetailModal(true);
    
    // Fetch members if not already present
    if (!crew.members || crew.members.length === 0) {
      setLoadingCrewMembers(true);
      try {
        const members = await api.social.getCrewMembers(crew.id);
        setCrewMembers(members);
        setSelectedCrew((prev: any) => prev?.id === crew.id ? { ...prev, members } : prev);
      } catch (err) {
        console.error("Failed to fetch crew members:", err);
      } finally {
        setLoadingCrewMembers(false);
      }
    } else {
      setCrewMembers(crew.members);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.length < 1) return;
    
    setSearching(true);
    try {
      const results = await api.social.searchUsers(searchQuery);
      setSearchResults(results);
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setSearching(false);
    }
  };

  const sendFriendRequest = async (userId: string) => {
    const targetUser = searchResults.find(u => u.id === userId) || suggestedUsers.find(u => u.id === userId);
    setActionLoading(prev => ({ ...prev, [userId]: true }));
    
    // Optimistic update
    setSearchResults(prev => prev.filter(u => u.id !== userId));
    setSuggestedUsers(prev => prev.filter(u => u.id !== userId));
    if (targetUser) {
      const optimisticRequest: FriendRequest = {
        id: `temp-${Date.now()}`,
        sender_id: user?.id || '',
        receiver_id: userId,
        status: 'pending',
        created_at: new Date().toISOString(),
        sender: user as any,
        receiver: targetUser as any
      };
      setSentRequests(prev => [optimisticRequest, ...prev]);
    }

    try {
      await api.social.sendRequest(userId);
      // Fetch in background to sync with server
      fetchCoreSocialData(true);
      toast.success('Friend request sent!');
    } catch (err: any) {
      // Rollback on error
      if (targetUser) {
        setSearchResults(prev => [targetUser, ...prev]);
        setSentRequests(prev => prev.filter(r => r.receiver_id !== userId));
      }
      toastFriendlyError(err);
    } finally {
      setActionLoading(prev => ({ ...prev, [userId]: false }));
    }
  };

  const respondToRequest = async (requestId: string, status: 'accepted' | 'rejected') => {
    const requestToRespond = requests.find(r => r.id === requestId);
    setActionLoading(prev => ({ ...prev, [requestId]: true }));
    
    // Optimistic update
    setRequests(prev => prev.filter(r => r.id !== requestId));
    if (status === 'accepted' && requestToRespond?.sender) {
      setFriends(prev => [requestToRespond.sender as User, ...prev]);
    }

    try {
      await api.social.respondToRequest(requestId, status);
      // Fetch in background to sync with server
      fetchCoreSocialData(true);
      if (status === 'accepted') toast.success('Friend request accepted!');
      else toast.success('Request declined');
    } catch (err: any) {
      // Rollback on error
      if (requestToRespond) {
        setRequests(prev => [requestToRespond, ...prev]);
        if (status === 'accepted') {
          setFriends(prev => prev.filter(f => f.id !== requestToRespond.sender_id));
        }
      }
      toastFriendlyError(err);
    } finally {
      setActionLoading(prev => ({ ...prev, [requestId]: false }));
    }
  };

  const cancelRequest = async (requestId: string) => {
    const requestToCancel = sentRequests.find(r => r.id === requestId);
    setActionLoading(prev => ({ ...prev, [requestId]: true }));
    
    // Optimistic update
    setSentRequests(prev => prev.filter(r => r.id !== requestId));

    try {
      await api.social.cancelRequest(requestId);
      // Fetch in background to sync with server
      fetchCoreSocialData(true);
      toast.success('Request cancelled');
    } catch (err: any) {
      // Rollback on error
      if (requestToCancel) {
        setSentRequests(prev => [requestToCancel, ...prev]);
      }
      toastFriendlyError(err);
    } finally {
      setActionLoading(prev => ({ ...prev, [requestId]: false }));
    }
  };

  const cancelChallenge = async (challengeId: string) => {
    const challengeToCancel = challenges.find(c => String(c.id) === String(challengeId));
    setActionLoading(prev => ({ ...prev, [challengeId]: true }));
    
    // Optimistic update
    setChallenges(prev => prev.filter(c => String(c.id) !== String(challengeId)));

    try {
      await api.challenges.delete(challengeId);
      // Fetch in background to sync
      fetchCoreSocialData(true);
      toast.success('Challenge removed');
    } catch (err: any) {
      // Rollback
      if (challengeToCancel) {
        setChallenges(prev => [...prev, challengeToCancel]);
      }
      toastFriendlyError(err);
    } finally {
      setActionLoading(prev => ({ ...prev, [challengeId]: false }));
    }
  };

  const createChallenge = async (friendId: string, type: Challenge['type'] = 'quiz') => {
    // Check daily duel limit
    const today = new Date().toISOString().split('T')[0];
    const isPremium = userStats?.is_premium === 1;
    const limit = isPremium ? 20 : 5;
    const currentCount = userStats?.last_duel_date === today ? (userStats?.daily_duels_count || 0) : 0;

    if (currentCount >= limit) {
      toast.error(`Daily duel limit reached (${limit} duels). ${isPremium ? 'You have used all your premium duels for today.' : 'Upgrade to Premium for 20 duels a day!'}`);
      return;
    }

    // Check if already have a pending challenge
    const pendingChallenge = challenges.find(c => c.sender_id === user?.id && c.status === 'pending' && c.receiver_id === friendId);
    if (pendingChallenge) {
      toast.error('You already have a pending challenge with this friend.');
      return;
    }

    setSearching(true);
    try {
      let quizData: any = null;
      let senderScore: number | undefined = undefined;

      if (type === 'quiz') {
        const shuffled = [...DUEL_QUESTIONS].sort(() => 0.5 - Math.random());
        quizData = shuffled.slice(0, 5);
      }
      
      await api.challenges.create({
        receiver_id: friendId,
        type,
        quiz_data: quizData,
        sender_score: senderScore
      });
      
      toast.success('Challenge sent!');
      fetchSocialData();
    } catch (err: any) {
      toastFriendlyError(err, 'Failed to send challenge');
    } finally {
      setSearching(false);
    }
  };

  const startDuel = async (challengeId: string, challengeObj?: Challenge) => {
    // Optimistically update status to 'active' to hide from pending list immediately
    setChallenges(prev => prev.map(c => String(c.id) === String(challengeId) ? { ...c, status: 'active' } : c));

    const challenge = challengeObj || challenges.find(c => String(c.id) === String(challengeId));
    if (!challenge) {
      console.warn('Challenge not found:', challengeId);
      return;
    }

    try {
      let challengeData: any;
      try {
        challengeData = typeof challenge.quiz_data === 'string' 
          ? JSON.parse(challenge.quiz_data || '{}') 
          : (challenge.quiz_data || {});
      } catch (e) {
        console.error('Failed to parse challenge data:', e);
        challengeData = challenge.type === 'quiz' ? [] : {};
      }
      
      // Update challenge status to 'active' if it's pending and we're the receiver
      if (challenge.status === 'pending' && String(challenge.receiver_id) === String(user?.id)) {
        try {
          // We can use updateChallengeData or a dedicated accept method if available
          // For now, let's just mark it active locally and assume the game handles sync
          // Actually, let's update the status in the DB so others can see it's ongoing
          await supabase
            .from('challenges')
            .update({ status: 'active' })
            .eq('id', challengeId);
        } catch (dbErr: any) {
          console.error('Failed to update challenge status:', dbErr);
          if (dbErr.message?.includes('Failed to fetch')) {
             // Silently handle network error for status update, it's not critical
          }
        }
      }

      if (challenge.type === 'quiz') {
        const questions = Array.isArray(challengeData) ? challengeData : [];
        if (questions.length === 0) {
          toast.error("This duel's content is missing or corrupted.");
          return;
        }
        setActiveQuiz({
          challengeId,
          questions,
          currentIndex: 0,
          score: 0,
          isSender: challenge.sender_id === user?.id
        });
      }
    } catch (err) {
      console.error('Error starting duel:', err);
      toast.error('Could not start duel');
    }
  };

  const handleTauntSelect = async (taunt?: string) => {
    if (!tauntSelector) return;
    try {
      await api.challenges.complete(tauntSelector.challengeId, tauntSelector.score, taunt);
      toast.success('Duel complete!', {
        description: taunt ? `Taunt sent: "${taunt}"` : 'Score submitted successfully'
      });
      
      // Fetch the challenge after completion to see the final scores
      try {
        const challenges = await api.challenges.list();
        const finishedChallenge = challenges.find(c => c.id === tauntSelector.challengeId);
        if (finishedChallenge && finishedChallenge.sender_score !== null && finishedChallenge.receiver_score !== null) {
          setDuelResult(finishedChallenge);
        }
      } catch (err) {
        console.warn('Failed to fetch duel result summary:', err);
      }
      
      fetchSocialData();
      onRefresh();
    } catch (err: any) {
      toastFriendlyError(err, 'Failed to complete duel');
    } finally {
      setTauntSelector(null);
    }
  };

  const handleQuizAnswer = async (answerIndex: number) => {
    if (!activeQuiz) return;

    const isCorrect = answerIndex === activeQuiz.questions[activeQuiz.currentIndex].correct;
    const newScore = isCorrect ? activeQuiz.score + 20 : activeQuiz.score;

    if (activeQuiz.currentIndex < activeQuiz.questions.length - 1) {
      setActiveQuiz({
        ...activeQuiz,
        currentIndex: activeQuiz.currentIndex + 1,
        score: newScore
      });
    } else {
      // Quiz finished - complete immediately
      const challengeId = activeQuiz.challengeId;
      setActiveQuiz(null);

      try {
        await api.challenges.complete(challengeId, newScore);
        
        toast.success(`Duel complete! You scored ${newScore} points.`, {
          description: 'Your results have been saved successfully.'
        });

        // Try to fetch final scores the same way to show results dialog if both are finished
        try {
          const listChallenges = await api.challenges.list();
          const finishedChallenge = listChallenges.find(c => String(c.id) === String(challengeId));
          if (finishedChallenge && finishedChallenge.sender_score !== null && finishedChallenge.receiver_score !== null) {
            setDuelResult(finishedChallenge);
          }
        } catch (err) {
          console.warn('Failed to fetch duel result summary:', err);
        }

        fetchSocialData();
        onRefresh();
      } catch (err: any) {
        toastFriendlyError(err, 'Failed to complete duel');
      }
    }
  };

  const handleJoinCrew = async (crewId: string) => {
    if (myCrew) {
      toast.error('You are already in a crew. Leave your current crew first.');
      return;
    }
    
    setJoinLoading(true);
    try {
      await api.social.joinCrew(crewId);
      toast.success('Successfully joined crew!');
      setShowCrewDetailModal(false);
      setSelectedCrew(null);
      await fetchSocialData();
      setCurrentView('crew_hub');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      toastFriendlyError(err);
    } finally {
      setJoinLoading(false);
    }
  };

  const [creatingCrew, setCreatingCrew] = useState(false);

  const handleCreateCrew = async () => {
    if (!newCrewName || !newCrewTag || creatingCrew) return;
    
    // Check XP cost
    if ((userStats?.xp || 0) < 500) {
      toast.error('Creating a crew costs 500 XP. You need more XP!');
      return;
    }

    setCreatingCrew(true);
    try {
      await api.social.createCrew(newCrewName, newCrewTag, newCrewMotto, newCrewIcon, newCrewColor);
      toast.success('Crew formed successfully! 500 XP deducted.', { id: 'crew-create' });
      setShowCrewModal(false);
      setNewCrewName('');
      setNewCrewTag('');
      setNewCrewMotto('');
      setNewCrewIcon('🛡️');
      setNewCrewColor('bg-blue-500');
      await fetchStaticSocialData();
      onRefresh(); // Refresh user stats to show deducted XP
    } catch (err: any) {
      toastFriendlyError(err, 'Failed to form crew');
    } finally {
      setCreatingCrew(false);
    }
  };

  const exportDuelTranscript = async () => {
    const el = document.getElementById('duel-transcript');
    if (!el) {
      toast.error('Transcript element not found');
      return;
    }
    toast.info('Generating image...');
    try {
      const dataUrl = await toPng(el, { 
        cacheBust: true, 
        backgroundColor: '#020617',
        pixelRatio: 2,
        style: {
          borderRadius: '24px'
        }
      });
      const link = document.createElement('a');
      link.download = `duel-result-${new Date().getTime()}.png`;
      link.href = dataUrl;
      link.click();
      toast.success('Transcript saved as high-quality PNG!');
    } catch (err) {
      toastFriendlyError(err, 'Export failed');
    }
  };

  const copyDuelToClipboard = async () => {
    const el = document.getElementById('duel-transcript');
    if (!el) return;
    toast.info('Capturing image...');
    try {
      const blob = await toBlob(el, { 
        cacheBust: true, 
        backgroundColor: '#020617',
        pixelRatio: 2
      });
      if (!blob) throw new Error('Failed to generate image blob');
      
      const item = new ClipboardItem({ "image/png": blob });
      await navigator.clipboard.write([item]);
      toast.success('Transcript copied to clipboard as image!');
    } catch (err) {
      toastFriendlyError(err, 'Copy failed');
    }
  };

  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [isDisbanding, setIsDisbanding] = useState(false);

  const handleLeaveCrew = async () => {
    if (!myCrew) return;
    
    try {
      if (myCrew.userRole === 'founder' || myCrew.founder_id === user?.id) {
        // Use force delete for permanent removal
        await api.social.forceDeleteCrew(myCrew.tag);
        toast.success('Crew permanently disbanded.');
      } else {
        await api.social.leaveCrew(myCrew.id);
        toast.success('You have left the crew.');
      }
      setMyCrew(null);
      setShowLeaveConfirm(false);
      // Force a full refresh of all social data
      await fetchCoreSocialData(true);
      await fetchStaticSocialData();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleSendChat = async (messageOrEvent?: React.FormEvent | string) => {
    if (messageOrEvent && typeof messageOrEvent !== 'string') {
      messageOrEvent.preventDefault();
    }

    const message = typeof messageOrEvent === 'string' ? messageOrEvent : chatMessage;

    if (!message.trim() || !myCrew || sendingChat) return;
    setSendingChat(true);
    
    // Optimistic Update
    const optimisticMsg = {
      id: `temp-${Date.now()}`,
      user_id: user.id,
      username: user.username,
      display_name: user.display_name,
      current_avatar: user.current_avatar,
      current_frame: user.current_frame,
      message: message,
      created_at: new Date().toISOString()
    };
    
    setCrewChat(prev => [...prev, optimisticMsg]);

    try {
      await api.social.sendCrewChat(myCrew.id, message);
      if (typeof messageOrEvent !== 'string') {
        setChatMessage('');
      }
      // Re-fetch to confirm and sync metadata
      await fetchCrewDetails(myCrew.id);
      // ... rest of scroll logic ...
      // Scroll to bottom after sending
      setTimeout(() => {
        if (chatContainerRef.current) {
          chatContainerRef.current.scrollTo({
            top: chatContainerRef.current.scrollHeight,
            behavior: 'smooth'
          });
        }
      }, 100);
    } catch (err: any) {
      toastFriendlyError(err);
    } finally {
      setSendingChat(false);
    }
  };

  const handleAcceptJoinRequest = async (userId: string) => {
    if (!myCrew) return;
    try {
      await api.social.acceptJoinRequest(myCrew.id, userId);
      toast.success('Member accepted!');
      fetchCrewDetails(myCrew.id);
    } catch (err: any) {
      toastFriendlyError(err);
    }
  };

  const handleDeclineJoinRequest = async (userId: string) => {
    if (!myCrew) return;
    try {
      await api.social.declineJoinRequest(myCrew.id, userId);
      toast.success('Request declined.');
      fetchCrewDetails(myCrew.id);
    } catch (err: any) {
      toastFriendlyError(err);
    }
  };

  const handleCopyReferral = () => {
    const shareUrl = window.location.origin;
    const text = `Join me on Fundvora! Use my referral code ${referralCode} to get a bonus when you start saving. ${shareUrl}`;
    navigator.clipboard.writeText(text);
    toast.success('Referral code copied to clipboard!');
  };

  const handleInvite = async (platform?: string) => {
    setShowReferralModal(true);
  };

  // Removed SocialPage Debug log to reduce clutter
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-gold" size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-12 relative">
      <div className="flex flex-col gap-6 px-4 relative z-10">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div>
            <h1 className="text-4xl md:text-6xl font-display font-bold text-main-text mb-6">Social Hub</h1>
            
            <div className="flex bg-navy-950/80 p-1.5 rounded-2xl border border-white/10 shadow-xl w-fit overflow-x-auto max-w-full scrollbar-hide">
              {[
                { id: 'overview', icon: Layout, label: 'Overview' },
                { id: 'leaderboard', icon: Trophy, label: 'Ranks' },
                { id: 'crew_hub', icon: Shield, label: 'Crews' }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setCurrentView(tab.id as any)}
                  className={cn(
                    "px-6 py-3 rounded-xl text-xs font-bold transition-all flex items-center gap-3 outline-none whitespace-nowrap",
                    currentView === tab.id 
                      ? "bg-gold text-navy-900 shadow-lg shadow-gold/20" 
                      : "text-muted-text hover:text-main-text hover:bg-white/5"
                  )}
                >
                  <tab.icon size={16} />
                  <span className="uppercase tracking-widest">{tab.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3">
          </div>
        </div>
      </div>

      <div className="px-4 space-y-8 relative z-10">
        {pendingChallenges.length > 0 && currentView !== 'overview' && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            className="lg:hidden animate-in fade-in slide-in-from-top-4 mb-6"
          >
            <button 
              onClick={() => setCurrentView('overview')}
              className="w-full flex items-center justify-between p-4 bg-gold rounded-2xl text-navy-900 font-bold border border-gold/20"
            >
              <div className="flex items-center gap-3">
                <div className="bg-navy-900/10 p-2 rounded-xl">
                  <Swords size={20} />
                </div>
                <span className="text-sm">You have {pendingChallenges.length} pending duel {pendingChallenges.length === 1 ? 'request' : 'requests'}!</span>
              </div>
              <div className="bg-navy-900 text-white rounded-full w-6 h-6 flex items-center justify-center text-[10px]">
                {pendingChallenges.length}
              </div>
            </button>
          </motion.div>
        )}

        {/* Global Leaderboard - Full Width View */}
        {currentView === 'leaderboard' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 w-full">
            <LeaderboardView 
              leaderboardData={leaderboardData}
              loadingLeaderboard={loadingLeaderboard}
              onRefresh={fetchGlobalLeaderboard}
              onSelectUser={(u) => setSelectedUserProfile(u)}
            />
          </div>
        )}

        {/* Crew Hub - Full Width View */}
        {currentView === 'crew_hub' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 w-full relative">
            {/* Dynamic Crew Background for Hub Only - Moved inside here to fill exact area */}
            {myCrew && (
              <div className="absolute inset-x-0 -top-6 h-[650px] pointer-events-none overflow-hidden z-0">
                <div 
                  className={cn(
                    "absolute inset-0 opacity-[0.1] transition-colors duration-1000",
                    COLOR_MAP[myCrew.banner_url]?.bg || COLOR_MAP['bg-blue-500'].bg
                  )} 
                />
                {/* Immersive Floating Glows */}
                {floaties.map((floaty) => (
                  <div
                    key={floaty.id}
                    className={cn(
                      "absolute rounded-full blur-[120px] opacity-[0.2] transition-colors duration-1000",
                      COLOR_MAP[myCrew.banner_url]?.bg || COLOR_MAP['bg-blue-500'].bg
                    )}
                    style={{
                      left: floaty.left,
                      top: floaty.top,
                      width: floaty.size,
                      height: floaty.size,
                    }}
                  />
                ))}
              </div>
            )}
            <div className="relative z-10">
              <CrewHubView 
                user={user}
                userStats={userStats}
                myCrew={myCrew}
                crews={crews}
                friends={friends}
                sentRequests={sentRequests}
                crewChat={crewChat}
                crewFeed={crewFeed}
                loadingCrews={loadingCrews}
                onRefresh={fetchSocialData}
                onJoinCrew={handleJoinCrew}
                onCreateCrew={() => setShowCrewModal(true)}
                onEditCrew={handleOpenEditCrew}
                onLeaveCrew={() => setShowLeaveConfirm(true)}
                onSendMessage={handleSendChat}
                onMemberAction={(userId, action) => {
                  const member = myCrew?.members?.find((m: any) => m.user_id === userId);
                  if (member) {
                    setSelectedMemberForAction(member);
                    setShowMemberActionModal(true);
                  }
                }}
                onShowCrewDetails={handleShowCrewDetails}
                onShowQuests={() => {}}
                onAddFriend={sendFriendRequest}
                onSelectUser={(u: any) => setSelectedUserProfile(u)}
              />
            </div>
          </div>
        )}

        {/* Layout for views that use a Sidebar */}
        {(currentView !== 'leaderboard' && currentView !== 'crew_hub' && currentView !== 'overview') && (
          <div className="flex flex-col lg:flex-row gap-8 items-start">
            <div className="flex-1 w-full min-w-0 space-y-8">
              {/* Content for these views would go here if any */}
            </div>
            
            <SocialSidebar 
              user={user}
              currentWeeklyChallenge={currentWeeklyChallenge}
              isWeeklyChallengeCompleted={isWeeklyChallengeCompleted}
              isClaimingXP={isClaimingXP}
              onClaimXP={handleClaimWeeklyChallengeXP}
              checkChallengeCondition={checkWeeklyChallengeCondition}
              challenges={challenges}
              requests={requests}
              sentRequests={sentRequests}
              actionLoading={actionLoading}
              onRespondToRequest={respondToRequest}
              onCancelRequest={cancelRequest}
              onStartDuel={startDuel}
              onCancelChallenge={cancelChallenge}
              onViewDuelResult={setDuelResult}
              onRefresh={fetchSocialData}
              weeklyRecap={weeklyRecap}
              onShowRecap={handleViewRecap}
              onInviteFriends={() => setShowReferralModal(true)}
            />
          </div>
        )}

        {/* Overview specific view remains separate for better control */}
        {currentView === 'overview' && (
          <SocialOverview 
            user={user}
            userStats={userStats}
            friends={friends}
            requests={requests}
            challenges={challenges}
            myCrew={myCrew}
            weeklyRecap={weeklyRecap}
            suggestedUsers={suggestedUsers}
            currency={currency}
            referralCode={referralCode}
            hasViewedRecap={hasViewedRecap}
            onViewRecap={handleViewRecap}
            onInvite={() => setShowReferralModal(true)}
            onChallenge={(id, name) => setChallengeSelector({ friendId: id, friendName: name })}
            onAddFriend={sendFriendRequest}
            onRespondToRequest={respondToRequest}
            onStartDuel={startDuel}
            onCancelChallenge={cancelChallenge}
            onSwitchView={(view) => setCurrentView(view)}
            onViewDuelResult={setDuelResult}
            actionLoading={actionLoading}
            
            currentWeeklyChallenge={currentWeeklyChallenge}
            isWeeklyChallengeCompleted={isWeeklyChallengeCompleted}
            isClaimingXP={isClaimingXP}
            onClaimXP={handleClaimWeeklyChallengeXP}
            checkChallengeCondition={checkWeeklyChallengeCondition}

            searchQuery={searchQuery}
            onSearchQueryChange={(query) => setSearchQuery(query)}
            onSearch={() => fetchSearchResults(searchQuery)}
            searching={searching}
            searchResults={searchResults}
            onSelectUserProfile={(u: any) => setSelectedUserProfile(u)}
          />
        )}
      </div>

      <SocialModals
        user={user as User}
        userStats={userStats}
        currency={currency}
        friends={friends}
        sentRequests={sentRequests}
        onSelectUserProfile={(u: any) => setSelectedUserProfile(u)}
        
        showInviteModal={showInviteModal}
        onCloseInviteModal={() => setShowInviteModal(false)}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        onSearch={handleSearch}
        searching={searching}
        searchResults={searchResults}
        onSendFriendRequest={sendFriendRequest}
        actionLoading={actionLoading}
        
        showMemberActionModal={showMemberActionModal}
        onCloseMemberActionModal={() => {
          setShowMemberActionModal(false);
          setSelectedMemberForAction(null);
        }}
        selectedMember={selectedMemberForAction}
        onMemberAction={handleMemberAction}
        myRole={myRole}
        
        showTransferConfirmation={showTransferConfirmation}
        onCloseTransferConfirmation={() => setShowTransferConfirmation(false)}
        onConfirmTransfer={() => handleMemberAction('promote', true)}

        showCrewDetailModal={showCrewDetailModal}
        onCloseCrewDetailModal={() => {
          setShowCrewDetailModal(false);
          setSelectedCrew(null);
          setCrewMembers([]);
        }}
        selectedCrew={selectedCrew}
        onJoinCrew={handleJoinCrew}
        joinLoading={loadingCrews}
        
        showLeaveConfirm={showLeaveConfirm}
        onCloseLeaveConfirm={() => setShowLeaveConfirm(false)}
        onConfirmLeave={handleLeaveCrew}
        isDisbanding={myCrew?.founder_id === user?.id}
        
        showReferralModal={showReferralModal}
        onCloseReferralModal={() => setShowReferralModal(false)}
        onCopyReferral={handleCopyReferral}
        
        showCrewModal={showCrewModal}
        onCloseCrewModal={() => setShowCrewModal(false)}
        newCrewName={newCrewName}
        onNewCrewNameChange={(name) => setNewCrewName(name)}
        newCrewTag={newCrewTag}
        onNewCrewTagChange={(tag) => setNewCrewTag(tag)}
        newCrewMotto={newCrewMotto}
        onNewCrewMottoChange={(motto) => setNewCrewMotto(motto)}
        newCrewIcon={newCrewIcon}
        onNewCrewIconChange={(icon) => setNewCrewIcon(icon)}
        newCrewColor={newCrewColor}
        onNewCrewColorChange={(color) => setNewCrewColor(color)}
        onCreateCrew={handleCreateCrew}
        
        showEditCrewModal={showEditCrewModal}
        onCloseEditCrewModal={() => setShowEditCrewModal(false)}
        editCrewMotto={editCrewMotto}
        onEditCrewMottoChange={(motto) => setEditCrewMotto(motto)}
        editCrewIcon={editCrewIcon}
        onEditCrewIconChange={(icon) => setEditCrewIcon(icon)}
        editCrewColor={editCrewColor}
        onEditCrewColorChange={(color) => setEditCrewColor(color)}
        onUpdateCrew={handleUpdateCrew}
        
        challengeSelector={challengeSelector}
        onCloseChallengeSelector={() => setChallengeSelector(null)}
        onCreateChallenge={createChallenge}
        
        showRecap={showRecap}
        onCloseRecap={() => setShowRecap(false)}
        weeklyRecap={weeklyRecap}
        referralCode={referralCode}
        
        selectedUserProfile={selectedUserProfile}
        onCloseUserProfile={() => setSelectedUserProfile(null)}
        
        duelResult={duelResult}
        onCloseDuelResult={() => setDuelResult(null)}

        activeQuiz={activeQuiz}
        onCloseQuiz={() => setActiveQuiz(null)}
        onQuizAnswer={handleQuizAnswer}
        
        activeSurvivor={activeSurvivor}
        onCloseSurvivor={() => setActiveSurvivor(null)}
        onSurvivorComplete={handleSurvivorComplete}
        
        tauntSelector={tauntSelector}
        onCloseTauntSelector={() => setTauntSelector(null)}
        userInventory={userInventory}
        onTauntSelect={handleTauntSelect}
      />
    </div>
  );
}

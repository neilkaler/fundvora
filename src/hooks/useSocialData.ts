import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../services/api';
import { User, UserStats, Transaction, FriendRequest, Challenge, SavingsVault } from '../types';
import { toast } from 'sonner';

export function useSocialData(user: User, userStats: UserStats | null, transactions: Transaction[], onRefresh: () => void) {
  const [friends, setFriends] = useState<User[]>([]);
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [sentRequests, setSentRequests] = useState<FriendRequest[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [crews, setCrews] = useState<any[]>([]);
  const [myCrew, setMyCrew] = useState<any>(null);
  const [crewInvites, setCrewInvites] = useState<any[]>([]);
  const [savingsVaults, setSavingsVaults] = useState<SavingsVault[]>([]);
  const [weeklyRecap, setWeeklyRecap] = useState<any>({
    savings: 0,
    duelsWon: 0,
    rank: '-',
    weekRange: '-'
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingCrews, setLoadingCrews] = useState(false);
  const [referralCode, setReferralCode] = useState('');
  const [userInventory, setUserInventory] = useState<any[]>([]);
  const [crewChat, setCrewChat] = useState<any[]>([]);
  const [crewFeed, setCrewFeed] = useState<any[]>([]);
  
  // Search state
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<User[]>([]);

  const fetchCoreSocialData = useCallback(async (silent = false) => {
    if (!user) return;
    if (!silent) setRefreshing(true);
    try {
      const [fResult, rResult, sResult, cResult, ciResult] = await Promise.allSettled([
        api.social.getFriends(),
        api.social.getRequests(),
        api.social.getSentRequests(),
        api.challenges.list(),
        api.social.getCrewInvites()
      ]);
      
      if (fResult.status === 'fulfilled') setFriends(fResult.value);
      if (rResult.status === 'fulfilled') setRequests(rResult.value);
      if (sResult.status === 'fulfilled') setSentRequests(sResult.value);
      if (cResult.status === 'fulfilled') setChallenges(cResult.value);
      if (ciResult.status === 'fulfilled') setCrewInvites(ciResult.value);
    } catch (err) {
      console.error('Error fetching core social data:', err);
    } finally {
      if (!silent) setRefreshing(false);
    }
  }, [user]);

  const fetchCrewDetails = useCallback(async (crewId: string | number) => {
    try {
      const [chatRes, feedRes] = await Promise.all([
        api.social.getCrewChat(crewId),
        api.social.getCrewFeed(crewId)
      ]);
      setCrewChat(chatRes);
      setCrewFeed(feedRes);
    } catch (err) {
      console.error('Error fetching crew details:', err);
    }
  }, []);

  const fetchEssentialSocialData = useCallback(async () => {
    if (!user) return;
    try {
      const [refResult, recapResult, myCrewResult, vaultResult, invResult] = await Promise.allSettled([
        api.social.getReferralCode(),
        api.social.getWeeklyRecap(),
        api.social.getMyCrew(),
        api.vaults.getSavingsVaults(),
        api.shop.getInventory()
      ]);
      
      if (refResult.status === 'fulfilled') setReferralCode(refResult.value);
      if (recapResult.status === 'fulfilled' && recapResult.value) {
        setWeeklyRecap(recapResult.value);
      }
      
      if (myCrewResult.status === 'fulfilled') {
        setMyCrew(myCrewResult.value);
        if (myCrewResult.value) {
          fetchCrewDetails(myCrewResult.value.id);
        }
      }

      if (vaultResult.status === 'fulfilled') {
        setSavingsVaults(vaultResult.value);
      }
      
      if (invResult.status === 'fulfilled') {
        setUserInventory(invResult.value.filter((i: any) => i.type === 'taunt'));
      }
    } catch (err) {
      console.error('Error fetching essential social data:', err);
    }
  }, [user, fetchCrewDetails]);

  const fetchCrewsData = useCallback(async (force = false) => {
    if (!user || (crews.length > 0 && !force)) return;
    setLoadingCrews(true);
    try {
      const crewResult = await api.social.getCrews();
      setCrews(crewResult);
    } catch (err) {
      console.error('Error fetching crews:', err);
    } finally {
      setLoadingCrews(false);
    }
  }, [user, crews.length]);

  // Actions
  const searchUsers = async (query: string) => {
    if (!query.trim()) return;
    setSearching(true);
    try {
      const results = await api.social.searchUsers(query);
      setSearchResults(results);
    } catch (err) {
      toast.error('Failed to search users');
    } finally {
      setSearching(false);
    }
  };

  const sendFriendRequest = async (userId: string | number) => {
    try {
      await api.social.sendRequest(userId);
      toast.success('Friend request sent!');
      fetchCoreSocialData(true);
    } catch (err) {
      toast.error('Failed to send request');
    }
  };

  const respondToRequest = async (requestId: string | number, status: 'accepted' | 'rejected') => {
    try {
      await api.social.respondToRequest(requestId, status);
      toast.success(`Request ${status}`);
      fetchCoreSocialData(true);
      onRefresh();
    } catch (err) {
      toast.error('Failed to respond to request');
    }
  };

  const cancelRequest = async (requestId: string | number) => {
    try {
      await api.social.cancelRequest(requestId);
      toast.success('Request cancelled');
      fetchCoreSocialData(true);
    } catch (err) {
      toast.error('Failed to cancel request');
    }
  };

  const createChallenge = async (receiverId: string | number, type: string) => {
    try {
      let quizData = null;
      if (type === 'quiz') {
        quizData = {
          questions: [
            { q: "What's the best way to save for a big purchase?", options: ["Credit card", "Savings vault", "Payday loan", "Personal loan"], correct: 1 },
            { q: "What is an emergency fund?", options: ["Money for vacations", "3-6 months of expenses", "A high-risk investment", "A credit line"], correct: 1 },
            { q: "Which of these is a 'need'?", options: ["Netflix", "Rent", "Dining out", "New sneakers"], correct: 1 }
          ]
        };
      }
      
      await api.challenges.create({
        receiver_id: receiverId,
        type: type as any,
        quiz_data: quizData ? JSON.stringify(quizData) : '{}'
      });
      toast.success('Challenge sent!');
      fetchCoreSocialData(true);
    } catch (err) {
      toast.error('Failed to send challenge');
    }
  };

  const startDuel = async (challengeId: string | number) => {
    const challenge = challenges.find(c => c.id === challengeId);
    if (!challenge) return null;

    if (challenge.type === 'quiz') {
      const quizData = JSON.parse(challenge.quiz_data);
      return {
        type: 'quiz',
        data: {
          challengeId,
          questions: quizData.questions,
          currentIndex: 0,
          score: 0
        }
      };
    } else if (challenge.type === 'budget_showdown') {
      return {
        type: 'budget_showdown',
        data: { challengeId }
      };
    } else if (challenge.type === 'survivor') {
      return {
        type: 'survivor',
        data: { challengeId }
      };
    }
    return null;
  };

  const completeChallenge = async (challengeId: string | number, score: number, taunt?: string) => {
    try {
      await api.challenges.complete(challengeId, score, taunt);
      toast.success('Challenge completed!');
      fetchCoreSocialData(true);
      onRefresh();
    } catch (err) {
      toast.error('Failed to complete challenge');
    }
  };

  const joinCrew = async (crewId: string) => {
    try {
      await api.social.joinCrew(crewId);
      toast.success('Joined crew!');
      fetchEssentialSocialData();
    } catch (err) {
      toast.error('Failed to join crew');
    }
  };

  const createCrew = async (name: string, tag: string, motto: string, icon: string, color: string) => {
    try {
      await api.social.createCrew(name, tag, motto, icon, color);
      toast.success('Crew created!');
      fetchEssentialSocialData();
      return true;
    } catch (err) {
      toast.error('Failed to create crew');
      return false;
    }
  };

  const leaveCrew = async () => {
    if (!myCrew) return;
    try {
      await api.social.leaveCrew(myCrew.id);
      toast.success('Left crew');
      setMyCrew(null);
      setCrewChat([]);
      setCrewFeed([]);
    } catch (err) {
      toast.error('Failed to leave crew');
    }
  };

  const updateCrew = async (updates: any) => {
    if (!myCrew) return false;
    try {
      await api.social.updateCrew(myCrew.id, updates);
      toast.success('Crew updated!');
      fetchEssentialSocialData();
      return true;
    } catch (err) {
      toast.error('Failed to update crew');
      return false;
    }
  };

  const respondToCrewInvite = async (inviteId: string | number, status: 'accepted' | 'rejected') => {
    try {
      await api.social.respondToCrewInvite(inviteId, status);
      toast.success(`Invite ${status}`);
      fetchEssentialSocialData();
      fetchCoreSocialData(true);
    } catch (err) {
      toast.error('Failed to respond to invite');
    }
  };

  const inviteToCrew = async (userId: string | number) => {
    if (!myCrew) return;
    try {
      await api.social.inviteToCrew(myCrew.id, userId);
      toast.success('Invite sent!');
    } catch (err) {
      toast.error('Failed to send invite');
    }
  };

  const sendCrewChat = async (message: string) => {
    if (!myCrew || !message.trim()) return;
    try {
      await api.social.sendCrewChat(myCrew.id, message);
      fetchCrewDetails(myCrew.id);
    } catch (err) {
      toast.error('Failed to send message');
    }
  };

  const memberAction = async (userId: string | number, action: 'promote' | 'demote' | 'kick') => {
    if (!myCrew) return;
    try {
      if (action === 'kick') {
        await api.social.kickMember(myCrew.id, userId);
      } else {
        const newRole = action === 'promote' ? 'Executive' : 'Member';
        await api.social.updateMemberRole(myCrew.id, userId, newRole);
      }
      toast.success(`Member ${action}ed`);
      fetchCrewDetails(myCrew.id);
    } catch (err) {
      toast.error(`Failed to ${action} member`);
    }
  };

  const createVault = async (name: string, target: number, deadline: string) => {
    try {
      await api.vaults.createSavingsVault(name, target, 'Trip', deadline);
      toast.success('Vault created!');
      fetchEssentialSocialData();
      return true;
    } catch (err) {
      toast.error('Failed to create vault');
      return false;
    }
  };

  const contributeToVault = async (vaultId: string | number, amount: number) => {
    try {
      await api.vaults.contributeToSavingsVault(vaultId, amount);
      toast.success('Contribution added!');
      fetchEssentialSocialData();
      onRefresh();
      return true;
    } catch (err) {
      toast.error('Failed to contribute');
      return false;
    }
  };

  const deleteChallenge = async (id: string | number) => {
    try {
      await api.challenges.delete(id);
      fetchCoreSocialData(true);
    } catch (err) {
      toast.error('Failed to cancel challenge');
    }
  };

  useEffect(() => {
    const initFetch = async () => {
      setLoading(true);
      await Promise.all([
        fetchCoreSocialData(true),
        fetchEssentialSocialData()
      ]);
      setLoading(false);
    };
    
    initFetch();

    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchCoreSocialData(true);
      }
    }, 30000);
    
    return () => clearInterval(interval);
  }, [fetchCoreSocialData, fetchEssentialSocialData]);

  return {
    friends,
    requests,
    sentRequests,
    challenges,
    crews,
    myCrew,
    crewInvites,
    savingsVaults,
    weeklyRecap,
    loading,
    refreshing,
    loadingCrews,
    referralCode,
    userInventory,
    crewChat,
    crewFeed,
    searching,
    searchResults,
    
    // Actions
    fetchSocialData: fetchCoreSocialData,
    fetchEssentialSocialData,
    fetchCrewsData,
    fetchCrewDetails,
    searchUsers,
    sendFriendRequest,
    respondToRequest,
    cancelRequest,
    createChallenge,
    startDuel,
    completeChallenge,
    joinCrew,
    createCrew,
    leaveCrew,
    updateCrew,
    respondToCrewInvite,
    inviteToCrew,
    sendCrewChat,
    memberAction,
    createVault,
    contributeToVault,
    deleteChallenge
  };
}

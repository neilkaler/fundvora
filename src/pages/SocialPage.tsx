import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import { api } from '../services/api';
import { User, FriendRequest, Challenge, UserStats } from '../types';
import { UserPlus, Check, X, Search, Trophy, Swords, Loader2, MessageSquare, Sparkles, Brain, Zap, Target, Shield, BarChart3, Clock, Activity } from 'lucide-react';
import { DUEL_QUESTIONS } from '../constants/duelQuestions';
import { calculateFinancialMetrics } from '../utils/metrics';
import { Transaction, Goal } from '../types';

export default function SocialPage({ user, userStats, onRefresh }: { user: User, userStats: UserStats | null, onRefresh: () => void }) {
  const [friends, setFriends] = useState<User[]>([]);
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [sentRequests, setSentRequests] = useState<FriendRequest[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [referralCode, setReferralCode] = useState('');
  const [weeklyRecap, setWeeklyRecap] = useState<any>(null);
  const [partnerships, setPartnerships] = useState<any[]>([]);
  const [crews, setCrews] = useState<any[]>([]);
  const [showRecap, setShowRecap] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showPartnershipModal, setShowPartnershipModal] = useState(false);
  const [showCrewModal, setShowCrewModal] = useState(false);
  const [newCrewName, setNewCrewName] = useState('');
  const [partnershipGoal, setPartnershipGoal] = useState(50);
  const [selectedPartnerId, setSelectedPartnerId] = useState('');
  const [activeQuiz, setActiveQuiz] = useState<{
    challengeId: string;
    questions: any[];
    currentIndex: number;
    score: number;
    isSender: boolean;
    friendId?: string;
  } | null>(null);

  const [challengeSelector, setChallengeSelector] = useState<{
    friendId: string;
    friendName: string;
  } | null>(null);

  const [activeBudgetGame, setActiveBudgetGame] = useState<{
    challengeId: string;
    income: number;
    expenses: { name: string; cost: number; priority: 'high' | 'medium' | 'low' }[];
    goals: { name: string; target: number }[];
    timeLeft: number;
    selections: string[];
    isSender: boolean;
  } | null>(null);

  const [activeSurvivor, setActiveSurvivor] = useState<{
    challengeId: string;
    rule: string;
    isSender: boolean;
  } | null>(null);

  useEffect(() => {
    let timer: any;
    if (activeBudgetGame && activeBudgetGame.timeLeft > 0) {
      timer = setInterval(() => {
        setActiveBudgetGame(prev => prev ? { ...prev, timeLeft: prev.timeLeft - 1 } : null);
      }, 1000);
    } else if (activeBudgetGame && activeBudgetGame.timeLeft === 0) {
      handleBudgetSubmit();
    }
    return () => clearInterval(timer);
  }, [activeBudgetGame?.timeLeft]);

  useEffect(() => {
    fetchSocialData();
    // Poll for new requests and challenges every 10 seconds
    const interval = setInterval(fetchSocialData, 10000);
    return () => clearInterval(interval);
  }, []);

  const fetchSocialData = async () => {
    try {
      const [fResult, rResult, sResult, cResult, refResult, recapResult, pResult, crewResult] = await Promise.allSettled([
        api.social.getFriends(),
        api.social.getRequests(),
        api.social.getSentRequests(),
        api.challenges.list(),
        api.social.getReferralCode(),
        api.social.getWeeklyRecap(),
        api.social.getPartnerships(),
        api.social.getCrews()
      ]);
      
      if (fResult.status === 'fulfilled') setFriends(fResult.value);
      if (rResult.status === 'fulfilled') setRequests(rResult.value);
      if (sResult.status === 'fulfilled') setSentRequests(sResult.value);
      if (cResult.status === 'fulfilled') setChallenges(cResult.value);
      if (refResult.status === 'fulfilled') setReferralCode(refResult.value);
      if (recapResult.status === 'fulfilled') setWeeklyRecap(recapResult.value);
      if (pResult.status === 'fulfilled') setPartnerships(pResult.value);
      if (crewResult.status === 'fulfilled') setCrews(crewResult.value);
      
    } catch (err: any) {
      if (err.message?.includes('Lock broken')) {
        console.warn('Supabase lock issue in fetchSocialData. Ignoring...');
        return;
      }
      console.error('Error fetching social data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.length < 2) return;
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
    try {
      await api.social.sendRequest(userId);
      setSearchResults(prev => prev.filter(u => u.id !== userId));
      fetchSocialData();
      alert('Friend request sent!');
    } catch (err: any) {
      alert(err.message);
    }
  };

  const respondToRequest = async (requestId: string, status: 'accepted' | 'rejected') => {
    try {
      await api.social.respondToRequest(requestId, status);
      fetchSocialData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const cancelRequest = async (requestId: string) => {
    try {
      await api.social.cancelRequest(requestId);
      fetchSocialData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const cancelChallenge = async (challengeId: string) => {
    try {
      await api.challenges.delete(challengeId);
      fetchSocialData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const createChallenge = async (friendId: string, type: Challenge['type'] = 'quiz') => {
    // Check daily duel limit
    const today = new Date().toISOString().split('T')[0];
    const isPremium = userStats?.is_premium === 1;
    const limit = isPremium ? 20 : 5;
    const currentCount = userStats?.last_duel_date === today ? (userStats?.daily_duels_count || 0) : 0;

    if (currentCount >= limit) {
      alert(`Daily duel limit reached (${limit} duels). ${isPremium ? 'You have used all your premium duels for today.' : 'Upgrade to Premium for 20 duels a day!'}`);
      return;
    }

    // Check if already have a pending challenge
    const pendingChallenge = challenges.find(c => c.sender_id === user.id && c.status === 'pending' && c.receiver_id === friendId);
    if (pendingChallenge) {
      alert('You already have a pending challenge with this friend.');
      return;
    }

    setSearching(true);
    try {
      let quizData: any = null;
      let senderScore: number | undefined = undefined;

      if (type === 'quiz') {
        const shuffled = [...DUEL_QUESTIONS].sort(() => 0.5 - Math.random());
        quizData = shuffled.slice(0, 5);
      } else if (type === 'spending_audit') {
        // Calculate current discipline score for sender
        const [transactions, goals] = await Promise.all([
          api.transactions.list(),
          api.goals.list()
        ]);
        const metrics = calculateFinancialMetrics(transactions, goals, userStats);
        senderScore = metrics.disciplineIndex.score;
        quizData = { disciplineScore: senderScore };
      } else if (type === 'budget_showdown') {
        // Generate random budget scenario
        quizData = {
          income: Math.floor(Math.random() * 2000) + 3000,
          expenses: [
            { name: 'Rent', cost: 1200, priority: 'high' },
            { name: 'Groceries', cost: 400, priority: 'high' },
            { name: 'Utilities', cost: 200, priority: 'high' },
            { name: 'Netflix', cost: 20, priority: 'low' },
            { name: 'Gym', cost: 50, priority: 'medium' },
            { name: 'Dining Out', cost: 300, priority: 'low' },
            { name: 'Savings', cost: 500, priority: 'high' },
            { name: 'Gaming', cost: 100, priority: 'low' },
          ].sort(() => 0.5 - Math.random()),
          goals: [
            { name: 'Emergency Fund', target: 1000 },
            { name: 'New Laptop', target: 500 },
          ]
        };
      } else if (type === 'survivor') {
        const rules = [
          "No unnecessary spending for 7 days",
          "Save at least $50 this week",
          "No dining out for 5 days",
          "Log every single transaction for 7 days"
        ];
        quizData = { rule: rules[Math.floor(Math.random() * rules.length)] };
      }
      
      await api.challenges.create({
        receiver_id: friendId,
        type,
        quiz_data: quizData,
        sender_score: senderScore
      });
      
      alert('Challenge sent!');
      setChallengeSelector(null);
      fetchSocialData();
    } catch (err: any) {
      alert('Failed to send challenge: ' + err.message);
    } finally {
      setSearching(false);
    }
  };

  const startDuel = async (challengeId: string) => {
    const challenge = challenges.find(c => c.id === challengeId);
    if (!challenge) return;

    try {
      const quizData = JSON.parse(challenge.quiz_data || '{}');
      
      if (challenge.type === 'quiz') {
        setActiveQuiz({
          challengeId,
          questions: quizData,
          currentIndex: 0,
          score: 0,
          isSender: challenge.sender_id === user.id
        });
      } else if (challenge.type === 'spending_audit') {
        // For spending audit, we just calculate the receiver's score and finish
        if (challenge.sender_id === user.id) {
          alert("Waiting for opponent to complete their audit.");
          return;
        }
        
        const [transactions, goals] = await Promise.all([
          api.transactions.list(),
          api.goals.list()
        ]);
        const metrics = calculateFinancialMetrics(transactions, goals, userStats);
        const score = metrics.disciplineIndex.score;
        
        await api.challenges.complete(challengeId, score);
        alert(`Audit complete! Your discipline score: ${score}`);
        fetchSocialData();
        onRefresh();
      } else if (challenge.type === 'budget_showdown') {
        setActiveBudgetGame({
          challengeId,
          income: quizData.income,
          expenses: quizData.expenses,
          goals: quizData.goals,
          timeLeft: 60,
          selections: [],
          isSender: challenge.sender_id === user.id
        });
      } else if (challenge.type === 'survivor') {
        setActiveSurvivor({
          challengeId,
          rule: quizData.rule,
          isSender: challenge.sender_id === user.id
        });
      }
    } catch (err) {
      console.error('Error starting duel:', err);
      alert('Could not start duel');
    }
  };

  const handleBudgetSubmit = async () => {
    if (!activeBudgetGame) return;
    
    // Calculate score based on priorities
    let score = 0;
    const selectedExpenses = activeBudgetGame.expenses.filter(e => activeBudgetGame.selections.includes(e.name));
    const totalCost = selectedExpenses.reduce((acc, e) => acc + e.cost, 0);
    
    if (totalCost <= activeBudgetGame.income) {
      score += 20; // Base score for staying in budget
      selectedExpenses.forEach(e => {
        if (e.priority === 'high') score += 15;
        if (e.priority === 'medium') score += 10;
        if (e.priority === 'low') score += 5;
      });
    } else {
      score = 0; // Over budget
    }

    try {
      await api.challenges.complete(activeBudgetGame.challengeId, score);
      alert(`Budget submitted! Your score: ${score}`);
      fetchSocialData();
      onRefresh();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setActiveBudgetGame(null);
    }
  };

  const handleSurvivorComplete = async (success: boolean) => {
    if (!activeSurvivor) return;
    const score = success ? 100 : 0;
    try {
      await api.challenges.complete(activeSurvivor.challengeId, score);
      alert(success ? "Challenge completed successfully!" : "Challenge failed.");
      fetchSocialData();
      onRefresh();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setActiveSurvivor(null);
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
      // Quiz finished
      try {
        await api.challenges.complete(activeQuiz.challengeId, newScore);
        alert(`Duel finished! Your score: ${newScore}`);
        fetchSocialData();
        onRefresh();
      } catch (err: any) {
        alert(err.message);
      } finally {
        setActiveQuiz(null);
      }
    }
  };

  const handleJoinCrew = async (crewId: string) => {
    try {
      await api.social.joinCrew(crewId);
      fetchSocialData();
      alert('Joined crew!');
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleCreateCrew = async () => {
    if (!newCrewName) return;
    try {
      await api.social.createCrew(newCrewName);
      setNewCrewName('');
      setShowCrewModal(false);
      fetchSocialData();
      alert('Crew created!');
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleCreatePartnership = async () => {
    if (!selectedPartnerId) return;
    try {
      await api.social.createPartnership(selectedPartnerId, partnershipGoal);
      setShowPartnershipModal(false);
      fetchSocialData();
      alert('Partnership request sent!');
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleInvite = async (platform?: string) => {
    const shareUrl = window.location.origin;
    const text = `Join me on FinTeens! Use my referral code ${referralCode} to get a bonus when you start saving. ${shareUrl}`;
    
    if (platform === 'whatsapp') {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`);
    } else if (platform === 'discord') {
      navigator.clipboard.writeText(text);
      alert('Invite link copied! Share it on Discord.');
    } else if (platform === 'copy') {
      navigator.clipboard.writeText(text);
      alert('Referral link copied to clipboard!');
    } else if (navigator.share) {
      try {
        await navigator.share({
          title: 'FinTeens Invite',
          text: text,
          url: shareUrl,
        });
      } catch (err) {
        console.error('Error sharing:', err);
      }
    } else {
      navigator.clipboard.writeText(text);
      alert('Referral link copied to clipboard!');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-gold" size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold text-main-text mb-2">Social Hub</h1>
            <p className="text-muted-text text-sm">Connect with friends and challenge them to financial duels.</p>
          </div>
          <button 
            onClick={() => {
              setLoading(true);
              fetchSocialData();
            }}
            className="p-2 rounded-xl bg-main-text/5 border border-main-text/10 hover:bg-main-text/10 text-muted-text hover:text-main-text transition-all"
            title="Refresh Data"
          >
            <Loader2 className={loading ? "animate-spin" : ""} size={20} />
          </button>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setShowInviteModal(true)}
            className="flex items-center gap-2 glass rounded-2xl px-6 py-3 border border-gold/20 text-gold font-bold hover:bg-gold/10 transition-all"
          >
            <UserPlus size={20} />
            Invite Friends
          </button>
          {weeklyRecap && (
            <button 
              onClick={() => setShowRecap(true)}
              className="flex items-center gap-2 glass rounded-2xl px-6 py-3 border border-emerald-400/20 text-emerald-400 font-bold hover:bg-emerald-400/10 transition-all"
            >
              <Sparkles size={20} />
              Weekly Recap
            </button>
          )}
        </div>
      </div>

      {/* Challenge Type Selector Modal */}
      {challengeSelector && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-main-bg/90 backdrop-blur-md">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass w-full max-w-xl rounded-3xl p-8 relative overflow-hidden"
          >
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-2xl font-display font-bold text-main-text">Challenge {challengeSelector.friendName}</h3>
              <button onClick={() => setChallengeSelector(null)} className="text-muted-text hover:text-main-text">
                <X size={24} />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button
                onClick={() => createChallenge(challengeSelector.friendId, 'quiz')}
                className="p-6 rounded-2xl bg-main-text/5 border border-main-text/10 hover:border-gold/50 transition-all text-left group"
              >
                <Brain className="text-gold mb-4" size={32} />
                <h4 className="text-lg font-bold text-main-text mb-2">Quiz Duel</h4>
                <p className="text-xs text-muted-text">Test your financial knowledge with 5 quick questions.</p>
              </button>

              <button
                onClick={() => createChallenge(challengeSelector.friendId, 'spending_audit')}
                className="p-6 rounded-2xl bg-main-text/5 border border-main-text/10 hover:border-gold/50 transition-all text-left group"
              >
                <Shield className="text-emerald-400 mb-4" size={32} />
                <h4 className="text-lg font-bold text-main-text mb-2">Spending Audit</h4>
                <p className="text-xs text-muted-text">Compare real discipline scores. Highest skill version.</p>
              </button>

              <button
                onClick={() => createChallenge(challengeSelector.friendId, 'budget_showdown')}
                className="p-6 rounded-2xl bg-main-text/5 border border-main-text/10 hover:border-gold/50 transition-all text-left group"
              >
                <BarChart3 className="text-blue-400 mb-4" size={32} />
                <h4 className="text-lg font-bold text-main-text mb-2">Budget Builder</h4>
                <p className="text-xs text-muted-text">Build the best budget in 60 seconds. High pressure!</p>
              </button>

              <button
                onClick={() => createChallenge(challengeSelector.friendId, 'survivor')}
                className="p-6 rounded-2xl bg-main-text/5 border border-main-text/10 hover:border-gold/50 transition-all text-left group"
              >
                <Clock className="text-orange-400 mb-4" size={32} />
                <h4 className="text-lg font-bold text-main-text mb-2">Survivor</h4>
                <p className="text-xs text-muted-text">Stick to a rule for a week. First one to break it loses.</p>
              </button>
            </div>
          </motion.div>
        </div>,
        document.body
      )}

      {/* Budget Showdown Modal */}
      {activeBudgetGame && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-main-bg/90 backdrop-blur-md">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass w-full max-w-2xl rounded-3xl p-8 relative overflow-hidden"
          >
            <div className="flex items-center justify-between mb-8">
              <div>
                <h3 className="text-2xl font-display font-bold text-main-text">Budget Builder Showdown</h3>
                <p className="text-muted-text text-sm">Income: <span className="text-gold font-bold">${activeBudgetGame.income}</span></p>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-text uppercase font-bold tracking-widest">Time Left</p>
                <p className="text-2xl font-display font-bold text-gold">{activeBudgetGame.timeLeft}s</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
              <div>
                <h4 className="text-sm font-bold text-main-text mb-4 uppercase tracking-wider">Available Expenses</h4>
                <div className="space-y-2 max-h-64 overflow-y-auto pr-2">
                  {activeBudgetGame.expenses.map(exp => {
                    const isSelected = activeBudgetGame.selections.includes(exp.name);
                    return (
                      <button
                        key={exp.name}
                        onClick={() => {
                          if (isSelected) {
                            setActiveBudgetGame({
                              ...activeBudgetGame,
                              selections: activeBudgetGame.selections.filter(s => s !== exp.name)
                            });
                          } else {
                            setActiveBudgetGame({
                              ...activeBudgetGame,
                              selections: [...activeBudgetGame.selections, exp.name]
                            });
                          }
                        }}
                        className={`w-full flex items-center justify-between p-3 rounded-xl border transition-all ${
                          isSelected 
                            ? 'bg-gold/20 border-gold text-main-text' 
                            : 'bg-main-text/5 border-main-text/10 text-muted-text hover:border-main-text/30'
                        }`}
                      >
                        <div className="text-left">
                          <p className="text-sm font-bold">{exp.name}</p>
                          <p className="text-[10px] uppercase tracking-widest opacity-60">{exp.priority} priority</p>
                        </div>
                        <p className="font-bold">${exp.cost}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h4 className="text-sm font-bold text-main-text mb-4 uppercase tracking-wider">Summary</h4>
                <div className="glass rounded-2xl p-6 space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-muted-text">Total Cost:</span>
                    <span className={`font-bold ${
                      activeBudgetGame.expenses.filter(e => activeBudgetGame.selections.includes(e.name)).reduce((a, b) => a + b.cost, 0) > activeBudgetGame.income 
                        ? 'text-red-400' 
                        : 'text-emerald-400'
                    }`}>
                      ${activeBudgetGame.expenses.filter(e => activeBudgetGame.selections.includes(e.name)).reduce((a, b) => a + b.cost, 0)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-text">Remaining:</span>
                    <span className="font-bold text-main-text">
                      ${activeBudgetGame.income - activeBudgetGame.expenses.filter(e => activeBudgetGame.selections.includes(e.name)).reduce((a, b) => a + b.cost, 0)}
                    </span>
                  </div>
                  <div className="pt-4 border-t border-main-text/10">
                    <p className="text-[10px] text-muted-text italic">Tip: Prioritize high-priority expenses first to maximize your score!</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-4">
              <button
                onClick={() => setActiveBudgetGame(null)}
                className="flex-1 py-4 rounded-2xl bg-main-text/5 text-muted-text font-bold hover:bg-main-text/10 transition-all"
              >
                Quit
              </button>
              <button
                onClick={handleBudgetSubmit}
                className="flex-[2] py-4 rounded-2xl bg-gold text-navy-900 font-bold hover:opacity-90 transition-all"
              >
                Submit Budget
              </button>
            </div>
          </motion.div>
        </div>,
        document.body
      )}

      {/* Survivor Modal */}
      {activeSurvivor && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-main-bg/90 backdrop-blur-md">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass w-full max-w-md rounded-3xl p-8 relative overflow-hidden text-center"
          >
            <Clock className="text-orange-400 mx-auto mb-6" size={48} />
            <h3 className="text-2xl font-display font-bold text-main-text mb-4">Survivor Challenge</h3>
            <p className="text-muted-text mb-8">This is an asynchronous challenge. You must stick to the following rule:</p>
            
            <div className="bg-orange-400/10 border border-orange-400/20 rounded-2xl p-6 mb-8">
              <p className="text-xl font-bold text-orange-400 leading-tight">
                "{activeSurvivor.rule}"
              </p>
            </div>

            <p className="text-xs text-muted-text mb-8 italic">
              Check back in a week. If you break the rule, you lose. If you stick to it, you win!
            </p>

            <div className="space-y-3">
              <button
                onClick={() => handleSurvivorComplete(true)}
                className="w-full py-4 rounded-2xl bg-emerald-500 text-white font-bold hover:opacity-90 transition-all"
              >
                I Succeeded!
              </button>
              <button
                onClick={() => handleSurvivorComplete(false)}
                className="w-full py-4 rounded-2xl bg-red-500/10 text-red-400 font-bold hover:bg-red-500 hover:text-white transition-all"
              >
                I Failed
              </button>
              <button
                onClick={() => setActiveSurvivor(null)}
                className="w-full py-4 rounded-2xl bg-main-text/5 text-muted-text font-bold hover:bg-main-text/10 transition-all"
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>,
        document.body
      )}

      {/* Quiz Modal */}
      {activeQuiz && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-main-bg/90 backdrop-blur-md">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass w-full max-w-xl rounded-3xl p-8 relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 w-full h-1 bg-main-text/5">
              <motion.div 
                className="h-full bg-gold"
                initial={{ width: 0 }}
                animate={{ width: `${((activeQuiz.currentIndex + 1) / activeQuiz.questions.length) * 100}%` }}
              />
            </div>

            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-2 text-gold">
                <Brain size={20} />
                <span className="text-xs font-bold uppercase tracking-widest">Question {activeQuiz.currentIndex + 1} of {activeQuiz.questions.length}</span>
              </div>
              <div className="text-muted-text text-xs font-bold">Score: {activeQuiz.score}</div>
            </div>

            <h3 className="text-2xl font-display font-bold text-main-text mb-8 leading-tight">
              {activeQuiz.questions[activeQuiz.currentIndex].q}
            </h3>

            <div className="space-y-3">
              {activeQuiz.questions[activeQuiz.currentIndex].a.map((option: string, idx: number) => (
                <button
                  key={idx}
                  onClick={() => handleQuizAnswer(idx)}
                  className="w-full text-left p-4 rounded-2xl bg-main-text/5 border border-main-text/10 hover:bg-gold hover:text-navy-900 hover:border-gold transition-all group flex items-center justify-between text-main-text"
                >
                  <span className="font-medium">{option}</span>
                  <Sparkles size={16} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
              ))}
            </div>

            <button 
              onClick={() => setActiveQuiz(null)}
              className="mt-8 w-full text-center text-muted-text/20 hover:text-main-text transition-colors text-xs"
            >
              Cancel Duel
            </button>
          </motion.div>
        </div>,
        document.body
      )}

      {/* Invite Modal */}
      {showInviteModal && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-main-bg/90 backdrop-blur-md">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass w-full max-w-md rounded-3xl p-8 relative overflow-hidden"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-display font-bold text-main-text">Invite Friends</h3>
              <button onClick={() => setShowInviteModal(false)} className="text-muted-text hover:text-main-text">
                <X size={24} />
              </button>
            </div>
            <p className="text-muted-text text-sm mb-8">Share your referral code and earn <span className="text-gold font-bold">200 XP</span> when they log their first transaction!</p>
            
            <div className="bg-main-text/5 border border-main-text/10 rounded-2xl p-6 mb-8 text-center">
              <p className="text-xs text-muted-text uppercase font-bold tracking-widest mb-2">Your Referral Code</p>
              <p className="text-3xl font-display font-bold text-gold tracking-tighter">{referralCode}</p>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <button 
                onClick={() => handleInvite('whatsapp')}
                className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-[#25D366]/10 border border-[#25D366]/20 hover:bg-[#25D366]/20 transition-all"
              >
                <div className="w-10 h-10 rounded-full bg-[#25D366] flex items-center justify-center text-white">
                  <MessageSquare size={20} />
                </div>
                <span className="text-xs font-bold text-main-text">WhatsApp</span>
              </button>
              <button 
                onClick={() => handleInvite('copy')}
                className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-gold/10 border border-gold/20 hover:bg-gold/20 transition-all"
              >
                <div className="w-10 h-10 rounded-full bg-gold flex items-center justify-center text-navy-900">
                  <Target size={20} />
                </div>
                <span className="text-xs font-bold text-main-text">Copy Link</span>
              </button>
            </div>

            <button 
              onClick={() => handleInvite()}
              className="w-full py-4 rounded-2xl bg-main-text text-main-bg font-bold hover:opacity-90 transition-all"
            >
              More Options
            </button>
          </motion.div>
        </div>,
        document.body
      )}

      {/* Weekly Recap Modal */}
      {showRecap && weeklyRecap && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-main-bg/90 backdrop-blur-md">
          <motion.div 
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="glass w-full max-w-md rounded-3xl p-8 relative overflow-hidden text-center"
          >
            <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-gold via-emerald-400 to-blue-400" />
            <Sparkles className="text-gold mx-auto mb-6" size={48} />
            <h3 className="text-2xl font-display font-bold text-main-text mb-2">Weekly Recap</h3>
            <p className="text-muted-text text-sm mb-8">Week ending {weeklyRecap.weekEnding}</p>

            <div className="space-y-4 mb-8">
              <div className="flex items-center justify-between p-4 bg-emerald-400/10 rounded-2xl border border-emerald-400/20">
                <div className="flex items-center gap-3">
                  <Target className="text-emerald-400" size={24} />
                  <span className="text-main-text font-bold">Total Savings</span>
                </div>
                <span className="text-xl font-display font-bold text-emerald-400">${weeklyRecap.savings}</span>
              </div>
              <div className="flex items-center justify-between p-4 bg-gold/10 rounded-2xl border border-gold/20">
                <div className="flex items-center gap-3">
                  <Swords className="text-gold" size={24} />
                  <span className="text-main-text font-bold">Duels Won</span>
                </div>
                <span className="text-xl font-display font-bold text-gold">{weeklyRecap.duelsWon}</span>
              </div>
              <div className="flex items-center justify-between p-4 bg-blue-400/10 rounded-2xl border border-blue-400/20">
                <div className="flex items-center gap-3">
                  <Trophy className="text-blue-400" size={24} />
                  <span className="text-main-text font-bold">Friend Rank</span>
                </div>
                <span className="text-xl font-display font-bold text-blue-400">#{weeklyRecap.rank}</span>
              </div>
            </div>

            <p className="text-xs text-muted-text mb-8 italic">"You're in the top 5% of savers this week! Keep that energy."</p>

            <div className="flex gap-4">
              <button 
                onClick={() => setShowRecap(false)}
                className="flex-1 py-4 rounded-2xl bg-main-text/5 text-muted-text font-bold hover:bg-main-text/10 transition-all"
              >
                Close
              </button>
              <button 
                onClick={() => alert('Recap image generated! (Mock)')}
                className="flex-1 py-4 rounded-2xl bg-gold text-navy-900 font-bold hover:opacity-90 transition-all"
              >
                Share Card
              </button>
            </div>
          </motion.div>
        </div>,
        document.body
      )}

      {/* Partnership Modal */}
      {showPartnershipModal && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-main-bg/90 backdrop-blur-md">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass w-full max-w-md rounded-3xl p-8 relative overflow-hidden"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-display font-bold text-main-text">New Partnership</h3>
              <button onClick={() => setShowPartnershipModal(false)} className="text-muted-text hover:text-main-text">
                <X size={24} />
              </button>
            </div>
            
            <div className="space-y-6">
              <div>
                <label className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-2">Select Partner</label>
                <select 
                  value={selectedPartnerId}
                  onChange={(e) => setSelectedPartnerId(e.target.value)}
                  className="w-full bg-main-text/5 border border-main-text/10 rounded-xl px-4 py-3 text-main-text focus:outline-none focus:border-gold/50"
                >
                  <option value="">Choose a friend...</option>
                  {friends.map(f => (
                    <option key={f.id} value={f.id}>{f.username}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-2">Monthly Savings Goal ($)</label>
                <input 
                  type="number"
                  value={partnershipGoal}
                  onChange={(e) => setPartnershipGoal(Number(e.target.value))}
                  className="w-full bg-main-text/5 border border-main-text/10 rounded-xl px-4 py-3 text-main-text focus:outline-none focus:border-gold/50"
                />
              </div>

              <button 
                onClick={handleCreatePartnership}
                disabled={!selectedPartnerId}
                className="w-full py-4 rounded-2xl bg-gold text-navy-900 font-bold hover:opacity-90 transition-all disabled:opacity-50"
              >
                Send Request
              </button>
            </div>
          </motion.div>
        </div>,
        document.body
      )}

      {/* Crew Modal */}
      {showCrewModal && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-main-bg/90 backdrop-blur-md">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass w-full max-w-md rounded-3xl p-8 relative overflow-hidden"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-display font-bold text-main-text">Create a Crew</h3>
              <button onClick={() => setShowCrewModal(false)} className="text-muted-text hover:text-main-text">
                <X size={24} />
              </button>
            </div>
            
            <div className="space-y-6">
              <div>
                <label className="block text-xs font-bold text-muted-text uppercase tracking-widest mb-2">Crew Name</label>
                <input 
                  type="text"
                  value={newCrewName}
                  onChange={(e) => setNewCrewName(e.target.value)}
                  placeholder="e.g. The Broke Boys"
                  className="w-full bg-main-text/5 border border-main-text/10 rounded-xl px-4 py-3 text-main-text focus:outline-none focus:border-gold/50"
                />
              </div>

              <button 
                onClick={handleCreateCrew}
                disabled={!newCrewName}
                className="w-full py-4 rounded-2xl bg-gold text-navy-900 font-bold hover:opacity-90 transition-all disabled:opacity-50"
              >
                Form Crew
              </button>
            </div>
          </motion.div>
        </div>,
        document.body
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Search & Friends */}
        <div className="lg:col-span-2 space-y-8">
          {/* Search Section */}
          <section className="glass rounded-3xl p-6">
            <h2 className="text-xl font-bold text-main-text mb-4 flex items-center gap-2">
              <Search size={20} className="text-gold" />
              Find Friends
            </h2>
            <form onSubmit={handleSearch} className="flex gap-2 mb-6">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by username or email..."
                className="flex-1 bg-main-text/5 border border-main-text/10 rounded-xl px-4 py-2 focus:outline-none focus:border-gold/50 text-main-text"
              />
              <button
                type="submit"
                disabled={searching}
                className="bg-gold text-navy-900 px-6 py-2 rounded-xl font-bold hover:opacity-90 transition-all disabled:opacity-50"
              >
                {searching ? <Loader2 className="animate-spin" size={20} /> : 'Search'}
              </button>
            </form>

            {searchResults.length > 0 ? (
              <div className="space-y-3">
                {searchResults.map(user => (
                  <div key={user.id} className="flex items-center justify-between p-4 bg-main-text/5 rounded-2xl border border-main-text/5">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-gold/10 flex items-center justify-center text-xl select-none">
                        {user.current_avatar || '🦁'}
                      </div>
                      <div>
                        <p className="text-main-text font-medium">{user.username}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => sendFriendRequest(user.id)}
                      className="flex items-center gap-2 text-xs font-bold bg-main-text/10 hover:bg-gold hover:text-navy-900 px-4 py-2 rounded-lg transition-all text-main-text hover:text-navy-900"
                    >
                      <UserPlus size={14} />
                      Add Friend
                    </button>
                  </div>
                ))}
              </div>
            ) : searchQuery.length >= 1 && !searching && (
              <p className="text-muted-text text-sm text-center py-4">No users found matching "{searchQuery}"</p>
            )}
          </section>

          {/* Friends List */}
          <section className="glass rounded-3xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-main-text flex items-center gap-2">
                <MessageSquare size={20} className="text-gold" />
                My Friends
              </h2>
              {friends.length === 0 && (
                <button 
                  onClick={() => {
                    const searchInput = document.querySelector('input[placeholder*="Search by username"]') as HTMLInputElement;
                    if (searchInput) {
                      searchInput.focus();
                      searchInput.scrollIntoView({ behavior: 'smooth' });
                    }
                  }}
                  className="text-xs font-bold text-gold hover:underline"
                >
                  + Add New Friends
                </button>
              )}
            </div>
            {friends.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-text text-sm mb-4">No friends yet. Start searching!</p>
                <button 
                  onClick={() => {
                    const searchInput = document.querySelector('input[placeholder*="Search by username"]') as HTMLInputElement;
                    if (searchInput) {
                      searchInput.focus();
                      searchInput.scrollIntoView({ behavior: 'smooth' });
                    }
                  }}
                  className="bg-gold text-navy-900 px-6 py-2 rounded-xl font-bold hover:opacity-90 transition-all"
                >
                  + Add New Friends
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {friends.map(friend => (
                  <div key={friend.id} className="p-4 bg-main-text/5 rounded-2xl border border-main-text/5 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-gold/10 flex items-center justify-center text-xl select-none">
                        {friend.current_avatar || '🦁'}
                      </div>
                      <div>
                        <p className="text-main-text font-medium">{friend.username}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setChallengeSelector({ friendId: friend.id as string, friendName: friend.username })}
                      className="flex items-center gap-2 text-xs font-bold bg-gold/20 text-gold hover:bg-gold hover:text-navy-900 px-4 py-2 rounded-lg transition-all"
                    >
                      <Swords size={14} />
                      Challenge
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Requests & Challenges */}
        <div className="space-y-8">
          {/* Pending Requests */}
          <section className="glass rounded-3xl p-6">
            <h2 className="text-xl font-bold text-main-text mb-4 flex items-center gap-2">
              <UserPlus size={20} className="text-gold" />
              Incoming Requests
            </h2>
            {requests.length === 0 ? (
              <p className="text-muted-text text-sm text-center py-4">No incoming requests</p>
            ) : (
              <div className="space-y-3">
                {requests.map(req => (
                  <div key={req.id} className="p-3 bg-main-text/5 rounded-xl border border-main-text/5 flex items-center justify-between">
                    <span className="text-main-text text-sm font-medium">{req.sender_username}</span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => respondToRequest(req.id, 'accepted')}
                        className="p-2 bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500 hover:text-white rounded-lg transition-all"
                      >
                        <Check size={16} />
                      </button>
                      <button
                        onClick={() => respondToRequest(req.id, 'rejected')}
                        className="p-2 bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white rounded-lg transition-all"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Sent Requests */}
          {sentRequests.length > 0 && (
            <section className="glass rounded-3xl p-6">
              <h2 className="text-xl font-bold text-main-text mb-4 flex items-center gap-2">
                <Sparkles size={20} className="text-gold" />
                Sent Requests
              </h2>
              <div className="space-y-3">
                {sentRequests.map(req => (
                  <div key={req.id} className="p-3 bg-main-text/5 rounded-xl border border-main-text/5 flex items-center justify-between">
                    <span className="text-main-text text-sm font-medium">{req.receiver_username}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-[10px] font-bold text-muted-text uppercase tracking-widest">Pending</span>
                      <button
                        onClick={() => cancelRequest(req.id)}
                        className="p-1.5 bg-main-text/5 text-muted-text hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all"
                        title="Cancel Request"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Active Duels (Quiz) */}
          <section className="glass rounded-3xl p-6">
            <h2 className="text-xl font-bold text-main-text mb-4 flex items-center gap-2">
              <Swords size={20} className="text-gold" />
              Active Duels
            </h2>
            {challenges.filter(c => c.status === 'pending' && c.type === 'quiz').length === 0 ? (
              <p className="text-muted-text text-sm text-center py-4">No active duels</p>
            ) : (
              <div className="space-y-4">
                {challenges.filter(c => c.status === 'pending' && c.type === 'quiz').map(challenge => {
                  const isSender = challenge.sender_id === user.id;
                  const myScore = isSender ? challenge.sender_score : challenge.receiver_score;
                  const hasFinished = myScore !== null && myScore !== undefined;

                  return (
                    <div key={challenge.id} className="p-4 bg-main-text/5 rounded-2xl border border-main-text/5 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-gold uppercase tracking-wider">
                          Quiz Duel
                        </span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full ${hasFinished ? 'bg-emerald-500/20 text-emerald-400' : 'bg-gold/20 text-gold'}`}>
                          {hasFinished ? 'Waiting for opponent' : 'Pending'}
                        </span>
                        {isSender && !hasFinished && (
                          <button
                            onClick={() => cancelChallenge(challenge.id)}
                            className="p-1 text-muted-text hover:text-red-400 transition-colors"
                            title="Cancel Challenge"
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>
                      <p className="text-sm text-main-text">
                        {challenge.sender_username} vs {challenge.receiver_username}
                      </p>
                      {!hasFinished && (
                        <button
                          onClick={() => startDuel(challenge.id)}
                          className="w-full bg-gold text-navy-900 text-xs font-bold py-2 rounded-lg transition-all hover:opacity-90"
                        >
                          Start Duel
                        </button>
                      )}
                      {hasFinished && (
                        <div className="text-center py-2 text-xs text-muted-text italic">
                          Your Score: {myScore}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Active Social Challenges (Audit, Budget, Survivor) */}
          <section className="glass rounded-3xl p-6">
            <h2 className="text-xl font-bold text-main-text mb-4 flex items-center gap-2">
              <Target size={20} className="text-gold" />
              Social Challenges
            </h2>
            {challenges.filter(c => c.status === 'pending' && c.type !== 'quiz').length === 0 ? (
              <p className="text-muted-text text-sm text-center py-4">No active challenges</p>
            ) : (
              <div className="space-y-4">
                {challenges.filter(c => c.status === 'pending' && c.type !== 'quiz').map(challenge => {
                  const isSender = challenge.sender_id === user.id;
                  const myScore = isSender ? challenge.sender_score : challenge.receiver_score;
                  const hasFinished = myScore !== null && myScore !== undefined;

                  const typeLabel = challenge.type === 'spending_audit' ? 'Spending Audit' : 
                                   challenge.type === 'budget_showdown' ? 'Budget Builder' : 'Survivor';
                  
                  const TypeIcon = challenge.type === 'spending_audit' ? Shield : 
                                  challenge.type === 'budget_showdown' ? BarChart3 : Clock;

                  return (
                    <div key={challenge.id} className="p-4 bg-main-text/5 rounded-2xl border border-main-text/5 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <TypeIcon size={14} className="text-gold" />
                          <span className="text-xs font-bold text-gold uppercase tracking-wider">
                            {typeLabel}
                          </span>
                        </div>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full ${hasFinished ? 'bg-emerald-500/20 text-emerald-400' : 'bg-gold/20 text-gold'}`}>
                          {hasFinished ? 'Waiting for opponent' : 'Pending'}
                        </span>
                        {isSender && !hasFinished && (
                          <button
                            onClick={() => cancelChallenge(challenge.id)}
                            className="p-1 text-muted-text hover:text-red-400 transition-colors"
                            title="Cancel Challenge"
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>
                      <p className="text-sm text-main-text">
                        {challenge.sender_username} vs {challenge.receiver_username}
                      </p>
                      {!hasFinished && (
                        <button
                          onClick={() => startDuel(challenge.id)}
                          className="w-full bg-gold text-navy-900 text-xs font-bold py-2 rounded-lg transition-all hover:opacity-90"
                        >
                          Play Challenge
                        </button>
                      )}
                      {hasFinished && (
                        <div className="text-center py-2 text-xs text-muted-text italic">
                          Your Score: {myScore}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Duel History */}
          <section className="glass rounded-3xl p-6">
            <h2 className="text-xl font-bold text-main-text mb-4 flex items-center gap-2">
              <Trophy size={20} className="text-gold" />
              Duel History
            </h2>
            {challenges.filter(c => c.status === 'completed' && c.type === 'quiz').length === 0 ? (
              <p className="text-muted-text text-sm text-center py-4">No completed duels yet</p>
            ) : (
              <div className="space-y-4">
                {challenges.filter(c => c.status === 'completed' && c.type === 'quiz').map(challenge => {
                  const isWinner = (challenge.sender_score || 0) > (challenge.receiver_score || 0) 
                    ? challenge.sender_username 
                    : (challenge.receiver_score || 0) > (challenge.sender_score || 0)
                      ? challenge.receiver_username
                      : 'Draw';
                  
                  return (
                    <div key={challenge.id} className="p-4 bg-main-text/5 rounded-2xl border border-main-text/5 space-y-2">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-bold text-muted-text uppercase tracking-widest">
                          {new Date(challenge.completed_at!).toLocaleDateString()}
                        </span>
                        {isWinner !== 'Draw' && (
                          <div className="flex items-center gap-1 text-emerald-400 text-[10px] font-bold uppercase">
                            <Trophy size={10} />
                            Winner: {isWinner}
                          </div>
                        )}
                        {isWinner === 'Draw' && (
                          <span className="text-muted-text text-[10px] font-bold uppercase">Draw</span>
                        )}
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="text-center flex-1">
                          <p className="text-xs text-muted-text mb-1">{challenge.sender_username}</p>
                          <p className="text-lg font-display font-bold text-main-text">{challenge.sender_score}</p>
                        </div>
                        <div className="px-4 text-muted-text/20 font-bold italic">VS</div>
                        <div className="text-center flex-1">
                          <p className="text-xs text-muted-text mb-1">{challenge.receiver_username}</p>
                          <p className="text-lg font-display font-bold text-main-text">{challenge.receiver_score}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Social Challenge History */}
          <section className="glass rounded-3xl p-6">
            <h2 className="text-xl font-bold text-main-text mb-4 flex items-center gap-2">
              <Activity size={20} className="text-gold" />
              Challenge History
            </h2>
            {challenges.filter(c => c.status === 'completed' && c.type !== 'quiz').length === 0 ? (
              <p className="text-muted-text text-sm text-center py-4">No completed challenges yet</p>
            ) : (
              <div className="space-y-4">
                {challenges.filter(c => c.status === 'completed' && c.type !== 'quiz').map(challenge => {
                  const isWinner = (challenge.sender_score || 0) > (challenge.receiver_score || 0) 
                    ? challenge.sender_username 
                    : (challenge.receiver_score || 0) > (challenge.sender_score || 0)
                      ? challenge.receiver_username
                      : 'Draw';

                  const typeLabel = challenge.type === 'spending_audit' ? 'Spending Audit' : 
                                   challenge.type === 'budget_showdown' ? 'Budget Builder' : 'Survivor';
                  
                  return (
                    <div key={challenge.id} className="p-4 bg-main-text/5 rounded-2xl border border-main-text/5 space-y-2">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-bold text-gold uppercase tracking-widest">
                          {typeLabel}
                        </span>
                        <span className="text-[10px] font-bold text-muted-text uppercase tracking-widest">
                          {new Date(challenge.completed_at!).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mb-1">
                        {isWinner !== 'Draw' && (
                          <div className="flex items-center gap-1 text-emerald-400 text-[10px] font-bold uppercase">
                            <Trophy size={10} />
                            Winner: {isWinner}
                          </div>
                        )}
                        {isWinner === 'Draw' && (
                          <span className="text-muted-text text-[10px] font-bold uppercase">Draw</span>
                        )}
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="text-center flex-1">
                          <p className="text-xs text-muted-text mb-1">{challenge.sender_username}</p>
                          <p className="text-lg font-display font-bold text-main-text">{challenge.sender_score}</p>
                        </div>
                        <div className="px-4 text-muted-text/20 font-bold italic">VS</div>
                        <div className="text-center flex-1">
                          <p className="text-xs text-muted-text mb-1">{challenge.receiver_username}</p>
                          <p className="text-lg font-display font-bold text-main-text">{challenge.receiver_score}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
          {/* Accountability Partnerships */}
          <section className="glass rounded-3xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-main-text flex items-center gap-2">
                <Shield size={20} className="text-emerald-400" />
                Accountability Partners
              </h2>
              <button 
                onClick={() => setShowPartnershipModal(true)}
                className="text-xs font-bold text-emerald-400 hover:underline"
              >
                + New Partner
              </button>
            </div>
            {partnerships.length === 0 ? (
              <p className="text-muted-text text-sm text-center py-4">No active partnerships. Pair up to save together!</p>
            ) : (
              <div className="space-y-4">
                {partnerships.map(p => (
                  <div key={p.id} className="p-4 bg-main-text/5 rounded-2xl border border-main-text/5">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-emerald-400/10 flex items-center justify-center text-sm">
                          {p.partner?.current_avatar || '🦁'}
                        </div>
                        <span className="text-main-text font-bold">{p.partner?.username}</span>
                      </div>
                      <span className="text-xs font-bold text-emerald-400 uppercase tracking-widest">{p.status}</span>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between text-[10px] text-muted-text uppercase font-bold tracking-widest">
                        <span>Progress</span>
                        <span>Goal: ${p.goal_amount}</span>
                      </div>
                      <div className="h-2 bg-main-text/5 rounded-full overflow-hidden">
                        <motion.div 
                          className="h-full bg-emerald-400"
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.min((p.current_progress / p.goal_amount) * 100, 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Crews */}
          <section className="glass rounded-3xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-main-text flex items-center gap-2">
                <Trophy size={20} className="text-blue-400" />
                Crews
              </h2>
              <button 
                onClick={() => setShowCrewModal(true)}
                className="text-xs font-bold text-blue-400 hover:underline"
              >
                + Create Crew
              </button>
            </div>
            {crews.length === 0 ? (
              <p className="text-muted-text text-sm text-center py-4">No crews found. Join or create one!</p>
            ) : (
              <div className="space-y-4">
                {crews.map(crew => (
                  <div key={crew.id} className="p-4 bg-main-text/5 rounded-2xl border border-main-text/5 flex items-center justify-between">
                    <div>
                      <h4 className="text-main-text font-bold">{crew.name}</h4>
                      <p className="text-[10px] text-muted-text uppercase font-bold tracking-widest">
                        {crew.members?.length || 0} Members • Streak: {crew.streak || 0} 🔥
                      </p>
                    </div>
                    {!crew.members?.some((m: any) => m.user_id === user.id) && (
                      <button 
                        onClick={() => handleJoinCrew(crew.id)}
                        className="text-xs font-bold bg-blue-400/10 text-blue-400 hover:bg-blue-400 hover:text-white px-4 py-2 rounded-lg transition-all"
                      >
                        Join
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import { api } from '../services/api';
import { User, FriendRequest, Challenge, UserStats } from '../types';
import { UserPlus, Check, X, Search, Trophy, Swords, Loader2, MessageSquare, Sparkles, Brain, Zap } from 'lucide-react';
import { DUEL_QUESTIONS } from '../constants/duelQuestions';

export default function SocialPage({ user, userStats, onRefresh }: { user: User, userStats: UserStats | null, onRefresh: () => void }) {
  const [friends, setFriends] = useState<User[]>([]);
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [sentRequests, setSentRequests] = useState<FriendRequest[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [activeQuiz, setActiveQuiz] = useState<{
    challengeId: string;
    questions: any[];
    currentIndex: number;
    score: number;
    isSender: boolean;
    friendId?: string;
  } | null>(null);

  useEffect(() => {
    fetchSocialData();
    // Poll for new requests and challenges every 10 seconds
    const interval = setInterval(fetchSocialData, 10000);
    return () => clearInterval(interval);
  }, []);

  const fetchSocialData = async () => {
    try {
      const [fResult, rResult, sResult, cResult] = await Promise.allSettled([
        api.social.getFriends(),
        api.social.getRequests(),
        api.social.getSentRequests(),
        api.challenges.list()
      ]);
      
      if (fResult.status === 'fulfilled') setFriends(fResult.value);
      if (rResult.status === 'fulfilled') setRequests(rResult.value);
      if (sResult.status === 'fulfilled') setSentRequests(sResult.value);
      if (cResult.status === 'fulfilled') setChallenges(cResult.value);
      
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

  const createChallenge = async (friendId: string) => {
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
    const pendingChallenge = challenges.find(c => c.sender_id === user.id && c.status === 'pending');
    if (pendingChallenge) {
      alert('You already have a pending challenge. Please wait for it to be completed or cancelled before sending another one.');
      return;
    }

    setSearching(true);
    try {
      // Pick 5 random questions from DUEL_QUESTIONS
      const shuffled = [...DUEL_QUESTIONS].sort(() => 0.5 - Math.random());
      const quizData = shuffled.slice(0, 5);
      
      await api.challenges.create({
        receiver_id: friendId,
        type: 'quiz',
        quiz_data: quizData
      });
      
      alert('Challenge sent! You can start the duel from the Active Duels list.');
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
      const quizData = JSON.parse(challenge.quiz_data || '[]');
      setActiveQuiz({
        challengeId,
        questions: quizData,
        currentIndex: 0,
        score: 0,
        isSender: challenge.sender_id === user.id
      });
    } catch (err) {
      console.error('Error parsing quiz data:', err);
      alert('Could not start quiz');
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
          <div className="flex items-center space-x-4 glass rounded-2xl px-6 py-3 border border-gold/20">
            <Swords className="text-gold" size={24} />
            <div>
              <p className="text-xs text-muted-text uppercase font-bold tracking-wider">Duels</p>
              <p className="text-xl font-display font-bold text-gold">
                {userStats?.last_duel_date === new Date().toISOString().split('T')[0] ? userStats?.daily_duels_count || 0 : 0}
                <span className="text-sm text-muted-text ml-1">/ {userStats?.is_premium === 1 ? 20 : 5}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-4 glass rounded-2xl px-6 py-3 border border-gold/20">
            <Zap className="text-gold" size={24} />
            <div>
              <p className="text-xs text-muted-text uppercase font-bold tracking-wider">XP</p>
              <p className="text-xl font-display font-bold text-gold">{userStats?.xp || 0}</p>
            </div>
          </div>
        </div>
      </div>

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
            <h2 className="text-xl font-bold text-main-text mb-4 flex items-center gap-2">
              <MessageSquare size={20} className="text-gold" />
              My Friends
            </h2>
            {friends.length === 0 ? (
              <p className="text-muted-text text-sm text-center py-8">No friends yet. Start searching!</p>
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
                      onClick={() => createChallenge(friend.id)}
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

          {/* Active Challenges */}
          <section className="glass rounded-3xl p-6">
            <h2 className="text-xl font-bold text-main-text mb-4 flex items-center gap-2">
              <Swords size={20} className="text-gold" />
              Active Duels
            </h2>
            {challenges.filter(c => c.status === 'pending').length === 0 ? (
              <p className="text-muted-text text-sm text-center py-4">No active duels</p>
            ) : (
              <div className="space-y-4">
                {challenges.filter(c => c.status === 'pending').map(challenge => {
                  const isSender = challenge.sender_id === user.id;
                  const myScore = isSender ? challenge.sender_score : challenge.receiver_score;
                  const hasFinished = myScore !== null && myScore !== undefined;

                  return (
                    <div key={challenge.id} className="p-4 bg-main-text/5 rounded-2xl border border-main-text/5 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-gold uppercase tracking-wider">
                          {challenge.type} Duel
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

          {/* Duel History */}
          <section className="glass rounded-3xl p-6">
            <h2 className="text-xl font-bold text-main-text mb-4 flex items-center gap-2">
              <Trophy size={20} className="text-gold" />
              Duel History
            </h2>
            {challenges.filter(c => c.status === 'completed').length === 0 ? (
              <p className="text-muted-text text-sm text-center py-4">No completed duels yet</p>
            ) : (
              <div className="space-y-4">
                {challenges.filter(c => c.status === 'completed').map(challenge => {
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
        </div>
      </div>
    </div>
  );
}

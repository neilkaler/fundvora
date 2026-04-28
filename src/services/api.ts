import { AuthResponse, Goal, Transaction, User, Alert, Badge, UserStats, FriendRequest, Challenge, ShopItem } from "../types";
import { supabaseService } from "./supabaseService";
import { safeFetch } from "./fetchUtils";
import { firebaseSocialService } from "./firebaseSocialService";

const API_BASE = "/api";

const isSupabaseConfigured = !!(import.meta as any).env?.VITE_SUPABASE_URL && 
                           !!(import.meta as any).env?.VITE_SUPABASE_ANON_KEY &&
                           (import.meta as any).env?.VITE_SUPABASE_URL.startsWith('http');

const getHeaders = (isPost = false) => {
  const token = localStorage.getItem("fundvora_token");
  return {
    ...(isPost ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const handleResponse = async (res: Response) => {
  if (res.status === 401 || res.status === 403) {
    const isAuthPath = res.url.includes('/auth/login') || res.url.includes('/auth/signup');
    const hasToken = !!localStorage.getItem("fundvora_token");
    
    // If it's a 403, it might be a temporary proxy issue or a real forbidden error
    const text = await res.clone().text();
    const isProxyError = text.includes('<html>') || 
                        text.includes('nginx') || 
                        text.includes('Cloudflare') || 
                        text.includes('Vercel') ||
                        text.includes('Bad Gateway') ||
                        text.includes('Gateway Timeout') ||
                        text.includes('Service Unavailable') ||
                        res.status >= 500;

    if (!isAuthPath && hasToken && !isProxyError && res.status !== 403) {
      console.warn(`${res.status} Unauthorized/Forbidden detected on protected route. Clearing session...`);
      localStorage.removeItem("fundvora_token");
      localStorage.removeItem("fundvora_user");
      localStorage.removeItem("fundvora_user_stats");
      localStorage.removeItem("fundvora_active_page");
      throw new Error("Session expired. Please log in again.");
    }
    
    if (isProxyError || res.status >= 500) {
      throw new Error("Connection unstable. The server is temporarily unreachable (Code: " + res.status + ")");
    }
  }

  if (!res.ok) {
    const text = await res.text();
    
    // Handle the 'Lock broken' error gracefully if it somehow comes from the server or proxy
    if (text.includes("Lock broken by another request")) {
      console.warn("Lock issue detected in response. Ignoring...");
      return null;
    }

    // Check if it's a 403 Forbidden HTML page
    if (res.status === 403 && text.includes('<title>403 Forbidden</title>')) {
      throw new Error('Error 403: Forbidden. Your session may have expired.');
    }
    
    try {
      const json = JSON.parse(text);
      let errorMsg = json.error || json.message || (typeof json === 'string' ? json : text);
      
      // Map common auth errors to a consistent message
      if (errorMsg.includes("Auth session missing") || errorMsg.includes("JWT expired") || errorMsg.includes("invalid claim") || errorMsg.includes("session_not_found") || errorMsg.includes("Invalid Refresh Token")) {
        errorMsg = "Session expired. Please log in again.";
      }
      
      throw new Error(errorMsg);
    } catch (e: any) {
      if (e instanceof SyntaxError) {
        // If not JSON, strip HTML tags if it looks like an HTML error page
        const cleanText = text.replace(/<[^>]*>?/gm, '').trim().substring(0, 100);
        throw new Error(cleanText || `Error ${res.status}: Request failed`);
      }
      throw e;
    }
  }
  const contentType = res.headers.get("content-type");
  if (contentType && contentType.includes("application/json")) {
    const text = await res.text();
    if (!text) throw new Error("Empty JSON response from server");
    return JSON.parse(text);
  }
  throw new Error(`Unexpected response format: ${contentType || 'unknown'}`);
};

export const api = {
  auth: {
    signup: (data: any) => supabaseService.auth.signup(data),
    checkEmailAvailability: async (email: string): Promise<boolean> => {
      try {
        const res = await safeFetch(`${API_BASE}/auth/check-email?email=${encodeURIComponent(email)}`);
        const data = await handleResponse(res);
        return data.available;
      } catch (e) {
        console.error("Email check failed, falling back to client-side check:", e);
        return supabaseService.auth.checkEmailAvailability(email);
      }
    },
    checkUsernameAvailability: async (username: string): Promise<boolean> => {
      try {
        const res = await safeFetch(`${API_BASE}/auth/check-username?username=${encodeURIComponent(username)}`);
        const data = await handleResponse(res);
        return data.available;
      } catch (e) {
        console.error("Username check failed, falling back to client-side check:", e);
        return supabaseService.auth.checkUsernameAvailability(username);
      }
    },
    login: async (data: any): Promise<AuthResponse> => {
      if (isSupabaseConfigured) return supabaseService.auth.login(data);
      const res = await safeFetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      return handleResponse(res);
    },
    me: async (): Promise<{ user: User }> => {
      if (isSupabaseConfigured) return supabaseService.auth.me();
      const res = await safeFetch(`${API_BASE}/auth/me`, { headers: getHeaders() });
      return handleResponse(res);
    },
    updateProfile: async (data: { display_name: string }): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.auth.updateProfile(data);
      const res = await safeFetch(`${API_BASE}/user/profile`, {
        method: "PATCH",
        headers: getHeaders(true),
        body: JSON.stringify(data),
      });
      return handleResponse(res);
    },
    changePassword: async (data: any): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.auth.changePassword(data);
      const res = await safeFetch(`${API_BASE}/user/change-password`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify(data),
      });
      return handleResponse(res);
    },
    deleteAccount: async (data: { password: string }): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.auth.deleteAccount(data);
      const res = await safeFetch(`${API_BASE}/user/delete-account`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify(data),
      });
      return handleResponse(res);
    },
    verifyOtp: async (email: string, token: string, type: 'signup' | 'login' = 'signup'): Promise<AuthResponse> => {
      if (isSupabaseConfigured) return supabaseService.auth.verifyOtp(email, token, type);
      throw new Error("OTP verification is only supported with Supabase.");
    },
    logout: async (): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.auth.logout();
      // For legacy auth, we just clear local storage which is handled in handleLogout
    },
  },
  transactions: {
    list: async (): Promise<Transaction[]> => {
      if (isSupabaseConfigured) return supabaseService.transactions.list();
      const res = await safeFetch(`${API_BASE}/transactions`, { headers: getHeaders() });
      return handleResponse(res);
    },
    create: async (data: Partial<Transaction>): Promise<Transaction> => {
      if (isSupabaseConfigured) return supabaseService.transactions.create(data);
      const res = await safeFetch(`${API_BASE}/transactions`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify(data),
      });
      return handleResponse(res);
    },
    delete: async (id: string | number): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.transactions.delete(id);
      const res = await safeFetch(`${API_BASE}/transactions/${id}`, {
        method: "DELETE",
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
    update: async (id: string | number, data: Partial<Transaction>): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.transactions.update(id, data);
      const res = await safeFetch(`${API_BASE}/transactions/${id}`, {
        method: "PUT",
        headers: getHeaders(true),
        body: JSON.stringify(data),
      });
      return handleResponse(res);
    },
  },
  goals: {
    list: async (): Promise<Goal[]> => {
      if (isSupabaseConfigured) return supabaseService.goals.list();
      const res = await safeFetch(`${API_BASE}/goals`, { headers: getHeaders() });
      return handleResponse(res);
    },
    create: async (data: Partial<Goal>): Promise<Goal> => {
      if (isSupabaseConfigured) return supabaseService.goals.create(data);
      const res = await safeFetch(`${API_BASE}/goals`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify(data),
      });
      return handleResponse(res);
    },
    delete: async (id: string | number): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.goals.delete(id as any);
      const res = await safeFetch(`${API_BASE}/goals/${id}`, {
        method: "DELETE",
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
    updateProgress: async (id: string | number, current_amount: number): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.goals.updateProgress(id as any, current_amount);
      const res = await safeFetch(`${API_BASE}/goals/${id}/progress`, {
        method: "PATCH",
        headers: getHeaders(true),
        body: JSON.stringify({ current_amount }),
      });
      return handleResponse(res);
    },
  },
  alerts: {
    list: async (): Promise<Alert[]> => {
      if (isSupabaseConfigured) return supabaseService.alerts.list();
      const res = await safeFetch(`${API_BASE}/alerts`, { headers: getHeaders() });
      return handleResponse(res);
    },
    create: async (data: Partial<Alert>): Promise<Alert> => {
      if (isSupabaseConfigured) return supabaseService.alerts.create(data);
      const res = await safeFetch(`${API_BASE}/alerts`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify(data),
      });
      return handleResponse(res);
    },
    delete: async (id: string | number): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.alerts.delete(id);
      const res = await safeFetch(`${API_BASE}/alerts/${id}`, {
        method: "DELETE",
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
  },
  badges: {
    list: async (): Promise<Badge[]> => {
      if (isSupabaseConfigured) return supabaseService.badges.list();
      const res = await safeFetch(`${API_BASE}/badges`, { headers: getHeaders() });
      return handleResponse(res);
    },
    unlock: async (data: Partial<Badge>): Promise<Badge> => {
      if (isSupabaseConfigured) return supabaseService.badges.unlock(data);
      const res = await safeFetch(`${API_BASE}/badges`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify(data),
      });
      return handleResponse(res);
    },
  },
  userStats: {
    get: async (): Promise<UserStats> => {
      if (isSupabaseConfigured) return supabaseService.userStats.get();
      const now = new Date();
      const offset = now.getTimezoneOffset();
      const localDate = new Date(now.getTime() - (offset * 60 * 1000)).toISOString().split('T')[0];
      const res = await safeFetch(`${API_BASE}/user-stats?date=${localDate}`, { headers: getHeaders() });
      return handleResponse(res);
    },
    upgradeToPremium: async (): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.userStats.upgradeToPremium();
      const res = await safeFetch(`${API_BASE}/user-stats/premium`, {
        method: "PATCH",
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
    updateTheme: async (theme: string | null): Promise<void> => {
      if (isSupabaseConfigured) {
        await supabaseService.userStats.update({ current_theme: theme });
        return;
      }
      const res = await safeFetch(`${API_BASE}/user-stats/theme`, {
        method: "PATCH",
        headers: getHeaders(true),
        body: JSON.stringify({ theme }),
      });
      return handleResponse(res);
    },
    updateCurrency: async (currency: string): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.userStats.updateCurrency(currency);
      const res = await safeFetch(`${API_BASE}/user-stats/currency`, {
        method: "PATCH",
        headers: getHeaders(true),
        body: JSON.stringify({ currency }),
      });
      return handleResponse(res);
    },
    trackTool: async (toolName?: string): Promise<void> => {
      if (isSupabaseConfigured) return (supabaseService.userStats as any).trackTool(toolName);
      const res = await safeFetch(`${API_BASE}/user-stats/track-tool`, {
        method: "POST",
        headers: getHeaders(true),
        body: toolName ? JSON.stringify({ tool_name: toolName }) : undefined
      });
      return handleResponse(res);
    },
    trackCalculator: async (calculatorName?: string): Promise<void> => {
      if (isSupabaseConfigured) return (supabaseService.userStats as any).trackCalculator(calculatorName);
      const res = await safeFetch(`${API_BASE}/user-stats/track-calculator`, {
        method: "POST",
        headers: getHeaders(true),
        body: calculatorName ? JSON.stringify({ calculator_name: calculatorName }) : undefined
      });
      return handleResponse(res);
    },
    trackInsights: async (): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.userStats.trackInsights();
      const res = await safeFetch(`${API_BASE}/user-stats/track-insights`, {
        method: "POST",
        headers: getHeaders(true),
      });
      return handleResponse(res);
    },
    activateStreakSaver: async (): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.userStats.activateStreakSaver();
      const res = await safeFetch(`${API_BASE}/user/activate-streak-saver`, {
        method: "POST",
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
    setTitle: async (title: string): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.shop.setTitle(title);
      const res = await safeFetch(`${API_BASE}/user/set-title`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify({ title }),
      });
      return handleResponse(res);
    }
  },
  social: {
    searchUsers: async (query: string): Promise<User[]> => {
      if (isSupabaseConfigured) return supabaseService.social.searchUsers(query);
      const res = await safeFetch(`${API_BASE}/users/search?q=${encodeURIComponent(query)}`, { headers: getHeaders() });
      return handleResponse(res);
    },
    getSuggestedUsers: async (): Promise<User[]> => {
      if (isSupabaseConfigured) return supabaseService.social.getSuggestedUsers();
      const res = await safeFetch(`${API_BASE}/users/suggested`, { headers: getHeaders() });
      return handleResponse(res);
    },
    getFriends: async (): Promise<User[]> => {
      if (isSupabaseConfigured) return supabaseService.social.getFriends();
      const res = await safeFetch(`${API_BASE}/friends`, { headers: getHeaders() });
      return handleResponse(res);
    },
    getRequests: async (): Promise<FriendRequest[]> => {
      if (isSupabaseConfigured) return supabaseService.social.getRequests();
      const res = await safeFetch(`${API_BASE}/friends/requests`, { headers: getHeaders() });
      return handleResponse(res);
    },
    getSentRequests: async (): Promise<FriendRequest[]> => {
      if (isSupabaseConfigured) return supabaseService.social.getSentRequests();
      const res = await safeFetch(`${API_BASE}/friends/requests/sent`, { headers: getHeaders() });
      return handleResponse(res);
    },
    sendRequest: async (receiver_id: string | number): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.social.sendRequest(receiver_id);
      const res = await safeFetch(`${API_BASE}/friends/request`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify({ receiver_id }),
      });
      return handleResponse(res);
    },
    respondToRequest: async (id: string | number, status: 'accepted' | 'rejected'): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.social.respondToRequest(id, status);
      const res = await safeFetch(`${API_BASE}/friends/requests/${id}`, {
        method: "PATCH",
        headers: getHeaders(true),
        body: JSON.stringify({ status }),
      });
      return handleResponse(res);
    },
    cancelRequest: async (id: string | number): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.social.cancelRequest(id);
      const res = await safeFetch(`${API_BASE}/friends/requests/${id}`, {
        method: "DELETE",
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
    getReferralCode: async (): Promise<string> => {
      if (isSupabaseConfigured) return supabaseService.social.getReferralCode();
      const res = await safeFetch(`${API_BASE}/social/referral-code`, {
        headers: getHeaders(),
      });
      const data = await handleResponse(res);
      return data.code;
    },
    getWeeklyChallengeCompletions: async (): Promise<any[]> => {
      // Prefer Supabase if configured
      if (isSupabaseConfigured) {
        try {
          return await supabaseService.social.getWeeklyChallengeCompletions();
        } catch (e) {
          console.warn("Supabase fetch for challenges failed, falling back", e);
        }
      }

      try {
        const results = await firebaseSocialService.getWeeklyChallengeCompletions();
        if (results && results.length > 0) return results;
      } catch (e) {
        console.warn("Firebase fetch failed, falling back to API", e);
      }

      const res = await safeFetch(`${API_BASE}/social/weekly-challenges`, { headers: getHeaders() });
      return handleResponse(res);
    },
    getGlobalLeaderboard: async (): Promise<any[]> => {
      if (isSupabaseConfigured) return supabaseService.social.getGlobalLeaderboard();
      const res = await safeFetch(`${API_BASE}/social/leaderboard`, { headers: getHeaders() });
      return handleResponse(res);
    },
    claimWeeklyChallengeXP: async (challengeId: number, week: number, year: number, xp: number): Promise<void> => {
      // Attempt Firebase but don't let it crash the process
      try {
        await firebaseSocialService.claimWeeklyChallengeXP(challengeId, week, year, xp);
      } catch (e) {
        // Quiet fail for Firebase in restricted environments
      }
      
      // Award XP in Supabase
      if (isSupabaseConfigured) {
        try {
          // Record record + stats update (stats update is handled inside supabaseService.social.claimWeeklyChallengeXP)
          await supabaseService.social.claimWeeklyChallengeXP(challengeId, week, year, xp);
        } catch (xpErr) {
          console.error("Failed to award XP in Supabase:", xpErr);
        }
      }
    },
    getWeeklyRecap: async (date?: string): Promise<any> => {
      if (isSupabaseConfigured) return supabaseService.social.getWeeklyRecap(date);
      const url = date ? `${API_BASE}/social/weekly-recap?date=${encodeURIComponent(date)}` : `${API_BASE}/social/weekly-recap`;
      const res = await safeFetch(url, { headers: getHeaders() });
      return handleResponse(res);
    },
    getCrews: async (): Promise<any[]> => {
      if (isSupabaseConfigured) return supabaseService.social.getCrews();
      const res = await safeFetch(`${API_BASE}/social/crews`, { headers: getHeaders() });
      return handleResponse(res);
    },
    getCrewMembers: async (id: string | number): Promise<any[]> => {
      if (isSupabaseConfigured) return supabaseService.social.getCrewMembers(id);
      const res = await safeFetch(`${API_BASE}/social/crews/${id}/members`, { headers: getHeaders() });
      return handleResponse(res);
    },
    getMyCrew: async (): Promise<any> => {
      if (isSupabaseConfigured) return supabaseService.social.getMyCrew();
      const res = await safeFetch(`${API_BASE}/social/crews/my`, { headers: getHeaders() });
      return handleResponse(res);
    },
    getCrewInvites: async (): Promise<any[]> => {
      if (isSupabaseConfigured) return supabaseService.social.getCrewInvites();
      const res = await safeFetch(`${API_BASE}/social/crews/invites`, { headers: getHeaders() });
      return handleResponse(res);
    },
    respondToCrewInvite: async (id: string | number, status: 'accepted' | 'rejected'): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.social.respondToCrewInvite(id, status);
      const res = await safeFetch(`${API_BASE}/social/crews/invites/${id}`, {
        method: "PATCH",
        headers: getHeaders(true),
        body: JSON.stringify({ status }),
      });
      return handleResponse(res);
    },
    updateCrew: async (crewId: string | number, updates: { motto?: string; badge_url?: string; banner_url?: string }): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.social.updateCrew(crewId, updates);
      const res = await safeFetch(`${API_BASE}/social/crews/${crewId}`, {
        method: "PATCH",
        headers: getHeaders(true),
        body: JSON.stringify(updates),
      });
      return handleResponse(res);
    },
    updateMemberRole: async (crewId: string | number, userId: string | number, newRole: string): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.social.updateMemberRole(crewId, userId, newRole);
      const res = await safeFetch(`${API_BASE}/social/crews/${crewId}/members/${userId}/role`, {
        method: "PATCH",
        headers: getHeaders(true),
        body: JSON.stringify({ role: newRole }),
      });
      return handleResponse(res);
    },
    kickMember: async (crewId: string | number, userId: string | number): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.social.kickMember(crewId, userId);
      const res = await safeFetch(`${API_BASE}/social/crews/${crewId}/members/${userId}`, {
        method: "DELETE",
        headers: getHeaders(true),
      });
      return handleResponse(res);
    },
    createCrew: async (name: string, tag: string, motto: string, badge_url?: string, banner_url?: string, is_private?: boolean): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.social.createCrew(name, tag, motto, badge_url, banner_url, is_private);
      const res = await safeFetch(`${API_BASE}/social/crews`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify({ name, tag, motto, badge_url, banner_url, is_private }),
      });
      return handleResponse(res);
    },
    joinCrew: async (crewId: string): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.social.joinCrew(crewId);
      const res = await safeFetch(`${API_BASE}/social/crews/${crewId}/join`, {
        method: "POST",
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
    deleteCrewByTag: async (tag: string): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.social.deleteCrewByTag(tag);
      return Promise.resolve();
    },
    leaveCrew: async (crewId: string): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.social.leaveCrew(crewId);
      const res = await safeFetch(`${API_BASE}/social/crews/${crewId}/leave`, {
        method: "POST",
        headers: getHeaders(true),
      });
      return handleResponse(res);
    },
    inviteToCrew: async (crewId: string | number, userId: string | number): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.social.inviteToCrew(crewId, userId);
      const res = await safeFetch(`${API_BASE}/social/crews/invite`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify({ crew_id: crewId, user_id: userId }),
      });
      return handleResponse(res);
    },
    acceptJoinRequest: async (crewId: string | number, userId: string | number): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.social.acceptJoinRequest(crewId as string, userId as string);
      const res = await safeFetch(`${API_BASE}/social/crews/${crewId}/accept`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify({ user_id: userId }),
      });
      return handleResponse(res);
    },
    declineJoinRequest: async (crewId: string | number, userId: string | number): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.social.declineJoinRequest(crewId as string, userId as string);
      const res = await safeFetch(`${API_BASE}/social/crews/${crewId}/decline`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify({ user_id: userId }),
      });
      return handleResponse(res);
    },
    deleteCrew: async (crewId: string): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.social.deleteCrew(crewId);
      const res = await safeFetch(`${API_BASE}/social/crews/${crewId}`, {
        method: "DELETE",
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
    forceDeleteCrew: async (tag: string): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.social.forceDeleteCrew(tag);
      const res = await safeFetch(`${API_BASE}/admin/social/crews/${tag}/force-delete`, {
        method: "DELETE",
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
    crewDuels: {
      getActive: async (crewId: string | number): Promise<any> => {
        if (isSupabaseConfigured) return supabaseService.social.crewDuels.getActive(crewId);
        const res = await safeFetch(`${API_BASE}/social/crews/${crewId}/duels/active`, { headers: getHeaders() });
        return handleResponse(res);
      },
      getInvitations: async (crewId: string | number): Promise<any[]> => {
        if (isSupabaseConfigured) return supabaseService.social.crewDuels.getInvitations(crewId);
        const res = await safeFetch(`${API_BASE}/social/crews/${crewId}/duels/invitations`, { headers: getHeaders() });
        return handleResponse(res);
      },
      getHistory: async (crewId: string | number): Promise<any[]> => {
        if (isSupabaseConfigured) return supabaseService.social.crewDuels.getHistory(crewId);
        const res = await safeFetch(`${API_BASE}/social/crews/${crewId}/duels/history`, { headers: getHeaders() });
        return handleResponse(res);
      },
      sendChallenge: async (receiverCrewId: string | number): Promise<void> => {
        if (isSupabaseConfigured) return supabaseService.social.crewDuels.sendChallenge(receiverCrewId);
        const res = await safeFetch(`${API_BASE}/social/crews/duels/challenge`, {
          method: "POST",
          headers: getHeaders(true),
          body: JSON.stringify({ receiver_crew_id: receiverCrewId }),
        });
        return handleResponse(res);
      },
      respond: async (id: string | number, status: 'active' | 'rejected'): Promise<void> => {
        if (isSupabaseConfigured) return supabaseService.social.crewDuels.respond(id, status);
        const res = await safeFetch(`${API_BASE}/social/crews/duels/respond`, {
          method: "POST",
          headers: getHeaders(true),
          body: JSON.stringify({ id, status }),
        });
        return handleResponse(res);
      }
    },
    crewQuests: {
      listWeekly: async (): Promise<any[]> => {
        if (isSupabaseConfigured) return supabaseService.social.crewQuests.listWeekly();
        const res = await safeFetch(`${API_BASE}/social/crews/quests/weekly`, { headers: getHeaders() });
        return handleResponse(res);
      },
      getProgress: async (crewId: string | number): Promise<any[]> => {
        if (isSupabaseConfigured) return supabaseService.social.crewQuests.getProgress(crewId);
        const res = await safeFetch(`${API_BASE}/social/crews/${crewId}/quests/progress`, { headers: getHeaders() });
        return handleResponse(res);
      }
    },
    getCrewChat: async (crewId: string | number): Promise<any[]> => {
      if (isSupabaseConfigured) return supabaseService.social.getCrewChat(crewId);
      const res = await safeFetch(`${API_BASE}/social/crews/${crewId}/chat`, { headers: getHeaders() });
      return handleResponse(res);
    },
    sendCrewChat: async (crewId: string | number, message: string): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.social.sendCrewChat(crewId, message);
      const res = await safeFetch(`${API_BASE}/social/crews/${crewId}/chat`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify({ message }),
      });
      return handleResponse(res);
    },
    getCrewFeed: async (crewId: string | number): Promise<any[]> => {
      if (isSupabaseConfigured) return supabaseService.social.getCrewFeed(crewId);
      const res = await safeFetch(`${API_BASE}/social/crews/${crewId}/feed`, { headers: getHeaders() });
      return handleResponse(res);
    },
  },
  challenges: {
    list: async (): Promise<Challenge[]> => {
      if (isSupabaseConfigured) return supabaseService.challenges.list();
      const res = await safeFetch(`${API_BASE}/challenges`, { headers: getHeaders() });
      return handleResponse(res);
    },
    create: async (data: { receiver_id: string | number; type: string; quiz_data: any; sender_score?: number }): Promise<Challenge> => {
      if (isSupabaseConfigured) return supabaseService.challenges.create(data);
      const res = await safeFetch(`${API_BASE}/challenges`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify(data),
      });
      return handleResponse(res);
    },
    complete: async (id: string | number, score: number, taunt?: string): Promise<any> => {
      if (isSupabaseConfigured) return supabaseService.challenges.complete(id, score, taunt);
      const res = await safeFetch(`${API_BASE}/challenges/${id}/complete`, {
        method: "PATCH",
        headers: getHeaders(true),
        body: JSON.stringify({ score, taunt }),
      });
      return handleResponse(res);
    },
    updateChallengeData: async (id: string | number, quizData: any): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.challenges.updateChallengeData(id, quizData);
      return Promise.resolve();
    },
    delete: async (id: string | number): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.challenges.delete(id);
      const res = await safeFetch(`${API_BASE}/challenges/${id}`, {
        method: "DELETE",
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
  },
  shop: {
    seedShop: async (): Promise<void> => {
      if (isSupabaseConfigured) {
        try {
          await supabaseService.shop.seedShop();
        } catch (e) {
          console.warn("Client-side seeding failed, trying backend...", e);
        }
      }
      
      try {
        const res = await safeFetch(`${API_BASE}/admin/seed-shop`, {
          method: "POST",
          headers: getHeaders(true)
        });
        if (res.ok) {
          console.log("Backend seeding successful");
        }
      } catch (e) {
        console.error("Backend seeding failed too:", e);
      }
    },
    listItems: async (): Promise<any[]> => {
      if (isSupabaseConfigured) return supabaseService.shop.listItems();
      const res = await safeFetch(`${API_BASE}/shop/items`, { headers: getHeaders() });
      return handleResponse(res);
    },
    getInventory: async (): Promise<any[]> => {
      if (isSupabaseConfigured) return supabaseService.shop.getInventory();
      const res = await safeFetch(`${API_BASE}/user/inventory`, { headers: getHeaders() });
      return handleResponse(res);
    },
    purchase: async (item_id: string | number): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.shop.purchase(item_id);
      const res = await safeFetch(`${API_BASE}/shop/purchase`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify({ item_id }),
      });
      return handleResponse(res);
    },
    setAvatar: async (avatar_url: string): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.shop.setAvatar(avatar_url);
      const res = await safeFetch(`${API_BASE}/user/set-avatar`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify({ avatar_url }),
      });
      return handleResponse(res);
    },
    setFrame: async (frame: string): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.shop.setFrame(frame);
      const res = await safeFetch(`${API_BASE}/user/set-frame`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify({ frame }),
      });
      return handleResponse(res);
    },
    setTaunt: async (taunt: string): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.shop.setTaunt(taunt);
      const res = await safeFetch(`${API_BASE}/user/set-taunt`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify({ taunt }),
      });
      return handleResponse(res);
    },
    setTitle: async (title: string): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.shop.setTitle(title);
      const res = await safeFetch(`${API_BASE}/user/set-title`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify({ title }),
      });
      return handleResponse(res);
    },
    setCrewIdentity: async (type: 'banner' | 'badge', imageUrl: string): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.shop.setCrewIdentity(type, imageUrl);
      const res = await safeFetch(`${API_BASE}/crews/set-identity`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify({ type, imageUrl }),
      });
      return handleResponse(res);
    },
  },
  subscriptions: {
    list: async (): Promise<any[]> => {
      if (isSupabaseConfigured) return supabaseService.subscriptions.list();
      const res = await safeFetch(`${API_BASE}/subscriptions`, { headers: getHeaders() });
      return handleResponse(res);
    },
    create: async (data: any): Promise<any> => {
      if (isSupabaseConfigured) return supabaseService.subscriptions.create(data);
      const res = await safeFetch(`${API_BASE}/subscriptions`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify(data),
      });
      return handleResponse(res);
    },
    delete: async (id: string | number): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.subscriptions.delete(id as any);
      const res = await safeFetch(`${API_BASE}/subscriptions/${id}`, {
        method: "DELETE",
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
  },
  notifications: {
    list: async (): Promise<any[]> => {
      if (isSupabaseConfigured) return supabaseService.notifications.list();
      const res = await safeFetch(`${API_BASE}/notifications`, { headers: getHeaders() });
      return handleResponse(res);
    },
    create: async (data: any): Promise<any> => {
      if (isSupabaseConfigured) return supabaseService.notifications.create(data);
      const res = await safeFetch(`${API_BASE}/notifications`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify(data),
      });
      return handleResponse(res);
    },
    markAsRead: async (id: string | number): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.notifications.markAsRead(id);
      const res = await safeFetch(`${API_BASE}/notifications/${id}/read`, {
        method: "PATCH",
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
    delete: async (id: string | number): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.notifications.delete(id);
      const res = await safeFetch(`${API_BASE}/notifications/${id}`, {
        method: "DELETE",
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
  },
  storage: {
    uploadImage: async (bucket: string, path: string, file: File | Blob): Promise<string> => {
      if (isSupabaseConfigured) return supabaseService.storage.uploadImage(bucket, path, file);
      throw new Error("Storage is only supported with Supabase.");
    },
    getPublicUrl: (bucket: string, path: string): string => {
      if (isSupabaseConfigured) return supabaseService.storage.getPublicUrl(bucket, path);
      return "";
    }
  }
};

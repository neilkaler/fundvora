import { AuthResponse, Goal, Transaction, User, Alert, Badge, UserStats, FriendRequest, Challenge, ShopItem } from "../types";
import { supabaseService } from "./supabaseService";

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

const safeFetch = async (url: string, options?: RequestInit, retryCount = 0) => {
  try {
    return await fetch(url, options);
  } catch (err: any) {
    const msg = err.message || String(err);
    const isNetworkError = msg.includes("Failed to fetch") || 
                          msg.includes("Load failed") || 
                          msg.includes("TypeError: fetch") || 
                          msg.includes("net::ERR") ||
                          msg.includes("NetworkError") ||
                          msg.includes("Aborted") ||
                          msg.includes("connection") ||
                          msg.includes("timeout") ||
                          msg.includes("unreachable") ||
                          msg.includes("dns") ||
                          msg.includes("proxy");
    
    if (isNetworkError && retryCount < 5) {
      const delay = Math.min(1000 * Math.pow(2, retryCount), 10000); // Exponential backoff
      console.warn(`Network error in safeFetch, retrying in ${delay}ms (${retryCount + 1}/5)...`);
      await new Promise(resolve => setTimeout(resolve, delay));
      return safeFetch(url, options, retryCount + 1);
    }
    
    if (isNetworkError) {
      throw new Error("Network error. Could not connect to the server. Please check your internet connection.");
    }
    throw err;
  }
};

const handleResponse = async (res: Response) => {
  if (res.status === 401 || res.status === 403) {
    const isAuthPath = res.url.includes('/auth/login') || res.url.includes('/auth/signup');
    const hasToken = !!localStorage.getItem("fundvora_token");
    
    // If it's a 403, it might be a temporary proxy issue or a real forbidden error
    const text = await res.clone().text();
    const isProxyError = text.includes('<html>') || text.includes('nginx') || text.includes('Cloudflare');

    if (!isAuthPath && hasToken && !isProxyError) {
      console.warn(`${res.status} Unauthorized/Forbidden detected on protected route. Clearing session...`);
      localStorage.removeItem("fundvora_token");
      localStorage.removeItem("fundvora_user");
      localStorage.removeItem("fundvora_user_stats");
      localStorage.removeItem("fundvora_active_page");
      throw new Error("Session expired. Please log in again.");
    }
    
    if (isProxyError) {
      throw new Error("Connection unstable. The server is temporarily unreachable.");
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
      if (errorMsg.includes("Auth session missing") || errorMsg.includes("JWT expired") || errorMsg.includes("invalid claim") || errorMsg.includes("session_not_found")) {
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
    signup: async (data: any): Promise<AuthResponse> => {
      if (isSupabaseConfigured) return supabaseService.auth.signup(data);
      const res = await safeFetch(`${API_BASE}/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      return handleResponse(res);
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
        await supabaseService.userStats.update({ current_theme: theme || undefined });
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
    trackTool: async (): Promise<void> => {
      if (isSupabaseConfigured) {
        const stats = await supabaseService.userStats.get();
        await supabaseService.userStats.update({ tools_used_count: (stats.tools_used_count || 0) + 1 });
        return;
      }
      const res = await safeFetch(`${API_BASE}/user-stats/track-tool`, {
        method: "POST",
        headers: getHeaders(true),
      });
      return handleResponse(res);
    },
    trackCalculator: async (): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.userStats.trackCalculator();
      const res = await safeFetch(`${API_BASE}/user-stats/track-calculator`, {
        method: "POST",
        headers: getHeaders(true),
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
  },
  social: {
    searchUsers: async (query: string): Promise<User[]> => {
      if (isSupabaseConfigured) return supabaseService.social.searchUsers(query);
      const res = await safeFetch(`${API_BASE}/users/search?q=${encodeURIComponent(query)}`, { headers: getHeaders() });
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
      return "REF123";
    },
    getWeeklyRecap: async (): Promise<any> => {
      if (isSupabaseConfigured) return supabaseService.social.getWeeklyRecap();
      return null;
    },
    getPartnerships: async (): Promise<any[]> => {
      if (isSupabaseConfigured) return supabaseService.social.getPartnerships();
      return [];
    },
    createPartnership: async (partnerId: string, goalAmount: number): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.social.createPartnership(partnerId, goalAmount);
      return Promise.resolve();
    },
    getCrews: async (): Promise<any[]> => {
      if (isSupabaseConfigured) return supabaseService.social.getCrews();
      return [];
    },
    createCrew: async (name: string): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.social.createCrew(name);
      return Promise.resolve();
    },
    joinCrew: async (crewId: string): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.social.joinCrew(crewId);
      return Promise.resolve();
    }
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
    complete: async (id: string | number, score: number): Promise<void> => {
      if (isSupabaseConfigured) return supabaseService.challenges.complete(id, score);
      const res = await safeFetch(`${API_BASE}/challenges/${id}/complete`, {
        method: "PATCH",
        headers: getHeaders(true),
        body: JSON.stringify({ score }),
      });
      return handleResponse(res);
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
      if (isSupabaseConfigured) return supabaseService.shop.seedShop();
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
};

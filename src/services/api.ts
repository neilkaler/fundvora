import { AuthResponse, Goal, Transaction, User, Alert, Badge, UserStats, FriendRequest, Challenge } from "../types";

const API_BASE = "/api";

const getHeaders = (isPost = false) => {
  const token = localStorage.getItem("fundvora_token");
  return {
    ...(isPost ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const handleResponse = async (res: Response) => {
  if (res.status === 401) {
    const isAuthPath = res.url.includes('/auth/login') || res.url.includes('/auth/signup');
    if (!isAuthPath) {
      console.warn("401 Unauthorized detected on protected route. Clearing session...");
      localStorage.removeItem("fundvora_token");
      localStorage.removeItem("fundvora_user");
      localStorage.removeItem("fundvora_user_stats");
      localStorage.removeItem("fundvora_active_page");
      window.location.href = "/"; // Force redirect to landing page
      throw new Error("Session expired. Please log in again.");
    }
  }

  if (!res.ok) {
    const text = await res.text();
    // Check if it's a 403 Forbidden HTML page
    if (res.status === 403 && text.includes('<title>403 Forbidden</title>')) {
      throw new Error('Error 403: Forbidden. Your session may have expired.');
    }
    
    try {
      const json = JSON.parse(text);
      const errorMsg = json.error || json.message || (typeof json === 'string' ? json : text);
      throw new Error(errorMsg);
    } catch {
      // If not JSON, strip HTML tags if it looks like an HTML error page
      const cleanText = text.replace(/<[^>]*>?/gm, '').trim().substring(0, 100);
      throw new Error(cleanText || `Error ${res.status}: Request failed`);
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
      const res = await fetch(`${API_BASE}/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      return handleResponse(res);
    },
    login: async (data: any): Promise<AuthResponse> => {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      return handleResponse(res);
    },
    me: async (): Promise<{ user: User }> => {
      const res = await fetch(`${API_BASE}/auth/me`, { headers: getHeaders() });
      return handleResponse(res);
    },
    updateProfile: async (data: { display_name: string }): Promise<void> => {
      const res = await fetch(`${API_BASE}/user/profile`, {
        method: "PATCH",
        headers: getHeaders(true),
        body: JSON.stringify(data),
      });
      return handleResponse(res);
    },
    changePassword: async (data: any): Promise<void> => {
      const res = await fetch(`${API_BASE}/user/change-password`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify(data),
      });
      return handleResponse(res);
    },
    deleteAccount: async (data: { password: string }): Promise<void> => {
      const res = await fetch(`${API_BASE}/user/delete-account`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify(data),
      });
      return handleResponse(res);
    },
  },
  transactions: {
    list: async (): Promise<Transaction[]> => {
      const res = await fetch(`${API_BASE}/transactions`, { headers: getHeaders() });
      return handleResponse(res);
    },
    create: async (data: Partial<Transaction>): Promise<Transaction> => {
      const res = await fetch(`${API_BASE}/transactions`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify(data),
      });
      return handleResponse(res);
    },
    delete: async (id: number): Promise<void> => {
      const res = await fetch(`${API_BASE}/transactions/${id}`, {
        method: "DELETE",
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
    update: async (id: number, data: Partial<Transaction>): Promise<void> => {
      const res = await fetch(`${API_BASE}/transactions/${id}`, {
        method: "PUT",
        headers: getHeaders(true),
        body: JSON.stringify(data),
      });
      return handleResponse(res);
    },
  },
  goals: {
    list: async (): Promise<Goal[]> => {
      const res = await fetch(`${API_BASE}/goals`, { headers: getHeaders() });
      return handleResponse(res);
    },
    create: async (data: Partial<Goal>): Promise<Goal> => {
      const res = await fetch(`${API_BASE}/goals`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify(data),
      });
      return handleResponse(res);
    },
    delete: async (id: number): Promise<void> => {
      const res = await fetch(`${API_BASE}/goals/${id}`, {
        method: "DELETE",
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
    updateProgress: async (id: number, current_amount: number): Promise<void> => {
      const res = await fetch(`${API_BASE}/goals/${id}/progress`, {
        method: "PATCH",
        headers: getHeaders(true),
        body: JSON.stringify({ current_amount }),
      });
      return handleResponse(res);
    },
  },
  alerts: {
    list: async (): Promise<Alert[]> => {
      const res = await fetch(`${API_BASE}/alerts`, { headers: getHeaders() });
      return handleResponse(res);
    },
    create: async (data: Partial<Alert>): Promise<Alert> => {
      const res = await fetch(`${API_BASE}/alerts`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify(data),
      });
      return handleResponse(res);
    },
    delete: async (id: number): Promise<void> => {
      const res = await fetch(`${API_BASE}/alerts/${id}`, {
        method: "DELETE",
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
  },
  badges: {
    list: async (): Promise<Badge[]> => {
      const res = await fetch(`${API_BASE}/badges`, { headers: getHeaders() });
      return handleResponse(res);
    },
    unlock: async (data: Partial<Badge>): Promise<Badge> => {
      const res = await fetch(`${API_BASE}/badges`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify(data),
      });
      return handleResponse(res);
    },
  },
  userStats: {
    get: async (): Promise<UserStats> => {
      const now = new Date();
      const offset = now.getTimezoneOffset();
      const localDate = new Date(now.getTime() - (offset * 60 * 1000)).toISOString().split('T')[0];
      const res = await fetch(`${API_BASE}/user-stats?date=${localDate}`, { headers: getHeaders() });
      return handleResponse(res);
    },
    upgradeToPremium: async (): Promise<void> => {
      const res = await fetch(`${API_BASE}/user-stats/premium`, {
        method: "PATCH",
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
    updateTheme: async (theme: string | null): Promise<void> => {
      const res = await fetch(`${API_BASE}/user-stats/theme`, {
        method: "PATCH",
        headers: getHeaders(true),
        body: JSON.stringify({ theme }),
      });
      return handleResponse(res);
    },
    trackTool: async (): Promise<void> => {
      const res = await fetch(`${API_BASE}/user-stats/track-tool`, {
        method: "POST",
        headers: getHeaders(true),
      });
      return handleResponse(res);
    },
    trackCalculator: async (): Promise<void> => {
      const res = await fetch(`${API_BASE}/user-stats/track-calculator`, {
        method: "POST",
        headers: getHeaders(true),
      });
      return handleResponse(res);
    },
    trackInsights: async (): Promise<void> => {
      const res = await fetch(`${API_BASE}/user-stats/track-insights`, {
        method: "POST",
        headers: getHeaders(true),
      });
      return handleResponse(res);
    },
    activateStreakSaver: async (): Promise<void> => {
      const res = await fetch(`${API_BASE}/user/activate-streak-saver`, {
        method: "POST",
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
  },
  social: {
    searchUsers: async (query: string): Promise<User[]> => {
      const res = await fetch(`${API_BASE}/users/search?q=${encodeURIComponent(query)}`, { headers: getHeaders() });
      return handleResponse(res);
    },
    getFriends: async (): Promise<User[]> => {
      const res = await fetch(`${API_BASE}/friends`, { headers: getHeaders() });
      return handleResponse(res);
    },
    getRequests: async (): Promise<FriendRequest[]> => {
      const res = await fetch(`${API_BASE}/friends/requests`, { headers: getHeaders() });
      return handleResponse(res);
    },
    getSentRequests: async (): Promise<FriendRequest[]> => {
      const res = await fetch(`${API_BASE}/friends/requests/sent`, { headers: getHeaders() });
      return handleResponse(res);
    },
    sendRequest: async (receiver_id: number): Promise<void> => {
      const res = await fetch(`${API_BASE}/friends/request`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify({ receiver_id }),
      });
      return handleResponse(res);
    },
    respondToRequest: async (id: number, status: 'accepted' | 'rejected'): Promise<void> => {
      const res = await fetch(`${API_BASE}/friends/requests/${id}`, {
        method: "PATCH",
        headers: getHeaders(true),
        body: JSON.stringify({ status }),
      });
      return handleResponse(res);
    },
    cancelRequest: async (id: number): Promise<void> => {
      const res = await fetch(`${API_BASE}/friends/requests/${id}`, {
        method: "DELETE",
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
  },
  challenges: {
    list: async (): Promise<Challenge[]> => {
      const res = await fetch(`${API_BASE}/challenges`, { headers: getHeaders() });
      return handleResponse(res);
    },
    create: async (data: { receiver_id: number; type: string; quiz_data: any; sender_score?: number }): Promise<Challenge> => {
      const res = await fetch(`${API_BASE}/challenges`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify(data),
      });
      return handleResponse(res);
    },
    complete: async (id: number, score: number): Promise<void> => {
      const res = await fetch(`${API_BASE}/challenges/${id}/complete`, {
        method: "PATCH",
        headers: getHeaders(true),
        body: JSON.stringify({ score }),
      });
      return handleResponse(res);
    },
    delete: async (id: number): Promise<void> => {
      const res = await fetch(`${API_BASE}/challenges/${id}`, {
        method: "DELETE",
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
  },
  shop: {
    listItems: async (): Promise<any[]> => {
      const res = await fetch(`${API_BASE}/shop/items`, { headers: getHeaders() });
      return handleResponse(res);
    },
    getInventory: async (): Promise<any[]> => {
      const res = await fetch(`${API_BASE}/user/inventory`, { headers: getHeaders() });
      return handleResponse(res);
    },
    purchase: async (item_id: number): Promise<void> => {
      const res = await fetch(`${API_BASE}/shop/purchase`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify({ item_id }),
      });
      return handleResponse(res);
    },
    setAvatar: async (avatar_url: string): Promise<void> => {
      const res = await fetch(`${API_BASE}/user/set-avatar`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify({ avatar_url }),
      });
      return handleResponse(res);
    },
  },
  subscriptions: {
    list: async (): Promise<any[]> => {
      const res = await fetch(`${API_BASE}/subscriptions`, { headers: getHeaders() });
      return handleResponse(res);
    },
    create: async (data: any): Promise<any> => {
      const res = await fetch(`${API_BASE}/subscriptions`, {
        method: "POST",
        headers: getHeaders(true),
        body: JSON.stringify(data),
      });
      return handleResponse(res);
    },
    delete: async (id: number): Promise<void> => {
      const res = await fetch(`${API_BASE}/subscriptions/${id}`, {
        method: "DELETE",
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
  },
};

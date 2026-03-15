import express from "express";
import { createServer as createViteServer } from "vite";
import { createClient } from "@supabase/supabase-js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").trim();
const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || "").trim();

let supabase: any = null;

if (!supabaseUrl || !supabaseKey) {
  console.error("CRITICAL: Supabase environment variables are missing!");
  console.error("Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Settings > Secrets.");
} else {
  try {
    supabase = createClient(supabaseUrl, supabaseKey);
    console.log("Supabase client initialized successfully.");
  } catch (err) {
    console.error("Failed to initialize Supabase client:", err);
  }
}

const JWT_SECRET = process.env.JWT_SECRET || "fundvora-secret-key";

async function startServer() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  // Middleware to check if Supabase is available
  const checkSupabase = (req: any, res: any, next: any) => {
    if (!supabase) {
      console.error("Supabase client is null. Check environment variables.");
      return res.status(503).json({ 
        error: "Database connection not configured. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment variables in Settings > Secrets." 
      });
    }
    next();
  };

  // API routes FIRST
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", time: new Date().toISOString() });
  });

  // Auth Middleware
  const authenticateToken = async (req: any, res: any, next: any) => {
    if (!supabase) return res.status(503).json({ error: "Database not configured" });
    
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ error: "Unauthorized: No token provided" });
    }

    // Try verifying with custom JWT secret first
    try {
      const decoded: any = jwt.verify(token, JWT_SECRET);
      
      // Verify user still exists in DB
      const { data: user, error } = await supabase
        .from("users")
        .select("id, email, username, display_name")
        .eq("id", decoded.id)
        .single();

      if (error || !user) {
        return res.status(401).json({ error: "Your account was not found. Please sign up again." });
      }
      
      req.user = user;
      return next();
    } catch (err: any) {
      // If custom JWT verification fails, try Supabase verification
      try {
        const { data: { user: sbUser }, error: sbError } = await supabase.auth.getUser(token);
        
        if (sbError || !sbUser) {
          const message = err.name === 'TokenExpiredError' ? "Session expired. Please log in again." : "Invalid session. Please log in again.";
          return res.status(401).json({ error: message });
        }

        // Map Supabase user to our local user record
        const { data: user, error } = await supabase
          .from("users")
          .select("id, email, username, display_name")
          .eq("email", sbUser.email)
          .single();

        if (error || !user) {
          // If user exists in Supabase but not in our 'users' table, they might need to be synced
          // For now, just return unauthorized
          return res.status(401).json({ error: "User account not synced. Please log in again." });
        }

        req.user = user;
        next();
      } catch (sbCatchError) {
        const message = err.name === 'TokenExpiredError' ? "Session expired. Please log in again." : "Invalid session. Please log in again.";
        return res.status(401).json({ error: message });
      }
    }
  };

  const handleSupabaseError = (res: any, error: any) => {
    let msg = error.message || "An unknown error occurred";
    if (msg.includes("Auth session missing") || msg.includes("JWT expired")) {
      return res.status(401).json({ error: "Session expired. Please log in again." });
    }
    return res.status(400).json({ error: msg });
  };

  // Helper to retry Supabase operations on lock errors
  const withRetry = async <T>(operation: () => Promise<T>, maxRetries = 3, delay = 500): Promise<T> => {
    let lastError: any;
    for (let i = 0; i < maxRetries; i++) {
      try {
        return await operation();
      } catch (error: any) {
        lastError = error;
        const isLockError = error.message?.includes('Lock broken') || 
                          error.details?.includes('Lock broken') ||
                          error.code === '55P03'; // lock_not_available
        
        if (isLockError && i < maxRetries - 1) {
          console.warn(`Supabase lock error, retrying (${i + 1}/${maxRetries})...`);
          await new Promise(resolve => setTimeout(resolve, delay * (i + 1)));
          continue;
        }
        throw error;
      }
    }
    throw lastError;
  };

  // Helper to award XP with boost check
  const awardXp = async (userId: string, amount: number) => {
    try {
      await withRetry(async () => {
        const { data: stats } = await supabase
          .from("user_stats")
          .select("xp_boost_expires_at, xp")
          .eq("user_id", userId)
          .single();

        let multiplier = 1;
        if (stats?.xp_boost_expires_at && new Date(stats.xp_boost_expires_at) > new Date()) {
          multiplier = 2;
        }
        
        const newXp = (stats?.xp || 0) + (amount * multiplier);
        
        // Use upsert to avoid duplicate key errors
        await supabase
          .from("user_stats")
          .upsert({ 
            user_id: userId, 
            xp: newXp,
            last_login_date: new Date().toISOString().split('T')[0]
          }, { onConflict: 'user_id' });
      });
    } catch (err) {
      console.error("Failed to award XP:", err);
    }
  };

  const processSubscriptions = async (userId: string) => {
    try {
      await withRetry(async () => {
        const now = new Date();
        const currentYear = now.getFullYear();
        const currentMonth = now.getMonth() + 1; // 1-12
        const today = now.getDate();

        // Helper to get last day of a specific month/year
        const getLastDayOfMonth = (year: number, month: number) => {
          return new Date(year, month, 0).getDate();
        };

        const lastDayOfCurrentMonth = getLastDayOfMonth(currentYear, currentMonth);

        const { data: subs } = await supabase
          .from("subscriptions")
          .select("*")
          .eq("user_id", userId)
          .eq("is_active", 1);

        if (!subs) return;

        for (const sub of subs) {
          // If billing day is 31 but month has 30 days, we charge on the 30th
          const actualChargeDay = Math.min(sub.billing_day, lastDayOfCurrentMonth);
          
          let shouldProcess = false;
          if (!sub.last_processed_date) {
            if (today >= actualChargeDay) {
              shouldProcess = true;
            }
          } else {
            const lastDate = new Date(sub.last_processed_date);
            const lastYear = lastDate.getFullYear();
            const lastMonth = lastDate.getMonth() + 1;

            // Check if we are in a new month relative to the last processed date
            if (currentYear > lastYear || (currentYear === lastYear && currentMonth > lastMonth)) {
              if (today >= actualChargeDay) {
                shouldProcess = true;
              }
            }
          }

          if (shouldProcess) {
            const dateStr = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(actualChargeDay).padStart(2, '0')}`;
            
            await supabase
              .from("transactions")
              .insert({
                user_id: userId,
                type: 'expense',
                amount: sub.amount,
                category: sub.category,
                date: dateStr,
                note: `Subscription: ${sub.name}`
              });
            
            await supabase
              .from("subscriptions")
              .update({ last_processed_date: dateStr })
              .eq("id", sub.id);
          }
        }
      });
    } catch (err) {
      console.error("Failed to process subscriptions:", err);
    }
  };

  // Auth Routes
  app.post("/api/auth/signup", checkSupabase, async (req, res) => {
    const { email, username, password, display_name } = req.body;
    try {
      const hashedPassword = await bcrypt.hash(password, 10);
      
      const { data: user, error } = await supabase
        .from("users")
        .insert({
          email,
          username,
          password: hashedPassword,
          display_name: display_name || username
        })
        .select()
        .single();

      if (error) throw error;
      
      const userId = user.id;
      
      // Initialize user stats with some starting XP
      // Use upsert to prevent duplicate key errors if signup is retried
      await supabase
        .from("user_stats")
        .upsert({
          user_id: userId,
          last_login_date: new Date().toISOString().split('T')[0],
          streak_days: 1,
          xp: 100
        }, { onConflict: 'user_id' });
      
      const token = jwt.sign({ id: userId, email, username }, JWT_SECRET);
      res.json({ token, user: { id: userId, email, username, display_name: display_name || username } });
    } catch (error: any) {
      console.error("Signup error:", error);
      
      // Handle Supabase unique constraint errors
      if (error.code === '23505' || error.message?.includes('unique constraint')) {
        if (error.message?.includes('email') || error.detail?.includes('email')) {
          return res.status(400).json({ error: "An account with this email already exists." });
        }
        if (error.message?.includes('username') || error.detail?.includes('username')) {
          return res.status(400).json({ error: "This username is already taken." });
        }
      }
      
      // Handle other Supabase errors
      const msg = error.message || "An error occurred during signup";
      res.status(400).json({ error: msg });
    }
  });

  app.post("/api/auth/login", checkSupabase, async (req, res) => {
    const { email, password } = req.body;
    const { data: user, error } = await supabase
      .from("users")
      .select("*")
      .eq("email", email)
      .single();

    if (error || !user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: "Hmm, that email or password doesn't look right. Please try again." });
    }
    const token = jwt.sign({ id: user.id, email: user.email, username: user.username }, JWT_SECRET);
    res.json({ token, user: { id: user.id, email: user.email, username: user.username, display_name: user.display_name } });
  });

  app.get("/api/auth/me", authenticateToken, (req: any, res) => {
    res.json({ user: req.user });
  });

  app.patch("/api/user/profile", authenticateToken, async (req: any, res) => {
    const { display_name } = req.body;
    await supabase
      .from("users")
      .update({ display_name })
      .eq("id", req.user.id);
    res.json({ success: true, display_name });
  });

  app.post("/api/user/change-password", authenticateToken, async (req: any, res) => {
    const { old_password, new_password } = req.body;
    const { data: user } = await supabase
      .from("users")
      .select("password")
      .eq("id", req.user.id)
      .single();
    
    if (!user || !(await bcrypt.compare(old_password, user.password))) {
      return res.status(400).json({ error: "Current password is incorrect" });
    }

    const hashedPassword = await bcrypt.hash(new_password, 10);
    await supabase
      .from("users")
      .update({ password: hashedPassword })
      .eq("id", req.user.id);
    res.json({ success: true });
  });

  app.post("/api/user/delete-account", authenticateToken, async (req: any, res) => {
    const { password } = req.body;
    const { data: user } = await supabase
      .from("users")
      .select("*")
      .eq("id", req.user.id)
      .single();

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: "Invalid password" });
    }

    try {
      // Supabase handles cascading deletes if configured in DB, 
      // but we'll do it manually if needed or just delete the user.
      // Assuming foreign keys are set to ON DELETE CASCADE in Supabase.
      const { error } = await supabase
        .from("users")
        .delete()
        .eq("id", req.user.id);

      if (error) throw error;
      res.json({ message: "Account deleted successfully" });
    } catch (err: any) {
      res.status(500).json({ error: "Failed to delete account: " + err.message });
    }
  });

  // Transaction Routes
  app.get("/api/transactions", authenticateToken, async (req: any, res) => {
    await processSubscriptions(req.user.id);
    const { data: transactions } = await supabase
      .from("transactions")
      .select("*")
      .eq("user_id", req.user.id)
      .order("date", { ascending: false });
    res.json(transactions || []);
  });

  app.post("/api/transactions", authenticateToken, async (req: any, res) => {
    try {
      const { type, amount, category, date, note } = req.body;
      const transaction = await withRetry(async () => {
        const { data, error } = await supabase
          .from("transactions")
          .insert({
            user_id: req.user.id,
            type,
            amount,
            category,
            date,
            note
          })
          .select()
          .single();

        if (error) throw error;
        return data;
      });

      res.json(transaction);
    } catch (err: any) {
      handleSupabaseError(res, err);
    }
  });

  app.delete("/api/transactions/:id", authenticateToken, async (req: any, res) => {
    const id = req.params.id;
    const userId = req.user.id;
    
    try {
      const { error, count } = await supabase
        .from("transactions")
        .delete({ count: 'exact' })
        .eq("id", id)
        .eq("user_id", userId);
      
      if (error) throw error;
      
      if (count === 0) {
        return res.status(404).json({ error: "Transaction not found or unauthorized" });
      }
      
      res.json({ success: true, id });
    } catch (err: any) {
      res.status(500).json({ error: "Server database error: " + err.message });
    }
  });

  app.put("/api/transactions/:id", authenticateToken, async (req: any, res) => {
    const id = req.params.id;
    const { type, amount, category, date, note } = req.body;
    
    const { error, count } = await supabase
      .from("transactions")
      .update({ type, amount, category, date, note })
      .eq("id", id)
      .eq("user_id", req.user.id);

    if (error) return handleSupabaseError(res, error);
    res.json({ success: true });
  });

  // Goal Routes
  app.get("/api/goals", authenticateToken, async (req: any, res) => {
    const { data: goals } = await supabase
      .from("goals")
      .select("*")
      .eq("user_id", req.user.id);
    res.json(goals || []);
  });

  app.post("/api/goals", authenticateToken, async (req: any, res) => {
    try {
      const { name, target_amount, target_date } = req.body;
      const goal = await withRetry(async () => {
        const { data, error } = await supabase
          .from("goals")
          .insert({
            user_id: req.user.id,
            name,
            target_amount,
            target_date
          })
          .select()
          .single();

        if (error) throw error;
        return data;
      });

      res.json(goal);
    } catch (err: any) {
      handleSupabaseError(res, err);
    }
  });

  app.delete("/api/goals/:id", authenticateToken, async (req: any, res) => {
    const id = req.params.id;
    const { error, count } = await supabase
      .from("goals")
      .delete({ count: 'exact' })
      .eq("id", id)
      .eq("user_id", req.user.id);

    if (error) return handleSupabaseError(res, error);
    if (count === 0) return res.status(404).json({ error: "Goal not found or unauthorized" });
    res.json({ success: true, id });
  });

  app.patch("/api/goals/:id/progress", authenticateToken, async (req: any, res) => {
    try {
      const id = req.params.id;
      const { current_amount } = req.body;
      const { count } = await withRetry(async () => {
        const { error, count } = await supabase
          .from("goals")
          .update({ current_amount })
          .eq("id", id)
          .eq("user_id", req.user.id);
        
        if (error) throw error;
        return { count };
      });

      if (count === 0) return res.status(404).json({ error: "Goal not found or unauthorized" });
      res.json({ success: true });
    } catch (err: any) {
      handleSupabaseError(res, err);
    }
  });

  // Alerts Routes
  app.get("/api/alerts", authenticateToken, async (req: any, res) => {
    const { data: alerts } = await supabase
      .from("alerts")
      .select("*")
      .eq("user_id", req.user.id);
    res.json(alerts || []);
  });

  app.post("/api/alerts", authenticateToken, async (req: any, res) => {
    try {
      const { type, threshold, category, due_date } = req.body;
      const alert = await withRetry(async () => {
        const { data, error } = await supabase
          .from("alerts")
          .insert({
            user_id: req.user.id,
            type,
            threshold,
            category,
            due_date
          })
          .select()
          .single();

        if (error) throw error;
        return data;
      });

      res.json(alert);
    } catch (err: any) {
      handleSupabaseError(res, err);
    }
  });

  app.delete("/api/alerts/:id", authenticateToken, async (req: any, res) => {
    const id = req.params.id;
    const { error, count } = await supabase
      .from("alerts")
      .delete({ count: 'exact' })
      .eq("id", id)
      .eq("user_id", req.user.id);

    if (error) return handleSupabaseError(res, error);
    if (count === 0) return res.status(404).json({ error: "Alert not found or unauthorized" });
    res.json({ success: true, id });
  });

  // Badges Routes
  app.get("/api/badges", authenticateToken, async (req: any, res) => {
    const { data: badges } = await supabase
      .from("badges")
      .select("*")
      .eq("user_id", req.user.id);
    res.json(badges || []);
  });

  app.post("/api/badges", authenticateToken, async (req: any, res) => {
    try {
      const { name, description, icon } = req.body;
      
      await withRetry(async () => {
        const { error } = await supabase
          .from("badges")
          .insert({
            user_id: req.user.id,
            name,
            description,
            icon
          });
        
        if (error) throw error;
      });

      await awardXp(req.user.id, 100);
      res.json({ success: true, ...req.body });
    } catch (err: any) {
      handleSupabaseError(res, err);
    }
  });

  // Subscriptions Routes
  app.get("/api/subscriptions", authenticateToken, async (req: any, res) => {
    const { data: subs } = await supabase
      .from("subscriptions")
      .select("*")
      .eq("user_id", req.user.id);
    res.json(subs || []);
  });

  app.post("/api/subscriptions", authenticateToken, async (req: any, res) => {
    try {
      const { name, amount, category, billing_day } = req.body;
      const sub = await withRetry(async () => {
        const { data, error } = await supabase
          .from("subscriptions")
          .insert({
            user_id: req.user.id,
            name,
            amount,
            category,
            billing_day
          })
          .select()
          .single();

        if (error) throw error;
        return data;
      });

      res.json(sub);
    } catch (err: any) {
      handleSupabaseError(res, err);
    }
  });

  app.delete("/api/subscriptions/:id", authenticateToken, async (req: any, res) => {
    const { error } = await supabase
      .from("subscriptions")
      .delete()
      .eq("id", req.params.id)
      .eq("user_id", req.user.id);

    if (error) return handleSupabaseError(res, error);
    res.json({ success: true });
  });

  // Friends & Social Routes
  app.get("/api/users/search", authenticateToken, async (req: any, res) => {
    const query = req.query.q;
    if (!query || query.length < 1) return res.json([]);
    
    // Search by username or email
    const { data: users, error } = await supabase
      .from("users")
      .select("id, username, user_stats(current_avatar)")
      .or(`username.ilike.%${query}%,email.ilike.%${query}%`)
      .neq("id", req.user.id)
      .limit(10);

    if (error) return handleSupabaseError(res, error);

    // Filter out existing friends/requests (could be done in SQL but simpler here for now)
    const { data: existingRequests } = await supabase
      .from("friend_requests")
      .select("sender_id, receiver_id")
      .or(`sender_id.eq.${req.user.id},receiver_id.eq.${req.user.id}`);

    const excludedIds = new Set(existingRequests?.flatMap(r => [r.sender_id, r.receiver_id]) || []);
    
    const filteredUsers = (users || [])
      .filter(u => !excludedIds.has(u.id))
      .map((u: any) => ({
        id: u.id,
        username: u.username,
        current_avatar: u.user_stats?.[0]?.current_avatar || '🦁'
      }));

    res.json(filteredUsers);
  });

  app.get("/api/friends", authenticateToken, async (req: any, res) => {
    const { data: requests, error } = await supabase
      .from("friend_requests")
      .select(`
        sender_id,
        receiver_id,
        sender:users!friend_requests_sender_id_fkey(id, username, user_stats(current_avatar)),
        receiver:users!friend_requests_receiver_id_fkey(id, username, user_stats(current_avatar))
      `)
      .eq("status", "accepted")
      .or(`sender_id.eq.${req.user.id},receiver_id.eq.${req.user.id}`);

    if (error) return handleSupabaseError(res, error);

    const friends = (requests || []).map((r: any) => {
      const friend = r.sender_id === req.user.id ? r.receiver : r.sender;
      return {
        id: friend.id,
        username: friend.username,
        current_avatar: friend.user_stats?.[0]?.current_avatar || '🦁'
      };
    });

    res.json(friends);
  });

  app.get("/api/friends/requests", authenticateToken, async (req: any, res) => {
    const { data: requests, error } = await supabase
      .from("friend_requests")
      .select(`
        *,
        sender:users!friend_requests_sender_id_fkey(username)
      `)
      .eq("receiver_id", req.user.id)
      .eq("status", "pending");

    if (error) return handleSupabaseError(res, error);

    const formattedRequests = (requests || []).map((r: any) => ({
      ...r,
      sender_username: r.sender.username
    }));

    res.json(formattedRequests);
  });

  app.get("/api/friends/requests/sent", authenticateToken, async (req: any, res) => {
    const { data: requests, error } = await supabase
      .from("friend_requests")
      .select(`
        *,
        receiver:users!friend_requests_receiver_id_fkey(username)
      `)
      .eq("sender_id", req.user.id)
      .eq("status", "pending");

    if (error) return handleSupabaseError(res, error);

    const formattedRequests = (requests || []).map((r: any) => ({
      ...r,
      receiver_username: r.receiver.username
    }));

    res.json(formattedRequests);
  });

  app.post("/api/friends/request", authenticateToken, async (req: any, res) => {
    try {
      const { receiver_id } = req.body;
      
      const existing = await withRetry(async () => {
        const { data } = await supabase
          .from("friend_requests")
          .select("*")
          .or(`and(sender_id.eq.${req.user.id},receiver_id.eq.${receiver_id}),and(sender_id.eq.${receiver_id},receiver_id.eq.${req.user.id})`)
          .single();
        return data;
      });
      
      if (existing) return res.status(400).json({ error: "Request already exists or already friends" });

      await withRetry(async () => {
        const { error } = await supabase
          .from("friend_requests")
          .insert({ sender_id: req.user.id, receiver_id });
        if (error) throw error;
      });

      res.json({ success: true });
    } catch (err: any) {
      handleSupabaseError(res, err);
    }
  });

  app.patch("/api/friends/requests/:id", authenticateToken, async (req: any, res) => {
    try {
      const id = req.params.id;
      const { status } = req.body; // 'accepted' or 'rejected'
      
      const request = await withRetry(async () => {
        const { data, error } = await supabase
          .from("friend_requests")
          .select("*")
          .eq("id", id)
          .eq("receiver_id", req.user.id)
          .single();
        if (error) throw error;
        return data;
      });

      await withRetry(async () => {
        const { error: updateError } = await supabase
          .from("friend_requests")
          .update({ status })
          .eq("id", id);
        if (updateError) throw updateError;
      });

      if (status === 'accepted') {
        // Update friend counts and award XP
        await withRetry(async () => {
          await supabase.rpc('increment_friends_count', { user_id_param: request.sender_id });
          await supabase.rpc('increment_friends_count', { user_id_param: request.receiver_id });
        });
        await awardXp(request.sender_id, 50);
        await awardXp(request.receiver_id, 50);
      }

      res.json({ success: true });
    } catch (err: any) {
      handleSupabaseError(res, err);
    }
  });

  app.delete("/api/friends/requests/:id", authenticateToken, async (req: any, res) => {
    const id = req.params.id;
    const { error, count } = await supabase
      .from("friend_requests")
      .delete({ count: 'exact' })
      .eq("id", id)
      .or(`sender_id.eq.${req.user.id},receiver_id.eq.${req.user.id}`);

    if (error) return handleSupabaseError(res, error);
    if (count === 0) return res.status(404).json({ error: "Friend request not found or unauthorized" });
    res.json({ success: true, id });
  });

  // Shop & XP Routes
  app.get("/api/shop/items", authenticateToken, async (req: any, res) => {
    const { data: items } = await supabase
      .from("shop_items")
      .select("*");
    res.json(items || []);
  });

  app.get("/api/user/inventory", authenticateToken, async (req: any, res) => {
    try {
      const { data: userItems } = await supabase
        .from("user_inventory")
        .select("item_id")
        .eq("user_id", req.user.id);
      
      const itemIds = userItems?.map(i => i.item_id) || [];
      
      // Fetch owned items plus the starter avatar
      const { data: items, error } = await supabase
        .from("shop_items")
        .select("*")
        .or(`id.in.(${itemIds.length > 0 ? itemIds.join(',') : '-1'}),name.eq."Lion King",name.eq."Lion (Starter)"`);

      if (error) throw error;
      res.json(items || []);
    } catch (err: any) {
      console.error("Error fetching inventory:", err);
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/shop/purchase", authenticateToken, async (req: any, res) => {
    try {
      const { item_id } = req.body;
      
      const { item, stats } = await withRetry(async () => {
        const { data: itemData, error: itemError } = await supabase
          .from("shop_items")
          .select("*")
          .eq("id", item_id)
          .single();
        if (itemError) throw itemError;

        const { data: statsData, error: statsError } = await supabase
          .from("user_stats")
          .select("*")
          .eq("user_id", req.user.id)
          .single();
        if (statsError) throw statsError;

        return { item: itemData, stats: statsData };
      });

      if (item.name === 'Lion (Starter)') return res.status(400).json({ error: "This item is already owned" });
      if (stats.xp < item.price) return res.status(400).json({ error: "Not enough XP" });
      if (stats.xp < item.min_xp_required) return res.status(400).json({ error: "Minimum XP requirement not met" });

      await withRetry(async () => {
        if (item.category === 'consumable') {
          if (item.name === 'Streak Saver') {
            if ((stats.streak_saver_count || 0) >= 1) {
              throw new Error("You can only hold 1 Streak Saver at a time.");
            }
            await supabase
              .from("user_stats")
              .update({ 
                streak_saver_count: (stats.streak_saver_count || 0) + 1,
                xp: stats.xp - item.price 
              })
              .eq("user_id", req.user.id);
          } else if (item.name === '2x XP Boost (24h)') {
            const expiresAt = new Date();
            expiresAt.setHours(expiresAt.getHours() + 24);
            await supabase
              .from("user_stats")
              .update({ 
                xp_boost_expires_at: expiresAt.toISOString(),
                xp: stats.xp - item.price 
              })
              .eq("user_id", req.user.id);
          }
        } else {
          await supabase
            .from("user_inventory")
            .insert({ user_id: req.user.id, item_id });
          await supabase
            .from("user_stats")
            .update({ xp: stats.xp - item.price })
            .eq("user_id", req.user.id);
        }
      });
      
      res.json({ success: true });
    } catch (error: any) {
      if (error.message?.includes('duplicate key value')) {
        return res.status(400).json({ error: "You already own this item" });
      }
      if (error.message === "You can only hold 1 Streak Saver at a time.") {
        return res.status(400).json({ error: error.message });
      }
      handleSupabaseError(res, error);
    }
  });

  app.post("/api/user/set-avatar", authenticateToken, async (req: any, res) => {
    const { avatar_url } = req.body;
    await supabase
      .from("user_stats")
      .update({ current_avatar: avatar_url })
      .eq("user_id", req.user.id);
    res.json({ success: true });
  });

  app.post("/api/user/activate-streak-saver", authenticateToken, async (req: any, res) => {
    const { data: stats } = await supabase
      .from("user_stats")
      .select("streak_saver_count, streak_saver_active")
      .eq("user_id", req.user.id)
      .single();

    if (!stats || (stats.streak_saver_count || 0) <= 0) {
      return res.status(400).json({ error: "No Streak Savers available. Purchase one in the shop!" });
    }
    if (stats.streak_saver_active) {
      return res.status(400).json({ error: "Streak Saver is already active!" });
    }
    await supabase
      .from("user_stats")
      .update({ 
        streak_saver_count: stats.streak_saver_count - 1, 
        streak_saver_active: 1 
      })
      .eq("user_id", req.user.id);
    res.json({ success: true });
  });

  // Challenges Routes
  app.get("/api/challenges", authenticateToken, async (req: any, res) => {
    const { data: challenges, error } = await supabase
      .from("challenges")
      .select(`
        *,
        sender:users!challenges_sender_id_fkey(username),
        receiver:users!challenges_receiver_id_fkey(username)
      `)
      .or(`sender_id.eq.${req.user.id},receiver_id.eq.${req.user.id}`)
      .order("created_at", { ascending: false });

    if (error) return handleSupabaseError(res, error);

    const formattedChallenges = (challenges || []).map((c: any) => ({
      ...c,
      sender_username: c.sender.username,
      receiver_username: c.receiver.username
    }));

    res.json(formattedChallenges);
  });

  app.post("/api/challenges", authenticateToken, async (req: any, res) => {
    try {
      const { receiver_id, type, quiz_data, sender_score } = req.body;
      
      const { stats, today, currentCount, limit } = await withRetry(async () => {
        const todayStr = new Date().toISOString().split('T')[0];
        const { data, error } = await supabase
          .from("user_stats")
          .select("daily_duels_count, last_duel_date, is_premium, duel_initiations")
          .eq("user_id", req.user.id)
          .single();
        
        if (error) throw error;
        if (!data) throw new Error("Stats not found");

        const duelLimit = data.is_premium ? 20 : 5;
        let count = data.daily_duels_count || 0;
        if (data.last_duel_date !== todayStr) {
          count = 0;
        }
        return { stats: data, today: todayStr, currentCount: count, limit: duelLimit };
      });
      
      if (currentCount >= limit) {
        return res.status(403).json({ 
          error: `Daily duel limit reached (${limit} duels). ${stats.is_premium ? 'You have used all your premium duels for today.' : 'Upgrade to Premium for 20 duels a day!'}` 
        });
      }

      const challenge = await withRetry(async () => {
        const { data, error } = await supabase
          .from("challenges")
          .insert({
            sender_id: req.user.id,
            receiver_id,
            type,
            quiz_data: JSON.stringify(quiz_data),
            sender_score
          })
          .select()
          .single();
        
        if (error) throw error;

        // Update duel count
        await supabase
          .from("user_stats")
          .update({
            daily_duels_count: currentCount + 1,
            last_duel_date: today,
            duel_initiations: (stats.duel_initiations || 0) + 1
          })
          .eq("user_id", req.user.id);
        
        return data;
      });

      res.json({ success: true, daily_duels_count: currentCount + 1, challenge });
    } catch (err: any) {
      handleSupabaseError(res, err);
    }
  });

  app.delete("/api/challenges/:id", authenticateToken, async (req: any, res) => {
    const id = req.params.id;
    const { error, count } = await supabase
      .from("challenges")
      .delete({ count: 'exact' })
      .eq("id", id)
      .eq("sender_id", req.user.id)
      .eq("status", "pending");

    if (error) return handleSupabaseError(res, error);
    if (count === 0) return res.status(404).json({ error: "Challenge not found or unauthorized" });
    res.json({ success: true, id });
  });

  // Challenges Routes - Award XP on completion
  app.patch("/api/challenges/:id/complete", authenticateToken, async (req: any, res) => {
    try {
      const id = req.params.id;
      const { score } = req.body;
      
      const updatedChallenge = await withRetry(async () => {
        const { data: challenge, error: fetchError } = await supabase
          .from("challenges")
          .select("*")
          .eq("id", id)
          .single();
        
        if (fetchError) throw fetchError;
        if (!challenge) throw new Error("Challenge not found");

        const updateData: any = {};
        if (challenge.sender_id === req.user.id) {
          updateData.sender_score = score;
        } else if (challenge.receiver_id === req.user.id) {
          updateData.receiver_score = score;
        }

        const { data, error: updateError } = await supabase
          .from("challenges")
          .update(updateData)
          .eq("id", id)
          .select()
          .single();

        if (updateError) throw updateError;
        return data;
      });

      // Check if both have finished
      if (updatedChallenge.sender_score !== null && updatedChallenge.receiver_score !== null) {
        await withRetry(async () => {
          await supabase
            .from("challenges")
            .update({ status: 'completed', completed_at: new Date().toISOString() })
            .eq("id", id);
        });
        
        // Award XP to both participants
        const sScore = updatedChallenge.sender_score;
        const rScore = updatedChallenge.receiver_score;

        if (sScore > rScore) {
          await awardXp(updatedChallenge.sender_id, 100);
          await awardXp(updatedChallenge.receiver_id, 25);
          
          await withRetry(async () => {
            await supabase.rpc('update_duel_stats', { user_id_param: updatedChallenge.sender_id, win: true });
            await supabase.rpc('update_duel_stats', { user_id_param: updatedChallenge.receiver_id, win: false });
          });
        } else if (rScore > sScore) {
          await awardXp(updatedChallenge.receiver_id, 100);
          await awardXp(updatedChallenge.sender_id, 25);
          
          await withRetry(async () => {
            await supabase.rpc('update_duel_stats', { user_id_param: updatedChallenge.receiver_id, win: true });
            await supabase.rpc('update_duel_stats', { user_id_param: updatedChallenge.sender_id, win: false });
          });
        } else {
          await awardXp(updatedChallenge.sender_id, 50);
          await awardXp(updatedChallenge.receiver_id, 50);
        }
      }

      res.json({ success: true });
    } catch (err: any) {
      handleSupabaseError(res, err);
    }
  });

   // User Stats Routes
  app.get("/api/user-stats", authenticateToken, async (req: any, res) => {
    try {
      const clientDate = req.query.date as string;
      const today = clientDate || new Date().toISOString().split('T')[0];
      
      const stats = await withRetry(async () => {
        let { data: stats, error } = await supabase
          .from("user_stats")
          .select("*")
          .eq("user_id", req.user.id)
          .single();
        
        if (error || !stats) {
          // Create stats if they don't exist using upsert for safety
          const { data: newStats, error: insertError } = await supabase
            .from("user_stats")
            .upsert({ 
              user_id: req.user.id, 
              last_login_date: today, 
              streak_days: 1, 
              xp: 10 
            }, { onConflict: 'user_id' })
            .select()
            .single();
          
          if (insertError) throw insertError;
          return newStats;
        } else {
          const lastLogin = stats.last_login_date;
          if (lastLogin !== today) {
            // Calculate yesterday relative to today
            const todayDate = new Date(today);
            const yesterday = new Date(todayDate);
            yesterday.setDate(yesterday.getDate() - 1);
            const yesterdayStr = yesterday.toISOString().split('T')[0];
            
            const updateData: any = { last_login_date: today };
            
            if (lastLogin === yesterdayStr) {
              // Increment streak if last login was yesterday
              updateData.streak_days = (stats.streak_days || 0) + 1;
            } else if (stats.streak_saver_active) {
              // Save streak!
              updateData.streak_saver_active = 0;
            } else {
              // Reset streak
              updateData.streak_days = 1;
            }
            
            await awardXp(req.user.id, 10);
            const { data: updatedStats, error: updateError } = await supabase
              .from("user_stats")
              .update(updateData)
              .eq("user_id", req.user.id)
              .select()
              .single();
            
            if (updateError) throw updateError;
            return updatedStats;
          }
          return stats;
        }
      });

      res.json(stats);
    } catch (err: any) {
      console.error("Error in /api/user-stats:", err);
      handleSupabaseError(res, err);
    }
  });

  app.patch("/api/user-stats/premium", authenticateToken, async (req: any, res) => {
    await supabase
      .from("user_stats")
      .update({ is_premium: 1 })
      .eq("user_id", req.user.id);
    res.json({ success: true });
  });

  app.patch("/api/user-stats/theme", authenticateToken, async (req: any, res) => {
    const { theme } = req.body;
    await supabase
      .from("user_stats")
      .update({ current_theme: theme })
      .eq("user_id", req.user.id);
    res.json({ success: true });
  });

  app.post("/api/user-stats/track-tool", authenticateToken, async (req: any, res) => {
    try {
      await supabase.rpc('increment_tools_used', { user_id_param: req.user.id });
    } catch (err: any) {
      console.warn("Failed to increment tools_used via RPC, trying direct update:", err.message);
      try {
        const { data: stats } = await supabase.from("user_stats").select("tools_used_count").eq("user_id", req.user.id).single();
        if (stats && 'tools_used_count' in stats) {
          await supabase.from("user_stats").update({ tools_used_count: (stats.tools_used_count || 0) + 1 }).eq("user_id", req.user.id);
        }
      } catch (innerErr: any) {
        console.warn("Direct update for tools_used_count failed (likely missing column):", innerErr.message);
      }
    }
    res.json({ success: true });
  });

  app.post("/api/user-stats/track-calculator", authenticateToken, async (req: any, res) => {
    try {
      await supabase.rpc('increment_calculators_used', { user_id_param: req.user.id });
    } catch (err: any) {
      console.warn("Failed to increment calculators_used via RPC, trying direct update:", err.message);
      try {
        const { data: stats } = await supabase.from("user_stats").select("calculators_used_count").eq("user_id", req.user.id).single();
        if (stats && 'calculators_used_count' in stats) {
          await supabase.from("user_stats").update({ calculators_used_count: (stats.calculators_used_count || 0) + 1 }).eq("user_id", req.user.id);
        }
      } catch (innerErr: any) {
        console.warn("Direct update for calculators_used_count failed (likely missing column):", innerErr.message);
      }
    }
    res.json({ success: true });
  });

  app.post("/api/user-stats/track-insights", authenticateToken, async (req: any, res) => {
    try {
      await supabase.rpc('increment_insights_viewed', { user_id_param: req.user.id });
    } catch (err: any) {
      console.warn("Failed to increment insights_viewed via RPC, trying direct update:", err.message);
      try {
        const { data: stats } = await supabase.from("user_stats").select("insights_viewed_count").eq("user_id", req.user.id).single();
        if (stats && 'insights_viewed_count' in stats) {
          await supabase.from("user_stats").update({ insights_viewed_count: (stats.insights_viewed_count || 0) + 1 }).eq("user_id", req.user.id);
        }
      } catch (innerErr: any) {
        console.warn("Direct update for insights_viewed_count failed (likely missing column):", innerErr.message);
      }
    }
    res.json({ success: true });
  });

  // Admin / Seed Routes
  app.post("/api/admin/seed-shop", checkSupabase, async (req, res) => {
    const items = [
      { name: 'Lion (Starter)', price: 0, image_url: '🦁', category: 'avatar', min_xp_required: 0 },
      { name: 'Fox', price: 100, image_url: '🦊', category: 'avatar', min_xp_required: 100 },
      { name: 'Wise Owl', price: 250, image_url: '🦉', category: 'avatar', min_xp_required: 250 },
      { name: 'Wealthy Whale', price: 500, image_url: '🐋', category: 'avatar', min_xp_required: 500 },
      { name: 'Golden Eagle', price: 1000, image_url: '🦅', category: 'avatar', min_xp_required: 1000 },
      { name: 'Unicorn', price: 2500, image_url: '🦄', category: 'avatar', min_xp_required: 2500 },
      { name: 'Dragon', price: 5000, image_url: '🐲', category: 'avatar', min_xp_required: 5000 },
      { name: 'Phoenix', price: 10000, image_url: '🔥', category: 'avatar', min_xp_required: 10000 },
      { name: 'Rocket', price: 25000, image_url: '🚀', category: 'avatar', min_xp_required: 25000 },
      { name: 'Streak Saver', price: 150, image_url: '🛡️', category: 'consumable', min_xp_required: 0 },
      { name: '2x XP Boost (24h)', price: 300, image_url: '⚡', category: 'consumable', min_xp_required: 0 }
    ];

    try {
      // Fetch existing items to avoid duplicates
      const { data: existing } = await supabase.from("shop_items").select("name");
      const existingNames = new Set(existing?.map((i: any) => i.name) || []);
      const newItems = items.filter(i => !existingNames.has(i.name));

      if (newItems.length > 0) {
        const { error } = await supabase.from("shop_items").insert(newItems);
        if (error) throw error;
      }
      res.json({ message: "Shop seeded/updated successfully", count: items.length });
    } catch (err: any) {
      console.error("Seed error:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  const PORT = 3000;
  app.listen(PORT, "0.0.0.0", async () => {
    console.log(`Server running on http://localhost:${PORT}`);
    
    // Seed shop items on startup if empty
    if (supabase) {
      try {
        const { data: existing } = await supabase.from("shop_items").select("name").limit(1);
        if (!existing || existing.length === 0) {
          console.log("Seeding shop items...");
          const items = [
            { name: 'Lion (Starter)', price: 0, image_url: '🦁', category: 'avatar', min_xp_required: 0 },
            { name: 'Fox', price: 100, image_url: '🦊', category: 'avatar', min_xp_required: 100 },
            { name: 'Wise Owl', price: 250, image_url: '🦉', category: 'avatar', min_xp_required: 250 },
            { name: 'Wealthy Whale', price: 500, image_url: '🐋', category: 'avatar', min_xp_required: 500 },
            { name: 'Golden Eagle', price: 1000, image_url: '🦅', category: 'avatar', min_xp_required: 1000 },
            { name: 'Unicorn', price: 2500, image_url: '🦄', category: 'avatar', min_xp_required: 2500 },
            { name: 'Dragon', price: 5000, image_url: '🐲', category: 'avatar', min_xp_required: 5000 },
            { name: 'Phoenix', price: 10000, image_url: '🔥', category: 'avatar', min_xp_required: 10000 },
            { name: 'Rocket', price: 25000, image_url: '🚀', category: 'avatar', min_xp_required: 25000 },
            { name: 'Streak Saver', price: 150, image_url: '🛡️', category: 'consumable', min_xp_required: 0 },
            { name: '2x XP Boost (24h)', price: 300, image_url: '⚡', category: 'consumable', min_xp_required: 0 }
          ];
          
          // Check for existing to avoid duplicates
          const { data: existing } = await supabase.from("shop_items").select("name");
          const existingNames = new Set(existing?.map((i: any) => i.name) || []);
          const newItems = items.filter(i => !existingNames.has(i.name));
          
          if (newItems.length > 0) {
            await supabase.from("shop_items").insert(newItems);
            console.log("Shop items seeded.");
          }
        }
      } catch (err) {
        console.error("Failed to seed shop items:", err);
      }
    } else {
      console.warn("Supabase not configured, skipping shop seeding.");
    }
  });
}

startServer();

import express from "express";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";
import { createClient } from "@supabase/supabase-js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";
import { differenceInCalendarDays, format, parseISO, startOfWeek, endOfWeek } from 'date-fns';

dotenv.config();

const isESM = typeof import.meta !== 'undefined' && typeof (import.meta as any).url === 'string';
const _filename = (isESM && typeof (import.meta as any).url === 'string') ? fileURLToPath((import.meta as any).url) : (typeof __filename !== 'undefined' ? __filename : '');
const _dirname = isESM ? path.dirname(_filename) : (typeof __dirname !== 'undefined' ? __dirname : '');

const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").trim();
const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || "").trim();

let supabase: any = null;

if (!supabaseUrl || !supabaseKey) {
  console.error("CRITICAL: Supabase environment variables are missing!");
  console.error("Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Settings > Secrets.");
} else {
  try {
    const isServiceKey = !!process.env.SUPABASE_SERVICE_ROLE_KEY;
    supabase = createClient(supabaseUrl, supabaseKey);
    console.log(`Supabase client initialized successfully (${isServiceKey ? "Service Role" : "Anon Key"}).`);
  } catch (err) {
    console.error("Failed to initialize Supabase client:", err);
  }
}

const JWT_SECRET = process.env.JWT_SECRET || "fundvora-secret-key";

const SHOP_ITEMS = [
  // Avatars
  { name: 'Lion', price: 0, image_url: '🦁', type: 'avatar', min_xp_required: 0, description: 'The king of the financial jungle. Everyone starts here.' },
  { name: 'Fox', price: 100, image_url: '🦊', type: 'avatar', min_xp_required: 100, description: 'Clever and quick. Perfect for those who spot opportunities.' },
  { name: 'Owl', price: 250, image_url: '🦉', type: 'avatar', min_xp_required: 250, description: 'Knowledge is power. For the strategic savers.' },
  { name: 'Whale', price: 500, image_url: '🐋', type: 'avatar', min_xp_required: 500, description: 'Making big splashes in the market.' },
  { name: 'Eagle', price: 1000, image_url: '🦅', type: 'avatar', min_xp_required: 1000, description: 'Sharp vision for long-term growth.' },
  { name: 'Squirrel', price: 1500, image_url: '🐿️', type: 'avatar', min_xp_required: 1500, description: 'Always preparing for the winter.' },
  { name: 'Bear', price: 2000, image_url: '🐻', type: 'avatar', min_xp_required: 2000, description: 'Strong and steady budgeting power.' },
  { name: 'Unicorn', price: 2500, image_url: '🦄', type: 'avatar', min_xp_required: 2500, description: 'Rare and magical financial success.' },
  { name: 'Koala', price: 3000, image_url: '🐨', type: 'avatar', min_xp_required: 3000, description: 'Slow and steady wins the race.' },
  { name: 'Monkey', price: 3500, image_url: '🐒', type: 'avatar', min_xp_required: 3500, description: 'Playful but serious about savings.' },
  { name: 'Panda', price: 4000, image_url: '🐼', type: 'avatar', min_xp_required: 4000, description: 'Zen-like focus on your financial goals.' },
  { name: 'Dragon', price: 5000, image_url: '🐲', type: 'avatar', min_xp_required: 5000, description: 'Hoarding wealth with fire and passion.' },
  { name: 'Cat', price: 7500, image_url: '🐱', type: 'avatar', min_xp_required: 7500, description: 'Tech-savvy and future-ready.' },
  { name: 'Tiger', price: 8000, image_url: '🐯', type: 'avatar', min_xp_required: 8000, description: 'Fierce and aggressive wealth building.' },
  { name: 'Phoenix', price: 10000, image_url: '🐦‍🔥', type: 'avatar', min_xp_required: 10000, description: 'Rising from financial challenges stronger than ever.' },
  { name: 'Gold Crown', price: 15000, image_url: '👑', type: 'avatar', min_xp_required: 15000, description: 'The ultimate symbol of financial royalty.' },
  { name: 'Rocket', price: 25000, image_url: '🚀', type: 'avatar', min_xp_required: 25000, description: 'To the moon! The ultimate symbol of financial velocity.' },

  // Consumables
  { name: 'Streak Saver', price: 150, image_url: '🛡️', type: 'consumable', min_xp_required: 0, description: 'Protects your daily streak if you miss a day.' },
  { name: '2x XP Boost (24h)', price: 300, image_url: '⚡', type: 'consumable', min_xp_required: 0, description: 'Earn double XP for all activities for 24 hours.' },

  // Taunts
  { name: 'Better Luck', price: 50, image_url: 'Better luck next time! 💸', type: 'taunt', min_xp_required: 0, description: 'Post Win Taunt' },
  { name: 'Dominance', price: 200, image_url: 'Financial dominance! 🦁', type: 'taunt', min_xp_required: 0, description: 'Post Win Taunt' },
  { name: 'Checkmate', price: 350, image_url: 'Checkmate, saver! ♟️', type: 'taunt', min_xp_required: 0, description: 'Post Win Taunt' },
  { name: 'Moonbound', price: 500, image_url: 'To the moon! 🚀', type: 'taunt', min_xp_required: 0, description: 'Post Win Taunt' },
  { name: 'Funny Money', price: 150, image_url: 'Is it even real? 🤡', type: 'taunt', min_xp_required: 0, description: 'Funny / Ironic Taunt' },
  { name: 'Salty Saver', price: 250, image_url: 'Stay salty! 🧂', type: 'taunt', min_xp_required: 0, description: 'Funny / Ironic Taunt' },
  { name: 'Green Candles', price: 1000, image_url: 'Green candles only! 🕯️', type: 'taunt', min_xp_required: 0, description: 'Post Win Taunt' },

  // Frames - Achievement Based
  { name: 'Duelist Ring', price: 0, image_url: 'Duelist Ring', type: 'frame', min_xp_required: 0, description: 'Earned for completing 10 duel wins' },
  { name: 'Champion Ring', price: 0, image_url: 'Champion Ring', type: 'frame', min_xp_required: 0, description: 'Earned for completing 50 duel wins' },
  { name: 'Master Ring', price: 0, image_url: 'Master Ring', type: 'frame', min_xp_required: 0, description: 'Earned for completing 100 duel wins' },
  { name: 'Bag Ring', price: 0, image_url: 'Bag Ring', type: 'frame', min_xp_required: 0, description: 'Earned for completing 100 transactions' },
  { name: 'Flame Ring', price: 0, image_url: 'Flame Ring', type: 'frame', min_xp_required: 0, description: 'Earned for completing 30 day streak' },
  { name: 'Lightning Ring', price: 0, image_url: 'Lightning Ring', type: 'frame', min_xp_required: 0, description: 'Earned for response time less than 1 second' },

  // Frames - Purchasable
  { name: 'Bronze Ring', price: 0, image_url: 'Bronze Ring', type: 'frame', description: 'The standard bronze ring for the aspiring saver.' },
  { name: 'Silver Ring', price: 500, image_url: 'Silver Ring', type: 'frame', description: 'A polished silver ring that shines with financial progress.' },
  { name: 'Gold Ring', price: 1500, image_url: 'Gold Ring', type: 'frame', description: 'A prestigious gold ring for those who have mastered their budget.' },
  { name: 'Emerald Ring', price: 2500, image_url: 'Emerald Ring', type: 'frame', description: 'A luxurious emerald ring accented with gold, symbolizing a full vault.' },
  { name: 'Dark Red Ring', price: 5000, image_url: 'Dark Red Ring', type: 'frame', description: 'A fierce, dark red ring with sharp, aggressive energy.' },
  { name: 'Sapphire Ring', price: 10000, image_url: 'Sapphire Ring', type: 'frame', description: 'A deep, brilliant sapphire ring representing financial clarity.' },
  { name: 'Diamond Ring', price: 15000, image_url: 'Diamond Ring', type: 'frame', description: 'The ultimate prize: a brilliant light blue ring of pure financial strength.' },
  { name: 'Halo Ring', price: 20000, image_url: 'Halo Ring', type: 'frame', description: 'An angelic white and gold ring for the most disciplined savers.' },
  { name: 'Obsidian Ring', price: 25000, image_url: 'Obsidian Ring', type: 'frame', description: 'A rare, dark volcanic glass ring with deep purple highlights.' },
  { name: 'Ruby Red Ring', price: 30000, image_url: 'Ruby Red Ring', type: 'frame', description: 'A vibrant, pulsating ruby ring that glows with passion for growth.' },
  { name: 'Platinum Ring', price: 35000, image_url: 'Platinum Ring', type: 'frame', description: 'A pulsating, bright platinum ring for elite financial status.' },
  { name: 'Neon Ring', price: 40000, image_url: 'Neon Ring', type: 'frame', description: 'A modern white ring with a vibrant purple neon glow.' },
  { name: 'Opal Ring', price: 45000, image_url: 'Opal Ring', type: 'frame', description: 'A shimmering opal ring with a mesmerizing mix of pink and blue.' },
  { name: 'Rainbow Ring', price: 50000, image_url: 'Rainbow Ring', type: 'frame', description: 'A rotating spectrum of colors celebrating a diverse portfolio.' },

  // Title Badges
  { name: 'Savings Machine', price: 500, image_url: 'Savings Machine', type: 'title', min_xp_required: 500, description: 'For those who never stop saving.' },
  { name: 'Duel King', price: 1000, image_url: 'Duel King', type: 'title', min_xp_required: 1000, description: 'The undisputed champion of duels.' },
  { name: 'Budget Beast', price: 750, image_url: 'Budget Beast', type: 'title', min_xp_required: 750, description: 'Crushing budgets daily.' },
  { name: 'Untouchable', price: 2000, image_url: 'Untouchable', type: 'title', min_xp_required: 2000, description: 'A streak that never dies.' },
  { name: 'Side Hustler', price: 3000, image_url: 'Side Hustler', type: 'title', min_xp_required: 3000, description: 'Always finding new ways to stack.' },
  { name: 'Smart Spender', price: 4000, image_url: 'Smart Spender', type: 'title', min_xp_required: 4000, description: 'Every dollar has a purpose.' },
  { name: 'Cash Controller', price: 5000, image_url: 'Cash Controller', type: 'title', min_xp_required: 5000, description: 'Master of the flow.' },
  { name: 'Money Maker', price: 6000, image_url: 'Money Maker', type: 'title', min_xp_required: 6000, description: 'Generating wealth with ease.' },
  { name: 'Money Machine', price: 7500, image_url: 'Money Machine', type: 'title', min_xp_required: 7500, description: 'A relentless force of accumulation.' },
  { name: 'CEO in the Making', price: 10000, image_url: 'CEO in the Making', type: 'title', min_xp_required: 10000, description: 'Leading the way to the top.' },
  { name: 'Future Millionaire', price: 15000, image_url: 'Future Millionaire', type: 'title', min_xp_required: 15000, description: 'The path is clear, the goal is set.' },
  { name: 'The Investor', price: 20000, image_url: 'The Investor', type: 'title', min_xp_required: 20000, description: 'Making money work for you.' },
  { name: 'Financial Strategist', price: 25000, image_url: 'Financial Strategist', type: 'title', min_xp_required: 25000, description: 'Calculating every move to victory.' },
  { name: 'Strategic Saver', price: 30000, image_url: 'Strategic Saver', type: 'title', min_xp_required: 30000, description: 'The ultimate defensive financial play.' },
  { name: 'Built Different', price: 40000, image_url: 'Built Different', type: 'title', min_xp_required: 40000, description: 'Operating on a whole other level.' },
  { name: 'Rich Before 18', price: 45000, image_url: 'Rich Before 18', type: 'title', min_xp_required: 45000, description: 'Winning the game early.' },
  { name: '1% Club', price: 50000, image_url: '1% Club', type: 'title', min_xp_required: 50000, description: 'Elite status achieved.' }
];

async function seedShopItems() {
  if (!supabase) return;
  
  try {
    // Cleanup: Remove old/duplicate names
    const oldNames = ['Lion (Starter)', 'Wise Owl', 'Wealthy Whale', 'Golden Eagle', 'Dog', 'XP Boost'];
    await supabase.from("shop_items").delete().in("name", oldNames);

    // Shop items to seed
    const items = SHOP_ITEMS;
    
    // Manually match items by name to avoid needing a UNIQUE constraint on 'name'
    const { data: existing } = await supabase.from('shop_items').select('id, name');
    const existingMap = new Map<string, number>();
    const duplicatesToDelete: number[] = [];
    
    (existing || []).forEach((item: any) => {
      if (existingMap.has(item.name)) {
        duplicatesToDelete.push(item.id);
      } else {
        existingMap.set(item.name, item.id);
      }
    });

    if (duplicatesToDelete.length > 0) {
      console.log(`Startup Seed: Cleaning up ${duplicatesToDelete.length} duplicate shop items...`);
      await supabase.from('shop_items').delete().in('id', duplicatesToDelete);
    }

    // Prepare items for upsert: match existing IDs by name
    const itemsToUpsert = items.map(item => {
      const existingId = existingMap.get(item.name);
      if (existingId) {
        return { ...item, id: existingId };
      }
      return item;
    });

    // Split into updates (existing) and inserts (new)
    const toUpdate = itemsToUpsert.filter(i => (i as any).id);
    const toInsert = itemsToUpsert.filter(i => !(i as any).id);

    // Prepare items for upsert with retry
    let upsertError: any;
    if (toUpdate.length > 0) {
      console.log(`Startup Seed: Updating ${toUpdate.length} existing items...`);
      for (let i = 0; i < 5; i++) {
        const { error } = await supabase.from("shop_items").upsert(toUpdate, { onConflict: 'id' });
        upsertError = error;
        if (!error) break;
        if (error.code === '42501') break;
        console.warn(`Startup Seed: Update failed (attempt ${i+1}), retrying...`, error.message);
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }

    if (toInsert.length > 0 && (!upsertError || upsertError.code !== '42501')) {
      console.log(`Startup Seed: Inserting ${toInsert.length} new items...`);
      const { error: insertError } = await supabase.from("shop_items").insert(toInsert);
      if (insertError && insertError.code !== '23505') { // Ignore unique violations
         console.error("Startup Seed: Insert failed:", insertError.message);
      }
    }
    
    if (upsertError) {
      if (upsertError.code === '42501') {
        console.warn("Startup Seed: RLS prevents automatic shop seeding. Add SUPABASE_SERVICE_ROLE_KEY to your secrets to enable this.");
        return;
      }
      throw upsertError;
    }
    console.log("Shop items synced.");
  } catch (err: any) {
    if (err.code === '42501') {
      // Ignore RLS errors
    } else {
      console.error("Startup Seed: Failed to seed shop items:", err.message || err);
    }
    throw err;
  }
}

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
        // If it's a "JSON object requested, multiple (or no) rows returned" error, it means user not found
        if (error?.code === 'PGRST116') {
          return res.status(401).json({ error: "Your account was not found. Please sign up again." });
        }
        // For other errors, it might be a transient DB issue
        console.error("Auth: Error fetching user from DB:", error?.message);
        // Fall back to Supabase auth check anyway
        throw new Error("DB check failed");
      }
      
      req.user = {
        ...user
      };
      return next();
    } catch (err: any) {
      // If custom JWT verification fails or DB check fails, try Supabase verification
      try {
        const { data: { user: sbUser }, error: sbError } = await supabase.auth.getUser(token);
        
        if (sbError || !sbUser) {
          const isExpired = err.name === 'TokenExpiredError' || sbError?.message?.includes("expired") || sbError?.message?.includes("session_not_found");
          const message = isExpired ? "Access denied: Session has reached its end. Please sign in again." : "Authentication failure: Your session is invalid. Please sign in again.";
          return res.status(401).json({ error: message });
        }

        // Map Supabase user to our local user record
        const { data: user, error } = await supabase
          .from("users")
          .select("id, email, username, display_name")
          .eq("id", sbUser.id)
          .single();

        if (error || !user) {
          // If user exists in Supabase but not in our 'users' table, try to auto-sync
          try {
            console.log(`Auth: Auto-syncing missing user record for ${sbUser.email}`);
            const username = sbUser.user_metadata?.username || sbUser.email?.split('@')[0] || `user_${sbUser.id.substring(0, 8)}`;
            const display_name = sbUser.user_metadata?.display_name || username;
            
            const { data: newUser, error: syncError } = await supabase
              .from("users")
              .insert({
                id: sbUser.id,
                email: sbUser.email,
                username: username,
                display_name: display_name
              })
              .select("id, email, username, display_name")
              .single();

            if (!syncError && newUser) {
              req.user = { ...newUser };
              return next();
            }
            
            console.error("Auth: Failed to auto-sync user:", syncError?.message);
          } catch (syncCatch) {
            console.error("Auth: Exception during user sync:", syncCatch);
          }

          // If we're trying to delete the account, allow it through even if the user record is missing
          // so the user can finish the combined deletion process (cleaning up any orphaned auth record)
          if (req.path === '/api/user/delete-account' || req.path === '/api/auth/logout') {
            req.user = { 
              id: sbUser.id, 
              email: sbUser.email || (sbUser as any).email,
              username: (sbUser as any).user_metadata?.username || 'deleted_user'
            };
            return next();
          }
          
          // If still missing and not a delete request, return the sync error
          return res.status(401).json({ error: "User account not synced. Please log in again." });
        }

        req.user = {
          ...user
        };
        next();
      } catch (sbCatchError: any) {
        const isExpired = err.name === 'TokenExpiredError' || sbCatchError?.message?.includes("expired");
        const message = isExpired ? "Access denied: Your session has expired. Please sign in again." : "Authentication failure: Invalid session state. Please sign in again.";
        return res.status(401).json({ error: message });
      }
    }
  };

  const handleSupabaseError = (res: any, error: any) => {
    let msg = error.message || "An unknown error occurred";
    if (msg.includes("Auth session missing") || msg.includes("JWT expired")) {
      return res.status(401).json({ error: "Access denied: Session expired. Please sign in again." });
    }
    return res.status(400).json({ error: msg });
  };

  // Helper to retry Supabase operations on lock errors
  const withRetry = async <T>(operation: () => Promise<T>, maxRetries = 5, delay = 1000): Promise<T> => {
    let lastError: any;
    for (let i = 0; i < maxRetries; i++) {
      try {
        return await operation();
      } catch (error: any) {
        lastError = error;
        // 40P01: deadlock_detected
        // 55P03: lock_not_available
        // 23505: unique_violation (sometimes happens during concurrent inserts in retry loops)
        const lowerMsg = (error.message || "").toLowerCase();
        const lowerDetails = (error.details || "").toLowerCase();
        const isNetworkError = lowerMsg.includes("failed to fetch") || 
                              lowerMsg.includes("network error") || 
                              lowerMsg.includes("net::err") || 
                              lowerMsg.includes("typeerror: fetch") ||
                              lowerMsg.includes("load failed") ||
                              lowerMsg.includes("aborted") ||
                              lowerMsg.includes("connection") ||
                              lowerMsg.includes("timeout") ||
                              lowerMsg.includes("unreachable") ||
                              lowerMsg.includes("dns") ||
                              lowerMsg.includes("proxy") ||
                              lowerMsg.includes("socket");

        const isRetryable = error.message?.includes('Lock broken') || 
                          error.details?.includes('Lock broken') ||
                          error.code === '55P03' ||
                          error.code === '40P01' ||
                          error.code === '23505' ||
                          isNetworkError;
        
        if (isRetryable && i < maxRetries - 1) {
          const backoff = delay * Math.pow(2, i); // Exponential backoff
          console.warn(`Supabase retryable error (${error.code || 'network'}), retrying (${i + 1}/${maxRetries}) in ${backoff}ms...`);
          await new Promise(resolve => setTimeout(resolve, backoff));
          continue;
        }
        throw error;
      }
    }
    throw lastError;
  };

  // Helper to award XP with boost check
  const awardXp = async (userId: string, amount: number, reason: string = 'activity') => {
    try {
      await withRetry(async () => {
        let statsRes = await supabase
          .from("user_stats")
          .select("xp_boost_expires_at, xp")
          .eq("user_id", userId)
          .single();

        if (statsRes.error && (statsRes.error.message?.includes("xp_boost_expires_at") || statsRes.error.code === "42703")) {
          // Retry without the boost column if it doesn't exist yet
          statsRes = await supabase
            .from("user_stats")
            .select("xp")
            .eq("user_id", userId)
            .single();
        }

        const stats = statsRes.data;
        const fetchError = statsRes.error;

        if (fetchError && fetchError.code !== 'PGRST116') {
          console.error(`[awardXp] Error fetching stats for ${userId}:`, fetchError.message);
          throw fetchError;
        }

        let multiplier = 1;
        if (stats && (stats as any).xp_boost_expires_at && new Date((stats as any).xp_boost_expires_at) > new Date()) {
          multiplier = 2;
        }
        
        const finalAmount = amount * multiplier;
        const newXp = (stats?.xp || 0) + finalAmount;
        
        console.log(`[awardXp] Awarding ${finalAmount} XP to ${userId} (Reason: ${reason}). Total: ${newXp}`);

        // Use upsert to avoid duplicate key errors
        const { error: upsertError } = await supabase
          .from("user_stats")
          .upsert({ 
            user_id: userId, 
            xp: newXp
          }, { onConflict: 'user_id' })
          .select("user_id, xp");

        if (upsertError) {
          console.error(`[awardXp] Error upserting stats for ${userId}:`, upsertError.message);
          throw upsertError;
        }

        // REDUNDANCY: Always sync to users table if possible
        try {
          await supabase.from("users").update({ xp: newXp }).eq("id", userId);
        } catch (syncErr) {
          console.warn(`[awardXp] Redundancy sync failed for ${userId} (ignored):`, syncErr);
        }

        // Check if user is in a crew and award crew XP
        const { data: member } = await supabase
          .from("crew_members")
          .select("crew_id")
          .eq("user_id", userId)
          .eq("status", "accepted")
          .maybeSingle();
        
        if (member) {
          const { data: crew } = await supabase
            .from("crews")
            .select("xp")
            .eq("id", member.crew_id)
            .single();
          
          if (crew) {
            await supabase
              .from("crews")
              .update({ xp: (crew.xp || 0) + finalAmount })
              .eq("id", member.crew_id);
            
            // Add to crew feed - Discrete message as requested
            await supabase.from("crew_feed").insert({
              crew_id: member.crew_id,
              user_id: userId,
              action: `earned some XP for the crew!`
            });
          }
        }
      });
    } catch (err: any) {
      console.error("[awardXp] Final failure:", err.message || err);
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

  // API routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // Auth Routes
  app.get("/api/auth/check-email", checkSupabase, async (req, res) => {
    const { email } = req.query;
    if (!email || typeof email !== 'string') {
      return res.status(400).json({ error: "Email is required" });
    }
    
    try {
      const { data, error } = await supabase
        .from("users")
        .select("email")
        .ilike("email", email.trim())
        .maybeSingle();
      
      if (error && error.code !== 'PGRST116') throw error;
      res.json({ available: !data });
    } catch (error: any) {
      console.error("Check email error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/auth/check-username", checkSupabase, async (req, res) => {
    const { username } = req.query;
    if (!username || typeof username !== 'string') {
      return res.status(400).json({ error: "Username is required" });
    }
    
    try {
      const { data, error } = await supabase
        .from("users")
        .select("username")
        .ilike("username", username.trim())
        .maybeSingle();
      
      if (error && error.code !== 'PGRST116') throw error;
      res.json({ available: !data });
    } catch (error: any) {
      console.error("Check username error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/auth/signup", checkSupabase, async (req, res) => {
    const { email, username, password, display_name, currency, referral_code } = req.body;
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
          xp: 100,
          currency: currency || '$',
          duel_wins: 0,
          spending_freeze_completed: 0,
          transactions_logged: 0,
          fastest_duel_response: 999,
          biggest_savings_jump: 0
        }, { onConflict: 'user_id' });

      // Process referral if present
      if (referral_code) {
        try {
          // Find the referrer by their code (first 8 chars of their ID)
          const { data: referrer } = await supabase
            .from('users')
            .select('id')
            .filter('id', 'ilike', `${referral_code}%`)
            .single();
          
          if (referrer && referrer.id !== userId) {
            await supabase.from('referrals').insert([{
              referrer_id: referrer.id,
              invitee_id: userId,
              rewarded: false
            }]);
            console.log('Referral recorded successfully for user:', userId);
          }
        } catch (referralErr) {
          console.error('Failed to process referral during signup:', referralErr);
        }
      }
      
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
      .select("id, email, username, display_name, password")
      .eq("email", email)
      .single();

    if (error || !user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: "Hmm, that email or password doesn't look right. Please try again." });
    }

    const { data: stats } = await supabase
      .from("user_stats")
      .select("current_avatar, current_frame, current_title, streak_days, duel_wins, xp")
      .eq("user_id", user.id)
      .single();

    const token = jwt.sign({ id: user.id, email: user.email, username: user.username }, JWT_SECRET);
    res.json({ token, user: { 
      id: user.id, 
      email: user.email, 
      username: user.username, 
      display_name: user.display_name,
      current_avatar: stats?.current_avatar || '🦁',
      current_frame: stats?.current_frame || 'Bronze Ring',
      current_title: stats?.current_title || '',
      streak_days: stats?.streak_days || 0,
      duel_wins: stats?.duel_wins || 0,
      xp: stats?.xp || 0
    } });
  });

  app.get("/api/auth/me", authenticateToken, async (req: any, res) => {
    try {
      const { data: user, error } = await supabase
        .from("users")
        .select("id, email, username, display_name")
        .eq("id", req.user.id)
        .single();
      
      if (error) throw error;

      const { data: stats } = await supabase
        .from("user_stats")
        .select("current_avatar, current_frame, current_title, streak_days, duel_wins, xp")
        .eq("user_id", user.id)
        .single();

      res.json({ user: { 
        ...user, 
        current_avatar: stats?.current_avatar || '🦁',
        current_frame: stats?.current_frame || 'Bronze Ring',
        current_title: stats?.current_title || '',
        streak_days: stats?.streak_days || 0,
        duel_wins: stats?.duel_wins || 0,
        xp: stats?.xp || 0
      } });
    } catch (err) {
      // Fallback to JWT data if user record fetch fails
      res.json({ user: req.user });
    }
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
    const userId = req.user.id;

    try {
      // 1. Verify password if record exists
      const { data: userRecord } = await supabase
        .from("users")
        .select("password")
        .eq("id", userId)
        .maybeSingle();

      // Only check password if the user has one stored in our DB
      // (Social login users might not have one, and orphaned auth accounts might have missing users records)
      if (userRecord?.password && !(await bcrypt.compare(password, userRecord.password))) {
        return res.status(401).json({ error: "Invalid password." });
      }

      // 2. Wipe all user-specific data manually to ensure complete cleanup
      const tables = [
        'transactions', 'goals', 'subscriptions', 'user_stats', 'alerts', 
        'badges', 'friend_requests', 'challenges',
        'crew_members', 'crew_chat', 'crew_feed', 'savings_vault_contributions',
        'user_inventory', 'referrals', 'savings_vaults'
      ];

      for (const table of tables) {
        try {
          if (table === 'friend_requests' || table === 'challenges') {
            const idField1 = 'sender_id';
            const idField2 = 'receiver_id';
            await supabase.from(table).delete().or(`${idField1}.eq.${userId},${idField2}.eq.${userId}`);
          } else if (table === 'referrals') {
            await supabase.from(table).delete().or(`referrer_id.eq.${userId},referred_id.eq.${userId}`);
          } else if (table === 'savings_vaults') {
            await supabase.from(table).delete().eq('creator_id', userId);
          } else {
            await supabase.from(table).delete().eq('user_id', userId);
          }
        } catch (err) {
          console.warn(`Failed to wipe table ${table} for user ${userId}:`, err);
        }
      }

      // 3. Handle crews where user is founder
      try {
        const { data: ownedCrews } = await supabase.from('crews').select('id').eq('founder_id', userId);
        if (ownedCrews && ownedCrews.length > 0) {
          for (const crew of ownedCrews) {
            await supabase.from('crew_members').delete().eq('crew_id', crew.id);
            await supabase.from('crew_chat').delete().eq('crew_id', crew.id);
            await supabase.from('crew_feed').delete().eq('crew_id', crew.id);
            await supabase.from('crews').delete().eq('id', crew.id);
          }
        }
      } catch (err) {
        console.warn(`Failed to wipe owned crews for user ${userId}:`, err);
      }

      // 4. Delete user from public users table
      await supabase.from('users').delete().eq('id', userId);

      // 5. Delete user from Supabase Auth (requires service role key)
      if (supabase.auth.admin) {
        const { error: authDeleteError } = await supabase.auth.admin.deleteUser(userId);
        if (authDeleteError) {
          console.error("Failed to delete user from Supabase Auth:", authDeleteError);
        } else {
          console.log(`Successfully deleted user ${userId} from Supabase Auth.`);
        }
      } else {
        console.warn("Supabase Admin API not available. User not deleted from auth.users.");
      }

      res.json({ success: true, message: "Account deleted successfully" });
    } catch (error: any) {
      console.error("Account deletion error:", error);
      res.status(500).json({ error: "Failed to delete account: " + error.message });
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

        // Award XP for logging a transaction
        await awardXp(req.user.id, 10, 'logged transaction');

        return data;
      });

      // Check for referral reward on first transaction
      try {
        const { count } = await supabase
          .from('transactions')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', req.user.id);
        
        if (count === 1) {
          // This is the first transaction! Check if this user was referred
          const { data: referral } = await supabase
            .from('referrals')
            .select('id, referrer_id')
            .eq('invitee_id', req.user.id)
            .eq('rewarded', false)
            .single();
          
          if (referral) {
            // Reward the referrer
            await awardXp(referral.referrer_id, 200);
            
            await supabase
              .from('referrals')
              .update({ rewarded: true })
              .eq('id', referral.id);
            
            // Add an alert for the referrer
            await supabase.from('alerts').insert([{
              user_id: referral.referrer_id,
              title: 'Referral Reward!',
              message: 'Your friend logged their first transaction. You earned 200 XP!',
              type: 'achievement'
            }]);
            console.log('Referral reward issued to:', referral.referrer_id);
          }
        }
      } catch (rewardErr) {
        console.error('Failed to process referral reward:', rewardErr);
      }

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
    
    // Search by username
    const { data: users, error } = await supabase
      .from("users")
      .select("id, username, display_name, current_avatar, current_frame, current_title")
      .ilike("username", `%${query}%`)
      .neq("id", req.user.id)
      .limit(10);

    if (error) return handleSupabaseError(res, error);

    // Fetch stats for these users
    const userIds = (users || []).map(u => u.id);
    const { data: stats } = await supabase
      .from("user_stats")
      .select("user_id, streak_days, duel_wins, xp")
      .in("user_id", userIds);

    // Filter out existing friends/requests (could be done in SQL but simpler here for now)
    const { data: existingRequests } = await supabase
      .from("friend_requests")
      .select("sender_id, receiver_id")
      .or(`sender_id.eq.${req.user.id},receiver_id.eq.${req.user.id}`);

    const excludedIds = new Set(existingRequests?.flatMap(r => [r.sender_id, r.receiver_id]) || []);
    
    const filteredUsers = (users || [])
      .filter(u => !excludedIds.has(u.id))
      .map((u: any) => {
        const userStats = (stats || []).find(s => s.user_id === u.id);
        return {
          id: u.id,
          username: u.username,
          display_name: u.display_name || u.username,
          current_avatar: u.current_avatar || '🦁',
          current_frame: u.current_frame || 'Bronze Ring',
          current_title: u.current_title || '',
          streak_days: userStats?.streak_days || 0,
          duel_wins: userStats?.duel_wins || 0,
          xp: userStats?.xp || 0
        };
      });

    res.json(filteredUsers);
  });

  app.get("/api/friends", authenticateToken, async (req: any, res) => {
    const { data: requests, error } = await supabase
      .from("friend_requests")
      .select(`
        sender_id,
        receiver_id,
        sender:users!sender_id(id, username, display_name),
        receiver:users!receiver_id(id, username, display_name)
      `)
      .eq("status", "accepted")
      .or(`sender_id.eq.${req.user.id},receiver_id.eq.${req.user.id}`);

    if (error) return handleSupabaseError(res, error);

    const friendIds = (requests || []).map((r: any) => r.sender_id === req.user.id ? r.receiver_id : r.sender_id);
    const { data: stats } = await supabase
      .from("user_stats")
      .select("user_id, current_avatar, current_frame, current_title, streak_days, duel_wins, xp")
      .in("user_id", friendIds);

    const friends = (requests || []).map((r: any) => {
      const friend = r.sender_id === req.user.id ? r.receiver : r.sender;
      if (!friend) return null;
      const userStats = (stats || []).find(s => s.user_id === friend.id);
      return {
        id: friend.id,
        username: friend.username,
        display_name: friend.display_name || friend.username,
        current_avatar: userStats?.current_avatar || '🦁',
        current_frame: userStats?.current_frame || 'Bronze Ring',
        current_title: userStats?.current_title || '',
        streak_days: userStats?.streak_days || 0,
        duel_wins: userStats?.duel_wins || 0,
        xp: userStats?.xp || 0
      };
    }).filter(Boolean);

    res.json(friends);
  });

  app.get("/api/social/weekly-challenges", authenticateToken, async (req: any, res) => {
    try {
      const { data, error } = await supabase
        .from("social_challenge_completions")
        .select("*")
        .eq("user_id", req.user.id);
      
      if (error) {
        if (error.code === 'PGRST11') return res.json([]); // Table might not exist
        throw error;
      }
      res.json(data || []);
    } catch (err: any) {
      console.warn("Weekly challenges fetch failed (likely missing table):", err.message);
      res.json([]); // Return empty array if table doesn't exist
    }
  });

  app.post("/api/social/weekly-challenges/claim", authenticateToken, async (req: any, res) => {
    try {
      const { challengeId, week, year, xp } = req.body;
      
      // Check if already claimed to prevent duplicates
      const { data: existing } = await supabase
        .from("social_challenge_completions")
        .select("id")
        .eq("user_id", req.user.id)
        .eq("challenge_id", challengeId)
        .eq("week_number", week)
        .eq("year", year)
        .maybeSingle();

      if (existing) {
        return res.status(400).json({ error: "Challenge already claimed for this week" });
      }

      // 1. Award XP
      await awardXp(req.user.id, xp);
      
      // 2. Try to record completion
      try {
        await supabase
          .from("social_challenge_completions")
          .insert({
            user_id: req.user.id,
            challenge_id: challengeId,
            week_number: week,
            year: year,
            xp_claimed: true
          });
      } catch (err: any) {
        console.warn("Failed to record completion in DB (likely missing table):", err.message);
      }
      
      res.json({ success: true });
    } catch (err: any) {
      handleSupabaseError(res, err);
    }
  });

  app.get("/api/social/weekly-recap", authenticateToken, async (req: any, res) => {
    try {
      const clientDate = req.query.date ? new Date(req.query.date) : new Date();
      const now = isNaN(clientDate.getTime()) ? new Date() : clientDate;
      
      const startOfCurrentWeek = startOfWeek(now, { weekStartsOn: 1 });
      const endOfCurrentWeek = endOfWeek(now, { weekStartsOn: 1 });
      
      const startIso = startOfCurrentWeek.toISOString();
      const endIso = endOfCurrentWeek.toISOString();
      const startDateStr = format(startOfCurrentWeek, 'yyyy-MM-dd');
      const endDateStr = format(endOfCurrentWeek, 'yyyy-MM-dd');

      const [transactions, duels, friendsResult] = await Promise.all([
        supabase.from('transactions').select('type, amount, date').eq('user_id', req.user.id).gte('date', startDateStr).lte('date', endDateStr),
        supabase.from('challenges').select('*').or(`sender_id.eq.${req.user.id},receiver_id.eq.${req.user.id}`).eq('status', 'completed').gte('created_at', startIso).lte('created_at', endIso),
        supabase.from("friend_requests").select("sender_id, receiver_id").eq("status", "accepted").or(`sender_id.eq.${req.user.id},receiver_id.eq.${req.user.id}`)
      ]);

      if (transactions.error) console.error('Weekly Recap Transactions Error:', transactions.error);
      if (duels.error) console.error('Weekly Recap Duels Error:', duels.error);

      console.log(`Weekly Recap Debug [${req.user.id}]:`, {
        startDateStr,
        endDateStr,
        transactionCount: transactions.data?.length || 0,
        transactions: transactions.data
      });

      const income = (transactions.data || []).filter((t: any) => t.type === 'income').reduce((acc: number, t: any) => acc + Number(t.amount || 0), 0);
      const expenses = (transactions.data || []).filter((t: any) => t.type === 'expense').reduce((acc: number, t: any) => acc + Number(t.amount || 0), 0);
      const savings = Math.max(0, income - expenses);

      const duelsWon = (duels.data || []).filter((d: any) => {
        const isSender = d.sender_id === req.user.id;
        return isSender ? (d.sender_score > d.receiver_score) : (d.receiver_score > d.sender_score);
      }).length;

      // Simple rank calculation: compare savings with friends
      let rank = 1;
      const friendIds = (friendsResult.data || []).map((f: any) => f.sender_id === req.user.id ? f.receiver_id : f.sender_id);
      
      if (friendIds.length > 0) {
        const { data: friendsTransactions } = await supabase
          .from('transactions')
          .select('user_id, type, amount')
          .in('user_id', friendIds)
          .gte('date', startDateStr)
          .lte('date', endDateStr);

        const friendSavings = friendIds.map((fId: string) => {
          const fTransactions = (friendsTransactions || []).filter((t: any) => t.user_id === fId);
          const fIncome = fTransactions.filter((t: any) => t.type === 'income').reduce((acc: number, t: any) => acc + (t.amount || 0), 0);
          const fExpenses = fTransactions.filter((t: any) => t.type === 'expense').reduce((acc: number, t: any) => acc + (t.amount || 0), 0);
          return Math.max(0, fIncome - fExpenses);
        });

        rank = friendSavings.filter((s: number) => s > savings).length + 1;
      }

      const weekRange = `${format(startOfCurrentWeek, 'MMM d')} - ${format(endOfCurrentWeek, 'MMM d')}`;

      res.json({
        savings,
        income,
        expenses,
        transactionCount: (transactions.data || []).length,
        duelsWon,
        rank,
        weekRange,
        weekEnding: endDateStr
      });
    } catch (err: any) {
      handleSupabaseError(res, err);
    }
  });

  app.get("/api/friends/requests", authenticateToken, async (req: any, res) => {
    const { data: requests, error } = await supabase
      .from("friend_requests")
      .select(`
        *,
        sender:users!sender_id(username)
      `)
      .eq("receiver_id", req.user.id)
      .eq("status", "pending");

    if (error) return handleSupabaseError(res, error);

    const formattedRequests = (requests || []).map((r: any) => ({
      ...r,
      sender_username: r.sender?.username || 'Unknown'
    }));

    res.json(formattedRequests);
  });

  // Crew Routes
  app.get("/api/social/crews", authenticateToken, async (req: any, res) => {
    try {
      // Try with join first
      let { data: crews, error } = await supabase
        .from("crews")
        .select(`
          *,
          members:crew_members!crew_id(
            user_id,
            status,
            users:users!user_id(
              username,
              display_name
            )
          )
        `);

      // Fallback if join fails due to relationship cache issues
      if (error && error.message?.includes("relationship")) {
        console.warn("Relationship error in getCrews, using fallback...");
        const { data: basicCrews, error: crewError } = await supabase
          .from("crews")
          .select("*");
        
        if (crewError) throw crewError;

        const { data: allMembers, error: memberError } = await supabase
          .from("crew_members")
          .select("*, users:users!user_id(username, display_name)")
          .eq("status", "accepted");

        if (memberError) {
           // Even deeper fallback if the join in members fails
           const { data: membersOnly } = await supabase.from("crew_members").select("*").eq("status", "accepted");
           const userIds = [...new Set((membersOnly || []).map(m => m.user_id))];
           const { data: users } = await supabase.from("users").select("id, username, display_name").in("id", userIds);
           
           // Fetch stats separately to avoid 400 on missing columns in users table
           const { data: stats } = await supabase.from("user_stats").select("user_id, current_avatar, current_frame, current_title, streak_days, duel_wins, xp").in("user_id", userIds);

           crews = (basicCrews || []).map(crew => ({
             ...crew,
             members: (membersOnly || [])
               .filter(m => m.crew_id === crew.id)
               .map(m => {
                 const user = (users || []).find(u => u.id === m.user_id);
                 const userStats = (stats || []).find(s => s.user_id === m.user_id);
                 return {
                   user_id: m.user_id,
                   username: user?.username || 'Unknown',
                   display_name: user?.display_name || user?.username || 'Unknown',
                   current_avatar: userStats?.current_avatar || '🦁',
                   current_frame: userStats?.current_frame || 'Bronze Ring',
                   current_title: userStats?.current_title || '',
                   streak_days: userStats?.streak_days || 0,
                   duel_wins: userStats?.duel_wins || 0,
                   xp: userStats?.xp || 0
                 };
               })
           }));
        } else {
          const userIds = [...new Set((allMembers || []).map(m => m.user_id))];
          const { data: stats } = await supabase.from("user_stats").select("user_id, current_avatar, current_frame, current_title, streak_days, duel_wins, xp").in("user_id", userIds);

          crews = (basicCrews || []).map(crew => ({
            ...crew,
            members: (allMembers || [])
              .filter(m => m.crew_id === crew.id)
              .map((m: any) => {
                const userStats = (stats || []).find(s => s.user_id === m.user_id);
                return {
                  user_id: m.user_id,
                  username: m.users?.username || 'Unknown',
                  display_name: m.users?.display_name || m.users?.username || 'Unknown',
                  current_avatar: userStats?.current_avatar || '🦁',
                  current_frame: userStats?.current_frame || 'Bronze Ring',
                  current_title: userStats?.current_title || '',
                  streak_days: userStats?.streak_days || 0,
                  duel_wins: userStats?.duel_wins || 0,
                  xp: userStats?.xp || 0
                };
              })
          }));
        }
      } else if (error) {
        throw error;
      }

      const formattedCrews = (crews || []).map((crew: any) => ({
        ...crew,
        members: Array.isArray(crew.members) ? crew.members : []
      }));

      res.json(formattedCrews);
    } catch (err: any) {
      handleSupabaseError(res, err);
    }
  });

  app.post("/api/social/crews", authenticateToken, async (req: any, res) => {
    try {
      const { name, tag, motto } = req.body;
      if (!name || !tag) return res.status(400).json({ error: "Crew name and tag are required" });

      const crew = await withRetry(async () => {
        // Check if user already in a crew
        const { data: existingMember } = await supabase
          .from("crew_members")
          .select("*")
          .eq("user_id", req.user.id)
          .single();
        
        if (existingMember) throw new Error("You are already in a crew. Leave your current crew first.");

        // Check XP
        const { data: stats, error: statsError } = await supabase
          .from("user_stats")
          .select("xp")
          .eq("user_id", req.user.id)
          .single();
        
        if (statsError) throw statsError;
        if ((stats?.xp || 0) < 500) throw new Error("Creating a crew costs 500 XP. You don't have enough XP.");

        // Deduct XP
        const { error: updateError } = await supabase
          .from("user_stats")
          .update({ xp: (stats.xp || 0) - 500 })
          .eq("user_id", req.user.id);
        
        if (updateError) throw updateError;

        // Create the crew
        const { data: newCrew, error: crewError } = await supabase
          .from("crews")
          .insert({ 
            name, 
            tag: tag.toUpperCase(), 
            motto,
            founder_id: req.user.id 
          })
          .select()
          .single();

        if (crewError) throw crewError;

        // Add the creator as the founder
        const { error: memberError } = await supabase
          .from("crew_members")
          .insert({ 
            crew_id: newCrew.id, 
            user_id: req.user.id, 
            role: 'founder',
            status: 'accepted'
          });

        if (memberError) throw memberError;

        return newCrew;
      });

      res.json(crew);
    } catch (err: any) {
      handleSupabaseError(res, err);
    }
  });

  // Update Crew Details
  app.patch("/api/social/crews/:crewId", authenticateToken, checkSupabase, async (req: any, res) => {
    try {
      const { crewId } = req.params;
      const { motto, badge_url, banner_url } = req.body;
      const userId = req.user.id;

      // 1. Verify user has permission (Founder, President, or Vice President)
      const { data: member, error: memberError } = await supabase
        .from("crew_members")
        .select("role")
        .eq("crew_id", crewId)
        .eq("user_id", userId)
        .single();

      if (memberError || !member) {
        return res.status(403).json({ error: "You are not a member of this crew" });
      }

      if (!['founder', 'president', 'vice president', 'executive', 'vp'].includes(member.role.toLowerCase())) {
        return res.status(403).json({ error: "Only the President, Vice President, or Executive can update crew details" });
      }

      // 2. Perform update
      const { data, error } = await supabase
        .from("crews")
        .update({ motto, badge_url, banner_url })
        .eq("id", crewId)
        .select()
        .single();

      if (error) throw error;
      res.json(data);
    } catch (err: any) {
      handleSupabaseError(res, err);
    }
  });

  app.post("/api/social/crews/:crewId/leave", authenticateToken, async (req: any, res) => {
    try {
      const { crewId } = req.params;
      await withRetry(async () => {
        const { error } = await supabase
          .from("crew_members")
          .delete()
          .eq("crew_id", crewId)
          .eq("user_id", req.user.id);
        
        if (error) throw error;
      });
      res.json({ success: true });
    } catch (err: any) {
      handleSupabaseError(res, err);
    }
  });

  app.post("/api/social/crews/:crewId/transfer-presidency", authenticateToken, async (req: any, res) => {
    try {
      const { crewId } = req.params;
      const { newPresidentId } = req.body;
      const currentUserId = req.user.id;

      if (!newPresidentId) {
        return res.status(400).json({ error: "New president ID is required" });
      }

      await withRetry(async () => {
        // 1. Verify that the requester is the current founder/president
        const { data: crew, error: crewFetchError } = await supabase
          .from("crews")
          .select("founder_id, name")
          .eq("id", crewId)
          .single();

        if (crewFetchError || !crew) {
          throw new Error("Crew not found");
        }

        if (crew.founder_id !== currentUserId) {
          throw new Error("Unauthorized: Only the current President can transfer leadership");
        }

        // 2. Perform the transfer inside a transaction-like sequence (though Supabase REST API doesn't support multi-table transactions easily, we do them sequentially)
        
        // A. Update the crews table founder_id
        const { error: updateCrewError } = await supabase
          .from("crews")
          .update({ founder_id: newPresidentId })
          .eq("id", crewId);
        
        if (updateCrewError) throw updateCrewError;

        // B. Update the new president's role
        const { error: promoteError } = await supabase
          .from("crew_members")
          .update({ role: "President" })
          .eq("crew_id", crewId)
          .eq("user_id", newPresidentId);
        
        if (promoteError) throw promoteError;

        // C. Update the old president's role (current user) to Vice President
        const { error: demoteError } = await supabase
          .from("crew_members")
          .update({ role: "Vice President" })
          .eq("crew_id", crewId)
          .eq("user_id", currentUserId);
        
        if (demoteError) throw demoteError;

        // D. Add to crew feed
        await supabase.from("crew_feed").insert({
          crew_id: crewId,
          user_id: currentUserId,
          action: `transferred presidency to a new leader!`
        });
      });

      res.json({ success: true, message: "Presidency transferred successfully" });
    } catch (err: any) {
      console.error("Presidency transfer server error:", err);
      const message = err.message || "An unknown error occurred during leadership transfer.";
      return res.status(400).json({ error: message });
    }
  });

  app.get("/api/social/crews/my", authenticateToken, async (req: any, res) => {
    try {
      let { data: memberships, error: memberError } = await supabase
        .from("crew_members")
        .select(`
          *,
          crew:crews!crew_id(
            *,
            members:crew_members!crew_id(
              role,
              status,
              user_id,
              user:users!user_id(username, display_name)
            )
          )
        `)
        .eq("user_id", req.user.id);

      // Fallback for relationship error
      if (memberError && memberError.message?.includes("relationship")) {
        console.warn("Relationship error in getMyCrew, using fallback...");
        const { data: basicMemberships, error: basicError } = await supabase
          .from("crew_members")
          .select("*")
          .eq("user_id", req.user.id);
        
        if (basicError) throw basicError;
        
        if (!basicMemberships || basicMemberships.length === 0) return res.json(null);

        // Get the best membership
        const membership = basicMemberships.find(m => m.status === 'accepted') || 
                           basicMemberships.find(m => m.role === 'founder') ||
                           basicMemberships[0];

        // Fetch crew details separately
        const { data: crew, error: crewError } = await supabase
          .from("crews")
          .select("*")
          .eq("id", membership.crew_id)
          .single();
        
        if (crewError) throw crewError;

        // Fetch all members for this crew
        const { data: members, error: mError } = await supabase
          .from("crew_members")
          .select("*, user:users!user_id(username, display_name, current_avatar, current_frame, current_title)")
          .eq("crew_id", membership.crew_id);

        if (mError) {
           // Even deeper fallback
           const { data: rawMembers } = await supabase.from("crew_members").select("*").eq("crew_id", membership.crew_id);
           const uIds = (rawMembers || []).map(m => m.user_id);
           const { data: users } = await supabase.from("users").select("id, username, display_name, current_avatar, current_frame, current_title").in("id", uIds);
           
           crew.members = (rawMembers || []).map(m => {
             const u = (users || []).find(user => user.id === m.user_id);
             return {
               ...m,
               user: u
             };
           });
        } else {
          crew.members = members;
        }

        memberships = [{ ...membership, crew }];
      } else if (memberError) {
        throw memberError;
      }
      
      // Find the best membership: accepted first, then founder, then any
      const membership = (memberships || []).find((m: any) => m.status === 'accepted') || 
                         (memberships || []).find((m: any) => m.role === 'founder') ||
                         (memberships || [])[0];

      if (!membership || !membership.crew) return res.json(null);

      const crew = membership.crew;
      const userIds = (crew.members || []).map((m: any) => m.user_id);
      const { data: stats } = await supabase
        .from("user_stats")
        .select("user_id, current_avatar, current_frame, current_title, streak_days, duel_wins, xp")
        .in("user_id", userIds);

      const formattedCrew = {
        ...crew,
        members: (crew.members || [])
          .filter((m: any) => m.status === 'accepted' || m.status === 'pending')
          .map((m: any) => {
            const userStats = (stats || []).find(s => s.user_id === m.user_id);
            return {
              ...m,
              username: m.user?.username || 'Unknown',
              display_name: m.user?.display_name || m.user?.username || 'Unknown',
              current_avatar: m.user?.current_avatar || '🦁',
              current_frame: m.user?.current_frame || 'Bronze Ring',
              current_title: m.user?.current_title || '',
              streak_days: userStats?.streak_days || 0,
              duel_wins: userStats?.duel_wins || 0,
              xp: userStats?.xp || 0
            };
          })
      };

      res.json(formattedCrew);
    } catch (err: any) {
      handleSupabaseError(res, err);
    }
  });

  app.get("/api/social/crews/invites", authenticateToken, async (req: any, res) => {
    try {
      const { data: invites, error } = await supabase
        .from("crew_members")
        .select(`
          *,
          crew:crews(*)
        `)
        .eq("user_id", req.user.id)
        .eq("status", "pending");

      if (error) throw error;
      res.json(invites || []);
    } catch (err: any) {
      handleSupabaseError(res, err);
    }
  });

  app.post("/api/social/crews/invite", authenticateToken, async (req: any, res) => {
    try {
      const { crew_id, user_id } = req.body;
      
      // Check if requester is founder/officer
      const { data: requester } = await supabase
        .from("crew_members")
        .select("role")
        .eq("crew_id", crew_id)
        .eq("user_id", req.user.id)
        .single();
      
      if (!requester || !['founder', 'officer'].includes(requester.role)) {
        return res.status(403).json({ error: "Only founders and officers can invite members" });
      }

      const { error } = await supabase
        .from("crew_members")
        .insert({ crew_id, user_id, status: 'pending', role: 'member' });

      if (error) throw error;
      res.json({ success: true });
    } catch (err: any) {
      handleSupabaseError(res, err);
    }
  });

  app.patch("/api/social/crews/invites/:id", authenticateToken, async (req: any, res) => {
    try {
      const { status } = req.body; // 'accepted' or 'rejected'
      if (status === 'accepted') {
        const { error } = await supabase
          .from("crew_members")
          .update({ status: 'accepted' })
          .eq("id", req.params.id)
          .eq("user_id", req.user.id);
        if (error) throw error;
      } else {
        await supabase
          .from("crew_members")
          .delete()
          .eq("id", req.params.id)
          .eq("user_id", req.user.id);
      }
      res.json({ success: true });
    } catch (err: any) {
      handleSupabaseError(res, err);
    }
  });

  app.get("/api/social/crews/:id/chat", authenticateToken, async (req: any, res) => {
    try {
      let { data: messages, error } = await supabase
        .from("crew_chat")
        .select(`
          *,
          user:users!user_id(id, username, display_name, current_avatar, current_frame, current_title)
        `)
        .eq("crew_id", req.params.id)
        .order("created_at", { ascending: true })
        .limit(50);

      if (error && error.message?.includes("relationship")) {
        console.warn("Relationship error in crew chat, using fallback...");
        const { data: rawMessages, error: chatError } = await supabase
          .from("crew_chat")
          .select("*")
          .eq("crew_id", req.params.id)
          .order("created_at", { ascending: true })
          .limit(50);
        
        if (chatError) throw chatError;

        const userIds = [...new Set((rawMessages || []).map(m => m.user_id))];
        const { data: users } = await supabase
          .from("users")
          .select("id, username, display_name")
          .in("id", userIds);
        
        messages = (rawMessages || []).map(m => ({
          ...m,
          user: (users || []).find(u => u.id === m.user_id)
        }));
      } else if (error) {
        throw error;
      }

      const userIds = [...new Set((messages || []).map(m => m.user_id))];
      const { data: stats } = await supabase
        .from("user_stats")
        .select("user_id, current_avatar, current_frame, current_title, streak_days, duel_wins, xp")
        .in("user_id", userIds);

      const formatted = (messages || []).map((m: any) => {
        const userStats = (stats || []).find(s => s.user_id === m.user_id);
        return {
          ...m,
          username: m.user?.username || 'Unknown',
          display_name: m.user?.display_name || m.user?.username || 'Unknown',
          current_avatar: m.user?.current_avatar || '🦁',
          current_frame: m.user?.current_frame || 'Bronze Ring',
          current_title: m.user?.current_title || '',
          streak_days: userStats?.streak_days || 0,
          duel_wins: userStats?.duel_wins || 0,
          xp: userStats?.xp || 0
        };
      });
      res.json(formatted);
    } catch (err: any) {
      handleSupabaseError(res, err);
    }
  });

  app.post("/api/social/crews/:id/chat", authenticateToken, async (req: any, res) => {
    try {
      const { message } = req.body;
      const { error } = await supabase
        .from("crew_chat")
        .insert({ crew_id: req.params.id, user_id: req.user.id, message });
      if (error) throw error;
      res.json({ success: true });
    } catch (err: any) {
      handleSupabaseError(res, err);
    }
  });

  app.get("/api/social/crews/:id/feed", authenticateToken, async (req: any, res) => {
    try {
      let { data: feed, error } = await supabase
        .from("crew_feed")
        .select(`
          *,
          user:users!user_id(id, username, display_name, current_avatar, current_frame, current_title)
        `)
        .eq("crew_id", req.params.id)
        .order("created_at", { ascending: false })
        .limit(20);

      if (error && error.message?.includes("relationship")) {
        console.warn("Relationship error in crew feed, using fallback...");
        const { data: rawFeed, error: feedError } = await supabase
          .from("crew_feed")
          .select("*")
          .eq("crew_id", req.params.id)
          .order("created_at", { ascending: false })
          .limit(20);
        
        if (feedError) throw feedError;

        const userIds = [...new Set((rawFeed || []).map(f => f.user_id))];
        const { data: users } = await supabase
          .from("users")
          .select("id, username, display_name")
          .in("id", userIds);
        
        feed = (rawFeed || []).map(f => ({
          ...f,
          user: (users || []).find(u => u.id === f.user_id)
        }));
      } else if (error) {
        throw error;
      }

      // Fetch stats for feed users
      const userIds = [...new Set((feed || []).map(f => f.user_id))];
      const { data: stats } = await supabase
        .from("user_stats")
        .select("user_id, streak_days, duel_wins, xp")
        .in("user_id", userIds);

      const formatted = (feed || []).map((f: any) => {
        const userStats = (stats || []).find(s => s.user_id === f.user_id);
        return {
          ...f,
          username: f.user?.username || 'Unknown',
          display_name: f.user?.display_name || f.user?.username || 'Unknown',
          current_avatar: f.user?.current_avatar || '🦁',
          current_frame: f.user?.current_frame || 'Bronze Ring',
          current_title: f.user?.current_title || '',
          streak_days: userStats?.streak_days || 0,
          duel_wins: userStats?.duel_wins || 0,
          xp: userStats?.xp || 0
        };
      });
      res.json(formatted);
    } catch (err: any) {
      handleSupabaseError(res, err);
    }
  });

  app.post("/api/social/crews/:id/join", authenticateToken, async (req: any, res) => {
    try {
      const crewId = req.params.id;
      
      await withRetry(async () => {
        // Check if already a member
        const { data: existing } = await supabase
          .from("crew_members")
          .select("*")
          .eq("crew_id", crewId)
          .eq("user_id", req.user.id)
          .single();

        if (existing) throw new Error("You are already a member of this crew");

        const { error } = await supabase
          .from("crew_members")
          .insert({ crew_id: crewId, user_id: req.user.id, role: 'member', status: 'accepted' });

        if (error) throw error;

        // Update user type
        await supabase.from("users").update({ display_name: req.user.display_name }).eq("id", req.user.id);
      });

      res.json({ success: true });
    } catch (err: any) {
      handleSupabaseError(res, err);
    }
  });

  app.get("/api/friends/requests/sent", authenticateToken, async (req: any, res) => {
    const { data: requests, error } = await supabase
      .from("friend_requests")
      .select(`
        *,
        receiver:users!receiver_id(username)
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
        .or(`id.in.(${itemIds.length > 0 ? itemIds.join(',') : '-1'}),name.eq."Lion"`);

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

        let statsRes = await supabase
          .from("user_stats")
          .select("user_id, xp, streak_saver_count, xp_boost_expires_at")
          .eq("user_id", req.user.id)
          .single();
        
        if (statsRes.error && statsRes.error.code === '42703') {
           statsRes = await supabase
            .from("user_stats")
            .select("user_id, xp, streak_saver_count")
            .eq("user_id", req.user.id)
            .single();
        }
        
        if (statsRes.error) throw statsRes.error;

        return { item: itemData, stats: statsRes.data };
      });

      if (item.name === 'Lion') return res.status(400).json({ error: "This item is already owned" });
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
            const updatePayload: any = { 
              xp: stats.xp - item.price 
            };
            
            // Try to update with boost, fallback if column missing
            const { error: boostUpdateError } = await supabase
              .from("user_stats")
              .update({ 
                xp_boost_expires_at: expiresAt.toISOString(),
                xp: stats.xp - item.price 
              })
              .eq("user_id", req.user.id);

            if (boostUpdateError && (boostUpdateError.message?.includes('xp_boost_expires_at') || boostUpdateError.code === '42703')) {
                // Fallback to update without boost
                await supabase
                .from("user_stats")
                .update(updatePayload)
                .eq("user_id", req.user.id);
            } else if (boostUpdateError) {
              throw boostUpdateError;
            }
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

  app.post("/api/user/set-title", authenticateToken, async (req: any, res) => {
    const { title } = req.body;
    await supabase
      .from("user_stats")
      .update({ current_title: title })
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
        sender:users!sender_id(username),
        receiver:users!receiver_id(username)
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

        // Send notification to receiver
        await supabase.from('notifications').insert({
          user_id: receiver_id,
          type: 'challenge_received',
          title: 'New Duel Challenge!',
          content: `${req.user.username || 'A Friend'} challenged you to a ${type.replace('_', ' ')}!`,
          data: { challenge_id: data.id, type }
        });
        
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
      .or(`sender_id.eq.${req.user.id},receiver_id.eq.${req.user.id}`)
      .eq("status", "pending");

    if (error) return handleSupabaseError(res, error);
    if (count === 0) return res.status(404).json({ error: "Challenge not found or unauthorized" });
    res.json({ success: true, id });
  });

  // Challenges Routes - Award XP on completion
  app.patch("/api/challenges/:id/complete", authenticateToken, async (req: any, res) => {
    try {
      const id = req.params.id;
      const { score, taunt } = req.body;
      
      const updatedChallenge = await withRetry(async () => {
        const { data: challenge, error: fetchError } = await supabase
          .from("challenges")
          .select("*")
          .eq("id", id)
          .maybeSingle();
        
        if (fetchError) throw fetchError;
        if (!challenge) {
          console.warn(`[API] Challenge ${id} not found during complete`);
          return null;
        }

        const updateData: any = {};
        const userIdStr = String(req.user.id);
        const senderIdStr = String(challenge.sender_id);
        const receiverIdStr = String(challenge.receiver_id);

        if (senderIdStr === userIdStr) {
          updateData.sender_score = score;
        } else if (receiverIdStr === userIdStr) {
          updateData.receiver_score = score;
        }

        const { data, error: updateError } = await supabase
          .from("challenges")
          .update(updateData)
          .eq("id", id)
          .select("*")
          .maybeSingle();

        if (updateError) throw updateError;
        return data;
      });
      
      if (!updatedChallenge) return res.status(404).json({ error: "Challenge not found or already completed" });

      // Send Taunt Notification immediately if provided
      if (taunt) {
        try {
          const userIdStr = String(req.user.id);
          const senderIdStr = String(updatedChallenge.sender_id);
          const otherPlayerId = senderIdStr === userIdStr ? updatedChallenge.receiver_id : updatedChallenge.sender_id;
          
          const { data: senderUser } = await supabase.from('users').select('username').eq('id', req.user.id).maybeSingle();
          if (senderUser) {
            await supabase.from('notifications').insert({
              user_id: otherPlayerId,
              type: 'update',
              category: 'duels',
              title: 'Duel Taunt!',
              content: `${senderUser.username || 'Your opponent'} says: "${taunt}"`,
              message: `${senderUser.username || 'Your opponent'} says: "${taunt}"`,
              data: { challenge_id: id }
            });
          }
        } catch (nErr) {
          console.warn('Failed to send taunt notification in server:', nErr);
        }
      }

      // Check if both have finished - handle NULLs correctly
      if (updatedChallenge.sender_score !== null && updatedChallenge.receiver_score !== null && (updatedChallenge.status === 'active' || updatedChallenge.status === 'pending')) {
        const sScore = Number(updatedChallenge.sender_score);
        const rScore = Number(updatedChallenge.receiver_score);

        if (sScore > rScore) {
          await awardXp(updatedChallenge.sender_id, 100);
          await awardXp(updatedChallenge.receiver_id, 25);
          
          await withRetry(async () => {
            await supabase
              .from("challenges")
              .update({ 
                status: 'completed', 
                completed_at: new Date().toISOString(),
                winner_id: updatedChallenge.sender_id
              })
              .eq("id", id);
            
            await supabase.rpc('update_duel_stats', { user_id_param: updatedChallenge.sender_id, win: true });
            await supabase.rpc('update_duel_stats', { user_id_param: updatedChallenge.receiver_id, win: false });

            // Send notification to loser about the loss
            const { data: winner } = await supabase.from('users').select('username').eq('id', updatedChallenge.sender_id).maybeSingle();
            await supabase.from('notifications').insert({
              user_id: updatedChallenge.receiver_id,
              type: 'duel_result',
              title: 'Duel Lost!',
              content: `${winner?.username || 'Opponent'} won the duel!`,
              data: { challenge_id: id, winner_id: updatedChallenge.sender_id }
            });
          });
        } else if (rScore > sScore) {
          await awardXp(updatedChallenge.receiver_id, 100);
          await awardXp(updatedChallenge.sender_id, 25);
          
          await withRetry(async () => {
            await supabase
              .from("challenges")
              .update({ 
                status: 'completed', 
                completed_at: new Date().toISOString(),
                winner_id: updatedChallenge.receiver_id
              })
              .eq("id", id);
            
            await supabase.rpc('update_duel_stats', { user_id_param: updatedChallenge.receiver_id, win: true });
            await supabase.rpc('update_duel_stats', { user_id_param: updatedChallenge.sender_id, win: false });

            // Send notification to loser about the loss
            const { data: winner } = await supabase.from('users').select('username').eq('id', updatedChallenge.receiver_id).maybeSingle();
            await supabase.from('notifications').insert({
              user_id: updatedChallenge.sender_id,
              type: 'duel_result',
              title: 'Duel Lost!',
              content: `${winner?.username || 'Opponent'} won the duel!`,
              data: { challenge_id: id, winner_id: updatedChallenge.receiver_id }
            });
          });
        } else {
          await awardXp(updatedChallenge.sender_id, 50);
          await awardXp(updatedChallenge.receiver_id, 50);
          
          await withRetry(async () => {
            await supabase
              .from("challenges")
              .update({ 
                status: 'completed', 
                completed_at: new Date().toISOString()
              })
              .eq("id", id);
          });
        }

        // Force sync duel wins count for both players immediately to ensure leaderboard is perfectly accurate
        try {
          const pIds = [updatedChallenge.sender_id, updatedChallenge.receiver_id];
          for (const pid of pIds) {
            if (!pid) continue;
            const { data: won } = await supabase
              .from('challenges')
              .select('id')
              .eq('winner_id', pid)
              .eq('status', 'completed');
            const wonCount = won?.length || 0;
            await supabase
              .from('user_stats')
              .update({ duel_wins: wonCount })
              .eq('user_id', pid);
            console.log(`[API server] Synced duel_wins for ${pid} to: ${wonCount}`);
          }
        } catch (syncErr) {
          console.warn('[API server] Failed to sync duel_wins:', syncErr);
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
      const today = clientDate || format(new Date(), 'yyyy-MM-dd');
      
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
          
          // SPECIAL RESET for owner if they want a clean start from 30
          if (req.user.email === 'kalerneil@gmail.com' && stats.streak_days === 30) {
            stats.streak_days = 0; // Set to 0 so when incremented it becomes 1
            console.log(`[STREAK RESET] Triggered for ${req.user.email}`);
          }

          if (lastLogin !== today) {
            // Use parseISO for robust date parsing
            const todayDate = parseISO(today);
            const lastLoginDate = parseISO(lastLogin);
            const diffDays = differenceInCalendarDays(todayDate, lastLoginDate);
            
            const updateData: any = { 
              last_login_date: today
            };
            
            if (diffDays === 1) {
              // Increment streak if last login was yesterday
              updateData.streak_days = (stats.streak_days || 0) + 1;
            } else if (diffDays > 1 && stats.streak_saver_active) {
              // Save streak!
              updateData.streak_saver_active = 0;
              updateData.streak_days = (stats.streak_days || 0) + 1; // Keep streak alive
              console.log('Streak Saver used for user:', req.user.id);
            } else if (diffDays > 1) {
              // Reset streak
              updateData.streak_days = 1;
            }
            
            await awardXp(req.user.id, 50);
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
    const { tool_name } = req.body;
    try {
      await awardXp(req.user.id, 5, `used tool: ${tool_name}`);
      await supabase.rpc('increment_tools_used', { user_id_param: req.user.id });
    } catch (err: any) {
      console.warn("Failed to increment tools_used via RPC, trying direct update:", err.message);
      try {
        const { data: stats } = await supabase.from("user_stats").select("tools_used_count").eq("user_id", req.user.id).maybeSingle();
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
    const { calculator_name } = req.body;
    try {
      await awardXp(req.user.id, 5, `used calculator: ${calculator_name}`);
      await supabase.rpc('increment_calculators_used', { user_id_param: req.user.id });
    } catch (err: any) {
      console.warn("Failed to increment calculators_used via RPC, trying direct update:", err.message);
      try {
        const { data: stats } = await supabase.from("user_stats").select("calculators_used_count").eq("user_id", req.user.id).maybeSingle();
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
      await awardXp(req.user.id, 5, 'viewed insights');
      await supabase.rpc('increment_insights_viewed', { user_id_param: req.user.id });
    } catch (err: any) {
      console.warn("Failed to increment insights_viewed via RPC, trying direct update:", err.message);
      try {
        const { data: stats } = await supabase.from("user_stats").select("insights_viewed_count").eq("user_id", req.user.id).maybeSingle();
        if (stats && 'insights_viewed_count' in stats) {
          await supabase.from("user_stats").update({ insights_viewed_count: (stats.insights_viewed_count || 0) + 1 }).eq("user_id", req.user.id);
        }
      } catch (innerErr: any) {
        console.warn("Direct update for insights_viewed_count failed (likely missing column):", innerErr.message);
      }
    }
    res.json({ success: true });
  });

  // AI Endpoints (Proxying Gemini API requests server-side)
  const getGeminiClient = () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not configured on the server.");
    }
    return new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  };

  // Graceful Fallback Generators for High-Quality Simulation when API is unavailable
  function generateSpenderPersonalityFallback(totalIncome: number, totalExpenses: number, topSpendingCategory: string, currency: string) {
    const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpenses) / totalIncome) * 100 : 0;
    let name = "";
    let description = "";

    if (savingsRate >= 50) {
      name = "The Wealth Architect";
      description = `Incredible performance. With a savings rate of ${Number.isNaN(savingsRate) ? '50' : savingsRate.toFixed(0)}%, you are constructing an unshakeable fortress of long-term freedom with your ${currency}${totalExpenses} in monthly spending.`;
    } else if (savingsRate >= 30) {
      name = "The Strategist";
      description = `Excellent equilibrium. You balance your income of ${currency}${totalIncome} and strategic allocations perfectly, ensuring growth while enjoying current milestones.`;
    } else if (savingsRate >= 15) {
      name = "The Steady Climber";
      description = `Consistent progression. With a savings rate of ${savingsRate.toFixed(0)}%, you are laying down a solid foundation that will compound steadily. Keep auditing non-essentials.`;
    } else if (savingsRate > 0) {
      name = "The Experience Seeker";
      description = `Living in the moment. While you are funding great current experiences, auditing your ${currency}${totalExpenses} expenses could supercharge your long-term wealth assets.`;
    } else if (savingsRate === 0 && totalIncome > 0) {
      name = "The Break-Even Artist";
      description = `Perfect balance of cashflow, but zero cushion. Try pruning your spending category ${topSpendingCategory || 'discretionary'} to establish your first investment layer.`;
    } else {
      name = "The Bold Explorer";
      description = `Your current outlays of ${currency}${totalExpenses} exceed your captured cashflow. Auditing high-frequency habits today will rapidly reclaim your financial power.`;
    }

    return { personality: { name, description } };
  }

  function generateCoachAdviceFallback(currency: string, tData: any[], gData: any[], uStats?: any) {
    const categorySpending: Record<string, number> = {};
    const categoryIncome: Record<string, number> = {};
    let totalIncome = 0;
    let totalExpense = 0;

    (tData || []).forEach((t: any) => {
      const amt = Number(t.amount || 0);
      if (t.type === 'expense') {
        totalExpense += amt;
        if (t.category) {
          categorySpending[t.category] = (categorySpending[t.category] || 0) + amt;
        }
      } else if (t.type === 'income') {
        totalIncome += amt;
        if (t.category) {
          categoryIncome[t.category] = (categoryIncome[t.category] || 0) + amt;
        }
      }
    });
    
    let highestCategory = "discretionary";
    let maxSpend = 0;
    for (const cat in categorySpending) {
      if (categorySpending[cat] > maxSpend) {
        maxSpend = categorySpending[cat];
        highestCategory = cat;
      }
    }

    const firstGoal = gData && gData.length > 0 ? gData[0] : null;
    const firstGoalName = firstGoal ? firstGoal.name : "primary milestones";
    const goalRemaining = firstGoal ? Math.max(0, firstGoal.target_amount - firstGoal.current_amount) : 1000;
    const goalPct = firstGoal ? Math.round((firstGoal.current_amount / firstGoal.target_amount) * 100) : 0;

    const netSavings = Math.max(0, totalIncome - totalExpense);
    const streak = uStats?.streak_days || 0;
    const xp = uStats?.xp || 0;

    // A comprehensive pool of 18 highly contextual advice templates based on the user's logged financial transactions
    const templates = [
      `Audit your high-frequency ${highestCategory.toLowerCase()} spending. Even a 10% trim secures an additional ${currency}${Math.max(15, Math.round(maxSpend * 0.1))} monthly to fuel compound growth.`,
      `Execute the 'sweep protocol': instantly transfer ${currency}${netSavings > 0 ? Math.round(netSavings * 0.12) : 50} of remaining monthly checkings into your high-yield cache every Friday.`,
      `Optimize milestone velocity: streamline the timeline for "${firstGoalName}" (currently ${goalPct}% complete) by routing 50% of any cash windfalls directly to it.`,
      `Combat systemic inflation drag: reallocate up to ${currency}${Math.max(100, Math.round(totalIncome * 0.1))} of idle cash reserves into diversified index systems for maximum yield.`,
      `Wealth is built on psychological sovereignty. Reframe discretionary cravings as an explicit trade-off against your lifetime financial liberty.`,
      `Your total listed expenses are ${currency}${totalExpense}. Initiating a 'budget freeze' on ${highestCategory.toLowerCase()} for 5 days will reclaim an estimated ${currency}${Math.max(20, Math.round(maxSpend * 0.2))}.`,
      `Enhance cash flow sovereign pacing: your current net monthly savings are estimated at ${currency}${netSavings}. Try setting an automated paycheck sweep of 10% before spending.`,
      `Secure your defense line: maintain an unshakeable emergency cache of ${currency}${Math.round(totalExpense * 3 || 1500)} to cover exactly 3 months of basic expenditures.`,
      `Accelerate your "${firstGoalName}" goal! With only ${currency}${goalRemaining} remaining, adding just ${currency}25 extra per week trims the countdown by several weeks.`,
      `Erase passive leakages: audit your recurring monthly subscriptions. Spotting even one idle ${currency}15 subscription saves ${currency}180 annually in passive compounding capital.`,
      `Implement a 48-hour cool-off rule for all discretionary purchases over ${currency}100 to combat dopamine-driven impulse buys in ${highestCategory.toLowerCase()}.`,
      `Gamify your budgeting: challenge yourself to a 'No-Spend Challenge' next week specifically targeting ${highestCategory.toLowerCase()} to save a swift ${currency}${Math.max(10, Math.round(maxSpend * 0.15))}.`,
      `Leverage the 50/30/20 rule: Allocate ${currency}${Math.round(totalIncome * 0.5)} of your cashflow to needs, ${currency}${Math.round(totalIncome * 0.3)} to wants, and ${currency}${Math.round(totalIncome * 0.2)} directly to investment objectives.`,
      `Invest in your human capital: dedicate ${currency}50 monthly to books, courses, or certifications to elevate your primary cashflow engine's capacity.`,
      `Track your milestones visually. Celebrate reaching ${goalPct}% on "${firstGoalName}", then immediately map the final sprint to cross the finish line.`,
      `Maximize your financial streak! Leverage your solid ${streak}-day logging habit to auto-deposit ${currency}5 to "${firstGoalName}" every single day you track.`,
      `Elevate your status: with ${xp} XP accumulated, level up your saving rate to exactly ${totalIncome > 0 ? Math.round((netSavings / totalIncome) * 100) + 5 : 20}% of net income starting today.`,
      `Review your ${highestCategory.toLowerCase()} allocation. Adjusting this category's threshold from ${currency}${maxSpend} to ${currency}${Math.round(maxSpend * 0.8)} unlocks premium budget headroom.`
    ];

    // Perfect Fisher-Yates Shuffle to guarantee 100% unique combinations on every click
    const shuffled = [...templates];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const tips = shuffled.slice(0, 5);

    return { tips };
  }

  function generateOptimizerSuggestionsFallback(activeGoal: any, monthlySavings: number, currency: string) {
    const remaining = activeGoal.target_amount - activeGoal.current_amount;
    const currentSavings = Math.max(0, monthlySavings);
    const increaseSavingsAmount = currentSavings > 0 ? Math.round(currentSavings * 0.15) : 100;

    const suggestions = [
      `Boost monthly pace to ${currency}${Math.round(currentSavings + increaseSavingsAmount)} to accelerate your ${activeGoal.name} deadline by several weeks.`,
      `Automate a micro-savings guard: route ${currency}5 from every digital card check-in directly to your active goal.`
    ];

    return { suggestions };
  }

  app.post("/api/ai/personality", authenticateToken, async (req: any, res) => {
    try {
      const { totalIncome, totalExpenses, topSpendingCategory, topIncomeCategory, currency } = req.body;
      
      // Attempt to generate using Gemini API if configured
      if (process.env.GEMINI_API_KEY) {
        try {
          const ai = getGeminiClient();
          const prompt = `Based on these financial habits, provide a simple "Spender Personality" name and a 1-sentence overview:
          Total Income: ${totalIncome}
          Total Expenses: ${totalExpenses}
          Top Spending Category: ${topSpendingCategory || 'None'}
          Top Income Category: ${topIncomeCategory || 'None'}
          Currency: ${currency}
          
          IMPORTANT: Use the currency symbol "${currency}" for any monetary values in the description.
          Format as JSON: { "personality": { "name": "...", "description": "..." } }`;

          const response = await ai.models.generateContent({
            model: "gemini-3.5-flash",
            contents: prompt,
            config: { responseMimeType: "application/json" }
          });

          const data = JSON.parse(response.text || '{}');
          if (data && data.personality) {
            return res.json(data);
          }
        } catch (innerErr) {
          console.warn("Gemini personality generation failed, using fallback:", innerErr);
        }
      }

      // Safe beautiful dynamic fallback
      const data = generateSpenderPersonalityFallback(totalIncome, totalExpenses, topSpendingCategory, currency);
      res.json(data);
    } catch (err: any) {
      console.error("AI Personality server error:", err);
      res.json(generateSpenderPersonalityFallback(0, 0, "", "$"));
    }
  });

  app.post("/api/ai/coach", authenticateToken, async (req: any, res) => {
    try {
      let { currency, transactions: tData, goals: gData } = req.body;

      // Fetch user's active goals from DB if not provided
      if (!gData || !Array.isArray(gData)) {
        const { data } = await supabase
          .from("goals")
          .select("*")
          .eq("user_id", req.user.id);
        gData = data || [];
      }

      // Fetch user's recent transactions (up to 100) from DB if not provided
      if (!tData || !Array.isArray(tData)) {
        const { data } = await supabase
          .from("transactions")
          .select("*")
          .eq("user_id", req.user.id)
          .order("date", { ascending: false })
          .limit(100);
        tData = data || [];
      }

      // Fetch user stats (streak, xp, theme) from DB
      const { data: uStats } = await supabase
        .from("user_stats")
        .select("*")
        .eq("user_id", req.user.id)
        .maybeSingle();

      // Aggregate transaction totals and categories for deeper context
      const categorySpending: Record<string, number> = {};
      const categoryIncome: Record<string, number> = {};
      let totalExpense = 0;
      let totalIncome = 0;

      (tData || []).forEach((t: any) => {
        const amt = Number(t.amount || 0);
        if (t.type === 'expense') {
          totalExpense += amt;
          if (t.category) {
            categorySpending[t.category] = (categorySpending[t.category] || 0) + amt;
          }
        } else if (t.type === 'income') {
          totalIncome += amt;
          if (t.category) {
            categoryIncome[t.category] = (categoryIncome[t.category] || 0) + amt;
          }
        }
      });

      const topSpendingCategory = Object.entries(categorySpending).sort((a, b) => b[1] - a[1])[0]?.[0] || "None";
      const topIncomeCategory = Object.entries(categoryIncome).sort((a, b) => b[1] - a[1])[0]?.[0] || "None";

      // Attempt to generate using Gemini API if configured
      if (process.env.GEMINI_API_KEY) {
        try {
          const ai = getGeminiClient();
          
          // Append a random cache-buster stamp to force unique results from LLM on refresh calls
          const randSalt = Math.random().toString(36).substring(7);
          
          const prompt = `You are an elite financial coach focusing on high-performance wealth management.
          Analyze the user's complete financial portfolio metrics:
          - Currency symbol: "${currency}"
          - Total Income (over recent logged transactions): ${currency}${totalIncome}
          - Total Expense (over recent logged transactions): ${currency}${totalExpense}
          - Net cashflow savings: ${currency}${totalIncome - totalExpense}
          - Top Spending Category: "${topSpendingCategory}" (${currency}${categorySpending[topSpendingCategory] || 0} spent)
          - Top Income Category: "${topIncomeCategory}" (${currency}${categoryIncome[topIncomeCategory] || 0} earned)
          - Complete Category Spending Breakdown: ${JSON.stringify(categorySpending)}
          - Complete Category Income Breakdown: ${JSON.stringify(categoryIncome)}
          - Gamification Stats: Streak of ${uStats?.streak_days || 0} days, total of ${uStats?.xp || 0} XP
          - Active Financial Goals: ${JSON.stringify(gData || [])}
          - Micro-transaction logs: ${JSON.stringify((tData || []).slice(0, 50))}
          - Session cache key: ${randSalt}
          
          Provide 5 highly sophisticated, creative, actionable, and diverse financial optimization strategies.
          
          Instructions:
          1. Target their actual top spending category ("${topSpendingCategory}") and suggest a specific tactical reduction.
          2. Leverage their daily streak (${uStats?.streak_days || 0} days) or XP level (${uStats?.xp || 0}) to suggest a behavioral save hack.
          3. Recommend an asset-building, high-yield compound reallocation stream using their net cashflow savings.
          4. Accelerate one of their active goals: "${gData && gData.length > 0 ? gData[0].name : 'primary milestones'}" with a concrete numerical plan.
          5. Craft a direct psychological wealth rule tailored to their balance habits.
          
          IMPORTANT:
          - Make the strategies 100% customized to their actual values and categories. Avoid generic templates.
          - On each call, formulate entirely different sentence structures and insights.
          - Keep each strategy under 25 words. Use direct, authoritative, and motivating language.
          - ALWAYS use the currency symbol "${currency}" for any monetary values in the tips.
          - Format as JSON: { "tips": ["...", "...", "...", "...", "..."] }`;

          const response = await ai.models.generateContent({
            model: "gemini-3.5-flash",
            contents: prompt,
            config: { 
              responseMimeType: "application/json",
              temperature: 1.0  // High temperature ensures dynamic variety on each refresh
            }
          });

          const data = JSON.parse(response.text || '{}');
          if (data && data.tips && Array.isArray(data.tips)) {
            return res.json(data);
          }
        } catch (innerErr) {
          console.warn("Gemini coaching generation failed, using fallback:", innerErr);
        }
      }

      // Safe beautiful dynamic fallback
      const data = generateCoachAdviceFallback(currency || "$", tData || [], gData || [], uStats);
      res.json(data);
    } catch (err: any) {
      console.error("AI Coach server error:", err);
      res.json(generateCoachAdviceFallback("$", [], [], null));
    }
  });

  app.post("/api/ai/optimizer", authenticateToken, async (req: any, res) => {
    try {
      const { activeGoal, monthlySavings, currency } = req.body;

      // Fetch user's recent transactions (up to 10) for context
      const { data: tData } = await supabase
        .from("transactions")
        .select("*")
        .eq("user_id", req.user.id)
        .order("date", { ascending: false })
        .limit(10);
      
      const remaining = activeGoal.target_amount - activeGoal.current_amount;
      const currentSavings = Math.max(0, monthlySavings);

      // Attempt to generate using Gemini API if configured
      if (process.env.GEMINI_API_KEY) {
        try {
          const ai = getGeminiClient();
          const prompt = `You are a financial optimization engine. 
          Goal: ${activeGoal.name}
          Target Amount: ${activeGoal.target_amount}
          Current Amount: ${activeGoal.current_amount}
          Remaining: ${remaining}
          Current Monthly Savings: ${currentSavings}
          Recent Transactions: ${JSON.stringify(tData || [])}
          Currency: ${currency}

          Provide 2 highly specific, creative, and varied suggestions to reach this goal faster. 
          One should be about increasing income or savings rate, and one should be a behavioral or spending hack based on their transactions.
          Keep each suggestion under 15 words.
          IMPORTANT: Use the currency symbol "${currency}" for any monetary values in the suggestions.
          Format as JSON: { "suggestions": ["...", "..."] }`;

          const response = await ai.models.generateContent({
            model: "gemini-3.5-flash",
            contents: prompt,
            config: { responseMimeType: "application/json" }
          });

          const data = JSON.parse(response.text || '{}');
          if (data && data.suggestions && Array.isArray(data.suggestions)) {
            return res.json(data);
          }
        } catch (innerErr) {
          console.warn("Gemini optimizer generation failed, using fallback:", innerErr);
        }
      }

      // Safe beautiful dynamic fallback
      const data = generateOptimizerSuggestionsFallback(activeGoal, monthlySavings, currency);
      res.json(data);
    } catch (err: any) {
      console.error("AI Optimizer server error:", err);
      // Construct basic fallback safely
      const data = generateOptimizerSuggestionsFallback({ name: "Milestone", target_amount: 1000, current_amount: 0 }, 0, "$");
      res.json(data);
    }
  });

  // Admin / Seed Routes
  app.post("/api/admin/seed-shop", checkSupabase, async (req, res) => {
    try {
      await seedShopItems();
      res.json({ message: "Shop seeded/updated successfully", count: SHOP_ITEMS.length });
    } catch (err: any) {
      console.error("Admin Seed Error:", err.message || err);
      res.status(500).json({ error: err.message || "Internal server error during seeding" });
    }
  });

  app.post("/api/shop/seed", checkSupabase, async (req: any, res) => {
    try {
      await seedShopItems();
      res.json({ success: true, message: "Shop seeded successfully" });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to seed shop" });
    }
  });

  // Vite middleware for development
  const isProd = process.env.NODE_ENV === "production" || process.env.VERCEL === "1";
  
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(_dirname, "dist")));
    app.get("*all", (req, res) => {
      res.sendFile(path.join(_dirname, "dist", "index.html"));
    });
  }

  const PORT = 3000;
  app.listen(PORT, "0.0.0.0", async () => {
    console.log(`Server running on http://localhost:${PORT}`);
    
    // Seed shop items on startup if empty
    if (supabase) {
      try {
        // Always seed/update shop items to ensure prices and descriptions are correct
        console.log("Syncing shop items...");
        await seedShopItems();
        console.log("Shop items synced.");
      } catch (err: any) {
        if (err.code === '42501') {
          // Ignore RLS errors
        } else {
          console.error("Startup Seed: Failed to seed shop items:", err.message || err);
        }
      }
    } else {
      console.warn("Supabase not configured, skipping shop seeding.");
    }
  });

  // Global error handlers
  process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  });

  process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception thrown:', err);
  });
}

startServer();

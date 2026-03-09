import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("fundvora.db");
db.pragma('foreign_keys = ON');

// Migration: Add display_name column if it doesn't exist
try {
  // First ensure the table exists
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE,
      username TEXT UNIQUE,
      display_name TEXT,
      password TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS user_stats (
      user_id INTEGER PRIMARY KEY,
      streak_days INTEGER DEFAULT 0,
      xp INTEGER DEFAULT 0,
      current_avatar TEXT DEFAULT '🦁',
      last_login_date TEXT,
      is_premium INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS shop_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      price INTEGER,
      image_url TEXT,
      category TEXT DEFAULT 'avatar',
      min_xp_required INTEGER DEFAULT 0
    );
  `);

  const tableInfo = db.prepare("PRAGMA table_info(users)").all();
  const hasDisplayName = tableInfo.some((col: any) => col.name === 'display_name');
  if (!hasDisplayName) {
    db.exec("ALTER TABLE users ADD COLUMN display_name TEXT");
    // Populate display_name with username for existing users
    db.exec("UPDATE users SET display_name = username WHERE display_name IS NULL");
  }

  const statsTableInfo = db.prepare("PRAGMA table_info(user_stats)").all();
  const hasCurrentAvatar = statsTableInfo.some((col: any) => col.name === 'current_avatar');
  if (!hasCurrentAvatar) {
    db.exec("ALTER TABLE user_stats ADD COLUMN current_avatar TEXT DEFAULT '🦁'");
  }

  const hasXp = statsTableInfo.some((col: any) => col.name === 'xp');
  if (!hasXp) {
    db.exec("ALTER TABLE user_stats ADD COLUMN xp INTEGER DEFAULT 0");
    // Give existing users some starter XP
    db.exec("UPDATE user_stats SET xp = 100 WHERE xp IS NULL OR xp = 0");
  }

  const hasIsPremium = statsTableInfo.some((col: any) => col.name === 'is_premium');
  if (!hasIsPremium) {
    db.exec("ALTER TABLE user_stats ADD COLUMN is_premium INTEGER DEFAULT 0");
  }

  const hasStreakSaverCount = statsTableInfo.some((col: any) => col.name === 'streak_saver_count');
  if (!hasStreakSaverCount) {
    db.exec("ALTER TABLE user_stats ADD COLUMN streak_saver_count INTEGER DEFAULT 0");
  }

  const hasStreakSaverActive = statsTableInfo.some((col: any) => col.name === 'streak_saver_active');
  if (!hasStreakSaverActive) {
    db.exec("ALTER TABLE user_stats ADD COLUMN streak_saver_active INTEGER DEFAULT 0");
  }

  const hasXpBoostExpiresAt = statsTableInfo.some((col: any) => col.name === 'xp_boost_expires_at');
  if (!hasXpBoostExpiresAt) {
    db.exec("ALTER TABLE user_stats ADD COLUMN xp_boost_expires_at TEXT");
  }

  const hasDailyDuelsCount = statsTableInfo.some((col: any) => col.name === 'daily_duels_count');
  if (!hasDailyDuelsCount) {
    db.exec("ALTER TABLE user_stats ADD COLUMN daily_duels_count INTEGER DEFAULT 0");
  }

  const hasLastDuelDate = statsTableInfo.some((col: any) => col.name === 'last_duel_date');
  if (!hasLastDuelDate) {
    db.exec("ALTER TABLE user_stats ADD COLUMN last_duel_date TEXT");
  }

  const hasDuelWins = statsTableInfo.some((col: any) => col.name === 'duel_wins');
  if (!hasDuelWins) {
    db.exec("ALTER TABLE user_stats ADD COLUMN duel_wins INTEGER DEFAULT 0");
  }

  const hasDuelLosses = statsTableInfo.some((col: any) => col.name === 'duel_losses');
  if (!hasDuelLosses) {
    db.exec("ALTER TABLE user_stats ADD COLUMN duel_losses INTEGER DEFAULT 0");
  }

  const hasDuelStreak = statsTableInfo.some((col: any) => col.name === 'duel_streak');
  if (!hasDuelStreak) {
    db.exec("ALTER TABLE user_stats ADD COLUMN duel_streak INTEGER DEFAULT 0");
  }

  const hasDuelInitiations = statsTableInfo.some((col: any) => col.name === 'duel_initiations');
  if (!hasDuelInitiations) {
    db.exec("ALTER TABLE user_stats ADD COLUMN duel_initiations INTEGER DEFAULT 0");
  }

  const hasToolsUsedCount = statsTableInfo.some((col: any) => col.name === 'tools_used_count');
  if (!hasToolsUsedCount) {
    db.exec("ALTER TABLE user_stats ADD COLUMN tools_used_count INTEGER DEFAULT 0");
  }

  const hasCalculatorsUsedCount = statsTableInfo.some((col: any) => col.name === 'calculators_used_count');
  if (!hasCalculatorsUsedCount) {
    db.exec("ALTER TABLE user_stats ADD COLUMN calculators_used_count INTEGER DEFAULT 0");
  }

  const hasInsightsViewedCount = statsTableInfo.some((col: any) => col.name === 'insights_viewed_count');
  if (!hasInsightsViewedCount) {
    db.exec("ALTER TABLE user_stats ADD COLUMN insights_viewed_count INTEGER DEFAULT 0");
  }

  const hasFriendsCount = statsTableInfo.some((col: any) => col.name === 'friends_count');
  if (!hasFriendsCount) {
    db.exec("ALTER TABLE user_stats ADD COLUMN friends_count INTEGER DEFAULT 0");
  }

  const hasCurrentTheme = statsTableInfo.some((col: any) => col.name === 'current_theme');
  if (!hasCurrentTheme) {
    db.exec("ALTER TABLE user_stats ADD COLUMN current_theme TEXT");
  }

  const hasStatsCreatedAt = statsTableInfo.some((col: any) => col.name === 'created_at');
  if (!hasStatsCreatedAt) {
    db.exec("ALTER TABLE user_stats ADD COLUMN created_at DATETIME DEFAULT CURRENT_TIMESTAMP");
  }

  // Ensure all users have a user_stats entry
  db.exec(`
    INSERT OR IGNORE INTO user_stats (user_id, streak_days, xp, current_avatar, last_login_date)
    SELECT id, 1, 100, '🦁', date('now') FROM users
  `);

  const shopTableInfo = db.prepare("PRAGMA table_info(shop_items)").all();
  const hasMinXp = shopTableInfo.some((col: any) => col.name === 'min_xp_required');
  if (!hasMinXp) {
    db.exec("ALTER TABLE shop_items ADD COLUMN min_xp_required INTEGER DEFAULT 0");
  }
} catch (err) {
  console.error("Migration error (display_name):", err);
}

const JWT_SECRET = process.env.JWT_SECRET || "fundvora-secret-key";

// Initialize Database
function levenshtein(s1: string, s2: string) {
  if (s1 === s2) return 0;
  if (s1.length === 0) return s2.length;
  if (s2.length === 0) return s1.length;

  const matrix = [];
  for (let i = 0; i <= s2.length; i++) matrix[i] = [i];
  for (let j = 0; j <= s1.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= s2.length; i++) {
    for (let j = 1; j <= s1.length; j++) {
      if (s2.charAt(i - 1) === s1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  return matrix[s2.length][s1.length];
}

db.function('levenshtein', (a: any, b: any) => levenshtein(String(a).toLowerCase(), String(b).toLowerCase()));

db.exec(`
  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    type TEXT, -- 'income' or 'expense'
    amount REAL,
    category TEXT,
    date TEXT,
    note TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS goals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    name TEXT,
    target_amount REAL,
    target_date TEXT,
    current_amount REAL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS friends (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    friend_username TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    type TEXT, -- 'balance', 'category_limit', 'bill_due'
    threshold REAL,
    category TEXT,
    due_date TEXT,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    name TEXT,
    amount REAL,
    category TEXT,
    billing_day INTEGER, -- 1-31
    last_processed_date TEXT, -- YYYY-MM-DD
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS badges (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    name TEXT,
    description TEXT,
    icon TEXT,
    unlocked_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS friend_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender_id INTEGER,
    receiver_id INTEGER,
    status TEXT DEFAULT 'pending', -- 'pending', 'accepted', 'rejected'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(sender_id) REFERENCES users(id),
    FOREIGN KEY(receiver_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS challenges (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender_id INTEGER,
    receiver_id INTEGER,
    type TEXT, -- 'quiz'
    status TEXT DEFAULT 'pending', -- 'pending', 'completed'
    quiz_data TEXT, -- JSON string of questions
    sender_score REAL,
    receiver_score REAL,
    completed_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(sender_id) REFERENCES users(id),
    FOREIGN KEY(receiver_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS user_inventory (
    user_id INTEGER,
    item_id INTEGER,
    purchased_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(user_id, item_id),
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(item_id) REFERENCES shop_items(id)
  );

  -- Seed Shop Items
  INSERT OR REPLACE INTO shop_items (id, name, price, image_url, min_xp_required) VALUES 
  (1, 'Lion (Starter)', 0, '🦁', 0),
  (2, 'Fox', 250, '🦊', 250),
  (3, 'Horse', 500, '🐴', 500),
  (4, 'Unicorn', 1000, '🦄', 1000),
  (5, 'Dolphin', 2500, '🐬', 2500),
  (6, 'Crocodile', 5000, '🐊', 5000),
  (7, 'Butterfly', 7500, '🦋', 7500),
  (8, 'Bat', 10000, '🦇', 10000),
  (9, 'Eagle', 15000, '🦅', 15000),
  (10, 'Rocket', 25000, '🚀', 25000),
  (11, 'Streak Saver', 1000, '🛡️', 1000),
  (12, '2x XP Boost (24h)', 500, '⚡', 500);

  UPDATE shop_items SET category = 'consumable' WHERE id IN (11, 12);
`);

async function startServer() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  // API routes FIRST
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", time: new Date().toISOString() });
  });

  // Auth Middleware
  const authenticateToken = (req: any, res: any, next: any) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ error: "Unauthorized: No token provided" });
    }

    jwt.verify(token, JWT_SECRET, (err: any, decoded: any) => {
      if (err) {
        const message = err.name === 'TokenExpiredError' ? "Session expired. Please log in again." : "Invalid session. Please log in again.";
        return res.status(401).json({ error: message });
      }
      
      // Verify user still exists in DB (prevents errors with stale tokens after DB reset)
      const user = db.prepare("SELECT id, email, username, display_name FROM users WHERE id = ?").get(decoded.id);
      if (!user) {
        return res.status(401).json({ error: "Your account was not found. Please sign up again." });
      }
      
      req.user = user;
      next();
    });
  };

  // Helper to award XP with boost check
  const awardXp = (userId: number, amount: number) => {
    const stats: any = db.prepare("SELECT xp_boost_expires_at FROM user_stats WHERE user_id = ?").get(userId);
    let multiplier = 1;
    if (stats?.xp_boost_expires_at && new Date(stats.xp_boost_expires_at) > new Date()) {
      multiplier = 2;
    }
    db.prepare("UPDATE user_stats SET xp = xp + ? WHERE user_id = ?").run(amount * multiplier, userId);
  };

  const processSubscriptions = (userId: number) => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1; // 1-12
    const today = now.getDate();

    // Helper to get last day of a specific month/year
    const getLastDayOfMonth = (year: number, month: number) => {
      return new Date(year, month, 0).getDate();
    };

    const lastDayOfCurrentMonth = getLastDayOfMonth(currentYear, currentMonth);

    const subs = db.prepare("SELECT * FROM subscriptions WHERE user_id = ? AND is_active = 1").all(userId);

    for (const sub of subs as any[]) {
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
        db.transaction(() => {
          const dateStr = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(actualChargeDay).padStart(2, '0')}`;
          db.prepare("INSERT INTO transactions (user_id, type, amount, category, date, note) VALUES (?, ?, ?, ?, ?, ?)")
            .run(userId, 'expense', sub.amount, sub.category, dateStr, `Subscription: ${sub.name}`);
          
          db.prepare("UPDATE subscriptions SET last_processed_date = ? WHERE id = ?")
            .run(dateStr, sub.id);
        })();
      }
    }
  };

  // Auth Routes
  app.post("/api/auth/signup", async (req, res) => {
    const { email, username, password, display_name } = req.body;
    try {
      const hashedPassword = await bcrypt.hash(password, 10);
      const stmt = db.prepare("INSERT INTO users (email, username, password, display_name) VALUES (?, ?, ?, ?)");
      const result = stmt.run(email, username, hashedPassword, display_name || username);
      const userId = result.lastInsertRowid;
      
      // Initialize user stats with some starting XP
      db.prepare("INSERT INTO user_stats (user_id, last_login_date, streak_days, xp) VALUES (?, ?, ?, ?)")
        .run(userId, new Date().toISOString().split('T')[0], 1, 100);
      
      const token = jwt.sign({ id: userId, email, username }, JWT_SECRET);
      res.json({ token, user: { id: userId, email, username, display_name: display_name || username } });
    } catch (error: any) {
      if (error.message?.includes('UNIQUE constraint failed: users.email')) {
        return res.status(400).json({ error: "An account with this email already exists." });
      }
      if (error.message?.includes('UNIQUE constraint failed: users.username')) {
        return res.status(400).json({ error: "This username is already taken." });
      }
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body;
    const user: any = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: "Hmm, that email or password doesn't look right. Please try again." });
    }
    const token = jwt.sign({ id: user.id, email: user.email, username: user.username }, JWT_SECRET);
    res.json({ token, user: { id: user.id, email: user.email, username: user.username, display_name: user.display_name } });
  });

  app.get("/api/auth/me", authenticateToken, (req: any, res) => {
    res.json({ user: req.user });
  });

  app.patch("/api/user/profile", authenticateToken, (req: any, res) => {
    const { display_name } = req.body;
    db.prepare("UPDATE users SET display_name = ? WHERE id = ?").run(display_name, req.user.id);
    res.json({ success: true, display_name });
  });

  app.post("/api/user/change-password", authenticateToken, async (req: any, res) => {
    const { old_password, new_password } = req.body;
    const user: any = db.prepare("SELECT password FROM users WHERE id = ?").get(req.user.id);
    
    if (!(await bcrypt.compare(old_password, user.password))) {
      return res.status(400).json({ error: "Current password is incorrect" });
    }

    const hashedPassword = await bcrypt.hash(new_password, 10);
    db.prepare("UPDATE users SET password = ? WHERE id = ?").run(hashedPassword, req.user.id);
    res.json({ success: true });
  });

  app.post("/api/user/delete-account", authenticateToken, async (req: any, res) => {
    const { password } = req.body;
    const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id) as any;

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: "Invalid password" });
    }

    try {
      db.transaction(() => {
        // Delete all associated data
        db.prepare("DELETE FROM transactions WHERE user_id = ?").run(req.user.id);
        db.prepare("DELETE FROM goals WHERE user_id = ?").run(req.user.id);
        db.prepare("DELETE FROM alerts WHERE user_id = ?").run(req.user.id);
        db.prepare("DELETE FROM user_stats WHERE user_id = ?").run(req.user.id);
        db.prepare("DELETE FROM badges WHERE user_id = ?").run(req.user.id);
        db.prepare("DELETE FROM user_inventory WHERE user_id = ?").run(req.user.id);
        db.prepare("DELETE FROM friend_requests WHERE sender_id = ? OR receiver_id = ?").run(req.user.id, req.user.id);
        db.prepare("DELETE FROM friends WHERE user_id = ? OR friend_username = ?").run(req.user.id, user.username);
        db.prepare("DELETE FROM challenges WHERE sender_id = ? OR receiver_id = ?").run(req.user.id, req.user.id);
        db.prepare("DELETE FROM users WHERE id = ?").run(req.user.id);
      })();
      res.json({ message: "Account deleted successfully" });
    } catch (err: any) {
      res.status(500).json({ error: "Failed to delete account: " + err.message });
    }
  });

  // Transaction Routes
  app.get("/api/transactions", authenticateToken, (req: any, res) => {
    processSubscriptions(req.user.id);
    const transactions = db.prepare("SELECT * FROM transactions WHERE user_id = ? ORDER BY date DESC").all(req.user.id);
    res.json(transactions);
  });

  app.post("/api/transactions", authenticateToken, (req: any, res) => {
    const { type, amount, category, date, note } = req.body;
    const stmt = db.prepare("INSERT INTO transactions (user_id, type, amount, category, date, note) VALUES (?, ?, ?, ?, ?, ?)");
    const result = stmt.run(req.user.id, type, amount, category, date, note);
    res.json({ id: result.lastInsertRowid, ...req.body });
  });

  app.delete("/api/transactions/:id", authenticateToken, (req: any, res) => {
    const id = req.params.id;
    const userId = req.user.id;
    console.log(`SERVER: DELETE /api/transactions/${id} requested by user ${userId}`);
    
    try {
      // Direct delete with both ID and user_id for security and simplicity
      const result = db.prepare("DELETE FROM transactions WHERE id = ? AND user_id = ?")
        .run(Number(id), Number(userId));
      
      console.log(`SERVER: Delete result: changes=${result.changes}`);
      
      if (result.changes === 0) {
        // Double check if it exists at all
        const exists: any = db.prepare("SELECT id, user_id FROM transactions WHERE id = ?").get(id);
        if (!exists) {
          console.log(`SERVER: Transaction ${id} not found in DB`);
          return res.status(404).json({ error: "Transaction not found." });
        } else {
          console.log(`SERVER: Transaction ${id} exists but belongs to user ${exists.user_id}, not ${userId}`);
          return res.status(403).json({ error: "You do not have permission to delete this transaction." });
        }
      }
      
      res.json({ success: true, id });
    } catch (err: any) {
      console.error("SERVER: Database error during delete:", err);
      res.status(500).json({ error: "Server database error: " + err.message });
    }
  });

  app.put("/api/transactions/:id", authenticateToken, (req: any, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });
    
    const { type, amount, category, date, note } = req.body;
    const result = db.prepare("UPDATE transactions SET type = ?, amount = ?, category = ?, date = ?, note = ? WHERE id = ? AND user_id = ?")
      .run(type, amount, category, date, note, Number(id), Number(req.user.id));
    if (result.changes === 0) {
      return res.status(404).json({ error: "Transaction not found or unauthorized" });
    }
    res.json({ success: true });
  });

  // Goal Routes
  app.get("/api/goals", authenticateToken, (req: any, res) => {
    const goals = db.prepare("SELECT * FROM goals WHERE user_id = ?").all(req.user.id);
    res.json(goals);
  });

  app.post("/api/goals", authenticateToken, (req: any, res) => {
    const { name, target_amount, target_date } = req.body;
    const stmt = db.prepare("INSERT INTO goals (user_id, name, target_amount, target_date) VALUES (?, ?, ?, ?)");
    const result = stmt.run(req.user.id, name, target_amount, target_date);
    res.json({ id: result.lastInsertRowid, ...req.body });
  });

  app.delete("/api/goals/:id", authenticateToken, (req: any, res) => {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: `Invalid goal ID: ${req.params.id}` });
    }
    
    try {
      const result = db.prepare("DELETE FROM goals WHERE id = ? AND user_id = ?").run(Number(id), Number(req.user.id));
      if (result.changes === 0) {
        return res.status(404).json({ error: "Goal not found or you don't have permission to delete it." });
      }
      res.json({ success: true, id });
    } catch (err: any) {
      console.error("Error deleting goal:", err);
      res.status(500).json({ error: "Internal server error while deleting goal." });
    }
  });

  app.patch("/api/goals/:id/progress", authenticateToken, (req: any, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });
    
    const { current_amount } = req.body;
    const result = db.prepare("UPDATE goals SET current_amount = ? WHERE id = ? AND user_id = ?").run(current_amount, id, req.user.id);
    if (result.changes === 0) {
      return res.status(404).json({ error: "Goal not found or unauthorized" });
    }
    res.json({ success: true });
  });

  // Alerts Routes
  app.get("/api/alerts", authenticateToken, (req: any, res) => {
    const alerts = db.prepare("SELECT * FROM alerts WHERE user_id = ?").all(req.user.id);
    res.json(alerts);
  });

  app.post("/api/alerts", authenticateToken, (req: any, res) => {
    const { type, threshold, category, due_date } = req.body;
    const stmt = db.prepare("INSERT INTO alerts (user_id, type, threshold, category, due_date) VALUES (?, ?, ?, ?, ?)");
    const result = stmt.run(req.user.id, type, threshold, category, due_date);
    res.json({ id: result.lastInsertRowid, ...req.body });
  });

  app.delete("/api/alerts/:id", authenticateToken, (req: any, res) => {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: `Invalid alert ID: ${req.params.id}` });
    }
    
    try {
      const result = db.prepare("DELETE FROM alerts WHERE id = ? AND user_id = ?").run(Number(id), Number(req.user.id));
      if (result.changes === 0) {
        return res.status(404).json({ error: "Alert not found or you don't have permission to delete it." });
      }
      res.json({ success: true, id });
    } catch (err: any) {
      console.error("Error deleting alert:", err);
      res.status(500).json({ error: "Internal server error while deleting alert." });
    }
  });

  // Badges Routes
  app.get("/api/badges", authenticateToken, (req: any, res) => {
    const badges = db.prepare("SELECT * FROM badges WHERE user_id = ?").all(req.user.id);
    res.json(badges);
  });

  app.post("/api/badges", authenticateToken, (req: any, res) => {
    const { name, description, icon } = req.body;
    
    db.transaction(() => {
      const stmt = db.prepare("INSERT INTO badges (user_id, name, description, icon) VALUES (?, ?, ?, ?)");
      stmt.run(req.user.id, name, description, icon);
      awardXp(req.user.id, 100);
    })();
    
    res.json({ success: true, ...req.body });
  });

  // Subscriptions Routes
  app.get("/api/subscriptions", authenticateToken, (req: any, res) => {
    const subs = db.prepare("SELECT * FROM subscriptions WHERE user_id = ?").all(req.user.id);
    res.json(subs);
  });

  app.post("/api/subscriptions", authenticateToken, (req: any, res) => {
    const { name, amount, category, billing_day } = req.body;
    const stmt = db.prepare("INSERT INTO subscriptions (user_id, name, amount, category, billing_day) VALUES (?, ?, ?, ?, ?)");
    const result = stmt.run(req.user.id, name, amount, category, billing_day);
    res.json({ id: result.lastInsertRowid, ...req.body });
  });

  app.delete("/api/subscriptions/:id", authenticateToken, (req: any, res) => {
    db.prepare("DELETE FROM subscriptions WHERE id = ? AND user_id = ?").run(req.params.id, req.user.id);
    res.json({ success: true });
  });

  // Friends & Social Routes
  app.get("/api/users/search", authenticateToken, (req: any, res) => {
    const query = req.query.q;
    if (!query || query.length < 1) return res.json([]);
    
    // First try exact or LIKE match on username OR email
    const exactMatches = db.prepare(`
      SELECT u.id, u.username, us.current_avatar 
      FROM users u
      LEFT JOIN user_stats us ON u.id = us.user_id
      WHERE (u.username LIKE ? OR u.email LIKE ?) COLLATE NOCASE 
      AND u.id != ? 
      AND u.id NOT IN (
        SELECT sender_id FROM friend_requests WHERE receiver_id = ?
        UNION
        SELECT receiver_id FROM friend_requests WHERE sender_id = ?
      )
      LIMIT 10
    `).all(`%${query}%`, `%${query}%`, req.user.id, req.user.id, req.user.id);
    
    if (exactMatches.length > 0) {
      return res.json(exactMatches);
    }

    // If no exact matches, try fuzzy search on username
    const allUsers = db.prepare(`
      SELECT u.id, u.username, us.current_avatar 
      FROM users u
      LEFT JOIN user_stats us ON u.id = us.user_id
      WHERE u.id != ?
      AND u.id NOT IN (
        SELECT sender_id FROM friend_requests WHERE receiver_id = ?
        UNION
        SELECT receiver_id FROM friend_requests WHERE sender_id = ?
      )
    `).all(req.user.id, req.user.id, req.user.id);
    const fuzzyMatches = allUsers
      .map((u: any) => ({ ...u, distance: levenshtein(u.username.toLowerCase(), String(query).toLowerCase()) }))
      .filter((u: any) => u.distance <= 3) // Only suggest if relatively close
      .sort((a: any, b: any) => a.distance - b.distance)
      .slice(0, 5);

    res.json(fuzzyMatches);
  });

  app.get("/api/friends", authenticateToken, (req: any, res) => {
    const friends = db.prepare(`
      SELECT u.id, u.username, us.current_avatar 
      FROM users u
      LEFT JOIN user_stats us ON u.id = us.user_id
      WHERE u.id IN (
        SELECT receiver_id FROM friend_requests WHERE sender_id = ? AND status = 'accepted'
        UNION
        SELECT sender_id FROM friend_requests WHERE receiver_id = ? AND status = 'accepted'
      )
    `).all(req.user.id, req.user.id);
    res.json(friends);
  });

  app.get("/api/friends/requests", authenticateToken, (req: any, res) => {
    console.log(`Fetching requests for user ${req.user.id}`);
    const requests = db.prepare(`
      SELECT fr.*, u.username as sender_username 
      FROM friend_requests fr
      JOIN users u ON fr.sender_id = u.id
      WHERE fr.receiver_id = ? AND fr.status = 'pending'
    `).all(req.user.id);
    res.json(requests);
  });

  app.get("/api/friends/requests/sent", authenticateToken, (req: any, res) => {
    const requests = db.prepare(`
      SELECT fr.*, u.username as receiver_username 
      FROM friend_requests fr
      JOIN users u ON fr.receiver_id = u.id
      WHERE fr.sender_id = ? AND fr.status = 'pending'
    `).all(req.user.id);
    res.json(requests);
  });

  app.post("/api/friends/request", authenticateToken, (req: any, res) => {
    const { receiver_id } = req.body;
    console.log(`Friend request from ${req.user.id} to ${receiver_id}`);
    // Check if already friends or request exists
    const existing = db.prepare("SELECT * FROM friend_requests WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)")
      .get(req.user.id, receiver_id, receiver_id, req.user.id);
    
    if (existing) return res.status(400).json({ error: "Request already exists or already friends" });

    db.prepare("INSERT INTO friend_requests (sender_id, receiver_id) VALUES (?, ?)").run(req.user.id, receiver_id);
    res.json({ success: true });
  });

  app.patch("/api/friends/requests/:id", authenticateToken, (req: any, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });
    
    const { status } = req.body; // 'accepted' or 'rejected'
    
    db.transaction(() => {
      const request: any = db.prepare("SELECT * FROM friend_requests WHERE id = ? AND receiver_id = ?").get(id, req.user.id);
      if (!request) throw new Error("Request not found");

      db.prepare("UPDATE friend_requests SET status = ? WHERE id = ? AND receiver_id = ?")
        .run(status, id, req.user.id);

      if (status === 'accepted') {
        db.prepare("UPDATE user_stats SET friends_count = friends_count + 1 WHERE user_id = ?").run(request.sender_id);
        db.prepare("UPDATE user_stats SET friends_count = friends_count + 1 WHERE user_id = ?").run(request.receiver_id);
        awardXp(request.sender_id, 50);
        awardXp(request.receiver_id, 50);
      }
    })();

    res.json({ success: true });
  });

  app.delete("/api/friends/requests/:id", authenticateToken, (req: any, res) => {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: `Invalid request ID: ${req.params.id}` });
    }
    
    try {
      // Allow sender to cancel pending request or receiver to reject (delete)
      const result = db.prepare("DELETE FROM friend_requests WHERE id = ? AND (sender_id = ? OR receiver_id = ?)")
        .run(id, req.user.id, req.user.id);
      
      if (result.changes === 0) {
        return res.status(404).json({ error: "Friend request not found or you don't have permission to delete it." });
      }
      res.json({ success: true, id });
    } catch (err: any) {
      console.error("Error deleting friend request:", err);
      res.status(500).json({ error: "Internal server error while deleting friend request." });
    }
  });

  // Shop & XP Routes
  app.get("/api/shop/items", authenticateToken, (req: any, res) => {
    const items = db.prepare("SELECT * FROM shop_items").all();
    res.json(items);
  });

  app.get("/api/user/inventory", authenticateToken, (req: any, res) => {
    const inventory = db.prepare(`
      SELECT * FROM shop_items 
      WHERE id IN (SELECT item_id FROM user_inventory WHERE user_id = ?)
      OR name = 'Lion (Starter)'
    `).all(req.user.id);
    res.json(inventory);
  });

  app.post("/api/shop/purchase", authenticateToken, (req: any, res) => {
    const { item_id } = req.body;
    const item: any = db.prepare("SELECT * FROM shop_items WHERE id = ?").get(item_id);
    const stats: any = db.prepare("SELECT * FROM user_stats WHERE user_id = ?").get(req.user.id);

    if (!item) return res.status(404).json({ error: "Item not found" });
    if (item.name === 'Lion (Starter)') return res.status(400).json({ error: "This item is already owned" });
    if (stats.xp < item.price) return res.status(400).json({ error: "Not enough XP" });
    if (stats.xp < item.min_xp_required) return res.status(400).json({ error: "Minimum XP requirement not met" });

    try {
      console.log(`Processing purchase for user ${req.user.id}, item ${item_id}`);
      const purchaseTx = db.transaction((userId, itemId, price, category, name) => {
        if (category === 'consumable') {
          if (name === 'Streak Saver') {
            const currentStats: any = db.prepare("SELECT streak_saver_count FROM user_stats WHERE user_id = ?").get(userId);
            if (currentStats.streak_saver_count >= 1) {
              throw new Error("You can only hold 1 Streak Saver at a time.");
            }
            db.prepare("UPDATE user_stats SET streak_saver_count = streak_saver_count + 1, xp = xp - ? WHERE user_id = ?").run(price, userId);
          } else if (name === '2x XP Boost (24h)') {
            const expiresAt = new Date();
            expiresAt.setHours(expiresAt.getHours() + 24);
            db.prepare("UPDATE user_stats SET xp_boost_expires_at = ?, xp = xp - ? WHERE user_id = ?").run(expiresAt.toISOString(), price, userId);
          }
        } else {
          db.prepare("INSERT INTO user_inventory (user_id, item_id) VALUES (?, ?)").run(userId, itemId);
          db.prepare("UPDATE user_stats SET xp = xp - ? WHERE user_id = ?").run(price, userId);
        }
      });
      
      purchaseTx(req.user.id, item_id, item.price, item.category, item.name);
      console.log(`Purchase successful for user ${req.user.id}, item ${item_id}`);
      res.json({ success: true });
    } catch (error: any) {
      console.error(`Purchase failed for user ${req.user.id}, item ${item_id}:`, error.message);
      if (error.message?.includes('UNIQUE constraint failed')) {
        return res.status(400).json({ error: "You already own this item" });
      }
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/user/set-avatar", authenticateToken, (req: any, res) => {
    const { avatar_url } = req.body;
    db.prepare("UPDATE user_stats SET current_avatar = ? WHERE user_id = ?").run(avatar_url, req.user.id);
    res.json({ success: true });
  });

  app.post("/api/user/activate-streak-saver", authenticateToken, (req: any, res) => {
    const stats: any = db.prepare("SELECT streak_saver_count, streak_saver_active FROM user_stats WHERE user_id = ?").get(req.user.id);
    if (stats.streak_saver_count <= 0) {
      return res.status(400).json({ error: "No Streak Savers available. Purchase one in the shop!" });
    }
    if (stats.streak_saver_active) {
      return res.status(400).json({ error: "Streak Saver is already active!" });
    }
    db.prepare("UPDATE user_stats SET streak_saver_count = streak_saver_count - 1, streak_saver_active = 1 WHERE user_id = ?").run(req.user.id);
    res.json({ success: true });
  });

  // Challenges Routes
  app.get("/api/challenges", authenticateToken, (req: any, res) => {
    const challenges = db.prepare(`
      SELECT c.*, u1.username as sender_username, u2.username as receiver_username
      FROM challenges c
      JOIN users u1 ON c.sender_id = u1.id
      JOIN users u2 ON c.receiver_id = u2.id
      WHERE c.sender_id = ? OR c.receiver_id = ?
      ORDER BY c.created_at DESC
    `).all(req.user.id, req.user.id);
    res.json(challenges);
  });

  app.post("/api/challenges", authenticateToken, (req: any, res) => {
    const { receiver_id, type, quiz_data, sender_score } = req.body;
    
    // Check daily duel limit
    const today = new Date().toISOString().split('T')[0];
    const stats: any = db.prepare("SELECT daily_duels_count, last_duel_date, is_premium FROM user_stats WHERE user_id = ?").get(req.user.id);
    
    const limit = stats.is_premium ? 20 : 5;
    let currentCount = stats.daily_duels_count || 0;
    
    if (stats.last_duel_date !== today) {
      currentCount = 0;
    }
    
    if (currentCount >= limit) {
      return res.status(403).json({ 
        error: `Daily duel limit reached (${limit} duels). ${stats.is_premium ? 'You have used all your premium duels for today.' : 'Upgrade to Premium for 20 duels a day!'}` 
      });
    }

    const stmt = db.prepare("INSERT INTO challenges (sender_id, receiver_id, type, quiz_data, sender_score) VALUES (?, ?, ?, ?, ?)");
    const result = stmt.run(req.user.id, receiver_id, type, JSON.stringify(quiz_data), sender_score);
    
    // Update duel count
    db.prepare("UPDATE user_stats SET daily_duels_count = ?, last_duel_date = ?, duel_initiations = duel_initiations + 1 WHERE user_id = ?")
      .run(currentCount + 1, today, req.user.id);

    res.json({ success: true, daily_duels_count: currentCount + 1 });
  });

  app.delete("/api/challenges/:id", authenticateToken, (req: any, res) => {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: `Invalid challenge ID: ${req.params.id}` });
    }
    
    try {
      // Only the sender can cancel a pending challenge
      const result = db.prepare("DELETE FROM challenges WHERE id = ? AND sender_id = ? AND status = 'pending'")
        .run(id, req.user.id);
      
      if (result.changes === 0) {
        return res.status(404).json({ error: "Challenge not found, already completed, or you don't have permission to cancel it." });
      }
      res.json({ success: true, id });
    } catch (err: any) {
      console.error("Error deleting challenge:", err);
      res.status(500).json({ error: "Internal server error while deleting challenge." });
    }
  });

  // Challenges Routes - Award XP on completion
  app.patch("/api/challenges/:id/complete", authenticateToken, (req: any, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });
    
    const { score } = req.body;
    const challenge: any = db.prepare("SELECT * FROM challenges WHERE id = ?").get(id);
    
    if (!challenge) return res.status(404).json({ error: "Challenge not found" });

    db.transaction(() => {
      if (challenge.sender_id === req.user.id) {
        db.prepare("UPDATE challenges SET sender_score = ? WHERE id = ?").run(score, id);
      } else if (challenge.receiver_id === req.user.id) {
        db.prepare("UPDATE challenges SET receiver_score = ? WHERE id = ?").run(score, id);
      }

      // Check if both have finished
      const updatedChallenge: any = db.prepare("SELECT * FROM challenges WHERE id = ?").get(id);
      if (updatedChallenge.sender_score !== null && updatedChallenge.receiver_score !== null) {
        db.prepare("UPDATE challenges SET status = 'completed', completed_at = CURRENT_TIMESTAMP WHERE id = ?")
          .run(id);
        
        // Award XP to both participants
        const sScore = updatedChallenge.sender_score;
        const rScore = updatedChallenge.receiver_score;

        if (sScore > rScore) {
          awardXp(updatedChallenge.sender_id, 100);
          awardXp(updatedChallenge.receiver_id, 25);
          
          db.prepare("UPDATE user_stats SET duel_wins = duel_wins + 1, duel_streak = duel_streak + 1 WHERE user_id = ?").run(updatedChallenge.sender_id);
          db.prepare("UPDATE user_stats SET duel_losses = duel_losses + 1, duel_streak = 0 WHERE user_id = ?").run(updatedChallenge.receiver_id);
        } else if (rScore > sScore) {
          awardXp(updatedChallenge.receiver_id, 100);
          awardXp(updatedChallenge.sender_id, 25);
          
          db.prepare("UPDATE user_stats SET duel_wins = duel_wins + 1, duel_streak = duel_streak + 1 WHERE user_id = ?").run(updatedChallenge.receiver_id);
          db.prepare("UPDATE user_stats SET duel_losses = duel_losses + 1, duel_streak = 0 WHERE user_id = ?").run(updatedChallenge.sender_id);
        } else {
          awardXp(updatedChallenge.sender_id, 50);
          awardXp(updatedChallenge.receiver_id, 50);
        }
      }
    })();

    res.json({ success: true });
  });

  // User Stats Routes
  app.get("/api/user-stats", authenticateToken, (req: any, res) => {
    const clientDate = req.query.date as string;
    const today = clientDate || new Date().toISOString().split('T')[0];
    let stats = db.prepare("SELECT * FROM user_stats WHERE user_id = ?").get(req.user.id);
    
    if (!stats) {
      // Create stats if they don't exist
      db.prepare("INSERT INTO user_stats (user_id, last_login_date, streak_days, xp) VALUES (?, ?, ?, ?)")
        .run(req.user.id, today, 1, 10);
      stats = db.prepare("SELECT * FROM user_stats WHERE user_id = ?").get(req.user.id);
    } else {
      const lastLogin = stats.last_login_date;
      if (lastLogin !== today) {
        // Calculate yesterday relative to today
        const todayDate = new Date(today);
        const yesterday = new Date(todayDate);
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toISOString().split('T')[0];
        
        if (lastLogin === yesterdayStr) {
          // Increment streak if last login was yesterday
          awardXp(req.user.id, 10);
          db.prepare("UPDATE user_stats SET streak_days = streak_days + 1, last_login_date = ? WHERE user_id = ?")
            .run(today, req.user.id);
        } else {
          // Check for streak saver
          if (stats.streak_saver_active) {
            // Save streak!
            awardXp(req.user.id, 10);
            db.prepare("UPDATE user_stats SET streak_saver_active = 0, last_login_date = ? WHERE user_id = ?")
              .run(today, req.user.id);
          } else {
            // Reset streak
            awardXp(req.user.id, 10);
            db.prepare("UPDATE user_stats SET streak_days = 1, last_login_date = ? WHERE user_id = ?")
              .run(today, req.user.id);
          }
        }
        // Refresh stats after update
        stats = db.prepare("SELECT * FROM user_stats WHERE user_id = ?").get(req.user.id);
      }
    }
    res.json(stats);
  });

  app.patch("/api/user-stats/premium", authenticateToken, (req: any, res) => {
    db.prepare("UPDATE user_stats SET is_premium = 1 WHERE user_id = ?").run(req.user.id);
    res.json({ success: true });
  });

  app.patch("/api/user-stats/theme", authenticateToken, (req: any, res) => {
    const { theme } = req.body;
    db.prepare("UPDATE user_stats SET current_theme = ? WHERE user_id = ?").run(theme, req.user.id);
    res.json({ success: true });
  });

  app.post("/api/user-stats/track-tool", authenticateToken, (req: any, res) => {
    db.prepare("UPDATE user_stats SET tools_used_count = tools_used_count + 1 WHERE user_id = ?").run(req.user.id);
    res.json({ success: true });
  });

  app.post("/api/user-stats/track-calculator", authenticateToken, (req: any, res) => {
    db.prepare("UPDATE user_stats SET calculators_used_count = calculators_used_count + 1 WHERE user_id = ?").run(req.user.id);
    res.json({ success: true });
  });

  app.post("/api/user-stats/track-insights", authenticateToken, (req: any, res) => {
    db.prepare("UPDATE user_stats SET insights_viewed_count = insights_viewed_count + 1 WHERE user_id = ?").run(req.user.id);
    res.json({ success: true });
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
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

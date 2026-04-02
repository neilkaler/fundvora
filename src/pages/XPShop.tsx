import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShoppingBag, Sparkles, Check, Lock, Coins, Loader2, User, Zap, AlertCircle, Plus, Trash2, Edit2, X, Save, RefreshCw } from 'lucide-react';
import { clsx } from 'clsx';
import { toast } from 'sonner';
import { api } from '../services/api';
import { ShopItem, UserStats } from '../types';

interface XPShopProps {
  userStats: UserStats | null;
  onUpdateStats: () => void;
}

interface ShopItemProps {
  item: ShopItem;
  isOwned: boolean;
  isEquipped: boolean;
  userStats: UserStats | null;
  purchasing: string | number | null;
  onPurchase: (item: ShopItem) => void;
  onSetAvatar: (url: string) => void;
  onSetTaunt: (taunt: string) => void;
  onSetTitle: (title: string) => void;
  onSetCrewIdentity: (type: 'banner' | 'badge', url: string) => void;
  onActivateStreakSaver: () => void;
  getItemIcon: (item: ShopItem) => string;
}

const ShopItemComponent = React.memo(({
  item,
  isOwned,
  isEquipped,
  userStats,
  purchasing,
  onPurchase,
  onSetAvatar,
  onSetTaunt,
  onSetTitle,
  onSetCrewIdentity,
  onActivateStreakSaver,
  getItemIcon
}: ShopItemProps) => {
  const itemIcon = getItemIcon(item);
  const isPurchasing = purchasing === item.id;

  // Achievement requirements logic
  let meetsRequirement = true;
  let requirementText = '';

  if (item.price === 0) {
    if (item.name === 'Gold Crown') {
      meetsRequirement = (userStats?.duel_wins || 0) >= 10;
      requirementText = '10 Duel Wins';
    } else if (item.name === 'Flame Ring') {
      meetsRequirement = (userStats?.streak_days || 0) >= 30;
      requirementText = '30 Day Streak';
    } else if (item.name === 'Ice Crystal') {
      meetsRequirement = (userStats?.spending_freeze_completed || 0) >= 1;
      requirementText = 'Complete Spending Freeze';
    } else if (item.name === 'Lightning Bolt') {
      meetsRequirement = (userStats?.fastest_duel_response || 999) <= 2;
      requirementText = 'Fast Response (< 2s)';
    } else if (item.name === 'Money Bag') {
      meetsRequirement = (userStats?.transactions_logged || 0) >= 100;
      requirementText = '100 Transactions';
    } else if (item.name === 'Rocket Frame') {
      meetsRequirement = (userStats?.biggest_savings_jump || 0) >= 50;
      requirementText = '50% Savings Jump';
    }
  } else {
    meetsRequirement = (userStats?.xp || 0) >= (item.min_xp_required || 0);
    requirementText = `Requires ${item.min_xp_required} XP`;
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className={`glass rounded-3xl p-6 border transition-all group relative ${
        isEquipped ? 'border-gold bg-gold/5' : 'border-main-text/5'
      }`}
    >
      <div className="relative aspect-square rounded-2xl bg-main-text/5 mb-6 overflow-hidden flex items-center justify-center">
        {item.type === 'taunt' ? (
          <div className="text-center p-4">
            <div className="text-4xl mb-2">💬</div>
            <p className="text-xs font-mono text-gold italic">"{item.image_url}"</p>
          </div>
        ) : (
          <div className="text-7xl transition-transform group-hover:scale-110 select-none">
            {itemIcon}
          </div>
        )}
        {!meetsRequirement && !isOwned && (
          <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4 text-center">
            <div className="bg-black/60 px-3 py-1.5 rounded-full border border-white/10 flex items-center gap-2">
              <Lock size={14} className="text-white/60" />
              <span className="text-[10px] font-bold text-white uppercase tracking-wider">{requirementText}</span>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-bold text-main-text group-hover:text-gold transition-colors">
            {item.name}
          </h3>
          <p className="text-sm text-main-text/60 line-clamp-2 min-h-[40px]">
            {item.description}
          </p>
        </div>

        <div className="flex items-center justify-between pt-2">
          {isOwned ? (
            <button
              onClick={() => {
                if (item.type === 'avatar') onSetAvatar(item.image_url || '');
                if (item.type === 'taunt') onSetTaunt(item.image_url || '');
                if (item.type === 'title') onSetTitle(item.name);
                if (item.type === 'crew_banner') onSetCrewIdentity('banner', item.image_url || '');
                if (item.type === 'crew_badge') onSetCrewIdentity('badge', item.image_url || '');
                if (item.type === 'consumable' && item.name.includes('Streak')) onActivateStreakSaver();
              }}
              disabled={isEquipped}
              className={`flex-1 py-3 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 ${
                isEquipped
                  ? 'bg-gold/10 text-gold border border-gold/20 cursor-default'
                  : 'bg-main-text/5 text-main-text hover:bg-main-text/10 border border-main-text/10'
              }`}
            >
              {isEquipped ? (
                <>
                  <Check size={18} />
                  <span>Equipped</span>
                </>
              ) : (
                <span>Claimed</span>
              )}
            </button>
          ) : (
            <button
              onClick={() => onPurchase(item)}
              disabled={!meetsRequirement || isPurchasing || (userStats?.xp || 0) < item.price}
              className={clsx(
                "flex-1 py-3 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 border",
                meetsRequirement && (userStats?.xp || 0) >= item.price
                  ? "bg-gold text-black border-gold hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-gold/20"
                  : "bg-main-text/5 text-main-text/40 border-main-text/10 cursor-not-allowed"
              )}
            >
              {isPurchasing ? (
                <Loader2 className="animate-spin" size={18} />
              ) : (
                <>
                  <Coins size={18} />
                  <span>{item.price > 0 ? `${item.price} XP` : 'Claim'}</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
});

export default function XPShop({ userStats, onUpdateStats }: XPShopProps) {
  const [items, setItems] = useState<ShopItem[]>([]);
  const [inventory, setInventory] = useState<ShopItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState<string | number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'avatars' | 'powerups' | 'taunts' | 'titles' | 'crews'>('avatars');

  const getItemIcon = (item: ShopItem) => {
    if (item.type === 'taunt') return '💬';
    if (item.type === 'title') return item.image_url || '🏷️';
    if (item.type === 'crew_banner') return '🖼️';
    if (item.type === 'crew_badge') return item.image_url || '🛡️';
    if (item.image_url) return item.image_url;
    // Fallback icons based on name
    const name = item.name.toLowerCase();
    if (name.includes('lion')) return '🦁';
    if (name.includes('fox')) return '🦊';
    if (name.includes('owl')) return '🦉';
    if (name.includes('whale')) return '🐋';
    if (name.includes('eagle')) return '🦅';
    if (name.includes('unicorn')) return '🦄';
    if (name.includes('dragon')) return '🐲';
    if (name.includes('phoenix')) return '🐦‍🔥';
    if (name.includes('rocket')) return '🚀';
    if (name.includes('dog')) return '💎';
    if (name.includes('cat')) return '🐱‍💻';
    if (name.includes('monkey')) return '🐒';
    if (name.includes('squirrel')) return '🐿️';
    if (name.includes('bear')) return '🐻';
    if (name.includes('panda')) return '🐼';
    if (name.includes('koala')) return '🐨';
    if (name.includes('tiger')) return '🐯';
    if (name.includes('streak')) return '🛡️';
    if (name.includes('boost')) return '⚡';
    return '📦';
  };

  useEffect(() => {
    fetchShopData();
  }, []);

  const [showSqlHelp, setShowSqlHelp] = useState(false);

  const fetchShopData = async () => {
    try {
      setLoading(true);
      setError(null);
      setShowSqlHelp(false);
      let itemsData = await api.shop.listItems();
      
      if (!itemsData || itemsData.length === 0) {
        console.log('Shop is empty, seeding...');
        await api.shop.seedShop();
        itemsData = await api.shop.listItems();
      }

      const inventoryData = await api.shop.getInventory();
      
      // Deduplicate items by name to prevent UI duplicates
      const uniqueItems = Array.from(new Map(itemsData.map(item => [item.name, item])).values());
      
      setItems(uniqueItems);
      setInventory(inventoryData);
    } catch (err: any) {
      const msg = err.message || String(err);
      const isNetwork = msg.includes('Network') || msg.includes('fetch') || msg.includes('connection');
      
      if (err.message?.includes('Lock broken')) {
        console.warn('Supabase lock issue in fetchShopData. Ignoring...');
        return;
      }

      if (err.message?.includes('RLS policy prevents client-side seeding')) {
        console.warn('RLS policy prevents client-side seeding. User needs to run SQL.');
        setShowSqlHelp(true);
        return;
      }
      
      if (!isNetwork) {
        console.error('Error fetching shop data:', err);
      }
      
      setError(isNetwork ? 'Connection unstable. Some items may not load.' : (err.message || 'Failed to load shop items.'));
      
      if (err.message?.includes('not found') || err.message?.includes('PGRST204')) {
        setShowSqlHelp(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePurchase = async (item: ShopItem) => {
    if (purchasing) return;
    setPurchasing(item.id);
    try {
      await api.shop.purchase(item.id);
      await fetchShopData();
      onUpdateStats();
    } catch (err: any) {
      toast.error('Purchase failed', {
        description: err.message,
      });
    } finally {
      setPurchasing(null);
    }
  };

  const handleSetAvatar = async (avatarUrl: string) => {
    try {
      await api.shop.setAvatar(avatarUrl);
      onUpdateStats();
      toast.success('Avatar updated!');
    } catch (err: any) {
      toast.error('Failed to update avatar', {
        description: err.message,
      });
    }
  };

  const handleSetTaunt = async (taunt: string) => {
    try {
      await api.shop.setTaunt(taunt);
      onUpdateStats();
      toast.success('Duel taunt updated!');
    } catch (err: any) {
      toast.error('Failed to update taunt', {
        description: err.message,
      });
    }
  };

  const handleActivateStreakSaver = async () => {
    try {
      await api.userStats.activateStreakSaver();
      onUpdateStats();
      toast.success('Streak Saver activated!', {
        description: 'Your next missed day will be protected.',
      });
    } catch (err: any) {
      toast.error('Failed to activate Streak Saver', {
        description: err.message,
      });
    }
  };

  const handleSetTitle = async (title: string) => {
    try {
      await api.shop.setTitle(title);
      onUpdateStats();
      toast.success('Title updated!');
    } catch (err: any) {
      toast.error('Failed to update title', {
        description: err.message,
      });
    }
  };

  const handleSetCrewIdentity = async (type: 'banner' | 'badge', imageUrl: string) => {
    try {
      await api.shop.setCrewIdentity(type, imageUrl);
      toast.success(`Crew ${type} updated!`);
    } catch (err: any) {
      toast.error(`Failed to update crew ${type}`, {
        description: err.message,
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-gold" size={32} />
      </div>
    );
  }

  const avatarItems = items
    .filter(i => i.type === 'avatar' || !i.type)
    .sort((a, b) => {
      if (a.price !== b.price) return a.price - b.price;
      return (a.min_xp_required || 0) - (b.min_xp_required || 0);
    });
  const consumableItems = items
    .filter(i => i.type === 'consumable')
    .sort((a, b) => {
      if (a.price !== b.price) return a.price - b.price;
      return (a.min_xp_required || 0) - (b.min_xp_required || 0);
    });
  const tauntItems = items
    .filter(i => i.type === 'taunt')
    .sort((a, b) => {
      if (a.price !== b.price) return a.price - b.price;
      return (a.min_xp_required || 0) - (b.min_xp_required || 0);
    });
  const titleItems = items
    .filter(i => i.type === 'title')
    .sort((a, b) => {
      if (a.price !== b.price) return a.price - b.price;
      return (a.min_xp_required || 0) - (b.min_xp_required || 0);
    });
  const crewItems = items
    .filter(i => i.type === 'crew_banner' || i.type === 'crew_badge')
    .sort((a, b) => {
      if (a.price !== b.price) return a.price - b.price;
      return (a.min_xp_required || 0) - (b.min_xp_required || 0);
    });

  const filteredItems = 
    activeTab === 'avatars' ? avatarItems : 
    activeTab === 'powerups' ? consumableItems :
    activeTab === 'taunts' ? tauntItems :
    activeTab === 'titles' ? titleItems :
    crewItems;

  const renderItem = (item: ShopItem) => {
    const isOwned = inventory.some(i => i.id === item.id) || item.name === 'Lion';
    const isEquipped =
      (item.type === 'avatar' && userStats?.current_avatar === item.image_url) ||
      (item.type === 'taunt' && userStats?.current_taunt === item.image_url) ||
      (item.type === 'title' && userStats?.current_title === item.name) ||
      (item.type === 'consumable' && item.name.includes('Streak') && !!userStats?.streak_saver_active);

    return (
      <ShopItemComponent
        key={item.id}
        item={item}
        isOwned={isOwned}
        isEquipped={isEquipped}
        userStats={userStats}
        purchasing={purchasing}
        onPurchase={handlePurchase}
        onSetAvatar={handleSetAvatar}
        onSetTaunt={handleSetTaunt}
        onSetTitle={handleSetTitle}
        onSetCrewIdentity={handleSetCrewIdentity}
        onActivateStreakSaver={handleActivateStreakSaver}
        getItemIcon={getItemIcon}
      />
    );
  };

  return (
    <div className="space-y-8 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-main-text mb-2">XP Shop</h1>
          <p className="text-muted-text text-sm">Spend your hard-earned XP on epic avatars and power-ups.</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="bg-gold/10 px-6 py-3 rounded-2xl border border-gold/20 flex items-center gap-3">
            <Sparkles className="w-6 h-6 text-gold" />
            <div>
              <p className="text-xs text-muted-text uppercase font-bold tracking-wider">Your Balance</p>
              <p className="text-2xl font-display font-bold text-gold">{userStats?.xp?.toLocaleString() || 0} XP</p>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="glass rounded-2xl p-6 border border-red-500/20 bg-red-500/5 flex items-start gap-4">
          <AlertCircle className="w-6 h-6 text-red-400 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-bold text-red-400">Shop Error</h3>
            <p className="text-red-400/80 text-sm mt-1">{error}</p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2 p-1 bg-main-text/5 rounded-xl w-fit">
          <button
            onClick={() => setActiveTab('avatars')}
            className={`px-6 py-2 rounded-lg font-bold text-sm transition-all ${
              activeTab === 'avatars' ? 'bg-gold text-navy-900 shadow-sm' : 'text-muted-text hover:text-main-text'
            }`}
          >
            Avatars
          </button>
          <button
            onClick={() => setActiveTab('powerups')}
            className={`px-6 py-2 rounded-lg font-bold text-sm transition-all ${
              activeTab === 'powerups' ? 'bg-gold text-navy-900 shadow-sm' : 'text-muted-text hover:text-main-text'
            }`}
          >
            Power-ups
          </button>
          <button
            onClick={() => setActiveTab('taunts')}
            className={`px-6 py-2 rounded-lg font-bold text-sm transition-all ${
              activeTab === 'taunts' ? 'bg-gold text-navy-900 shadow-sm' : 'text-muted-text hover:text-main-text'
            }`}
          >
            Taunts
          </button>
          <button
            onClick={() => setActiveTab('titles')}
            className={`px-6 py-2 rounded-lg font-bold text-sm transition-all ${
              activeTab === 'titles' ? 'bg-gold text-navy-900 shadow-sm' : 'text-muted-text hover:text-main-text'
            }`}
          >
            Titles
          </button>
          <button
            onClick={() => setActiveTab('crews')}
            className={`px-6 py-2 rounded-lg font-bold text-sm transition-all ${
              activeTab === 'crews' ? 'bg-gold text-navy-900 shadow-sm' : 'text-muted-text hover:text-main-text'
            }`}
          >
            Crew Items
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        <AnimatePresence mode="popLayout">
          {filteredItems.map((item) => renderItem(item))}
        </AnimatePresence>
      </div>

      {showSqlHelp && (
        <div className="glass rounded-3xl p-8 border border-gold/20 bg-gold/5 space-y-6">
          <div className="flex items-center gap-3 text-gold">
            <AlertCircle size={24} />
            <h3 className="text-xl font-bold">Database Tables Missing</h3>
          </div>
          <p className="text-muted-text text-sm leading-relaxed">
            The shop requires two tables in your Supabase project: <code className="bg-main-text/10 px-2 py-1 rounded">shop_items</code> and <code className="bg-main-text/10 px-2 py-1 rounded">user_inventory</code>. 
            Please run the following SQL in your Supabase SQL Editor to create them:
          </p>
          <div className="bg-navy-900 rounded-2xl p-6 overflow-x-auto">
            <pre className="text-xs text-emerald-400 font-mono leading-relaxed">
{`-- 1. IF YOU HAVE ERRORS (like "invalid input syntax" or "column not found"), 
-- RUN THIS FIRST TO RESET THE TABLES:
DROP TABLE IF EXISTS user_inventory;
DROP TABLE IF EXISTS shop_items;

-- 2. CREATE THE TABLES WITH THE CORRECT SCHEMA:
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  username TEXT UNIQUE NOT NULL,
  display_name TEXT,
  user_type TEXT DEFAULT 'regular', -- 'regular', 'crew_user'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE TABLE IF NOT EXISTS crews (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL,
  tag TEXT NOT NULL,
  motto TEXT,
  banner_url TEXT,
  badge_url TEXT,
  founder_id UUID REFERENCES users(id) ON DELETE CASCADE,
  rank TEXT DEFAULT 'Bronze',
  xp INTEGER DEFAULT 0,
  streak INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE TABLE IF NOT EXISTS crew_members (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  crew_id BIGINT REFERENCES crews(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'member', -- 'founder', 'officer', 'member'
  status TEXT DEFAULT 'accepted', -- 'pending', 'accepted'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()),
  UNIQUE(user_id) -- 1 user can only be in 1 crew
);

CREATE TABLE IF NOT EXISTS crew_chat (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  crew_id BIGINT REFERENCES crews(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE TABLE IF NOT EXISTS crew_feed (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  crew_id BIGINT REFERENCES crews(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE TABLE IF NOT EXISTS crew_rivalries (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  crew_id_1 BIGINT REFERENCES crews(id) ON DELETE CASCADE,
  crew_id_2 BIGINT REFERENCES crews(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE TABLE IF NOT EXISTS friend_requests (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  sender_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  receiver_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending', -- 'pending', 'accepted', 'rejected'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()),
  UNIQUE(sender_id, receiver_id)
);

CREATE TABLE IF NOT EXISTS challenges (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  sender_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  receiver_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL, -- 'quiz', 'budget', 'survivor'
  status TEXT DEFAULT 'pending', -- 'pending', 'accepted', 'completed', 'rejected'
  sender_score INTEGER DEFAULT 0,
  receiver_score INTEGER DEFAULT 0,
  data JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE TABLE IF NOT EXISTS savings_vaults (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL,
  target_amount FLOAT NOT NULL,
  current_amount FLOAT DEFAULT 0,
  creator_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT DEFAULT 'Trip',
  deadline TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE TABLE IF NOT EXISTS savings_vault_contributions (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  vault_id BIGINT REFERENCES savings_vaults(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  amount FLOAT DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE TABLE shop_items (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  price INTEGER NOT NULL,
  image_url TEXT,
  type TEXT NOT NULL, -- 'avatar', 'consumable', 'taunt', 'title', 'crew_banner', 'crew_badge'
  min_xp_required INTEGER DEFAULT 0,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE TABLE user_inventory (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  item_id BIGINT REFERENCES shop_items(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()),
  UNIQUE(user_id, item_id)
);

-- 3. UPDATE USER_STATS TABLE:
ALTER TABLE user_stats ADD COLUMN IF NOT EXISTS current_title TEXT;
ALTER TABLE user_stats ADD COLUMN IF NOT EXISTS current_taunt TEXT;
ALTER TABLE user_stats ADD COLUMN IF NOT EXISTS duel_wins INTEGER DEFAULT 0;
ALTER TABLE user_stats ADD COLUMN IF NOT EXISTS spending_freeze_completed INTEGER DEFAULT 0;
ALTER TABLE user_stats ADD COLUMN IF NOT EXISTS transactions_logged INTEGER DEFAULT 0;
ALTER TABLE user_stats ADD COLUMN IF NOT EXISTS fastest_duel_response FLOAT DEFAULT 999;
ALTER TABLE user_stats ADD COLUMN IF NOT EXISTS biggest_savings_jump FLOAT DEFAULT 0;

-- 4. ENABLE SECURITY:
ALTER TABLE crews ENABLE ROW LEVEL SECURITY;
ALTER TABLE crew_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE crew_chat ENABLE ROW LEVEL SECURITY;
ALTER TABLE crew_feed ENABLE ROW LEVEL SECURITY;
ALTER TABLE crew_rivalries ENABLE ROW LEVEL SECURITY;
ALTER TABLE savings_vaults ENABLE ROW LEVEL SECURITY;
ALTER TABLE savings_vault_contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE shop_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_inventory ENABLE ROW LEVEL SECURITY;

-- 5. ADD PERMISSIONS:
CREATE POLICY "Public read access for shop_items" ON shop_items FOR SELECT USING (true);
CREATE POLICY "Admin/Auth can seed shop_items" ON shop_items FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Users can view their own inventory" ON user_inventory FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can purchase items" ON user_inventory FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Crews are public" ON crews FOR SELECT USING (true);
CREATE POLICY "Auth can create crews" ON crews FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Founder can update crew" ON crews FOR UPDATE USING (auth.uid() = founder_id);

CREATE POLICY "Crew members are public" ON crew_members FOR SELECT USING (true);
CREATE POLICY "Users can join crews" ON crew_members FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Members can leave or be kicked" ON crew_members FOR DELETE USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM crew_members WHERE crew_id = crew_members.crew_id AND user_id = auth.uid() AND role IN ('founder', 'officer')));

CREATE POLICY "Crew chat is for members" ON crew_chat FOR SELECT USING (EXISTS (SELECT 1 FROM crew_members WHERE crew_id = crew_chat.crew_id AND user_id = auth.uid()));
CREATE POLICY "Members can chat" ON crew_chat FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM crew_members WHERE crew_id = crew_id AND user_id = auth.uid()));

CREATE POLICY "Crew feed is public" ON crew_feed FOR SELECT USING (true);
CREATE POLICY "System can add to feed" ON crew_feed FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Savings vaults are public" ON savings_vaults FOR SELECT USING (true);
CREATE POLICY "Auth can create vaults" ON savings_vaults FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Vault contributions are public" ON savings_vault_contributions FOR SELECT USING (true);
CREATE POLICY "Users can contribute to vaults" ON savings_vault_contributions FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 6. SEED TITLES & ITEMS:
INSERT INTO shop_items (name, price, image_url, type, min_xp_required, description)
VALUES 
  ('Savings Machine', 500, '💰', 'title', 500, 'For those who never stop saving.'),
  ('Duel King', 1000, '👑', 'title', 1000, 'The undisputed champion of duels.'),
  ('Budget Beast', 750, '👹', 'title', 750, 'Crushing budgets daily.'),
  ('Untouchable', 2000, '👻', 'title', 2000, 'A streak that never dies.'),
  ('Elite Banner', 300, 'https://picsum.photos/seed/crew1/800/200', 'crew_banner', 0, 'A premium banner for your crew.'),
  ('Gold Badge', 500, '🏆', 'crew_badge', 500, 'A prestigious badge for your crew.');

-- 7. SEED TAUNTS (If seeding via app fails):
INSERT INTO shop_items (name, price, image_url, type, min_xp_required, description)
VALUES 
  ('Better Luck', 50, 'Better luck next time! 💸', 'taunt', 0, 'A polite way to rub it in.'),
  ('Is That All', 100, 'Is that all you''ve got? 📉', 'taunt', 50, 'Question their financial prowess.'),
  ('Dominance', 200, 'Financial dominance! 🦁', 'taunt', 150, 'Let them know who the king is.'),
  ('Checkmate', 350, 'Checkmate, saver! ♟️', 'taunt', 300, 'For the strategic winners.'),
  ('Moonbound', 500, 'To the moon! 🚀', 'taunt', 500, 'Celebrate your astronomical gains.'),
  ('In The Red', 750, 'You\'re in the red! 🔴', 'taunt', 750, 'Point out their losses.'),
  ('Green Candles', 1000, 'Green candles only! 🕯️', 'taunt', 1000, 'The ultimate bullish taunt.');

-- 6. IMPORTANT: After running this, click "I've run the SQL" below.
-- If you still see errors, try refreshing the Supabase dashboard page 
-- to clear their schema cache.`}
            </pre>
          </div>
          <button 
            onClick={fetchShopData}
            className="w-full bg-gold text-navy-900 font-bold py-4 rounded-2xl hover:opacity-90 transition-all"
          >
            I've run the SQL, try again
          </button>
        </div>
      )}

      {filteredItems.length === 0 && !showSqlHelp && (
        <div className="text-center py-20 glass rounded-3xl border border-dashed border-main-text/10">
          <ShoppingBag className="w-12 h-12 text-muted-text/20 mx-auto mb-4" />
          <p className="text-muted-text font-medium mb-4">No items in this category yet.</p>
          <button 
            onClick={async () => {
              setLoading(true);
              try {
                await api.shop.seedShop();
                await fetchShopData();
                toast.success('Shop initialized successfully!', {
                  description: 'All items have been restored to the shop.',
                });
              } catch (err: any) {
                setError(err.message);
                toast.error('Failed to initialize shop', {
                  description: err.message,
                });
              } finally {
                setLoading(false);
              }
            }}
            className="bg-gold text-navy-900 px-6 py-2 rounded-xl font-bold text-sm hover:opacity-90 transition-all flex items-center gap-2 mx-auto"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            Initialize Shop
          </button>
        </div>
      )}

      <div className="glass rounded-3xl p-8 border border-main-text/5">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-gold/10 rounded-2xl flex items-center justify-center text-gold shrink-0">
            <Sparkles size={24} />
          </div>
          <div>
            <h3 className="text-xl font-bold text-main-text mb-2">How to earn XP?</h3>
            <p className="text-muted-text text-sm leading-relaxed">
              Earn XP by staying consistent! Get <span className="text-gold font-bold">50 XP</span> for daily logins, 
              and win up to <span className="text-gold font-bold">100 XP</span> in financial duels. 
              Unlocking badges also grants you <span className="text-gold font-bold">100 XP</span>!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

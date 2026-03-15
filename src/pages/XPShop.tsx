import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShoppingBag, Sparkles, Check, Lock, Coins, Loader2, User, Zap, AlertCircle, Plus, Trash2, Edit2, X, Save, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../services/api';
import { ShopItem, UserStats } from '../types';

interface XPShopProps {
  userStats: UserStats | null;
  onUpdateStats: () => void;
}

export default function XPShop({ userStats, onUpdateStats }: XPShopProps) {
  const [items, setItems] = useState<ShopItem[]>([]);
  const [inventory, setInventory] = useState<ShopItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState<string | number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'avatars' | 'powerups'>('avatars');

  const getItemIcon = (item: ShopItem) => {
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
    if (name.includes('phoenix')) return '🔥';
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
      setItems(itemsData);
      setInventory(inventoryData);
    } catch (err: any) {
      const msg = err.message || String(err);
      const isNetwork = msg.includes('Network') || msg.includes('fetch') || msg.includes('connection');
      
      if (err.message?.includes('Lock broken')) {
        console.warn('Supabase lock issue in fetchShopData. Ignoring...');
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
    } catch (err: any) {
      toast.error('Failed to update avatar', {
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-gold" size={32} />
      </div>
    );
  }

  const avatarItems = items
    .filter(i => i.type === 'avatar' || !i.type)
    .sort((a, b) => a.price - b.price);
  const consumableItems = items
    .filter(i => i.type === 'consumable')
    .sort((a, b) => a.price - b.price);
  const filteredItems = activeTab === 'avatars' ? avatarItems : consumableItems;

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
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        <AnimatePresence mode="popLayout">
          {filteredItems.map((item) => {
            const isOwned = inventory.some(i => i.id === item.id);
            const itemIcon = getItemIcon(item);
            const isEquipped = userStats?.current_avatar === itemIcon;
            const canAfford = (userStats?.xp || 0) >= item.price;
            const meetsXpRequirement = (userStats?.xp || 0) >= (item.min_xp_required || 0);

            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className={`glass rounded-3xl p-6 border transition-all group relative ${
                  isEquipped ? 'border-gold bg-gold/5' : 'border-main-text/5'
                }`}
              >
                <div className="relative aspect-square rounded-2xl bg-main-text/5 mb-6 overflow-hidden flex items-center justify-center">
                  <div className="text-7xl transition-transform group-hover:scale-110 select-none">
                    {itemIcon}
                  </div>
                  {!meetsXpRequirement && (
                    <div className="absolute inset-0 bg-main-bg/80 backdrop-blur-sm flex flex-col items-center justify-center text-center p-4">
                      <Lock className="text-muted-text/20 mb-2" size={32} />
                      <p className="text-xs font-bold text-muted-text/40 uppercase tracking-widest">
                        Requires {item.min_xp_required} XP
                      </p>
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-main-text">{item.name}</h3>
                    <div className="flex items-center gap-1 text-gold font-bold">
                      <Coins size={16} />
                      <span>{item.price}</span>
                    </div>
                  </div>

                  <p className="text-xs text-muted-text line-clamp-2 min-h-[2rem]">
                    {item.description || 'No description available.'}
                  </p>

                  {isOwned ? (
                    item.type === 'avatar' || !item.type ? (
                      <button
                        disabled
                        className="w-full py-3 rounded-xl font-bold text-sm transition-all bg-main-text/5 text-muted-text/40 cursor-default flex items-center justify-center gap-2"
                      >
                        <Check size={16} />
                        Purchased
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          if (item.name.includes('Streak Saver')) {
                            handleActivateStreakSaver();
                          } else if (item.name.includes('XP Doubler') || item.name.includes('Boost')) {
                            alert('XP Boost is active! You will earn double XP for the next 24 hours.');
                          }
                        }}
                        disabled={item.name.includes('Streak Saver') && userStats?.streak_saver_active === 1}
                        className={`w-full py-3 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
                          item.name.includes('Streak Saver') && userStats?.streak_saver_active === 1
                            ? 'bg-emerald-500/10 text-emerald-400 cursor-default'
                            : 'bg-gold text-navy-900 hover:opacity-90'
                        }`}
                      >
                        {item.name.includes('Streak Saver') && userStats?.streak_saver_active === 1 ? (
                          <>
                            <Check size={18} />
                            Active
                          </>
                        ) : (
                          <>
                            <Zap size={18} />
                            Use Power-up
                          </>
                        )}
                      </button>
                    )
                  ) : (
                    <button
                      onClick={() => handlePurchase(item)}
                      disabled={!canAfford || !meetsXpRequirement || purchasing === item.id}
                      className={`w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all ${
                        canAfford && meetsXpRequirement
                          ? 'bg-gold text-navy-900 hover:opacity-90 shadow-lg shadow-gold/20'
                          : 'bg-main-text/5 text-muted-text/20 cursor-not-allowed'
                      }`}
                    >
                      {purchasing === item.id ? (
                        <Loader2 className="animate-spin" size={18} />
                      ) : (
                        <>
                          <ShoppingBag size={18} />
                          <span>Purchase</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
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
CREATE TABLE shop_items (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL,
  price INTEGER NOT NULL,
  image_url TEXT,
  type TEXT NOT NULL,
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

-- 3. ENABLE SECURITY:
ALTER TABLE shop_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_inventory ENABLE ROW LEVEL SECURITY;

-- 4. ADD PERMISSIONS:
CREATE POLICY "Public read access for shop_items" ON shop_items FOR SELECT USING (true);
CREATE POLICY "Users can view their own inventory" ON user_inventory FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can purchase items" ON user_inventory FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 5. IMPORTANT: After running this, click "I've run the SQL" below.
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
              Earn XP by staying consistent! Get <span className="text-gold font-bold">10 XP</span> for daily logins, 
              and win up to <span className="text-gold font-bold">100 XP</span> in financial duels. 
              Unlocking badges also grants you <span className="text-gold font-bold">100 XP</span>!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShoppingBag, Sparkles, Check, Lock, Coins, Loader2, User, Zap, AlertCircle, Plus, Trash2, Edit2, X, Save, RefreshCw, Trophy, MessageSquare } from 'lucide-react';
import { clsx } from 'clsx';
import { toast } from 'sonner';
import { api } from '../services/api';
import { ShopItem, UserStats } from '../types';
import UserAvatar from '../components/Social/UserAvatar';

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
  onSetFrame: (frame: string) => void;
  onSetTaunt: (taunt: string) => void;
  onSetTitle: (title: string) => void;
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
  onSetFrame,
  onSetTaunt,
  onSetTitle,
  onActivateStreakSaver,
  getItemIcon
}: ShopItemProps) => {
  const itemIcon = getItemIcon(item);
  const isPurchasing = purchasing === item.id;

  // Achievement requirements logic
  let meetsRequirement = true;
  let requirementText = '';

  const description = (item.description || '').toLowerCase();
  const isEarnable = description.includes('earned for') || description.includes('achievement');

  if (isEarnable) {
    if (item.name === 'Flame Ring' || description.includes('30 day streak')) {
      meetsRequirement = (userStats?.streak_days || 0) >= 30;
      requirementText = '30 Day Streak';
    } else if (item.name === 'Bag Ring' || description.includes('100 transactions')) {
      meetsRequirement = (userStats?.transactions_logged || 0) >= 100;
      requirementText = '100 Transactions';
    } else if (item.name === 'Duelist Ring' || description.includes('10 duel wins')) {
      meetsRequirement = (userStats?.duel_wins || 0) >= 10;
      requirementText = '10 Duel Wins';
    } else if (item.name === 'Champion Ring' || description.includes('50 duel wins')) {
      meetsRequirement = (userStats?.duel_wins || 0) >= 50;
      requirementText = '50 Duel Wins';
    } else if (item.name === 'Master Ring' || description.includes('100 duel wins')) {
      meetsRequirement = (userStats?.duel_wins || 0) >= 100;
      requirementText = '100 Duel Wins';
    } else if (item.name === 'Lightning Ring' || description.includes('less than 1 second')) {
      meetsRequirement = (userStats?.fastest_duel_response || 999) < 1;
      requirementText = 'Response < 1s';
    }
  } else {
    meetsRequirement = (userStats?.xp || 0) >= (item.min_xp_required || 0);
    requirementText = item.min_xp_required && item.min_xp_required > 0 
      ? `Requires ${item.min_xp_required} XP`
      : '';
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
        ) : item.type === 'frame' ? (
          <div className="relative scale-150">
            <UserAvatar 
              user={{ 
                current_avatar: userStats?.current_avatar || '🦁',
                current_frame: item.name 
              }} 
              size="lg" 
            />
          </div>
        ) : item.type === 'title' ? (
          <div className="relative inline-flex items-center scale-75">
            <div className="relative z-10 bg-gradient-to-br from-[#D4AF37] via-[#F9E27E] to-[#B8860B] backdrop-blur-md border border-gold/50 px-8 py-2 rounded-sm shadow-[0_8px_25px_rgba(0,0,0,0.4),0_0_15px_rgba(212,175,55,0.3)] flex items-center gap-3 overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out" />
              <div className="w-1.5 h-1.5 rounded-full bg-black/20 shadow-inner" />
              <span className="text-[11px] font-black tracking-[0.3em] uppercase text-black/80 drop-shadow-[0_1px_0_rgba(255,255,255,0.3)] whitespace-nowrap">
                {item.name}
              </span>
              <div className="w-1.5 h-1.5 rounded-full bg-black/20 shadow-inner" />
              <div className="absolute left-1.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-black/10 border border-black/5" />
              <div className="absolute right-1.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-black/10 border border-black/5" />
            </div>
            <div className="absolute -left-3 top-1/2 -translate-y-1/2 w-8 h-6 bg-gold/10 -z-10" style={{ clipPath: 'polygon(100% 0, 0 50%, 100% 100%)' }} />
            <div className="absolute -right-3 top-1/2 -translate-y-1/2 w-8 h-6 bg-gold/10 -z-10" style={{ clipPath: 'polygon(0 0, 100% 50%, 0 100%)' }} />
          </div>
        ) : (
          <div className="text-7xl transition-transform group-hover:scale-110 select-none">
            {itemIcon}
          </div>
        )}
        {!meetsRequirement && !isOwned && item.type !== 'frame' && (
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
                if (item.type === 'frame') onSetFrame(item.name);
                if (item.type === 'taunt') onSetTaunt(item.image_url || '');
                if (item.type === 'title') onSetTitle(item.name);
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
  const [activeTab, setActiveTab] = useState<'avatars' | 'frames' | 'powerups' | 'taunts' | 'titles'>('avatars');

  const getItemIcon = (item: ShopItem) => {
    if (item.type === 'taunt') return '💬';
    if (item.type === 'title') return '🏷️';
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
    if (name.includes('lightning')) return '⚡';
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
      let itemsData: ShopItem[] = await api.shop.listItems();
      
      const hasFrames = itemsData.some(item => item.type === 'frame');
      
      if (!itemsData || itemsData.length === 0 || !hasFrames) {
        console.log('Shop is empty or missing frames, seeding...');
        await api.shop.seedShop();
        itemsData = await api.shop.listItems();
      }

      const inventoryData: ShopItem[] = await api.shop.getInventory();
      
      // Deduplicate items by name to prevent UI duplicates, preferring items with prices
      const uniqueItems = Array.from(
        (itemsData as ShopItem[]).reduce((acc, item) => {
          const name = item.name.trim();
          const existing = acc.get(name);
          // If duplicate, prefer the one with a price > 0
          if (!existing || (item.price > 0 && existing.price === 0)) {
            acc.set(name, item);
          }
          return acc;
        }, new Map<string, ShopItem>()).values()
      );
      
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

  const handleSetFrame = async (frame: string) => {
    try {
      await api.shop.setFrame(frame);
      onUpdateStats();
      toast.success('Frame updated!');
    } catch (err: any) {
      toast.error('Failed to update frame', {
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
  const frameItems = items
    .filter(i => i.type === 'frame')
    .sort((a, b) => {
      if (a.price !== b.price) return a.price - b.price;
      return (a.min_xp_required || 0) - (b.min_xp_required || 0);
    });

  const claimableFrames = frameItems.filter(i => {
    const desc = (i.description || '').toLowerCase();
    return desc.includes('earned for') || desc.includes('achievement');
  }).sort((a, b) => {
    const order = [
      'Duelist Ring',
      'Champion Ring',
      'Master Ring',
      'Bag Ring',
      'Flame Ring',
      'Lightning Ring'
    ];
    const indexA = order.indexOf(a.name);
    const indexB = order.indexOf(b.name);
    
    if (indexA !== -1 && indexB !== -1) return indexA - indexB;
    if (indexA !== -1) return -1;
    if (indexB !== -1) return 1;
    return 0;
  });
  
  const purchasableFramesFiltered = frameItems.filter(i => {
    const desc = (i.description || '').toLowerCase();
    const isEarnable = desc.includes('earned for') || desc.includes('achievement');
    // Show frames that are not earnable, including the free Bronze Ring
    return !isEarnable;
  });

  const purchasableFrames = purchasableFramesFiltered.length > 0 
    ? purchasableFramesFiltered
    : [{ id: -1, name: 'Bronze Ring', price: 0, type: 'frame', description: 'The standard bronze ring for the aspiring saver.', image_url: 'Bronze Ring' } as any];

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

  const filteredItems = 
    activeTab === 'avatars' ? avatarItems : 
    activeTab === 'frames' ? frameItems :
    activeTab === 'powerups' ? consumableItems :
    activeTab === 'taunts' ? tauntItems :
    titleItems;

  const renderItem = (item: ShopItem) => {
    const isOwned = inventory.some(i => i.id === item.id) || 
                   (item.type === 'avatar' && item.name === 'Lion') || 
                   (item.type === 'frame' && item.name === 'Bronze Ring');
    
    const isEquipped =
      (item.type === 'avatar' && (userStats?.current_avatar === item.image_url || (!userStats?.current_avatar && item.name === 'Lion'))) ||
      (item.type === 'frame' && (userStats?.current_frame === item.name || (!userStats?.current_frame && item.name === 'Bronze Ring'))) ||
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
        onSetFrame={handleSetFrame}
        onSetTaunt={handleSetTaunt}
        onSetTitle={handleSetTitle}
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
            <Coins className="w-6 h-6 text-gold" />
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
            onClick={() => setActiveTab('frames')}
            className={`px-6 py-2 rounded-lg font-bold text-sm transition-all ${
              activeTab === 'frames' ? 'bg-gold text-navy-900 shadow-sm' : 'text-muted-text hover:text-main-text'
            }`}
          >
            Frames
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
        </div>
      </div>

      <div className="space-y-12">
        {activeTab === 'frames' ? (
          <>
            <section className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gold/20 flex items-center justify-center text-gold border border-gold/30">
                  <Trophy size={20} />
                </div>
                <div>
                  <h3 className="text-xl font-display font-bold text-main-text">Claimable Frames</h3>
                  <p className="text-xs text-muted-text">Unlock these by reaching financial milestones.</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {claimableFrames.map(item => renderItem(item))}
              </div>
            </section>

            <section className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-400/20 flex items-center justify-center text-blue-400 border border-blue-400/30">
                  <ShoppingBag size={20} />
                </div>
                <div>
                  <h3 className="text-xl font-display font-bold text-main-text">Purchasable Frames</h3>
                  <p className="text-xs text-muted-text">Frames unlocked with XP or purchased.</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {purchasableFrames.map(item => renderItem(item))}
              </div>
            </section>
          </>
        ) : activeTab === 'taunts' ? (
          <>
            {['Post Win Taunt', 'Pre Duel Trash Talk', 'Streak Flex Taunt', 'Funny / Ironic Taunt'].map(category => (
              <section key={category} className="space-y-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-main-text/10 flex items-center justify-center text-main-text border border-white/10">
                    <MessageSquare size={20} />
                  </div>
                  <div>
                    <h3 className="text-xl font-display font-bold text-main-text">{category}s</h3>
                    <p className="text-xs text-muted-text">Express yourself during duels.</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {tauntItems.filter(i => i.description === category).map(item => renderItem(item))}
                </div>
              </section>
            ))}
          </>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            <AnimatePresence mode="popLayout">
              {filteredItems.map((item) => renderItem(item))}
            </AnimatePresence>
          </div>
        )}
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
{`-- 1. FIX PERMISSIONS (Run this if you see "RLS policy prevents updating"):
ALTER TABLE shop_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read access for shop_items" ON shop_items;
DROP POLICY IF EXISTS "Admin/Auth can insert shop_items" ON shop_items;
DROP POLICY IF EXISTS "Admin/Auth can update shop_items" ON shop_items;
DROP POLICY IF EXISTS "Admin/Auth can delete shop_items" ON shop_items;

CREATE POLICY "Public read access for shop_items" ON shop_items FOR SELECT USING (true);
CREATE POLICY "Admin/Auth can insert shop_items" ON shop_items FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Admin/Auth can update shop_items" ON shop_items FOR UPDATE USING (auth.uid() IS NOT NULL);
CREATE POLICY "Admin/Auth can delete shop_items" ON shop_items FOR DELETE USING (auth.uid() IS NOT NULL);

-- 2. FIX UNIQUE CONSTRAINT (Run this if you see "no unique constraint matching ON CONFLICT"):
-- Note: This is now handled automatically by the app, but good to have.
-- ALTER TABLE shop_items ADD CONSTRAINT shop_items_name_key UNIQUE (name);

-- 3. RESET TABLES (Only if you have major errors like "column not found"):
-- DROP TABLE IF EXISTS user_inventory;
-- DROP TABLE IF EXISTS shop_items;

-- 4. CREATE TABLES:
CREATE TABLE IF NOT EXISTS shop_items (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  price INTEGER NOT NULL DEFAULT 0,
  image_url TEXT NOT NULL,
  type TEXT NOT NULL,
  min_xp_required INTEGER DEFAULT 0,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 3. CREATE USERS & STATS TABLES (If missing or causing 400 errors):
CREATE TABLE IF NOT EXISTS users (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  username TEXT UNIQUE,
  display_name TEXT,
  email TEXT,
  user_type TEXT DEFAULT 'regular',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE TABLE IF NOT EXISTS user_stats (
  user_id UUID REFERENCES users(id) ON DELETE CASCADE PRIMARY KEY,
  xp INTEGER DEFAULT 0,
  streak_days INTEGER DEFAULT 0,
  current_avatar TEXT DEFAULT '🦁',
  current_frame TEXT,
  current_title TEXT,
  current_taunt TEXT,
  last_login_date TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()),
  is_premium INTEGER DEFAULT 0,
  streak_saver_active INTEGER DEFAULT 0,
  streak_saver_count INTEGER DEFAULT 0,
  duel_wins INTEGER DEFAULT 0,
  spending_freeze_completed INTEGER DEFAULT 0,
  transactions_logged INTEGER DEFAULT 0,
  fastest_duel_response FLOAT DEFAULT 999,
  biggest_savings_jump FLOAT DEFAULT 0,
  xp_boost_expires_at TIMESTAMP WITH TIME ZONE,
  daily_duels_count INTEGER DEFAULT 0,
  last_duel_date TIMESTAMP WITH TIME ZONE,
  duel_streak INTEGER DEFAULT 0,
  duel_initiations INTEGER DEFAULT 0,
  tools_used_count INTEGER DEFAULT 0,
  calculators_used_count INTEGER DEFAULT 0,
  insights_viewed_count INTEGER DEFAULT 0,
  friends_count INTEGER DEFAULT 0,
  current_theme TEXT,
  currency TEXT DEFAULT '$',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- Enable RLS for users and user_stats
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_stats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users are public" ON users FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON users FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Stats are public" ON user_stats FOR SELECT USING (true);
CREATE POLICY "Users can update own stats" ON user_stats FOR UPDATE USING (auth.uid() = user_id);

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

CREATE TABLE IF NOT EXISTS user_budgets (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  amount FLOAT NOT NULL,
  period TEXT DEFAULT 'monthly',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE TABLE IF NOT EXISTS friend_requests (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  sender_id UUID REFERENCES users(id) ON DELETE CASCADE,
  receiver_id UUID REFERENCES users(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending', -- 'pending', 'accepted', 'rejected'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()),
  UNIQUE(sender_id, receiver_id)
);

CREATE TABLE IF NOT EXISTS challenges (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  sender_id UUID REFERENCES users(id) ON DELETE CASCADE,
  receiver_id UUID REFERENCES users(id) ON DELETE CASCADE,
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
  creator_id UUID REFERENCES users(id) ON DELETE CASCADE,
  type TEXT DEFAULT 'Trip',
  deadline TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE TABLE IF NOT EXISTS savings_vault_contributions (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  vault_id BIGINT REFERENCES savings_vaults(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  amount FLOAT DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- If you get "no unique constraint matching the ON CONFLICT specification", run this:
-- ALTER TABLE shop_items ADD CONSTRAINT shop_items_name_key UNIQUE (name);

CREATE TABLE IF NOT EXISTS user_inventory (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  item_id BIGINT REFERENCES shop_items(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()),
  UNIQUE(user_id, item_id)
);

-- 3. UPDATE USER_STATS TABLE:
ALTER TABLE user_stats ADD COLUMN IF NOT EXISTS current_frame TEXT;
ALTER TABLE user_stats ADD COLUMN IF NOT EXISTS current_title TEXT;
ALTER TABLE user_stats ADD COLUMN IF NOT EXISTS current_taunt TEXT;
ALTER TABLE user_stats ADD COLUMN IF NOT EXISTS streak_saver_active INTEGER DEFAULT 0;
ALTER TABLE user_stats ADD COLUMN IF NOT EXISTS streak_saver_count INTEGER DEFAULT 0;
ALTER TABLE user_stats ADD COLUMN IF NOT EXISTS duel_wins INTEGER DEFAULT 0;
ALTER TABLE user_stats ADD COLUMN IF NOT EXISTS spending_freeze_completed INTEGER DEFAULT 0;
ALTER TABLE user_stats ADD COLUMN IF NOT EXISTS transactions_logged INTEGER DEFAULT 0;
ALTER TABLE user_stats ADD COLUMN IF NOT EXISTS fastest_duel_response FLOAT DEFAULT 999;
ALTER TABLE user_stats ADD COLUMN IF NOT EXISTS biggest_savings_jump FLOAT DEFAULT 0;
ALTER TABLE user_stats ADD COLUMN IF NOT EXISTS xp_boost_expires_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE user_stats ADD COLUMN IF NOT EXISTS daily_duels_count INTEGER DEFAULT 0;
ALTER TABLE user_stats ADD COLUMN IF NOT EXISTS last_duel_date TIMESTAMP WITH TIME ZONE;
ALTER TABLE user_stats ADD COLUMN IF NOT EXISTS duel_streak INTEGER DEFAULT 0;
ALTER TABLE user_stats ADD COLUMN IF NOT EXISTS duel_initiations INTEGER DEFAULT 0;
ALTER TABLE user_stats ADD COLUMN IF NOT EXISTS tools_used_count INTEGER DEFAULT 0;
ALTER TABLE user_stats ADD COLUMN IF NOT EXISTS calculators_used_count INTEGER DEFAULT 0;
ALTER TABLE user_stats ADD COLUMN IF NOT EXISTS insights_viewed_count INTEGER DEFAULT 0;
ALTER TABLE user_stats ADD COLUMN IF NOT EXISTS friends_count INTEGER DEFAULT 0;
ALTER TABLE user_stats ADD COLUMN IF NOT EXISTS current_theme TEXT;
ALTER TABLE user_stats ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT '$';

-- 4. ENABLE SECURITY:
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE crews ENABLE ROW LEVEL SECURITY;
ALTER TABLE crew_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE crew_chat ENABLE ROW LEVEL SECURITY;
ALTER TABLE crew_feed ENABLE ROW LEVEL SECURITY;
ALTER TABLE crew_rivalries ENABLE ROW LEVEL SECURITY;
ALTER TABLE savings_vaults ENABLE ROW LEVEL SECURITY;
ALTER TABLE savings_vault_contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE shop_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE friend_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_budgets ENABLE ROW LEVEL SECURITY;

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

-- Social & Transaction Policies
CREATE POLICY "Friend requests are private" ON friend_requests FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = receiver_id);
CREATE POLICY "Users can send requests" ON friend_requests FOR INSERT WITH CHECK (auth.uid() = sender_id);
CREATE POLICY "Users can respond to requests" ON friend_requests FOR UPDATE USING (auth.uid() = receiver_id);
CREATE POLICY "Users can delete requests" ON friend_requests FOR DELETE USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

CREATE POLICY "Challenges are private" ON challenges FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = receiver_id);
CREATE POLICY "Users can create challenges" ON challenges FOR INSERT WITH CHECK (auth.uid() = sender_id);
CREATE POLICY "Users can update challenges" ON challenges FOR UPDATE USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

CREATE POLICY "Transactions are private" ON transactions FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Goals are private" ON goals FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Budgets are private" ON user_budgets FOR ALL USING (auth.uid() = user_id);

-- 6. NOTIFICATIONS:
CREATE TABLE IF NOT EXISTS notifications (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  user_id TEXT NOT NULL, -- Can be UUID or 'all'
  type TEXT NOT NULL,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  data JSONB DEFAULT '{}'::jsonb,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own or global notifications" ON notifications 
  FOR SELECT USING (user_id = auth.uid()::text OR user_id = 'all');

CREATE POLICY "System/Admin can create notifications" ON notifications 
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Users can update their own notifications" ON notifications 
  FOR UPDATE USING (user_id = auth.uid()::text);

CREATE POLICY "Users can delete their own notifications" ON notifications 
  FOR DELETE USING (user_id = auth.uid()::text);

-- 7. LOCK MONITOR VIEW (Security Definer):
-- This helps monitor for database locks that might cause 'Lock broken' errors
CREATE OR REPLACE FUNCTION public.get_lock_info()
RETURNS TABLE (
    datname name,
    relname regclass,
    transactionid xid,
    mode text,
    granted boolean,
    query text,
    query_start timestamptz,
    state text,
    pid integer
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT
        a.datname,
        l.relation::regclass,
        l.transactionid,
        l.mode,
        l.granted,
        a.query,
        a.query_start,
        a.state,
        a.pid
    FROM pg_stat_activity a
    JOIN pg_locks l ON a.pid = l.pid
    ORDER BY a.query_start;
END;
$$;

CREATE OR REPLACE VIEW public.lock_monitor AS
SELECT * FROM public.get_lock_info();

GRANT EXECUTE ON FUNCTION public.get_lock_info() TO authenticated;
GRANT SELECT ON public.lock_monitor TO authenticated;
GRANT SELECT ON public.lock_monitor TO anon;

-- 7. SEED TITLES & ITEMS:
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

      {(activeTab === 'frames' ? (purchasableFramesFiltered.length === 0 && claimableFrames.length === 0) : filteredItems.length === 0) && !showSqlHelp && (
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
                if (err.message.includes("RLS policy prevents client-side seeding")) {
                  setShowSqlHelp(true);
                }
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

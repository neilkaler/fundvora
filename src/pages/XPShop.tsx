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
    meetsRequirement = item.type === 'taunt' || (userStats?.xp || 0) >= (item.min_xp_required || 0);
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
        {!meetsRequirement && !isOwned && item.type !== 'frame' && item.type !== 'taunt' && (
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

  const fetchShopData = async () => {
    try {
      setLoading(true);
      setError(null);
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
        console.warn('RLS policy prevents client-side seeding. Database setup required.');
        toast.error('Database setup required', {
          description: 'Please run the SQL setup script provided in the chat to initialize your database tables.',
        });
        return;
      }
      
      if (!isNetwork) {
        console.error('Error fetching shop data:', err);
      }
      
      setError(isNetwork ? 'Connection unstable. Some items may not load.' : (err.message || 'Failed to load shop items.'));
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
                {claimableFrames.map(item => <React.Fragment key={item.id || item.name}>{renderItem(item)}</React.Fragment>)}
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
                {purchasableFrames.map(item => <React.Fragment key={item.id || item.name}>{renderItem(item)}</React.Fragment>)}
              </div>
            </section>
          </>
        ) : activeTab === 'taunts' ? (
          <>
            {['Post Win Taunt', 'Funny / Ironic Taunt'].map(category => (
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

      {(activeTab === 'frames' ? (purchasableFramesFiltered.length === 0 && claimableFrames.length === 0) : filteredItems.length === 0) && (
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
            <Coins size={24} />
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

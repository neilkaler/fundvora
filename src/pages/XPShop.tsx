import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ShoppingBag, Sparkles, Check, Lock, Coins, Loader2, User, Zap } from 'lucide-react';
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
  const [purchasing, setPurchasing] = useState<number | null>(null);

  useEffect(() => {
    fetchShopData();
  }, []);

  const fetchShopData = async () => {
    try {
      const [itemsData, inventoryData] = await Promise.all([
        api.shop.listItems(),
        api.shop.getInventory()
      ]);
      setItems(itemsData);
      setInventory(inventoryData);
    } catch (err) {
      console.error('Error fetching shop data:', err);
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
      alert(`Successfully purchased ${item.name}!`);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setPurchasing(null);
    }
  };

  const handleSetAvatar = async (avatarUrl: string) => {
    try {
      await api.shop.setAvatar(avatarUrl);
      onUpdateStats();
      alert('Avatar updated successfully!');
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleActivateStreakSaver = async () => {
    try {
      await api.userStats.activateStreakSaver();
      onUpdateStats();
      alert('Streak Saver activated! Your next missed day will be protected.');
    } catch (err: any) {
      alert(err.message);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-gold" size={32} />
      </div>
    );
  }

  const avatarItems = items.filter(i => i.category === 'avatar' || !i.category);
  const consumableItems = items.filter(i => i.category === 'consumable');

  return (
    <div className="space-y-8 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-main-text mb-2">XP Shop</h1>
          <p className="text-muted-text text-sm">Spend your hard-earned XP on epic avatars and power-ups.</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center space-x-4 glass rounded-2xl px-6 py-3 border border-gold/20">
            <div className="w-10 h-10 bg-gold/20 rounded-xl flex items-center justify-center text-gold">
              <Sparkles size={24} />
            </div>
            <div>
              <p className="text-xs text-muted-text uppercase font-bold tracking-wider">Your Balance</p>
              <p className="text-xl font-display font-bold text-gold">{userStats?.xp || 0} XP</p>
            </div>
          </div>
        </div>
      </div>

      {/* Power-ups Section */}
      {consumableItems.length > 0 && (
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <Zap className="text-gold" size={20} />
            <h2 className="text-xl font-display font-bold text-main-text">Power-ups</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {consumableItems.map((item) => {
              const canAfford = (userStats?.xp || 0) >= item.price;
              const isStreakSaver = item.name === 'Streak Saver';
              const isXpBoost = item.name === '2x XP Boost (24h)';
              
              const hasStreakSaver = (userStats?.streak_saver_count || 0) > 0;
              const isStreakSaverActive = !!userStats?.streak_saver_active;
              
              const xpBoostExpiresAt = userStats?.xp_boost_expires_at ? new Date(userStats.xp_boost_expires_at) : null;
              const isXpBoostActive = xpBoostExpiresAt ? xpBoostExpiresAt > new Date() : false;

              return (
                <motion.div
                  key={item.id}
                  whileHover={{ y: -5 }}
                  className="glass rounded-3xl p-6 border border-main-text/5 flex gap-6"
                >
                  <div className="w-24 h-24 rounded-2xl bg-main-text/5 flex items-center justify-center text-4xl shrink-0">
                    {item.image_url}
                  </div>
                  <div className="flex-1 space-y-4">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="text-lg font-bold text-main-text">{item.name}</h3>
                        <div className="flex items-center gap-1 text-gold font-bold">
                          <Coins size={16} />
                          <span>{item.price}</span>
                        </div>
                      </div>
                      <p className="text-xs text-muted-text leading-relaxed">
                        {isStreakSaver && "Protects your streak if you miss a day. Must be activated manually."}
                        {isXpBoost && "Double all XP earned for the next 24 hours."}
                      </p>
                    </div>

                    <div className="flex gap-3">
                      {isStreakSaver && (
                        <>
                          {(hasStreakSaver || isStreakSaverActive) ? (
                            <button
                              onClick={handleActivateStreakSaver}
                              disabled={isStreakSaverActive}
                              className={`flex-1 py-2 rounded-xl font-bold text-xs transition-all ${
                                isStreakSaverActive
                                  ? 'bg-emerald-500/20 text-emerald-400 cursor-default border border-emerald-500/30'
                                  : 'bg-gold text-navy-900 hover:opacity-90'
                              }`}
                            >
                              {isStreakSaverActive ? 'Active' : 'Activate Shield'}
                            </button>
                          ) : (
                            <button
                              onClick={() => handlePurchase(item)}
                              disabled={!canAfford || purchasing === item.id}
                              className={`flex-1 py-2 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                                canAfford
                                  ? 'bg-main-text/10 text-main-text hover:bg-main-text/20'
                                  : 'bg-main-text/5 text-muted-text/20 cursor-not-allowed'
                              }`}
                            >
                              {purchasing === item.id ? <Loader2 className="animate-spin" size={14} /> : 'Purchase'}
                            </button>
                          )}
                        </>
                      )}

                      {isXpBoost && (
                        <button
                          onClick={() => handlePurchase(item)}
                          disabled={!canAfford || purchasing === item.id || isXpBoostActive}
                          className={`flex-1 py-2 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                            isXpBoostActive
                              ? 'bg-emerald-500/20 text-emerald-400 cursor-default border border-emerald-500/30'
                              : canAfford
                                ? 'bg-main-text/10 text-main-text hover:bg-main-text/20'
                                : 'bg-main-text/5 text-muted-text/20 cursor-not-allowed'
                          }`}
                        >
                          {purchasing === item.id ? (
                            <Loader2 className="animate-spin" size={14} />
                          ) : isXpBoostActive ? (
                            'Boost Active'
                          ) : (
                            'Purchase'
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <User className="text-gold" size={20} />
          <h2 className="text-xl font-display font-bold text-main-text">Avatars</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {avatarItems.map((item) => {
          const isOwned = inventory.some(i => i.id === item.id);
          const isEquipped = userStats?.current_avatar === item.image_url;
          const canAfford = (userStats?.xp || 0) >= item.price;
          const meetsXpRequirement = (userStats?.xp || 0) >= item.min_xp_required;

          return (
            <motion.div
              key={item.id}
              whileHover={{ y: -5 }}
              className={`glass rounded-3xl p-6 border transition-all ${
                isEquipped ? 'border-gold bg-gold/5' : 'border-main-text/5'
              }`}
            >
              <div className="relative aspect-square rounded-2xl bg-main-text/5 mb-6 overflow-hidden flex items-center justify-center group">
                <div className="text-7xl transition-transform group-hover:scale-110 select-none">
                  {item.image_url}
                </div>
                {!meetsXpRequirement && (
                  <div className="absolute inset-0 bg-main-bg/80 backdrop-blur-sm flex flex-col items-center justify-center text-center p-4">
                    <Lock className="text-muted-text/20 mb-2" size={32} />
                    <p className="text-xs font-bold text-muted-text/40 uppercase tracking-widest">
                      Requires {item.min_xp_required} XP
                    </p>
                  </div>
                )}
                {isEquipped && (
                  <div className="absolute top-4 right-4 bg-gold text-navy-900 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest flex items-center gap-1">
                    <span className="flex items-center gap-1">
                      <Check size={12} />
                      Equipped
                    </span>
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

                {isOwned ? (
                  <button
                    onClick={() => handleSetAvatar(item.image_url)}
                    disabled={isEquipped}
                    className={`w-full py-3 rounded-xl font-bold text-sm transition-all ${
                      isEquipped 
                        ? 'bg-main-text/5 text-muted-text/20 cursor-default' 
                        : 'bg-main-text/10 text-main-text hover:bg-main-text/20'
                    }`}
                  >
                    {isEquipped ? 'Equipped' : 'Equip Avatar'}
                  </button>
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
      </div>
    </div>

    {/* Info Section */}
      <div className="glass rounded-3xl p-8 border border-main-text/5">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-teal-accent/20 rounded-2xl flex items-center justify-center text-teal-accent shrink-0">
            <Sparkles size={24} />
          </div>
          <div>
            <h3 className="text-xl font-bold text-main-text mb-2">How to earn XP?</h3>
            <p className="text-muted-text text-sm leading-relaxed">
              You earn XP by staying consistent with your financial habits! 
              Get <span className="text-gold font-bold">10 XP</span> for your daily login streak, 
              and win up to <span className="text-gold font-bold">100 XP</span> by challenging friends to financial duels in the Social Hub. 
              The more you learn and save, the more you earn!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

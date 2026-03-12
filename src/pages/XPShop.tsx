import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShoppingBag, Sparkles, Check, Lock, Coins, Loader2, User, Zap, AlertCircle } from 'lucide-react';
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

  useEffect(() => {
    fetchShopData();
  }, []);

  const fetchShopData = async () => {
    try {
      setLoading(true);
      setError(null);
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
      if (err.message?.includes('Lock broken')) {
        console.warn('Supabase lock issue in fetchShopData. Ignoring...');
        return;
      }
      console.error('Error fetching shop data:', err);
      setError(err.message || 'Failed to load shop items.');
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
      alert(err.message);
    } finally {
      setPurchasing(null);
    }
  };

  const handleSetAvatar = async (avatarUrl: string) => {
    try {
      await api.shop.setAvatar(avatarUrl);
      onUpdateStats();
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
  const filteredItems = activeTab === 'avatars' ? avatarItems : consumableItems;

  return (
    <div className="space-y-8 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-main-text mb-2">XP Shop</h1>
          <p className="text-muted-text text-sm">Spend your hard-earned XP on epic avatars and power-ups.</p>
        </div>
        <div className="bg-gold/10 px-6 py-3 rounded-2xl border border-gold/20 flex items-center gap-3">
          <Sparkles className="w-6 h-6 text-gold" />
          <div>
            <p className="text-xs text-muted-text uppercase font-bold tracking-wider">Your Balance</p>
            <p className="text-2xl font-display font-bold text-gold">{userStats?.xp?.toLocaleString() || 0} XP</p>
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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        <AnimatePresence mode="popLayout">
          {filteredItems.map((item) => {
            const isOwned = inventory.some(i => i.id === item.id);
            const isEquipped = userStats?.current_avatar === item.image_url;
            const canAfford = (userStats?.xp || 0) >= item.price;
            const meetsXpRequirement = (userStats?.xp || 0) >= item.min_xp_required;

            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className={`glass rounded-3xl p-6 border transition-all group ${
                  isEquipped ? 'border-gold bg-gold/5' : 'border-main-text/5'
                }`}
              >
                <div className="relative aspect-square rounded-2xl bg-main-text/5 mb-6 overflow-hidden flex items-center justify-center">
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
                    item.category === 'avatar' || !item.category ? (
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
                        onClick={() => {
                          if (item.name.includes('Streak Saver')) {
                            handleActivateStreakSaver();
                          } else if (item.name.includes('XP Doubler')) {
                            alert('XP Doubler is active! You will earn double XP for the next 24 hours.');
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

      {filteredItems.length === 0 && (
        <div className="text-center py-20 glass rounded-3xl border border-dashed border-main-text/10">
          <ShoppingBag className="w-12 h-12 text-muted-text/20 mx-auto mb-4" />
          <p className="text-muted-text font-medium">No items in this category yet.</p>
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

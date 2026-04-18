import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Bell, 
  UserPlus, 
  Swords, 
  Users, 
  Check, 
  X, 
  Loader2, 
  Trash2, 
  AlertCircle,
  Sparkles,
  Info,
  RotateCw,
  Plus,
  Megaphone
} from 'lucide-react';
import { api } from '../services/api';
import { supabase } from '../lib/supabase';
import { User, FriendRequest, Challenge, Alert } from '../types';
import UserAvatar from '../components/Social/UserAvatar';
import { toast } from 'sonner';

interface NotificationItem {
  id: string | number;
  type: 'friend_request' | 'challenge' | 'crew_invite' | 'alert' | 'update';
  category: 'social' | 'duels' | 'crew' | 'system';
  title: string;
  message: string;
  timestamp: string;
  data: any;
  isRead: boolean;
}

interface NotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail?: string;
}

export default function NotificationModal({ isOpen, onClose, userEmail }: NotificationModalProps) {
  const [notifications, setNotifications] = useState<NotificationItem[]>(() => {
    const saved = localStorage.getItem('fundvora_notifications_cache');
    try {
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [loading, setLoading] = useState(notifications.length === 0);
  const [refreshing, setRefreshing] = useState(false);
  const [activeCategory, setActiveCategory] = useState<'all' | 'social' | 'duels' | 'crew' | 'system'>('all');
  const [showAdminForm, setShowAdminForm] = useState(false);
  const [adminData, setAdminData] = useState({
    title: '',
    message: '',
    category: 'system' as const,
    type: 'update' as const,
    user_id: null as string | null
  });

  const isAdmin = userEmail === 'kalerneil@gmail.com';

  useEffect(() => {
    if (isOpen) {
      fetchNotifications();
      
      // Real-time subscription for notifications list
      const channel = supabase
        .channel('notifications-list')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'notifications' },
          () => fetchNotifications(true)
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'friend_requests' },
          () => fetchNotifications(true)
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'challenges' },
          () => fetchNotifications(true)
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [isOpen]);

  const fetchNotifications = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    try {
      const [requests, challenges, invites, alerts, customNotifications] = await Promise.all([
        api.social.getRequests(),
        api.challenges.list(),
        api.social.getCrewInvites(),
        api.alerts.list(),
        api.notifications.list()
      ]);

      const formatted: NotificationItem[] = [];

      // Custom Notifications from DB (Events & Manual Updates)
      customNotifications.forEach((notif: any) => {
        formatted.push({
          id: notif.id,
          type: notif.type,
          category: notif.category,
          title: notif.title,
          message: notif.message,
          timestamp: notif.created_at,
          data: notif.data || {},
          isRead: notif.is_read || false
        });
      });

      // Deduplication sets
      const existingRequestIds = new Set(customNotifications.filter((n: any) => n.type === 'friend_request').map((n: any) => n.data?.id));
      const existingChallengeIds = new Set(customNotifications.filter((n: any) => n.type === 'challenge').map((n: any) => n.data?.challenge_id));
      const existingInviteIds = new Set(customNotifications.filter((n: any) => n.type === 'crew_invite').map((n: any) => n.data?.id));

      // Friend Requests (Backfill for old requests without notifications)
      requests.forEach((req: FriendRequest) => {
        if (req.status === 'pending' && !existingRequestIds.has(req.id)) {
          formatted.push({
            id: `req-${req.id}`,
            type: 'friend_request',
            category: 'social',
            title: 'Friend Request',
            message: `${req.sender?.username || 'Someone'} wants to be your friend.`,
            timestamp: req.created_at,
            data: req,
            isRead: false
          });
        }
      });

      // Challenges (Backfill)
      challenges.forEach((challenge: Challenge) => {
        if (challenge.status === 'pending' && !existingChallengeIds.has(challenge.id)) {
          formatted.push({
            id: `challenge-${challenge.id}`,
            type: 'challenge',
            category: 'duels',
            title: 'New Challenge',
            message: `${challenge.sender?.username || 'A friend'} challenged you to a ${challenge.type.replace('_', ' ')}!`,
            timestamp: challenge.created_at,
            data: challenge,
            isRead: false
          });
        }
      });

      // Crew Invites (Backfill)
      invites.forEach((invite: any) => {
        if (invite.status === 'pending' && !existingInviteIds.has(invite.id)) {
          formatted.push({
            id: `invite-${invite.id}`,
            type: 'crew_invite',
            category: 'crew',
            title: 'Crew Invitation',
            message: `You've been invited to join ${invite.crews?.name || 'a crew'}.`,
            timestamp: invite.created_at,
            data: invite,
            isRead: false
          });
        }
      });

      // Alerts
      alerts.forEach((alert: Alert) => {
        formatted.push({
          id: `alert-${alert.id}`,
          type: 'alert',
          category: 'system',
          title: alert.type.replace('_', ' ').toUpperCase(),
          message: alert.category ? `Limit reached for ${alert.category}` : 'System notification',
          timestamp: alert.created_at,
          data: alert,
          isRead: false
        });
      });

      // Mocked Updates (if none in DB)
      if (customNotifications.length === 0) {
        formatted.push({
          id: 'system-update-1',
          type: 'update',
          category: 'system',
          title: 'New Feature: Crew Rivalries',
          message: 'You can now challenge other crews to weekly savings duels! Check the Social page.',
          timestamp: new Date(Date.now() - 3600000).toISOString(),
          data: {},
          isRead: false
        });
      }

      // Sort by timestamp
      formatted.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      setNotifications(formatted);
      
      // Update cache
      localStorage.setItem('fundvora_notifications_cache', JSON.stringify(formatted));
      localStorage.setItem('fundvora_last_notifications_view', new Date().toISOString());
    } catch (err: any) {
      console.error('Error fetching notifications:', err);
      const msg = err.message || String(err);
      if (msg.includes('Database schema mismatch')) {
        toast.error('Database tables missing. Please run the SQL setup script provided in the chat.', {
          duration: 10000
        });
      } else {
        toast.error('Failed to load notifications');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleCreateNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.notifications.create({
        ...adminData,
        is_read: false
      });
      toast.success('Notification published successfully!');
      setShowAdminForm(false);
      setAdminData({ title: '', message: '', category: 'system', type: 'update', user_id: null });
      fetchNotifications(true);
    } catch (err) {
      toast.error('Failed to publish notification');
    }
  };

  const filteredNotifications = activeCategory === 'all' 
    ? notifications 
    : notifications.filter(n => n.category === activeCategory);

  const handleAction = async (notification: NotificationItem, action: 'accept' | 'reject' | 'delete') => {
    try {
      const dataId = notification.data.id || notification.data.challenge_id;

      if (notification.type === 'friend_request') {
        await api.social.respondToRequest(dataId, action === 'accept' ? 'accepted' : 'rejected');
        toast.success(action === 'accept' ? 'Friend request accepted!' : 'Friend request rejected');
      } else if (notification.type === 'crew_invite') {
        // For crew invites, we need the membership record ID (data.id)
        await api.social.respondToCrewInvite(dataId, action === 'accept' ? 'accepted' : 'rejected');
        toast.success(action === 'accept' ? 'Joined crew!' : 'Invitation declined');
      } else if (notification.type === 'alert') {
        if (action === 'delete') await api.alerts.delete(dataId);
        toast.success('Notification cleared');
      } else if (notification.type === 'challenge') {
        if (action === 'accept') {
          toast.info('Head to the Social page to start the duel!');
        } else {
          await api.challenges.delete(dataId);
          toast.success('Challenge declined');
        }
      }

      // If it's a persistent notification from the DB, mark as read or delete
      const isPersistent = typeof notification.id === 'string' && 
                          !notification.id.startsWith('req-') && 
                          !notification.id.startsWith('challenge-') && 
                          !notification.id.startsWith('invite-') && 
                          !notification.id.startsWith('alert-') &&
                          !notification.id.startsWith('system-');

      if (isPersistent) {
        if (action === 'delete') {
          await api.notifications.delete(notification.id as string);
        } else {
          await api.notifications.markAsRead(notification.id as string);
        }
      }

      // Refresh list
      fetchNotifications(true);
    } catch (err) {
      console.error('Action error:', err);
      toast.error('Action failed');
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'friend_request': return <UserPlus size={20} className="text-blue-400" />;
      case 'challenge': return <Swords size={20} className="text-gold" />;
      case 'crew_invite': return <Users size={20} className="text-purple-400" />;
      case 'alert': return <AlertCircle size={20} className="text-red-400" />;
      case 'update': return <Megaphone size={20} className="text-emerald-400" />;
      default: return <Bell size={20} className="text-gold" />;
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-navy-950/60 backdrop-blur-sm"
          />

          {/* Modal Content */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-2xl max-h-[90vh] glass rounded-[2.5rem] border border-white/10 shadow-2xl overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="p-8 border-b border-white/5 flex items-center justify-between bg-white/5">
              <div>
                <h2 className="text-2xl font-display font-bold text-main-text">Notifications</h2>
                <p className="text-sm text-muted-text">Stay updated with your friends and crew.</p>
              </div>
              <div className="flex items-center gap-2">
                {isAdmin && (
                  <button 
                    onClick={() => setShowAdminForm(!showAdminForm)}
                    className={`px-4 py-2 rounded-2xl transition-all flex items-center gap-2 ${showAdminForm ? 'bg-gold text-navy-900' : 'bg-white/5 text-muted-text hover:text-gold'}`}
                  >
                    <Plus size={18} />
                    <span className="text-xs font-bold uppercase tracking-wider">Publish</span>
                  </button>
                )}
                <button 
                  onClick={() => fetchNotifications(true)}
                  disabled={refreshing}
                  className="p-3 rounded-2xl bg-white/5 text-muted-text hover:text-gold transition-all disabled:opacity-50"
                >
                  <motion.div animate={refreshing ? { rotate: 360 } : {}}>
                    <RotateCw size={20} />
                  </motion.div>
                </button>
                <button 
                  onClick={async () => {
                    try {
                      const unread = notifications.filter(n => !n.isRead && typeof n.id === 'number');
                      if (unread.length === 0) {
                        toast.info('No unread notifications to mark');
                        return;
                      }
                      await Promise.all(unread.map(n => api.notifications.markAsRead(n.id)));
                      toast.success('All notifications marked as read');
                      fetchNotifications(true);
                    } catch (err) {
                      toast.error('Failed to mark all as read');
                    }
                  }}
                  className="p-3 rounded-2xl bg-white/5 text-muted-text hover:text-gold transition-all"
                  title="Mark all as read"
                >
                  <Check size={20} />
                </button>
                <button 
                  onClick={onClose}
                  className="p-3 rounded-2xl bg-white/5 text-muted-text hover:text-white transition-all"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Content area (Scrollable) */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
              {/* Admin Form (Inside scrollable area) */}
              <AnimatePresence>
                {showAdminForm && (
                  <motion.div 
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden border border-white/10 rounded-3xl bg-gold/5 mb-6"
                  >
                    <form onSubmit={handleCreateNotification} className="p-6 space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-gold uppercase">Title</label>
                          <input 
                            required
                            value={adminData.title}
                            onChange={e => setAdminData({...adminData, title: e.target.value})}
                            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm text-main-text focus:border-gold outline-none"
                            placeholder="e.g. System Maintenance"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-gold uppercase">Category</label>
                          <select 
                            value={adminData.category}
                            onChange={e => setAdminData({...adminData, category: e.target.value as any})}
                            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm text-main-text focus:border-gold outline-none"
                          >
                            <option value="system">System Update</option>
                            <option value="social">Social Event</option>
                            <option value="duels">Duel Event</option>
                            <option value="crew">Crew Event</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-gold uppercase">Target Audience</label>
                          <div className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-sm text-emerald-400 font-medium">
                            <Users size={14} />
                            All Platform Users
                          </div>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-gold uppercase">Notification Type</label>
                          <select 
                            value={adminData.type}
                            onChange={e => setAdminData({...adminData, type: e.target.value as any})}
                            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm text-main-text focus:border-gold outline-none"
                          >
                            <option value="update">Broadcast (Megaphone)</option>
                            <option value="alert">System Alert (Warning)</option>
                            <option value="info">Information (Info)</option>
                          </select>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-gold uppercase">Message</label>
                        <textarea 
                          required
                          value={adminData.message}
                          onChange={e => setAdminData({...adminData, message: e.target.value})}
                          className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm text-main-text focus:border-gold outline-none h-20 resize-none"
                          placeholder="Enter notification message..."
                        />
                      </div>

                      {/* Preview */}
                      {adminData.title && adminData.message && (
                        <div className="p-4 rounded-2xl bg-white/5 border border-white/5 space-y-2">
                          <p className="text-[10px] font-bold text-muted-text uppercase">Live Preview</p>
                          <div className="flex items-start gap-4 p-4 rounded-xl bg-navy-900/50 border border-white/5">
                            <div className="w-10 h-10 rounded-xl bg-emerald-400/10 flex items-center justify-center shrink-0">
                              <Megaphone size={20} className="text-emerald-400" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between mb-1">
                                <h4 className="font-bold text-main-text truncate">{adminData.title}</h4>
                                <span className="text-[10px] text-muted-text">Just now</span>
                              </div>
                              <p className="text-sm text-muted-text leading-relaxed">{adminData.message}</p>
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-2">
                        <div className="flex items-center gap-2 text-emerald-400/60">
                          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                          <span className="text-[10px] font-bold uppercase tracking-widest">Global Broadcast Active</span>
                        </div>
                        <button 
                          type="submit"
                          className="px-8 py-3 rounded-xl bg-gold text-navy-900 font-bold text-sm hover:opacity-90 transition-all flex items-center gap-2 shadow-lg shadow-gold/20"
                        >
                          <Megaphone size={18} />
                          Publish to All Users
                        </button>
                      </div>
                    </form>
                  </motion.div>
                )}
              </AnimatePresence>

              {loading ? (
                <div className="flex flex-col items-center justify-center py-20">
                  <Loader2 className="animate-spin text-gold mb-4" size={48} />
                  <p className="text-muted-text">Gathering updates...</p>
                </div>
              ) : filteredNotifications.length === 0 ? (
                <div className="py-20 text-center">
                  <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-6">
                    <Bell size={40} className="text-muted-text opacity-20" />
                  </div>
                  <h3 className="text-xl font-bold text-main-text mb-2">
                    {activeCategory === 'all' ? 'All caught up!' : `No ${activeCategory} updates`}
                  </h3>
                  <p className="text-muted-text">Check back later for new notifications.</p>
                </div>
              ) : (
                filteredNotifications.map((notif) => (
                  <motion.div
                    key={notif.id}
                    layout
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="glass rounded-3xl p-6 border border-white/5 hover:border-white/10 transition-all group"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center shrink-0">
                        {getIcon(notif.type)}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <h4 className="font-bold text-main-text">{notif.title}</h4>
                          <span className="text-[10px] text-muted-text font-mono">
                            {new Date(notif.timestamp).toLocaleDateString()} {new Date(notif.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-sm text-muted-text mb-4">{notif.message}</p>
                        
                        <div className="flex items-center gap-3">
                          {notif.type === 'friend_request' && (
                            <>
                              <button 
                                onClick={() => handleAction(notif, 'accept')}
                                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gold text-navy-900 text-xs font-bold hover:opacity-90 transition-all"
                              >
                                <Check size={14} />
                                Accept
                              </button>
                              <button 
                                onClick={() => handleAction(notif, 'reject')}
                                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 text-muted-text text-xs font-bold hover:bg-red-500/10 hover:text-red-400 transition-all"
                              >
                                <X size={14} />
                                Decline
                              </button>
                            </>
                          )}
                          
                          {notif.type === 'crew_invite' && (
                            <>
                              <button 
                                onClick={() => handleAction(notif, 'accept')}
                                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-500 text-white text-xs font-bold hover:opacity-90 transition-all"
                              >
                                <Check size={14} />
                                Join Crew
                              </button>
                              <button 
                                onClick={() => handleAction(notif, 'reject')}
                                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 text-muted-text text-xs font-bold hover:bg-red-500/10 hover:text-red-400 transition-all"
                              >
                                <X size={14} />
                                Decline
                              </button>
                            </>
                          )}

                          {notif.type === 'challenge' && (
                            <button 
                              onClick={() => toast.info('Go to Social page to respond to challenges')}
                              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gold/20 text-gold text-xs font-bold hover:bg-gold hover:text-navy-900 transition-all"
                            >
                              <Swords size={14} />
                              View Challenge
                            </button>
                          )}

                          {notif.type === 'alert' && (
                            <button 
                              onClick={() => handleAction(notif, 'delete')}
                              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 text-muted-text text-xs font-bold hover:bg-red-500/10 hover:text-red-400 transition-all"
                            >
                              <Trash2 size={14} />
                              Dismiss
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </div>

            {/* Footer Legend / Categories */}
            <div className="p-6 border-t border-white/5 bg-white/5 grid grid-cols-2 md:grid-cols-4 gap-4">
              <button 
                onClick={() => setActiveCategory('all')}
                className={`flex items-center gap-3 p-3 rounded-2xl transition-all ${activeCategory === 'all' ? 'bg-white/10 ring-1 ring-white/20' : 'hover:bg-white/5'}`}
              >
                <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center">
                  <Bell size={14} className="text-white" />
                </div>
                <p className="text-[10px] font-bold text-muted-text uppercase tracking-wider">All</p>
              </button>

              <button 
                onClick={() => setActiveCategory('social')}
                className={`flex items-center gap-3 p-3 rounded-2xl transition-all ${activeCategory === 'social' ? 'bg-blue-400/10 ring-1 ring-blue-400/20' : 'hover:bg-white/5'}`}
              >
                <div className="w-8 h-8 rounded-xl bg-blue-400/10 flex items-center justify-center">
                  <UserPlus size={14} className="text-blue-400" />
                </div>
                <p className="text-[10px] font-bold text-muted-text uppercase tracking-wider">Social</p>
              </button>

              <button 
                onClick={() => setActiveCategory('duels')}
                className={`flex items-center gap-3 p-3 rounded-2xl transition-all ${activeCategory === 'duels' ? 'bg-gold/10 ring-1 ring-gold/20' : 'hover:bg-white/5'}`}
              >
                <div className="w-8 h-8 rounded-xl bg-gold/10 flex items-center justify-center">
                  <Swords size={14} className="text-gold" />
                </div>
                <p className="text-[10px] font-bold text-muted-text uppercase tracking-wider">Duels</p>
              </button>

              <button 
                onClick={() => setActiveCategory('crew')}
                className={`flex items-center gap-3 p-3 rounded-2xl transition-all ${activeCategory === 'crew' ? 'bg-purple-400/10 ring-1 ring-purple-400/20' : 'hover:bg-white/5'}`}
              >
                <div className="w-8 h-8 rounded-xl bg-purple-400/10 flex items-center justify-center">
                  <Users size={14} className="text-purple-400" />
                </div>
                <p className="text-[10px] font-bold text-muted-text uppercase tracking-wider">Crew</p>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

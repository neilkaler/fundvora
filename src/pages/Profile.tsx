import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { clsx, type ClassValue } from 'clsx';
import { 
  User, 
  Mail, 
  Shield, 
  Smartphone,
  ChevronRight,
  Crown,
  LogOut,
  X,
  FileText,
  Scale,
  Check,
  Loader2,
  Trash2,
  Sparkles,
  Palette,
  Coins
} from 'lucide-react';
import { api } from '../services/api';
import { motion, AnimatePresence } from 'motion/react';

interface ProfileProps {
  user: any;
  userStats: any;
  onRefresh: () => void;
  onLogout: () => void;
  onNavigate: (page: string) => void;
}

export default function Profile({ user, userStats, onRefresh, onLogout, onNavigate }: ProfileProps) {
  const [activeModal, setActiveModal] = useState<string | null>(null);

  const isSupabaseConfigured = !!(import.meta as any).env?.VITE_SUPABASE_URL && !!(import.meta as any).env?.VITE_SUPABASE_ANON_KEY;

  const settingsItems = [
    { id: 'personal', icon: User, label: "Personal Information", value: "Manage your details", group: 'Account' },
    { id: 'security', icon: Shield, label: "Security", value: "Update your password", group: 'Account' },
    { id: 'currency', icon: Coins, label: "Currency", value: userStats?.currency || '$', group: 'Account' },
    { id: 'themes', icon: Sparkles, label: "Custom Themes", value: userStats?.is_premium ? "Personalize your experience" : "Premium feature", group: 'App' },
    { id: 'mobile', icon: Smartphone, label: "Mobile App", value: "Get Fundvora on your phone", group: 'App' },
    { id: 'privacy', icon: FileText, label: "Privacy Policy", value: "How we handle your data", group: 'Legal' },
    { id: 'terms', icon: Scale, label: "Terms of Service", value: "Rules of the platform", group: 'Legal' },
  ];

  return (
    <div className="space-y-8 max-w-3xl mx-auto">
      <div className="text-center mb-12">
        <div className="relative inline-block">
          <button 
            onClick={() => setActiveModal('Change Avatar')}
            className="w-32 h-32 rounded-full bg-gradient-to-br from-gold to-orange-accent p-1 mb-6 group relative overflow-hidden transition-transform hover:scale-105 active:scale-95"
          >
            <div className="w-full h-full rounded-full bg-navy-900 flex items-center justify-center overflow-hidden">
              {userStats?.current_avatar ? (
                userStats.current_avatar.startsWith('http') ? (
                  <img 
                    src={userStats.current_avatar} 
                    alt={user?.username} 
                    className="w-full h-full object-contain"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="text-6xl select-none">{userStats.current_avatar}</div>
                )
              ) : (
                <div className="text-4xl font-display font-bold text-gold">
                  {(user?.display_name || user?.username)?.[0]?.toUpperCase()}
                </div>
              )}
            </div>
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <span className="text-[10px] font-bold text-main-text uppercase tracking-widest">Change</span>
            </div>
          </button>
          <div className="absolute bottom-6 right-0 w-8 h-8 bg-teal-accent rounded-full border-4 border-navy-900 flex items-center justify-center">
            <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
          </div>
        </div>
        <h2 className="text-3xl font-display font-bold text-main-text mt-4 flex items-center justify-center gap-2">
          {user?.display_name || user?.username}
          {userStats?.is_premium === 1 && <Crown className="text-premium-purple" size={24} />}
        </h2>
        <div className="flex flex-col items-center justify-center mt-2 space-y-4">
          <div className="flex items-center space-x-2">
            <p className="text-muted-text">{user?.email}</p>
            <span className="text-muted-text/50">•</span>
            <p className="text-gold font-bold">{userStats?.xp || 0} XP</p>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm uppercase tracking-widest text-muted-text font-bold ml-4">Account Settings</h3>
        <div className="glass rounded-3xl overflow-hidden">
          {settingsItems.filter(i => i.group === 'Account').map(item => (
            <ProfileItem 
              key={item.id} 
              icon={item.icon} 
              label={item.label} 
              value={item.value} 
              onClick={() => setActiveModal(item.label)}
            />
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm uppercase tracking-widest text-muted-text font-bold ml-4">App Settings</h3>
        <div className="glass rounded-3xl overflow-hidden">
          {settingsItems.filter(i => i.group === 'App').map(item => (
            <ProfileItem 
              key={item.id} 
              icon={item.icon} 
              label={item.label} 
              value={item.value} 
              onClick={() => setActiveModal(item.label)}
            />
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm uppercase tracking-widest text-muted-text font-bold ml-4">Legal & Support</h3>
        <div className="glass rounded-3xl overflow-hidden">
          {settingsItems.filter(i => i.group === 'Legal').map(item => (
            <ProfileItem 
              key={item.id} 
              icon={item.icon} 
              label={item.label} 
              value={item.value} 
              onClick={() => onNavigate(item.id)}
            />
          ))}
        </div>
      </div>

      <div className="pt-8 space-y-4">
        <button 
          onClick={onLogout}
          className="w-full glass rounded-2xl py-4 px-6 flex items-center justify-between text-red-400 hover:bg-red-500/10 transition-all group"
        >
          <div className="flex items-center space-x-4">
            <LogOut size={20} />
            <span className="font-bold">Log out</span>
          </div>
          <ChevronRight size={20} className="text-muted-text group-hover:text-red-400 transition-colors" />
        </button>

        <button 
          onClick={() => setActiveModal('Delete Account')}
          className="w-full glass rounded-2xl py-4 px-6 flex items-center justify-between text-red-600 hover:bg-red-600/10 transition-all group"
        >
          <div className="flex items-center space-x-4">
            <Trash2 size={20} />
            <span className="font-bold">Delete Account</span>
          </div>
          <ChevronRight size={20} className="text-muted-text group-hover:text-red-600 transition-colors" />
        </button>
      </div>

        {activeModal && createPortal(
          <Modal 
            type={activeModal} 
            user={user} 
            userStats={userStats}
            onClose={() => setActiveModal(null)} 
            onRefresh={onRefresh}
            onLogout={onLogout}
            isSupabaseConfigured={isSupabaseConfigured}
          />,
          document.body
        )}

      <p className="text-center text-muted-text text-xs pt-8">
        Fundvora v1.0.0  Made for the Next Generation
      </p>
    </div>
  );
}

function Modal({ type, user, userStats, onClose, onRefresh, onLogout, isSupabaseConfigured }: any) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [inventory, setInventory] = useState<any[]>([]);

  // Personal Info State
  const [displayName, setDisplayName] = useState(user?.display_name || user?.username || '');

  // Security State
  const [passwords, setPasswords] = useState({
    old: '',
    new: '',
    confirm: ''
  });

  // Delete Account State
  const [deleteConfirm, setDeleteConfirm] = useState({
    password: '',
    text: ''
  });

  React.useEffect(() => {
    if (type === 'Personal Information' || type === 'Change Avatar') {
      api.shop.getInventory().then(setInventory).catch(console.error);
    }
  }, [type]);

  const handleUpdateProfile = async () => {
    setLoading(true);
    setError('');
    try {
      await api.auth.updateProfile({ display_name: displayName });
      setSuccess(true);
      onRefresh();
      setTimeout(onClose, 1500);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSetAvatar = async (avatarUrl: string) => {
    try {
      await api.shop.setAvatar(avatarUrl);
      onRefresh();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleChangePassword = async () => {
    if (passwords.new !== passwords.confirm) {
      setError("New passwords don't match");
      return;
    }
    if (passwords.new.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    setLoading(true);
    setError('');
    try {
      await api.auth.changePassword({
        old_password: passwords.old,
        new_password: passwords.new
      });
      setSuccess(true);
      setTimeout(onClose, 1500);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirm.text !== 'CONFIRM') return;
    setLoading(true);
    setError('');
    try {
      await api.auth.deleteAccount({ password: deleteConfirm.password });
      onLogout();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSetTheme = async (theme: string | null) => {
    if (!userStats?.is_premium && theme !== null) return;
    setLoading(true);
    try {
      await api.userStats.updateTheme(theme);
      onRefresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateCurrency = async (currency: string) => {
    // Optimistic update
    const previousCurrency = userStats?.currency;
    if (userStats) {
      userStats.currency = currency;
    }
    
    setLoading(true);
    try {
      await api.userStats.updateCurrency(currency);
      onRefresh();
    } catch (err: any) {
      // Rollback on error
      if (userStats) {
        userStats.currency = previousCurrency;
      }
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const currencies = [
    { label: 'Dollar ($)', value: '$' },
    { label: 'Euro (€)', value: '€' },
    { label: 'Pound (£)', value: '£' },
    { label: 'Yen (¥)', value: '¥' },
    { label: 'Riyal (SAR)', value: 'SAR' },
    { label: 'Rupee (₹)', value: '₹' },
    { label: 'AED', value: 'AED' },
    { label: 'QAR', value: 'QAR' },
    { label: 'KD', value: 'KD' },
    { label: 'BD', value: 'BD' },
    { label: 'OMR', value: 'OMR' },
    { label: 'Lira (₺)', value: '₺' },
    { label: 'Won (₩)', value: '₩' },
    { label: 'Dong (₫)', value: '₫' },
    { label: 'Baht (฿)', value: '฿' },
    { label: 'Peso (₱)', value: '₱' },
    { label: 'Rand (R)', value: 'R' },
    { label: 'Ruble (₽)', value: '₽' }
  ];

  const themes = [
    { id: null, name: 'Default (Dark)' },
    { id: 'light', name: 'Light Mode' },
    { id: 'midnight', name: 'Midnight' },
    { id: 'forest', name: 'Forest' }
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-main-bg/80 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass w-full max-w-md rounded-3xl p-8 relative overflow-hidden max-h-[90vh] flex flex-col"
      >
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 text-muted-text hover:text-main-text transition-colors z-10"
        >
          <X size={24} />
        </button>
        
        <h3 className="text-2xl font-display font-bold text-main-text mb-6">{type}</h3>

        <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
          {type === 'Personal Information' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-text ml-1">Display Name</label>
                <input
                  type="text"
                  className="w-full bg-main-text/5 border border-main-text/10 rounded-2xl py-4 px-4 focus:outline-none focus:border-gold/50 transition-all text-main-text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="How should we call you?"
                />
                <p className="text-[10px] text-muted-text ml-1 italic">This name is only for display on your profile.</p>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center ml-1">
                  <label className="text-sm font-medium text-muted-text">Username</label>
                  <span className="text-[10px] text-muted-text uppercase font-bold">Read Only</span>
                </div>
                <input
                  type="text"
                  disabled
                  className="w-full bg-main-text/5 border border-main-text/5 rounded-2xl py-4 px-4 text-muted-text/30 cursor-not-allowed"
                  value={user?.username}
                />
                <p className="text-[10px] text-muted-text ml-1 italic">Used for adding friends and system identification.</p>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center ml-1">
                  <label className="text-sm font-medium text-muted-text">Email Address</label>
                  <span className="text-[10px] text-muted-text uppercase font-bold">Read Only</span>
                </div>
                <input
                  type="email"
                  disabled
                  className="w-full bg-main-text/5 border border-main-text/5 rounded-2xl py-4 px-4 text-muted-text/30 cursor-not-allowed"
                  value={user?.email}
                />
              </div>

              <button
                onClick={handleUpdateProfile}
                disabled={loading || success}
                className="w-full bg-gold text-navy-900 font-bold py-4 rounded-2xl hover:opacity-90 transition-all flex items-center justify-center space-x-2"
              >
                {loading ? <Loader2 className="animate-spin" size={20} /> : success ? <Check size={20} /> : <span>Save Changes</span>}
              </button>
            </div>
          )}

          {type === 'Change Avatar' && (
            <div className="space-y-6">
              <div className="space-y-4">
                <label className="text-sm font-medium text-muted-text ml-1">Your Avatars</label>
                <div className="grid grid-cols-5 gap-3">
                  {inventory.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => handleSetAvatar(item.image_url)}
                      className={clsx(
                        "aspect-square rounded-xl flex items-center justify-center text-2xl transition-all",
                        userStats?.current_avatar === item.image_url 
                          ? "bg-gold/20 border-2 border-gold shadow-[0_0_15px_rgba(212,175,55,0.3)]" 
                          : "bg-main-text/5 border border-main-text/10 hover:bg-main-text/10"
                      )}
                    >
                      {item.image_url}
                    </button>
                  ))}
                  {inventory.length === 0 && (
                    <div className="col-span-5 p-4 bg-main-text/5 rounded-2xl text-center">
                      <p className="text-xs text-muted-text italic">No avatars owned yet. Visit the XP Shop!</p>
                    </div>
                  )}
                </div>
              </div>
              <button 
                onClick={onClose}
                className="w-full glass rounded-2xl py-4 font-bold text-muted-text hover:text-main-text transition-all"
              >
                Done
              </button>
            </div>
          )}

          {type === 'Security' && (
            <div className="space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-text ml-1">Current Password</label>
                  <input
                    type="password"
                    onPaste={(e) => e.preventDefault()}
                    className="w-full bg-main-text/5 border border-main-text/10 rounded-2xl py-4 px-4 focus:outline-none focus:border-gold/50 transition-all text-main-text"
                    placeholder="••••••••"
                    value={passwords.old}
                    onChange={(e) => setPasswords({ ...passwords, old: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-text ml-1">New Password</label>
                  <input
                    type="password"
                    onPaste={(e) => e.preventDefault()}
                    className="w-full bg-main-text/5 border border-main-text/10 rounded-2xl py-4 px-4 focus:outline-none focus:border-gold/50 transition-all text-main-text"
                    placeholder="••••••••"
                    value={passwords.new}
                    onChange={(e) => setPasswords({ ...passwords, new: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-text ml-1">Confirm New Password</label>
                  <input
                    type="password"
                    onPaste={(e) => e.preventDefault()}
                    className="w-full bg-main-text/5 border border-main-text/10 rounded-2xl py-4 px-4 focus:outline-none focus:border-gold/50 transition-all text-main-text"
                    placeholder="••••••••"
                    value={passwords.confirm}
                    onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
                  />
                </div>
              </div>

              {error && <p className="text-red-400 text-xs text-center">{error}</p>}

              <button
                onClick={handleChangePassword}
                disabled={loading || success}
                className="w-full bg-gold text-navy-900 font-bold py-4 rounded-2xl hover:opacity-90 transition-all flex items-center justify-center space-x-2"
              >
                {loading ? <Loader2 className="animate-spin" size={20} /> : success ? <Check size={20} /> : <span>Update Password</span>}
              </button>
            </div>
          )}

          {type === 'Delete Account' && (
            <div className="space-y-6">
              <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl">
                <p className="text-sm text-red-400 font-bold">Warning: This action is permanent and cannot be undone. All your data will be erased.</p>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-text ml-1">Confirm Password</label>
                  <input
                    type="password"
                    className="w-full bg-main-text/5 border border-main-text/10 rounded-2xl py-4 px-4 focus:outline-none focus:border-red-500/50 transition-all text-main-text"
                    placeholder="••••••••"
                    value={deleteConfirm.password}
                    onChange={(e) => setDeleteConfirm({ ...deleteConfirm, password: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-text ml-1">Type "CONFIRM" to proceed</label>
                  <input
                    type="text"
                    className="w-full bg-main-text/5 border border-main-text/10 rounded-2xl py-4 px-4 focus:outline-none focus:border-red-500/50 transition-all text-main-text"
                    placeholder="CONFIRM"
                    value={deleteConfirm.text}
                    onChange={(e) => setDeleteConfirm({ ...deleteConfirm, text: e.target.value })}
                  />
                </div>
              </div>

              {error && <p className="text-red-400 text-xs text-center">{error}</p>}

              <button
                onClick={handleDeleteAccount}
                disabled={loading || deleteConfirm.text !== 'CONFIRM' || !deleteConfirm.password}
                className="w-full bg-red-600 text-white font-bold py-4 rounded-2xl hover:bg-red-700 transition-all flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? <Loader2 className="animate-spin" size={20} /> : <span>Delete My Account</span>}
              </button>
            </div>
          )}

          {type === 'Currency' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                {currencies.map((curr) => (
                  <button
                    key={curr.value}
                    onClick={() => handleUpdateCurrency(curr.value)}
                    className={clsx(
                      "p-4 rounded-2xl border transition-all flex items-center justify-between",
                      (userStats?.currency === curr.value || (!userStats?.currency && curr.value === '$'))
                        ? "bg-gold/10 border-gold"
                        : "bg-main-text/5 border-main-text/10 hover:bg-main-text/10"
                    )}
                  >
                    <span className="font-bold text-main-text">{curr.label}</span>
                    {(userStats?.currency === curr.value || (!userStats?.currency && curr.value === '$')) && <Check size={16} className="text-gold" />}
                  </button>
                ))}
              </div>
              <button 
                onClick={onClose}
                className="w-full glass rounded-2xl py-4 font-bold text-muted-text hover:text-main-text transition-all"
              >
                Close
              </button>
            </div>
          )}

          {type === 'Custom Themes' && (
            <div className="space-y-6">
              {!userStats?.is_premium && (
                <div className="p-4 bg-premium-purple/10 border border-premium-purple/20 rounded-2xl flex items-start gap-3">
                  <Sparkles className="text-premium-purple shrink-0" size={18} />
                  <p className="text-xs text-muted-text">
                    Custom themes are exclusive to <span className="text-premium-purple font-bold">Premium</span> members. 
                    Upgrade to unlock Dark and Light themes!
                  </p>
                </div>
              )}
              
              <div className="space-y-4">
                {themes.map((theme) => (
                  <button
                    key={theme.id || 'default'}
                    onClick={() => {
                      if (userStats?.is_premium) {
                        handleSetTheme(theme.id);
                      }
                    }}
                    className={clsx(
                      "w-full flex items-center justify-between p-4 rounded-2xl border transition-all group",
                      (userStats?.current_theme === theme.id || (!userStats?.current_theme && theme.id === null))
                        ? "bg-main-text/10 border-gold shadow-[0_0_15px_rgba(212,175,55,0.2)]"
                        : "bg-main-text/5 border-main-text/10 hover:bg-main-text/10",
                      !userStats?.is_premium && theme.id !== null && "opacity-50 cursor-not-allowed"
                    )}
                  >
                    <div className="flex items-center gap-4">
                      <span className="font-bold text-main-text/90">{theme.name}</span>
                    </div>
                    {(userStats?.current_theme === theme.id || (!userStats?.current_theme && theme.id === null)) ? (
                      <Check className="text-gold" size={20} />
                    ) : (
                      (!userStats?.is_premium && theme.id !== null) ? <Sparkles size={16} className="text-premium-purple" /> : <Palette size={20} className="text-muted-text group-hover:text-main-text" />
                    )}
                  </button>
                ))}
              </div>

              {error && <p className="text-red-400 text-xs text-center">{error}</p>}

              <button 
                onClick={onClose}
                className="w-full glass rounded-2xl py-4 font-bold text-muted-text hover:text-main-text transition-all"
              >
                Close
              </button>
            </div>
          )}

          {type !== 'Personal Information' && type !== 'Security' && type !== 'Change Avatar' && type !== 'Delete Account' && type !== 'Custom Themes' && type !== 'Currency' && (
            <div className="space-y-4">
              <p className="text-muted-text">This feature is coming soon in the next major update!</p>
              <button 
                onClick={onClose}
                className="w-full bg-gold text-navy-900 font-bold py-4 rounded-2xl hover:opacity-90 transition-all"
              >
                Got it
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

function ProfileItem({ icon: Icon, label, value, onClick }: any) {
  return (
    <button 
      onClick={onClick}
      className="w-full flex items-center justify-between p-6 hover:bg-main-text/5 transition-all group text-left"
    >
      <div className="flex items-center space-x-4">
        <div className="p-3 rounded-xl bg-main-text/5 text-muted-text group-hover:text-gold group-hover:bg-gold/10 transition-all">
          <Icon size={20} />
        </div>
        <div>
          <p className="font-bold text-main-text/90">{label}</p>
          <p className="text-sm text-muted-text">{value}</p>
        </div>
      </div>
      <ChevronRight size={20} className="text-muted-text group-hover:text-main-text transition-colors" />
    </button>
  );
}


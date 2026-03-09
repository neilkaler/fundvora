import React, { useState } from 'react';
import { motion } from 'motion/react';
import { api } from '../services/api';
import { LogIn, UserPlus, Mail, Lock, User as UserIcon, Loader2, ArrowLeft } from 'lucide-react';

interface AuthProps {
  onAuthSuccess: (user: any, token: string) => void;
  onBack?: () => void;
}

export default function Auth({ onAuthSuccess, onBack }: AuthProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    username: '',
    display_name: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = isLogin 
        ? await api.auth.login({ email: formData.email, password: formData.password })
        : await api.auth.signup(formData);
      onAuthSuccess(res.user, res.token);
    } catch (err: any) {
      let msg = err.message || 'Authentication failed';
      // Final fallback to strip JSON brackets if they somehow still exist
      if (typeof msg === 'string' && msg.trim().startsWith('{"error":')) {
        try {
          const parsed = JSON.parse(msg);
          msg = parsed.error || msg;
        } catch {
          // ignore
        }
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md glass rounded-3xl p-8 md:p-10 relative"
      >
        {onBack && (
          <button 
            onClick={onBack}
            className="absolute top-8 left-8 text-muted-text hover:text-main-text transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
        )}
        <div className="text-center mb-10">
          <div className="flex items-center justify-center space-x-3 mb-4">
            <div className="w-10 h-10 flex items-center justify-center overflow-hidden">
              <img 
                src="/fundvora.png" 
                alt="Logo" 
                className="w-full h-full object-contain"
                onError={(e) => {
                  console.warn('Auth: Logo failed to load, using fallback');
                  (e.target as HTMLImageElement).src = 'https://picsum.photos/seed/fundvora/100/100';
                }}
                referrerPolicy="no-referrer"
              />
            </div>
            <h1 className="text-4xl font-display font-bold text-gradient-gold">FUNDVORA</h1>
          </div>
          <p className="text-muted-text">
            {isLogin ? 'Welcome back, future tycoon' : 'Start your financial journey today'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {!isLogin && (
            <>
              <div className="space-y-2">
                <div className="flex justify-between items-center ml-1">
                  <label className="text-sm font-medium text-main-text/80">Username</label>
                  <span className="text-[10px] text-gold/60 uppercase tracking-tighter">Cannot be changed later</span>
                </div>
                <div className="relative">
                  <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-text" size={18} />
                  <input
                    type="text"
                    required
                    className="w-full bg-main-text/5 border border-main-text/10 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:border-gold/50 transition-all text-main-text"
                    placeholder="Choose a username"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-main-text/80 ml-1">Display Name</label>
                <div className="relative">
                  <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-text" size={18} />
                  <input
                    type="text"
                    required
                    className="w-full bg-main-text/5 border border-main-text/10 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:border-gold/50 transition-all text-main-text"
                    placeholder="How should we call you?"
                    value={formData.display_name}
                    onChange={(e) => setFormData({ ...formData, display_name: e.target.value })}
                  />
                </div>
              </div>
            </>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium text-main-text/80 ml-1">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-text" size={18} />
              <input
                type="email"
                required
                className="w-full bg-main-text/5 border border-main-text/10 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:border-gold/50 transition-all text-main-text"
                placeholder="Enter your email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-main-text/80 ml-1">Password</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-text" size={18} />
              <input
                type="password"
                required
                className="w-full bg-main-text/5 border border-main-text/10 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:border-gold/50 transition-all text-main-text"
                placeholder="••••••••"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              />
            </div>
          </div>

          {error && (
            <motion.p 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-red-400 text-sm text-center"
            >
              {error}
            </motion.p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-gold to-orange-accent text-navy-900 font-bold py-4 rounded-2xl flex items-center justify-center space-x-2 hover:opacity-90 transition-all disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="animate-spin" size={20} />
            ) : (
              <>
                {isLogin ? <LogIn size={20} /> : <UserPlus size={20} />}
                <span>{isLogin ? 'Login' : 'Create Account'}</span>
              </>
            )}
          </button>
        </form>

        <div className="mt-8 text-center">
          <button
            onClick={() => setIsLogin(!isLogin)}
            className="text-muted-text hover:text-gold transition-colors text-sm"
          >
            {isLogin ? "Don't have an account? Sign up" : "Already have an account? Login"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

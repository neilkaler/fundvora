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
  const [step, setStep] = useState<'auth' | 'verify'>('auth');
  const [otp, setOtp] = useState('');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    username: '',
    display_name: '',
    currency: '$'
  });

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = isLogin 
        ? await api.auth.login({ email: formData.email, password: formData.password })
        : await api.auth.signup(formData);
      
      // If signup successful, Supabase might require email confirmation
      // If the user is returned but no session/token, it usually means confirmation is pending
      if (!isLogin && !res.token) {
        setStep('verify');
        return;
      }

      onAuthSuccess(res.user, res.token);
    } catch (err: any) {
      let msg = err.message || 'Authentication failed';
      
      // If login fails because email is not confirmed, switch to verify step
      if (isLogin && (msg.toLowerCase().includes('confirm') || msg.toLowerCase().includes('not confirmed'))) {
        setStep('verify');
        setError('Please enter the 6-digit code sent to your email.');
        setLoading(false);
        return;
      }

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

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) {
      setError('Please enter a valid 6-digit code.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.auth.verifyOtp(formData.email, otp, isLogin ? 'login' : 'signup');
      onAuthSuccess(res.user, res.token);
    } catch (err: any) {
      setError(err.message || 'Verification failed. Please check the code and try again.');
    } finally {
      setLoading(false);
    }
  };

  if (step === 'verify') {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md glass rounded-3xl p-8 md:p-10 relative"
        >
          <button 
            onClick={() => setStep('auth')}
            className="absolute top-8 left-8 text-muted-text hover:text-main-text transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
          
          <div className="text-center mb-10">
            <div className="w-16 h-16 bg-gold/10 rounded-2xl flex items-center justify-center mx-auto mb-6 text-gold">
              <Mail size={32} />
            </div>
            <h2 className="text-2xl font-display font-bold text-main-text mb-2">Verify your email</h2>
            <p className="text-muted-text text-sm">
              We've sent a 6-digit verification code to <br/>
              <span className="text-main-text font-medium">{formData.email}</span>
            </p>
          </div>

          <form onSubmit={handleVerifyOtp} className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-main-text/80 ml-1">Verification Code</label>
              <input
                type="text"
                maxLength={6}
                required
                className="w-full bg-main-text/5 border border-main-text/10 rounded-2xl py-4 text-center text-2xl font-bold tracking-[0.5em] focus:outline-none focus:border-gold/50 transition-all text-main-text"
                placeholder="000000"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              />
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
              disabled={loading || otp.length !== 6}
              className="w-full bg-gradient-to-r from-gold to-orange-accent text-navy-900 font-bold py-4 rounded-2xl flex items-center justify-center space-x-2 hover:opacity-90 transition-all disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="animate-spin" size={20} />
              ) : (
                <>
                  <Lock size={20} />
                  <span>Verify Code</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-8 text-center">
            <p className="text-muted-text text-sm mb-2">Didn't receive the code?</p>
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="text-gold hover:underline text-sm font-medium"
            >
              Resend Code
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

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

              <div className="space-y-2">
                <label className="text-sm font-medium text-main-text/80 ml-1">Preferred Currency</label>
                <div className="grid grid-cols-4 gap-2">
                  {currencies.map((curr) => (
                    <button
                      key={curr.value}
                      type="button"
                      onClick={() => setFormData({ ...formData, currency: curr.value })}
                      className={`py-3 rounded-xl border transition-all text-lg font-bold ${
                        formData.currency === curr.value
                          ? 'bg-gold/20 border-gold text-gold'
                          : 'bg-main-text/5 border-main-text/10 text-muted-text hover:border-gold/30'
                      }`}
                    >
                      {curr.value}
                    </button>
                  ))}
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

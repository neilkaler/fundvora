import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import fundvoraLogo from '../assets/fundvora.png';
import { api } from '../services/api';
import { LogIn, UserPlus, Mail, Lock, User as UserIcon, Loader2, ArrowLeft, Check, X, AlertCircle, Sparkles } from 'lucide-react';
import PasswordStrengthMeter from './Auth/PasswordStrengthMeter';
import { cn } from '../lib/utils';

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
  const [showReferralInput, setShowReferralInput] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    username: '',
    display_name: '',
    currency: '$',
    referral_code: ''
  });

  const [checkingEmail, setCheckingEmail] = useState(false);
  const [emailAvailable, setEmailAvailable] = useState<boolean | null>(null);
  const [checkingUsername, setCheckingUsername] = useState(false);
  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null);

  const [signUpStep, setSignUpStep] = useState(0);
  const signUpSteps = [
    { field: 'email', label: 'What is your email?', placeholder: 'Enter your email', type: 'email', icon: Mail },
    { field: 'password', label: 'Create a strong password', placeholder: '••••••••', type: 'password', icon: Lock },
    { field: 'username', label: 'Choose a unique username', placeholder: 'Choose a username', type: 'text', icon: UserIcon, sublabel: 'Cannot be changed later' },
    { field: 'display_name', label: 'How should we call you?', placeholder: 'Your display name', type: 'text', icon: UserIcon },
    { field: 'currency', label: 'Preferred Currency', type: 'select' },
    { field: 'referral_code', label: 'Have a referral code?', placeholder: 'Enter referral code (optional)', type: 'text', icon: UserPlus, optional: true }
  ];

  // Real-time email validation
  useEffect(() => {
    if (!isLogin && signUpStep === 0 && formData.email && formData.email.includes('@')) {
      const timer = setTimeout(async () => {
        setCheckingEmail(true);
        try {
          const available = await api.auth.checkEmailAvailability(formData.email);
          setEmailAvailable(available);
        } catch (err) {
          console.error('Email check error:', err);
        } finally {
          setCheckingEmail(false);
        }
      }, 500);
      return () => clearTimeout(timer);
    } else {
      setEmailAvailable(null);
    }
  }, [formData.email, isLogin, signUpStep]);

  // Real-time username validation
  useEffect(() => {
    if (!isLogin && signUpStep === 2 && formData.username && formData.username.length >= 3) {
      const timer = setTimeout(async () => {
        setCheckingUsername(true);
        try {
          const available = await api.auth.checkUsernameAvailability(formData.username);
          setUsernameAvailable(available);
        } catch (err) {
          console.error('Username check error:', err);
        } finally {
          setCheckingUsername(false);
        }
      }, 500);
      return () => clearTimeout(timer);
    } else {
      setUsernameAvailable(null);
    }
  }, [formData.username, isLogin, signUpStep]);

  const handleNextStep = async () => {
    const currentField = signUpSteps[signUpStep].field as keyof typeof formData;
    if (!signUpSteps[signUpStep].optional && !formData[currentField] && signUpSteps[signUpStep].type !== 'select') {
      setError('This field is required');
      return;
    }

    // Email validation at Step 0
    if (signUpStep === 0) {
      const email = formData.email.toLowerCase().trim();
      if (!email.includes('@')) {
        setError('Please enter a valid email');
        return;
      }

      setLoading(true);
      try {
        const available = await api.auth.checkEmailAvailability(email);
        setEmailAvailable(available);
        if (!available) {
          setError('This email is already registered');
          setLoading(false);
          return;
        }
      } catch (err) {
        console.error('Email check error:', err);
      } finally {
        setLoading(false);
      }
    }

    if (signUpStep === 1) {
      const password = formData.password;
      if (password.length < 8 || !/\d/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
        setError('Password must be at least 8 characters and include a number and a symbol');
        return;
      }
    }

    // Username validation at Step 2
    if (signUpStep === 2) {
      if (formData.username.length < 3) {
        setError('Username must be at least 3 characters');
        return;
      }

      setLoading(true);
      try {
        const available = await api.auth.checkUsernameAvailability(formData.username);
        setUsernameAvailable(available);
        if (!available) {
          setError('This username is already taken');
          setLoading(false);
          return;
        }
      } catch (err) {
        console.error('Username check error:', err);
      } finally {
        setLoading(false);
      }
    }

    setError('');
    if (signUpStep < signUpSteps.length - 1) {
      setSignUpStep(signUpStep + 1);
    } else {
      handleSubmit(new Event('submit') as any);
    }
  };

  const handlePrevStep = () => {
    if (signUpStep > 0) {
      setSignUpStep(signUpStep - 1);
      setError('');
    } else {
      setIsLogin(true);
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

  const handleSubmit = async (e: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = isLogin 
        ? await api.auth.login({ email: formData.email, password: formData.password })
        : await api.auth.signup(formData);
      
      if (!isLogin && !res.token) {
        setStep('verify');
        return;
      }

      onAuthSuccess(res.user, res.token);
    } catch (err: any) {
      let msg = err.message || 'Authentication failed';
      if (isLogin && (msg.toLowerCase().includes('confirm') || msg.toLowerCase().includes('not confirmed'))) {
        setStep('verify');
        setError('Please enter the 6-digit code sent to your email.');
        setLoading(false);
        return;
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
                src={fundvoraLogo} 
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

        {isLogin ? (
          <form onSubmit={handleSubmit} className="space-y-6">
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
                  <LogIn size={20} />
                  <span>Login</span>
                </>
              )}
            </button>
          </form>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={signUpStep}
              initial={{ x: 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -20, opacity: 0 }}
              className="space-y-6"
            >
              <div className="space-y-2">
                <div className="flex justify-between items-center ml-1">
                  <label className="text-sm font-medium text-main-text/80">{signUpSteps[signUpStep].label}</label>
                  {signUpSteps[signUpStep].sublabel && (
                    <span className="text-[10px] text-gold/60 uppercase tracking-tighter">{signUpSteps[signUpStep].sublabel}</span>
                  )}
                </div>
                
                {signUpSteps[signUpStep].type === 'select' ? (
                  <div className="relative">
                    <select
                      value={formData.currency}
                      onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                      className="w-full bg-main-text/5 border border-main-text/10 rounded-2xl py-4 px-4 focus:outline-none focus:border-gold/50 transition-all text-main-text appearance-none cursor-pointer"
                    >
                      {currencies.map((curr) => (
                        <option key={curr.value} value={curr.value} className="bg-navy-900 text-main-text">
                          {curr.label}
                        </option>
                      ))}
                    </select>
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-muted-text">
                      <ArrowLeft className="-rotate-90" size={18} />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="relative">
                      {signUpSteps[signUpStep].icon && React.createElement(signUpSteps[signUpStep].icon as any, { 
                        className: cn(
                          "absolute left-4 top-1/2 -translate-y-1/2 transition-colors",
                          (signUpStep === 0 && emailAvailable === false) || (signUpStep === 2 && usernameAvailable === false) ? "text-red-400" : "text-muted-text"
                        ), 
                        size: 18 
                      })}
                      <input
                        type={signUpSteps[signUpStep].type}
                        required={!signUpSteps[signUpStep].optional}
                        className={cn(
                          "w-full bg-main-text/5 border border-main-text/10 rounded-2xl py-4 pl-12 pr-12 focus:outline-none focus:border-gold/50 transition-all text-main-text",
                          signUpStep === 0 && emailAvailable === false && "border-red-500/50 focus:border-red-500",
                          signUpStep === 0 && emailAvailable === true && "border-emerald-500/50 focus:border-emerald-500",
                          signUpStep === 2 && usernameAvailable === false && "border-red-500/50 focus:border-red-500",
                          signUpStep === 2 && usernameAvailable === true && "border-emerald-500/50 focus:border-emerald-500"
                        )}
                        placeholder={signUpSteps[signUpStep].placeholder}
                        value={formData[signUpSteps[signUpStep].field as keyof typeof formData]}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (signUpSteps[signUpStep].field === 'email') {
                            setFormData({ ...formData, email: val.toLowerCase().trim() });
                          } else if (signUpSteps[signUpStep].field === 'username') {
                            setFormData({ ...formData, username: val.toLowerCase().replace(/[^a-z0-9_]/g, '') });
                          } else {
                            setFormData({ ...formData, [signUpSteps[signUpStep].field]: val });
                          }
                        }}
                        onKeyDown={(e) => e.key === 'Enter' && handleNextStep()}
                        autoFocus
                      />
                      <div className="absolute right-4 top-1/2 -translate-y-1/2">
                        {signUpStep === 0 && (
                          checkingEmail ? (
                            <Loader2 className="animate-spin text-gold" size={16} />
                          ) : emailAvailable === true ? (
                            <Check className="text-emerald-500" size={16} />
                          ) : emailAvailable === false ? (
                            <X className="text-red-500" size={16} />
                          ) : null
                        )}
                        {signUpStep === 2 && (
                          checkingUsername ? (
                            <Loader2 className="animate-spin text-gold" size={16} />
                          ) : usernameAvailable === true ? (
                            <Check className="text-emerald-500" size={16} />
                          ) : usernameAvailable === false ? (
                            <X className="text-red-500" size={16} />
                          ) : null
                        )}
                      </div>
                    </div>
                    {signUpStep === 1 && (
                      <PasswordStrengthMeter password={formData.password} />
                    )}
                    {signUpStep === 0 && emailAvailable === false && (
                      <p className="text-[10px] text-red-400 font-bold flex items-center gap-1 ml-1">
                        <AlertCircle size={10} />
                        This email is already registered
                      </p>
                    )}
                    {signUpStep === 2 && usernameAvailable === false && (
                      <p className="text-[10px] text-red-400 font-bold flex items-center gap-1 ml-1">
                        <AlertCircle size={10} />
                        This username is already taken
                      </p>
                    )}
                  </div>
                )}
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

              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="flex-1 bg-main-text/5 text-main-text font-bold py-4 rounded-2xl hover:bg-main-text/10 transition-all"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleNextStep}
                  disabled={loading}
                  className="flex-[2] bg-gradient-to-r from-gold to-orange-accent text-navy-900 font-bold py-4 rounded-2xl flex items-center justify-center space-x-2 hover:opacity-90 transition-all disabled:opacity-50"
                >
                  {loading ? (
                    <Loader2 className="animate-spin" size={20} />
                  ) : (
                    <span>{signUpStep === signUpSteps.length - 1 ? 'Create Account' : 'Continue'}</span>
                  )}
                </button>
              </div>
            </motion.div>
          </AnimatePresence>
        )}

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

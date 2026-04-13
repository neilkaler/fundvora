import React from 'react';
import { Check, X } from 'lucide-react';

interface PasswordStrengthMeterProps {
  password: string;
}

export default function PasswordStrengthMeter({ password }: PasswordStrengthMeterProps) {
  const requirements = [
    { label: 'At least 8 characters', met: password.length >= 8 },
    { label: 'Contains a number', met: /\d/.test(password) },
    { label: 'Contains a symbol', met: /[^A-Za-z0-9]/.test(password) },
  ];

  const strength = requirements.filter(r => r.met).length;
  
  const getStrengthLabel = () => {
    if (password.length === 0) return '';
    if (strength === 0) return 'Very Weak';
    if (strength === 1) return 'Weak';
    if (strength === 2) return 'Medium';
    return 'Strong';
  };

  const getStrengthColor = () => {
    if (strength === 0) return 'bg-red-500';
    if (strength === 1) return 'bg-orange-500';
    if (strength === 2) return 'bg-yellow-500';
    return 'bg-emerald-500';
  };

  return (
    <div className="space-y-3 mt-2">
      <div className="flex justify-between items-center">
        <span className="text-[10px] font-bold text-muted-text uppercase tracking-wider">Password Strength</span>
        <span className={`text-[10px] font-bold uppercase tracking-wider ${
          strength === 0 ? 'text-red-500' : 
          strength === 1 ? 'text-orange-500' : 
          strength === 2 ? 'text-yellow-500' : 
          'text-emerald-500'
        }`}>
          {getStrengthLabel()}
        </span>
      </div>
      
      <div className="flex gap-1 h-1">
        {[1, 2, 3].map((step) => (
          <div 
            key={step}
            className={`flex-1 rounded-full transition-all duration-500 ${
              strength >= step ? getStrengthColor() : 'bg-white/5'
            }`}
          />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-1.5 pt-1">
        {requirements.map((req, idx) => (
          <div key={idx} className="flex items-center gap-2">
            {req.met ? (
              <Check size={10} className="text-emerald-500" />
            ) : (
              <X size={10} className="text-red-500/50" />
            )}
            <span className={`text-[10px] ${req.met ? 'text-emerald-500/80' : 'text-muted-text/60'}`}>
              {req.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

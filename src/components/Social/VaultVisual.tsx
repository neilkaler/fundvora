import React from 'react';
import { motion } from 'framer-motion';
import { clsx } from 'clsx';
import { Plane, ShoppingBag, ShieldAlert, Users, Target, Lock, Coins } from 'lucide-react';

interface VaultVisualProps {
  percentage: number;
  type: string;
  isStruggling: boolean;
}

export const VaultVisual = ({ percentage, type, isStruggling }: VaultVisualProps) => {
  const getVaultColor = () => {
    if (isStruggling) return 'from-red-500 via-red-600 to-red-900';
    if (percentage >= 100) return 'from-gold via-yellow-400 to-amber-600';
    if (percentage >= 75) return 'from-emerald-400 via-emerald-500 to-emerald-700';
    if (percentage >= 50) return 'from-blue-400 via-blue-500 to-blue-700';
    if (percentage > 0) return 'from-slate-400 via-slate-500 to-slate-700';
    return 'from-slate-800 via-slate-900 to-black'; // Empty state
  };

  return (
    <div className="relative w-full aspect-square flex items-center justify-center mb-6">
      {/* Dynamic Glow Effect */}
      <motion.div 
        animate={{ 
          scale: percentage === 0 ? [1, 1.05, 1] : isStruggling ? [1, 1.1, 1] : [1, 1.2, 1],
          opacity: percentage === 0 ? [0.1, 0.2, 0.1] : isStruggling ? [0.3, 0.6, 0.3] : [0.2, 0.5, 0.2],
          filter: isStruggling ? ["blur(40px)", "blur(60px)", "blur(40px)"] : ["blur(30px)", "blur(50px)", "blur(30px)"]
        }}
        transition={{ duration: isStruggling ? 1 : 3, repeat: Infinity, ease: "easeInOut" }}
        className={clsx(
          "absolute inset-0 rounded-full",
          isStruggling ? "bg-red-600/40" : 
          percentage >= 100 ? "bg-gold/50" : 
          percentage > 0 ? "bg-emerald-400/30" : "bg-white/10"
        )}
      />

      {/* The Vault Body (3D Chest Look) */}
      <div className="relative w-40 h-40 flex flex-col items-center justify-center perspective-1000">
        {/* Lid */}
        <motion.div
          animate={{ 
            rotateX: percentage === 0 ? -60 : isStruggling ? [-5, 5, -5] : 0,
            y: percentage === 0 ? -15 : isStruggling ? [-2, 2, -2] : 0,
            scale: isStruggling ? 1.02 : 1
          }}
          transition={{ duration: isStruggling ? 0.2 : 2, repeat: isStruggling ? Infinity : 0 }}
          className={clsx(
            "absolute top-0 w-32 h-14 rounded-t-3xl bg-gradient-to-b border-x-4 border-t-4 border-white/30 z-30 shadow-[0_-10px_20px_rgba(0,0,0,0.5)]",
            getVaultColor()
          )}
          style={{ transformOrigin: 'bottom' }}
        >
          {/* Handle */}
          <div className="absolute top-2 left-1/2 -translate-x-1/2 w-10 h-3 bg-black/40 rounded-full border border-white/10" />
          
          {/* Shine effect on lid */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent skew-x-12 translate-x-[-100%] animate-[shine_3s_infinite]" />
        </motion.div>

        {/* Main Body */}
        <motion.div
          animate={isStruggling ? {
            x: [0, -3, 3, -3, 3, 0],
            rotate: [0, -2, 2, -2, 2, 0],
            filter: ["brightness(1)", "brightness(1.2)", "brightness(1)"]
          } : {
            scale: [1, 1.03, 1],
            y: [0, -2, 0]
          }}
          transition={isStruggling ? { duration: 0.4, repeat: Infinity } : { duration: 4, repeat: Infinity }}
          className={clsx(
            "relative w-32 h-28 rounded-b-3xl bg-gradient-to-br shadow-[0_20px_40px_rgba(0,0,0,0.6)] border-x-4 border-b-4 border-white/30 flex flex-col items-center justify-center overflow-hidden z-20",
            getVaultColor()
          )}
        >
          {/* Metal Texture Overlay */}
          <div className="absolute inset-0 opacity-30 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]" />
          
          {/* Progress Fill (Liquid/Glow Look) */}
          <motion.div 
            initial={{ height: 0 }}
            animate={{ height: `${Math.min(percentage, 100)}%` }}
            className={clsx(
              "absolute bottom-0 left-0 right-0 backdrop-blur-md transition-colors duration-1000",
              isStruggling ? "bg-red-500/40" : "bg-white/20"
            )}
          >
            {/* Liquid Surface Wave */}
            <motion.div 
              animate={{ 
                x: [-40, 40],
                opacity: [0.3, 0.6, 0.3]
              }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -top-3 left-[-50%] w-[200%] h-6 bg-white/20 blur-md rounded-[100%]"
            />
            
            {/* Bubbles for active vaults */}
            {percentage > 0 && (
              <div className="absolute inset-0 overflow-hidden">
                {[...Array(5)].map((_, i) => (
                  <motion.div
                    key={i}
                    animate={{
                      y: [100, -20],
                      opacity: [0, 1, 0],
                      x: [Math.random() * 100, Math.random() * 100]
                    }}
                    transition={{
                      duration: 2 + Math.random() * 2,
                      repeat: Infinity,
                      delay: Math.random() * 2
                    }}
                    className="absolute w-1 h-1 bg-white/40 rounded-full"
                  />
                ))}
              </div>
            )}
          </motion.div>

          {/* Coins visible for 1-25% */}
          {percentage > 0 && percentage <= 25 && (
            <div className="absolute bottom-4 flex gap-1 z-10">
              {[...Array(4)].map((_, i) => (
                <motion.div
                  key={i}
                  initial={{ y: 30, opacity: 0, rotate: Math.random() * 360 }}
                  animate={{ y: 0, opacity: 1 }}
                  className="w-5 h-5 bg-gradient-to-tr from-amber-600 to-gold rounded-full border border-amber-800 shadow-lg flex items-center justify-center"
                >
                  <div className="w-3 h-3 border border-white/20 rounded-full" />
                </motion.div>
              ))}
            </div>
          )}

          {/* More coins for higher progress */}
          {percentage > 25 && (
            <div className="absolute inset-0 flex items-end justify-center pb-6 z-10 pointer-events-none">
              <motion.div
                animate={{ 
                  y: [0, -5, 0],
                  rotate: [0, 5, -5, 0]
                }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <Coins className={clsx(
                  "drop-shadow-[0_0_10px_rgba(255,215,0,0.5)]",
                  isStruggling ? "text-red-200/60" : "text-gold"
                )} size={40} />
              </motion.div>
            </div>
          )}

          {/* Vault Icon based on type */}
          <motion.div 
            animate={isStruggling ? { scale: [1, 1.2, 1] } : {}}
            transition={{ duration: 0.5, repeat: Infinity }}
            className="relative z-10 text-white/90 drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] mt-6"
          >
            {type === 'Trip' && <Plane size={36} />}
            {type === 'Gear' && <ShoppingBag size={36} />}
            {type === 'Emergency' && <ShieldAlert size={36} />}
            {type === 'Squad' && <Users size={36} />}
            {(!type || type === 'Vault') && <Target size={36} />}
          </motion.div>

          {/* Lock Detail */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full border-4 border-white/40 flex items-center justify-center bg-black/60 backdrop-blur-xl z-40 shadow-inner">
            <Lock size={18} className={clsx(
              "transition-colors duration-500",
              percentage >= 100 ? "text-gold animate-pulse" : isStruggling ? "text-red-400" : "text-white"
            )} />
          </div>
        </motion.div>

        {/* Status Text for Empty/Struggling */}
        <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap">
          {percentage === 0 ? (
            <motion.span 
              animate={{ opacity: [0.3, 0.6, 0.3] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="text-[10px] font-black text-white/40 uppercase tracking-[0.4em]"
            >
              Potential
            </motion.span>
          ) : isStruggling ? (
            <motion.span 
              animate={{ scale: [1, 1.1, 1], color: ['#f87171', '#ef4444', '#f87171'] }}
              transition={{ duration: 0.5, repeat: Infinity }}
              className="text-[10px] font-black uppercase tracking-[0.2em]"
            >
              Struggling
            </motion.span>
          ) : percentage >= 100 ? (
            <span className="text-[10px] font-black text-gold uppercase tracking-[0.2em] animate-pulse">
              Completed
            </span>
          ) : null}
        </div>
      </div>

      {/* Floating Particles for high progress */}
      {(percentage >= 75 || isStruggling) && (
        <div className="absolute inset-0 pointer-events-none">
          {[...Array(12)].map((_, i) => (
            <motion.div
              key={i}
              animate={{
                y: isStruggling ? [0, 40] : [-20, -120],
                x: [0, (i % 2 === 0 ? 60 : -60) * (Math.random() + 0.5)],
                opacity: [0, 1, 0],
                scale: [0, isStruggling ? 1 : 2, 0],
                rotate: [0, 360]
              }}
              transition={{
                duration: isStruggling ? 1 : 2.5,
                repeat: Infinity,
                delay: i * 0.2
              }}
              className={clsx(
                "absolute left-1/2 top-1/2 w-2 h-2 rounded-full",
                isStruggling ? "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]" : "bg-gold shadow-[0_0_12px_rgba(212,175,55,0.9)]"
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
};

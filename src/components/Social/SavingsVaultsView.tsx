import React from 'react';
import { motion } from 'framer-motion';
import { Plus, Target, Calendar, ArrowRight, ShieldAlert, Coins } from 'lucide-react';
import { SavingsVault } from '../../types';
import { VaultVisual } from './VaultVisual';

interface SavingsVaultsViewProps {
  vaults: SavingsVault[];
  currency: string;
  onCreateVault: () => void;
  onContribute: (vault: SavingsVault) => void;
}

export const SavingsVaultsView = React.memo(({
  vaults,
  currency,
  onCreateVault,
  onContribute
}: SavingsVaultsViewProps) => {
  return (
    <div className="space-y-8 pb-32">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-display font-bold text-main-text">Savings Vaults</h2>
          <p className="text-muted-text">Lock away funds for your biggest goals</p>
        </div>
        <button 
          onClick={onCreateVault}
          className="px-6 py-3 bg-gold text-navy-900 font-bold rounded-xl hover:scale-105 transition-all flex items-center gap-2"
        >
          <Plus size={18} />
          New Vault
        </button>
      </div>

      {vaults.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {vaults.map((vault) => {
            const progress = (vault.current_amount / vault.target_amount) * 100;
            const isStruggling = vault.is_struggling || (progress < 20 && new Date(vault.deadline) < new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));
            
            return (
              <motion.div
                key={vault.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="relative p-8 rounded-[3rem] bg-navy-900/40 border border-white/5 hover:border-gold/30 transition-all group overflow-hidden"
              >
                {/* Background Glow */}
                <div className={`absolute -right-20 -top-20 w-64 h-64 blur-[100px] opacity-10 transition-opacity group-hover:opacity-20 ${isStruggling ? 'bg-red-500' : 'bg-gold'}`} />
                
                <VaultVisual 
                  percentage={progress} 
                  type={vault.type || 'Vault'} 
                  isStruggling={isStruggling} 
                />

                <div className="relative z-10 text-center">
                  <h3 className="text-2xl font-display font-bold text-main-text mb-2 group-hover:text-gold transition-colors">
                    {vault.name}
                  </h3>
                  
                  <div className="flex items-center justify-center gap-4 mb-6">
                    <div className="flex flex-col items-center">
                      <span className="text-[10px] font-bold text-muted-text uppercase tracking-widest mb-1">Target</span>
                      <span className="text-lg font-bold text-main-text">{currency}{vault.target_amount.toLocaleString()}</span>
                    </div>
                    <div className="w-px h-8 bg-white/10" />
                    <div className="flex flex-col items-center">
                      <span className="text-[10px] font-bold text-muted-text uppercase tracking-widest mb-1">Saved</span>
                      <span className="text-lg font-bold text-gold">{currency}{vault.current_amount.toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-xs font-bold mb-1">
                      <span className="text-muted-text uppercase tracking-widest">Progress</span>
                      <span className={isStruggling ? 'text-red-400' : 'text-gold'}>{Math.round(progress)}%</span>
                    </div>
                    <div className="w-full h-3 bg-white/5 rounded-full overflow-hidden border border-white/10 p-0.5">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(progress, 100)}%` }}
                        className={`h-full rounded-full shadow-[0_0_10px_rgba(255,215,0,0.3)] ${isStruggling ? 'bg-red-500' : 'bg-gold'}`}
                      />
                    </div>

                    <div className="flex items-center justify-center gap-2 text-[10px] font-bold text-muted-text uppercase tracking-widest">
                      <Calendar size={12} className="text-blue-400" />
                      Deadline: {new Date(vault.deadline).toLocaleDateString()}
                    </div>

                    <button 
                      onClick={() => onContribute(vault)}
                      className={`w-full py-4 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 shadow-lg ${
                        isStruggling 
                          ? 'bg-red-500 text-white hover:bg-red-600 shadow-red-500/20' 
                          : 'bg-gold text-navy-900 hover:scale-[1.02] shadow-gold/20'
                      }`}
                    >
                      <Coins size={18} />
                      Contribute
                      <ArrowRight size={18} />
                    </button>
                  </div>
                </div>

                {isStruggling && (
                  <div className="absolute top-6 right-6">
                    <motion.div
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{ duration: 1, repeat: Infinity }}
                      className="p-2 bg-red-500/20 rounded-full border border-red-500/30 text-red-400"
                    >
                      <ShieldAlert size={20} />
                    </motion.div>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="p-20 text-center bg-navy-900/40 rounded-[3rem] border border-dashed border-white/10">
          <Target className="mx-auto text-muted-text mb-6 opacity-20" size={64} />
          <h3 className="text-2xl font-display font-bold text-main-text mb-4">No Active Vaults</h3>
          <p className="text-muted-text max-w-md mx-auto mb-8">
            Vaults are the best way to save for long-term goals. Start your first one today and earn bonus XP!
          </p>
          <button 
            onClick={onCreateVault}
            className="px-8 py-4 bg-gold text-navy-900 font-bold rounded-2xl hover:scale-105 transition-all"
          >
            Create Your First Vault
          </button>
        </div>
      )}
    </div>
  );
});

import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, X, Download, Image as ImageIcon, Loader2, Check } from 'lucide-react';
const fundvoraLogo = 'https://humdpngflnkhmcnbhtvg.supabase.co/storage/v1/object/public/public-assets/fundvora.png';
import { toPng } from 'html-to-image';
import { toast } from 'sonner';
import { safeFetch } from '../../services/fetchUtils';

interface WeeklyRecapCardProps {
  recap: any;
  onClose: () => void;
  currency: string;
}

export const WeeklyRecapCard = ({ recap, onClose, currency }: WeeklyRecapCardProps) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [rotate, setRotate] = useState({ x: 0, y: 0 });
  const [shareStatus, setShareStatus] = useState<'idle' | 'downloading' | 'copying'>('idle');
  const [showCopyToast, setShowCopyToast] = useState(false);
  const captureRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isFlipped) return;
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateX = (y - centerY) / 10;
    const rotateY = (centerX - x) / 10;
    setRotate({ x: rotateX, y: rotateY });
  };

  const handleMouseLeave = () => {
    setRotate({ x: 0, y: 0 });
  };

  const handleDownload = async () => {
    if (!captureRef.current) return;
    setShareStatus('downloading');
    try {
      const dataUrl = await toPng(captureRef.current, { quality: 0.95, pixelRatio: 2 });
      const link = document.createElement('a');
      link.download = `finteens-recap-${recap.weekRange}.png`;
      link.href = dataUrl;
      link.click();
      toast.success('Recap downloaded!');
    } catch (err) {
      console.error('Error downloading recap:', err);
      toast.error('Failed to download recap');
    } finally {
      setShareStatus('idle');
    }
  };

  const handleCopyImage = async () => {
    if (!captureRef.current) return;
    setShareStatus('copying');
    try {
      const dataUrl = await toPng(captureRef.current, { quality: 0.95, pixelRatio: 2 });
      const response = await safeFetch(dataUrl);
      const blob = await response.blob();
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob })
      ]);
      setShowCopyToast(true);
      setTimeout(() => setShowCopyToast(false), 2000);
    } catch (err) {
      console.error('Error copying recap:', err);
      toast.error('Failed to copy image');
    } finally {
      setShareStatus('idle');
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-main-bg/90 backdrop-blur-md">
      <div className="w-full max-w-md relative">
        <motion.div
          className="relative w-full aspect-[3/4] cursor-pointer preserve-3d"
          animate={{ 
            rotateY: isFlipped ? 180 : rotate.y,
            rotateX: isFlipped ? 0 : rotate.x,
          }}
          transition={{ type: 'spring', stiffness: 260, damping: 20 }}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          onClick={() => setIsFlipped(!isFlipped)}
        >
          {/* Front Side */}
          <div 
            className="absolute inset-0 glass rounded-[3rem] p-8 border-2 border-gold/30 bg-gradient-to-br from-navy-950 via-navy-800 to-navy-950 flex flex-col items-center justify-center text-center shadow-2xl overflow-hidden"
            style={{ backfaceVisibility: 'hidden' }}
          >
            <div className="absolute -top-20 -left-20 w-40 h-40 bg-gold/20 rounded-full blur-3xl" />
            <div className="absolute -bottom-20 -right-20 w-40 h-40 bg-emerald-400/20 rounded-full blur-3xl" />
            
            <Trophy className="text-gold mb-6 relative z-10 drop-shadow-[0_0_15px_rgba(212,175,55,0.5)]" size={64} />
            <h3 className="text-3xl font-display font-bold text-main-text mb-2 relative z-10">Weekly Recap</h3>
            <p className="text-muted-text text-[10px] mb-8 relative z-10 font-bold tracking-widest uppercase">{recap.weekRange}</p>

            <div className="w-full space-y-6 relative z-10">
              <div className="flex flex-col items-center">
                <span className="text-[10px] font-bold text-gold uppercase tracking-[0.2em] mb-1">Weekly Savings</span>
                <span className="text-5xl font-display font-bold text-main-text drop-shadow-sm">
                  {currency}{recap.savings.toLocaleString()}
                </span>
                {recap.savings === 0 && (
                  <p className="text-[10px] text-muted-text mt-1">Log transactions to see your progress!</p>
                )}
              </div>
              <div className="flex justify-around w-full">
                <div className="text-center">
                  <span className="block text-[10px] font-bold text-muted-text uppercase tracking-widest mb-1">Duels</span>
                  <span className="text-xl font-display font-bold text-gold">{recap.duelsWon}</span>
                </div>
                <div className="text-center">
                  <span className="block text-[10px] font-bold text-muted-text uppercase tracking-widest mb-1">Rank</span>
                  <span className="text-xl font-display font-bold text-blue-400">#{recap.rank}</span>
                </div>
              </div>
            </div>

            <div className="mt-12 p-4 bg-white/5 rounded-2xl border border-white/10 relative z-10">
              <p className="text-[10px] text-muted-text italic">"Consistency is the key to wealth. You're crushing it!"</p>
            </div>
          </div>

          {/* Back Side */}
          <div 
            className="absolute inset-0 glass rounded-[3rem] p-8 border-2 border-gold/30 bg-navy-950 flex flex-col items-center justify-center text-center shadow-2xl overflow-hidden"
            style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
          >
            <div className="mb-6 relative group">
              <div className="absolute inset-0 bg-gold/20 blur-2xl rounded-full scale-150 opacity-50" />
              <img 
                src={fundvoraLogo} 
                alt="Logo" 
                className="w-32 h-32 object-contain relative z-10 drop-shadow-[0_0_15px_rgba(212,175,55,0.3)]" 
                onError={(e) => {
                  console.warn('WeeklyRecapCard: Logo failed to load, using fallback');
                  (e.target as HTMLImageElement).src = 'https://picsum.photos/seed/fundvora/200/200';
                }}
                referrerPolicy="no-referrer" 
              />
            </div>
            <h3 className="text-4xl font-display font-bold text-gold mb-2">Fundvora</h3>
            <p className="text-muted-text font-bold tracking-[0.2em] uppercase text-[10px]">{recap.weekRange}</p>
            
            <div className="absolute bottom-12 left-0 w-full flex flex-col items-center">
              <div className="w-12 h-1 bg-gold/30 rounded-full mb-2" />
              <p className="text-[8px] text-muted-text uppercase tracking-widest">Official Weekly Achievement</p>
            </div>
          </div>
        </motion.div>

        <div className="flex flex-col gap-4 mt-8">
          <div className="flex gap-4">
            <button 
              onClick={handleDownload}
              disabled={shareStatus !== 'idle'}
              className="flex-1 py-4 rounded-2xl bg-gold text-navy-900 font-bold hover:opacity-90 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {shareStatus === 'downloading' ? <Loader2 className="animate-spin" size={18} /> : <Download size={18} />}
              PNG
            </button>
            <button 
              onClick={handleCopyImage}
              disabled={shareStatus !== 'idle'}
              className="flex-1 py-4 rounded-2xl bg-emerald-500 text-white font-bold hover:opacity-90 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {shareStatus === 'copying' ? <Loader2 className="animate-spin" size={18} /> : <ImageIcon size={18} />}
              Copy Image
            </button>
          </div>
          <div className="flex gap-4">
            <button 
              onClick={onClose}
              className="w-full py-4 rounded-2xl bg-main-text/5 text-muted-text font-bold hover:bg-main-text/10 transition-all"
            >
              Close
            </button>
          </div>
        </div>

        {/* Hidden Capture Container */}
        <div className="fixed -left-[9999px] top-0">
          <div 
            ref={captureRef}
            className="w-[400px] p-10 bg-navy-950 flex flex-col items-center justify-center text-center overflow-hidden"
          >
            <div className="w-full glass rounded-[3rem] p-8 border-[3px] border-gold/50 bg-gradient-to-br from-navy-950 via-navy-800 to-navy-950 flex flex-col items-center justify-center text-center shadow-2xl relative overflow-hidden">
              <div className="absolute -top-20 -left-20 w-40 h-40 bg-gold/20 rounded-full blur-3xl" />
              <div className="absolute -bottom-20 -right-20 w-40 h-40 bg-emerald-400/20 rounded-full blur-3xl" />
              
              <Trophy className="text-gold mb-6 relative z-10 drop-shadow-[0_0_15px_rgba(212,175,55,0.5)]" size={64} />
              <h3 className="text-3xl font-display font-bold text-main-text mb-2 relative z-10">Weekly Recap</h3>
              <p className="text-muted-text text-[10px] mb-8 relative z-10 font-bold tracking-widest uppercase">{recap.weekRange}</p>

              <div className="w-full space-y-6 relative z-10">
                <div className="flex flex-col items-center">
                  <span className="text-[10px] font-bold text-gold uppercase tracking-[0.2em] mb-1">Weekly Savings</span>
                  <span className="text-5xl font-display font-bold text-main-text drop-shadow-sm">
                    {currency}{recap.savings.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-around w-full">
                  <div className="text-center">
                    <span className="block text-[10px] font-bold text-muted-text uppercase tracking-widest mb-1">Duels</span>
                    <span className="text-xl font-display font-bold text-gold">{recap.duelsWon}</span>
                  </div>
                  <div className="text-center">
                    <span className="block text-[10px] font-bold text-muted-text uppercase tracking-widest mb-1">Rank</span>
                    <span className="text-xl font-display font-bold text-blue-400">#{recap.rank}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <AnimatePresence>
          {showCopyToast && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="absolute bottom-24 left-1/2 -translate-x-1/2 bg-emerald-400 text-navy-900 px-6 py-3 rounded-2xl font-bold shadow-xl z-[110] flex items-center gap-2"
            >
              <Check size={18} />
              Copied to clipboard!
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

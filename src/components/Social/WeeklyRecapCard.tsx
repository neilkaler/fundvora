import React, { useState, useRef } from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform, useSpring } from 'motion/react';
import { Trophy, X, Download, Image as ImageIcon, Loader2, Check } from 'lucide-react';
const fundvoraLogo = 'https://humdpngflnkhmcnbhtvg.supabase.co/storage/v1/object/public/public-assets/fundvora.png';
import { toPng, toBlob } from 'html-to-image';
import { toast } from 'sonner';

interface WeeklyRecapCardProps {
  recap: any;
  onClose: () => void;
  currency: string;
}

export const WeeklyRecapCard = ({ recap, onClose, currency }: WeeklyRecapCardProps) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [shareStatus, setShareStatus] = useState<'idle' | 'downloading' | 'copying'>('idle');
  const [showCopyToast, setShowCopyToast] = useState(false);
  const captureRef = useRef<HTMLDivElement>(null);
  const rectRef = useRef<DOMRect | null>(null);

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const mouseOpacity = useMotionValue(0);

  // Smoother, more responsive spring config
  const springConfig = { stiffness: 150, damping: 20, mass: 0.5 };
  const mouseXSpring = useSpring(x, springConfig);
  const mouseYSpring = useSpring(y, springConfig);

  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], ["10deg", "-10deg"]);
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], ["-10deg", "10deg"]);

  const glareX = useTransform(mouseXSpring, [-0.5, 0.5], ["0%", "100%"]);
  const glareY = useTransform(mouseYSpring, [-0.5, 0.5], ["0%", "100%"]);
  const glareOpacity = useSpring(mouseOpacity, { stiffness: 200, damping: 30 });

  // Use a spring that reacts to isFlipped state
  const flipRotation = useSpring(0, { stiffness: 200, damping: 30 });
  
  React.useEffect(() => {
    flipRotation.set(isFlipped ? 180 : 0);
  }, [isFlipped, flipRotation]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!rectRef.current) {
      rectRef.current = e.currentTarget.getBoundingClientRect();
    }
    const rect = rectRef.current;
    const xPct = (e.clientX - rect.left) / rect.width - 0.5;
    const yPct = (e.clientY - rect.top) / rect.height - 0.5;
    x.set(xPct);
    y.set(yPct);
    mouseOpacity.set(0.5);
  };

  const handleMouseLeave = () => {
    rectRef.current = null;
    x.set(0);
    y.set(0);
    mouseOpacity.set(0);
  };

  const handleDownload = async () => {
    if (!captureRef.current) return;
    setShareStatus('downloading');
    try {
      const dataUrl = await toPng(captureRef.current, { quality: 0.95, pixelRatio: 2 });
      const link = document.createElement('a');
      link.download = `fundvora-recap-${recap.weekRange}.png`;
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
      const blob = await toBlob(captureRef.current, { quality: 0.95, pixelRatio: 2 });
      if (!blob) throw new Error('Failed to generate image blob');
      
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
    <div 
      className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-navy-950/95 backdrop-blur-2xl transition-all duration-500" 
      style={{ perspective: '1000px' }}
    >
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-gold/5 blur-[120px] rounded-full animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-emerald-500/5 blur-[120px] rounded-full animate-pulse text-delay-700" />
      </div>

      <div className="w-full max-w-sm relative flex flex-col items-center">
        <motion.div
          className="relative w-full aspect-[3/4] cursor-pointer group"
          style={{ 
            transformStyle: 'preserve-3d',
            rotateX,
            rotateY,
          }}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          onClick={() => setIsFlipped(!isFlipped)}
        >
          {/* Main Card Container with Flip */}
          <motion.div
            className="w-full h-full relative preserve-3d"
            initial={false}
            animate={{ rotateY: isFlipped ? 180 : 0 }}
            transition={{ type: 'spring', stiffness: 150, damping: 20 }}
            style={{ transformStyle: 'preserve-3d' }}
          >
            {/* Front Side */}
            <div 
              className="absolute inset-0 bg-navy-900 rounded-[2.5rem] border-2 border-gold/40 shadow-[0_0_50px_rgba(212,175,55,0.15)] overflow-hidden backface-hidden"
              style={{ 
                backfaceVisibility: 'hidden', 
                WebkitBackfaceVisibility: 'hidden',
                transformStyle: 'preserve-3d',
                transform: 'translateZ(1px)'
              }}
            >
              {/* Card Glare Effect */}
              <motion.div 
                style={{ 
                  background: `radial-gradient(circle at ${glareX} ${glareY}, rgba(255, 255, 255, 0.15) 0%, transparent 80%)`,
                  opacity: glareOpacity
                }}
                className="absolute inset-0 z-20 pointer-events-none"
              />

              {/* Decorative Background */}
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(212,175,55,0.15),transparent_70%)]" />
              <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')] opacity-20" />
              
              <div className="relative z-10 h-full flex flex-col p-8 pt-12 items-center text-center">
                <div style={{ transform: 'translateZ(60px)' }} className="mb-6 relative">
                  <div className="absolute inset-0 bg-gold/20 blur-3xl scale-150 animate-pulse rounded-full" />
                  <Trophy className="text-gold drop-shadow-[0_0_30px_rgba(212,175,55,0.6)] relative z-10" size={100} />
                </div>
                
                <div style={{ transform: 'translateZ(40px)' }}>
                  <h3 className="text-3xl font-display font-bold text-main-text mb-1 tracking-tight">Weekly Recap</h3>
                  <p className="text-gold/60 text-[10px] font-black tracking-[0.3em] uppercase mb-10">{recap.weekRange}</p>
                </div>

                <div className="w-full space-y-8 mt-auto" style={{ transform: 'translateZ(50px)' }}>
                  <div className="flex flex-col items-center">
                    <span className="text-[10px] font-black text-muted-text uppercase tracking-[0.2em] mb-1 opacity-60">Total Savings</span>
                    <span className="text-6xl font-display font-black text-white tracking-tighter drop-shadow-[0_4px_10px_rgba(0,0,0,0.5)]">
                      {currency}{recap.savings.toLocaleString()}
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3 w-full">
                    <div className="p-4 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-md shadow-xl">
                      <span className="block text-[9px] font-bold text-muted-text uppercase tracking-widest mb-1 opacity-50 text-left">Duels Won</span>
                      <span className="text-2xl font-display font-bold text-gold flex items-center justify-start gap-1">
                        {recap.duelsWon}
                      </span>
                    </div>
                    <div className="p-4 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-md shadow-xl">
                      <span className="block text-[9px] font-bold text-muted-text uppercase tracking-widest mb-1 opacity-50 text-left">Rank</span>
                      <span className="text-2xl font-display font-bold text-blue-400 flex items-center justify-start gap-1">
                        # {recap.rank}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-8 opacity-20">
                </div>
              </div>
            </div>

            {/* Back Side */}
            <div 
              className="absolute inset-0 bg-navy-900 rounded-[2.5rem] border-2 border-gold/40 shadow-[0_0_50px_rgba(212,175,55,0.15)] overflow-hidden backface-hidden"
              style={{ 
                backfaceVisibility: 'hidden', 
                WebkitBackfaceVisibility: 'hidden',
                transform: 'rotateY(180deg) translateZ(1px)',
                transformStyle: 'preserve-3d'
              }}
            >
              {/* Back side should have same decorative background as front for consistency */}
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(212,175,55,0.15),transparent_70%)] opacity-50" />
              <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')] opacity-10" />
              
              <div className="relative z-10 h-full flex flex-col items-center justify-between p-10 text-center">
                <div className="flex-1 flex flex-col items-center justify-center">
                  <div style={{ transform: 'translateZ(80px)' }} className="mb-6">
                    <img 
                      src={fundvoraLogo} 
                      alt="Logo" 
                      className="w-32 h-32 object-contain drop-shadow-[0_0_20px_rgba(212,175,55,0.4)]" 
                      referrerPolicy="no-referrer" 
                    />
                  </div>
                  
                  <div style={{ transform: 'translateZ(60px)' }}>
                    <div className="h-1 w-16 bg-gold mx-auto rounded-full mb-4 opacity-50" />
                  </div>
                </div>
                
                <div className="w-full pt-6 border-t border-white/5" style={{ transform: 'translateZ(40px)' }}>
                  <div className="flex justify-center items-center px-2">
                    <div className="text-center">
                      <p className="text-[9px] text-muted-text uppercase tracking-[0.3em] font-black opacity-40 mb-1">Issue Date</p>
                      <p className="text-xs text-main-text font-display font-bold uppercase tracking-widest">{new Date().toLocaleDateString()}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>

        <div className="flex flex-col gap-3 mt-8 w-full px-4" style={{ transform: 'translateZ(100px)' }}>
          <div className="grid grid-cols-2 gap-3 w-full">
            <button 
              onClick={handleDownload}
              disabled={shareStatus !== 'idle'}
              className="py-4 rounded-2xl bg-gold text-navy-900 font-bold hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-xl shadow-gold/10"
            >
              {shareStatus === 'downloading' ? <Loader2 className="animate-spin" size={18} /> : <Download size={18} />}
              Download
            </button>
            <button 
              onClick={handleCopyImage}
              disabled={shareStatus !== 'idle'}
              className="py-4 rounded-2xl bg-emerald-500 text-white font-bold hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-xl shadow-emerald-500/10"
            >
              {shareStatus === 'copying' ? <Loader2 className="animate-spin" size={18} /> : <ImageIcon size={18} />}
              Copy Image
            </button>
          </div>
          <button 
            onClick={onClose}
            className="w-full py-4 rounded-2xl bg-white/5 text-muted-text font-bold hover:bg-white/10 active:scale-[0.98] transition-all border border-white/10"
          >
            Close
          </button>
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

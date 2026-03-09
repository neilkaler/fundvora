import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmationModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  isDanger?: boolean;
}

export default function ConfirmationModal({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  isDanger = true
}: ConfirmationModalProps) {
  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCancel}
            className="absolute inset-0 bg-navy-900/80 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-sm glass rounded-3xl p-8 shadow-2xl border border-main-text/10"
          >
            <div className="flex items-center justify-between mb-6">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                isDanger ? 'bg-red-500/10 text-red-400' : 'bg-gold/10 text-gold'
              }`}>
                <AlertTriangle size={24} />
              </div>
              <button onClick={onCancel} className="p-2 hover:bg-main-text/10 rounded-full transition-colors text-muted-text/40 hover:text-main-text">
                <X size={20} />
              </button>
            </div>

            <h3 className="text-xl font-display font-bold mb-2 text-main-text">{title}</h3>
            <p className="text-muted-text text-sm mb-8 leading-relaxed">
              {message}
            </p>

            <div className="flex flex-col gap-3">
              <button
                onClick={onConfirm}
                className={`w-full py-3 rounded-2xl font-bold transition-all ${
                  isDanger 
                    ? 'bg-red-500 text-white hover:bg-red-600' 
                    : 'bg-gold text-navy-900 hover:opacity-90'
                }`}
              >
                {confirmLabel}
              </button>
              <button
                onClick={onCancel}
                className="w-full py-3 rounded-2xl font-bold text-muted-text/60 hover:text-main-text hover:bg-main-text/5 transition-all"
              >
                {cancelLabel}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}

import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Info, CheckCircle, AlertTriangle, AlertCircle } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type ToastType = 'info' | 'success' | 'warning' | 'error';

interface ToastProps {
  id: string;
  type?: ToastType;
  message: string;
  duration?: number;
  onClose: (id: string) => void;
}

const Toast = ({
  id,
  type = 'info',
  message,
  duration = 5000,
  onClose,
}: ToastProps) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose(id);
    }, duration);
    return () => clearTimeout(timer);
  }, [id, duration, onClose]);

  const icons = {
    info: <Info className="h-4 w-4 text-blue-400" />,
    success: <CheckCircle className="h-4 w-4 text-green-400" />,
    warning: <AlertTriangle className="h-4 w-4 text-yellow-400" />,
    error: <AlertCircle className="h-4 w-4 text-red-500" />,
  };

  const borders = {
    info: 'border-blue-500/20',
    success: 'border-green-500/20',
    warning: 'border-yellow-500/20',
    error: 'border-red-500/20',
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 20, scale: 0.9 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 20, scale: 0.9 }}
      className={cn(
        'group relative flex w-80 items-start gap-4 overflow-hidden rounded-lg border bg-[#0a0d14]/90 p-4 shadow-2xl glass-panel',
        borders[type]
      )}
    >
      <div className="flex-shrink-0 pt-0.5">{icons[type]}</div>
      <div className="flex-grow">
        <p className="text-xs font-medium text-slate-200">{message}</p>
      </div>
      <button
        onClick={() => onClose(id)}
        className="flex-shrink-0 text-slate-500 opacity-0 transition-opacity hover:text-white group-hover:opacity-100"
      >
        <X size={14} />
      </button>

      {/* Progress Bar */}
      <motion.div
        initial={{ width: '100%' }}
        animate={{ width: '0%' }}
        transition={{ duration: duration / 1000, ease: 'linear' }}
        className={cn(
          'absolute bottom-0 left-0 h-0.5 opacity-50',
          type === 'info' && 'bg-blue-500',
          type === 'success' && 'bg-green-500',
          type === 'warning' && 'bg-yellow-500',
          type === 'error' && 'bg-red-500'
        )}
      />
    </motion.div>
  );
};

export { Toast };

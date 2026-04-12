import React from 'react';
import { motion } from 'framer-motion';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ProgressBarProps {
  value?: number; // 0 to 100
  max?: number;
  variant?: 'blue' | 'cyan' | 'purple' | 'green' | 'red' | 'yellow';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  showValue?: boolean;
  indeterminate?: boolean;
}

const ProgressBar = ({
  value = 0,
  max = 100,
  variant = 'blue',
  size = 'sm',
  className,
  showValue = false,
  indeterminate = false,
}: ProgressBarProps) => {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);

  const sizes = {
    xs: 'h-0.5',
    sm: 'h-1.5',
    md: 'h-3',
    lg: 'h-5',
  };

  const variants = {
    blue: 'bg-blue-600 shadow-[0_0_10px_rgba(59,130,246,0.3)]',
    cyan: 'bg-cyan-500 shadow-[0_0_10px_rgba(34,211,238,0.3)]',
    purple: 'bg-purple-600 shadow-[0_0_10px_rgba(168,85,247,0.3)]',
    green: 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.3)]',
    red: 'bg-red-600 shadow-[0_0_10px_rgba(239,68,68,0.3)]',
    yellow: 'bg-yellow-500 shadow-[0_0_10px_rgba(234,179,8,0.3)]',
  };

  return (
    <div className={cn('w-full space-y-2', className)}>
      <div className="flex items-center justify-between">
        {showValue && !indeterminate && (
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">
            Progress: {Math.round(percentage)}%
          </span>
        )}
      </div>
      <div className={cn('relative w-full overflow-hidden rounded-full bg-white/5', sizes[size])}>
        {indeterminate ? (
          <motion.div
            initial={{ left: '-100%' }}
            animate={{ left: '100%' }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
            className={cn('absolute top-0 bottom-0 w-1/2 rounded-full', variants[variant])}
          />
        ) : (
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${percentage}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className={cn('h-full rounded-full transition-all', variants[variant])}
          />
        )}
      </div>
    </div>
  );
};

export { ProgressBar };

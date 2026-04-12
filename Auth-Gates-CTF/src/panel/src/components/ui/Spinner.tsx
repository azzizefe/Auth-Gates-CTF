import React from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface SpinnerProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'cyan' | 'purple' | 'blue' | 'white' | 'default';
  className?: string;
}

const Spinner = ({
  size = 'md',
  variant = 'default',
  className,
}: SpinnerProps) => {
  const sizes = {
    xs: 'h-3 w-3 border-[1.5px]',
    sm: 'h-4 w-4 border-2',
    md: 'h-6 w-6 border-2',
    lg: 'h-10 w-10 border-[3px]',
    xl: 'h-16 w-16 border-4',
  };

  const variants = {
    default: 'border-slate-500/20 border-t-slate-500',
    cyan: 'border-cyan-500/20 border-t-cyan-500',
    purple: 'border-purple-500/20 border-t-purple-500',
    blue: 'border-blue-500/20 border-t-blue-500',
    white: 'border-white/20 border-t-white',
  };

  return (
    <div
      className={cn(
        'animate-spin rounded-full transition-all',
        sizes[size],
        variants[variant],
        className
      )}
      role="status"
    >
      <span className="sr-only">Loading...</span>
    </div>
  );
};

export { Spinner };

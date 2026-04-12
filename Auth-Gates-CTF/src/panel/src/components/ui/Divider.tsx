import React from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface DividerProps {
  orientation?: 'horizontal' | 'vertical';
  className?: string;
  label?: string;
}

const Divider = ({
  orientation = 'horizontal',
  className,
  label,
}: DividerProps) => {
  if (orientation === 'vertical') {
    return (
      <div
        className={cn(
          'mx-4 h-full w-px self-stretch bg-gradient-to-b from-transparent via-white/5 to-transparent',
          className
        )}
      />
    );
  }

  return (
    <div className={cn('relative my-6 flex items-center', className)}>
      <div className="flex-grow border-t border-white/5" />
      {label && (
        <span className="mx-4 text-[10px] font-black uppercase tracking-[0.3em] text-slate-600">
          {label}
        </span>
      )}
      <div className="flex-grow border-t border-white/5" />
    </div>
  );
};

export { Divider };

import React from 'react';
import { Card } from '../ui/Card';
import { LucideIcon, ChevronRight } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface QuickActionProps {
  title: string;
  description: string;
  icon: LucideIcon;
  onClick: () => void;
  variant?: 'cyan' | 'purple' | 'blue' | 'red';
  className?: string;
}

const QuickAction = ({
  title,
  description,
  icon: Icon,
  onClick,
  variant = 'blue',
  className,
}: QuickActionProps) => {
  const variantColors = {
    blue: 'text-blue-400 group-hover:text-blue-300',
    cyan: 'text-cyan-400 group-hover:text-cyan-300',
    purple: 'text-purple-400 group-hover:text-purple-300',
    red: 'text-red-400 group-hover:text-red-300',
  };

  const bgGlows = {
    blue: 'group-hover:bg-blue-500/5 group-hover:border-blue-500/20',
    cyan: 'group-hover:bg-cyan-500/5 group-hover:border-cyan-500/20',
    purple: 'group-hover:bg-purple-500/5 group-hover:border-purple-500/20',
    red: 'group-hover:bg-red-500/5 group-hover:border-red-500/20',
  };

  return (
    <Card
      onClick={onClick}
      className={cn(
        'group cursor-pointer border-transparent transition-all active:scale-[0.98]',
        bgGlows[variant],
        className
      )}
    >
      <div className="flex items-center space-x-4">
        <div className={cn('rounded-lg bg-white/5 p-2.5 transition-colors group-hover:bg-white/10', variantColors[variant])}>
          <Icon size={18} />
        </div>
        <div className="flex-grow space-y-0.5">
          <h5 className="text-[10px] font-black uppercase tracking-[0.1em] text-white">
            {title}
          </h5>
          <p className="text-[9px] font-medium text-slate-500 group-hover:text-slate-400 transition-colors">
            {description}
          </p>
        </div>
        <ChevronRight size={14} className="text-slate-600 transition-transform group-hover:translate-x-1 group-hover:text-white" />
      </div>
    </Card>
  );
};

export { QuickAction };

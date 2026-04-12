import React from 'react';
import { Card } from '../ui/Card';
import { LucideIcon } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: {
    value: number;
    isUp: boolean;
  };
  variant?: 'cyan' | 'purple' | 'blue' | 'red' | 'green' | 'yellow';
  className?: string;
}

const StatCard = ({
  title,
  value,
  icon: Icon,
  trend,
  variant = 'blue',
  className,
}: StatCardProps) => {
  const variantColors = {
    blue: 'text-blue-500 bg-blue-500/10',
    cyan: 'text-cyan-400 bg-cyan-400/10',
    purple: 'text-purple-500 bg-purple-500/10',
    red: 'text-red-500 bg-red-500/10',
    green: 'text-green-500 bg-green-500/10',
    yellow: 'text-yellow-500 bg-yellow-500/10',
  };

  return (
    <Card className={cn('relative overflow-hidden group', className)}>
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
            {title}
          </p>
          <h3 className="text-2xl font-black text-white tracking-tight">
            {value}
          </h3>
          {trend && (
            <div className={cn(
              'flex items-center space-x-1 text-[10px] font-bold',
              trend.isUp ? 'text-green-400' : 'text-red-400'
            )}>
              <span>{trend.isUp ? '↑' : '↓'}</span>
              <span>{Math.abs(trend.value)}%</span>
              <span className="text-slate-600 font-normal ml-1">vs last scan</span>
            </div>
          )}
        </div>
        <div className={cn('rounded-xl p-3 transition-transform group-hover:scale-110 group-hover:rotate-6', variantColors[variant])}>
          <Icon size={20} />
        </div>
      </div>

      {/* Background Accent */}
      <div className={cn(
        'absolute -bottom-6 -right-6 h-24 w-24 rounded-full blur-[40px] opacity-20 transition-opacity group-hover:opacity-30',
        variant === 'blue' && 'bg-blue-500',
        variant === 'cyan' && 'bg-cyan-400',
        variant === 'purple' && 'bg-purple-500',
        variant === 'red' && 'bg-red-500',
        variant === 'green' && 'bg-green-500',
        variant === 'yellow' && 'bg-yellow-500'
      )} />
    </Card>
  );
};

export { StatCard };

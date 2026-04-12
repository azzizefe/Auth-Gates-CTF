import React from 'react';
import { Badge } from '../ui/Badge';
import { Shield, ShieldAlert, ShieldCheck } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface WafBadgeProps {
  provider?: string;
  isBypassed?: boolean;
  confidence?: number;
  className?: string;
}

const WafBadge = ({
  provider = 'Unknown WAF',
  isBypassed = false,
  confidence = 100,
  className,
}: WafBadgeProps) => {
  return (
    <div className={cn('inline-flex items-center space-x-2', className)}>
      <Badge
        variant={isBypassed ? 'success' : 'danger'}
        className={cn(
          'flex items-center gap-1.5 py-1 pr-3',
          !isBypassed && 'cyber-glow-red animate-flicker'
        )}
      >
        <div className="rounded-full bg-white/10 p-1">
          {isBypassed ? (
            <ShieldCheck size={10} className="text-green-400" />
          ) : (
            <ShieldAlert size={10} className="text-red-400" />
          )}
        </div>
        <span className="font-black">{provider}</span>
      </Badge>
      
      {confidence < 100 && (
        <span className="text-[8px] font-bold text-slate-600 uppercase tracking-tighter">
          {confidence}% CONFIDENCE
        </span>
      )}
    </div>
  );
};

export { WafBadge };

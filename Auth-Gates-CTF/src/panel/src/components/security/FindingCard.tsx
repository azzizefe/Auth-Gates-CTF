import React from 'react';
import { Card } from '../ui/Card';
import { SeverityBadge, type Severity } from './SeverityBadge';
import { Badge } from '../ui/Badge';
import { ExternalLink, Shield, Target, Clock } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface Finding {
  id: string;
  title: string;
  description: string;
  severity: Severity;
  cwe?: string;
  cvss?: number;
  timestamp: string;
  category: string;
}

interface FindingCardProps {
  finding: Finding;
  onClick?: () => void;
  className?: string;
}

const FindingCard = ({ finding, onClick, className }: FindingCardProps) => {
  return (
    <Card
      onClick={onClick}
      className={cn(
        'group cursor-pointer transition-all hover:bg-white/[0.04]',
        onClick && 'active:scale-[0.98]',
        className
      )}
    >
      <div className="flex flex-col space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-white group-hover:text-blue-400 transition-colors">
              {finding.title}
            </h4>
            <div className="flex items-center space-x-3">
              <SeverityBadge severity={finding.severity} />
              <Badge variant="ghost" className="text-[8px]">
                {finding.category}
              </Badge>
            </div>
          </div>
          <div className="text-right">
            {finding.cvss && (
              <div className="mb-1 text-[10px] font-black text-slate-500">
                CVSS <span className={cn(
                  finding.cvss >= 9 ? 'text-red-500' : 
                  finding.cvss >= 7 ? 'text-orange-500' : 
                  finding.cvss >= 4 ? 'text-yellow-500' : 'text-green-500'
                )}>{finding.cvss.toFixed(1)}</span>
              </div>
            )}
            <div className="flex items-center text-[8px] text-slate-600">
              <Clock size={10} className="mr-1" />
              {new Date(finding.timestamp).toLocaleTimeString()}
            </div>
          </div>
        </div>

        {/* Description */}
        <p className="line-clamp-2 text-xs text-slate-400 leading-relaxed">
          {finding.description}
        </p>

        {/* Footer Info */}
        <div className="flex items-center justify-between pt-2 border-t border-white/5">
          <div className="flex items-center space-x-4">
            {finding.cwe && (
              <div className="flex items-center space-x-1 text-[9px] font-bold text-slate-500">
                <Target size={11} className="text-blue-500/50" />
                <span>{finding.cwe}</span>
              </div>
            )}
            <div className="flex items-center space-x-1 text-[9px] font-bold text-slate-500">
              <Shield size={11} className="text-purple-500/50" />
              <span>ID: {finding.id.split('-')[0]}</span>
            </div>
          </div>
          <ExternalLink size={12} className="text-slate-600 transition-colors group-hover:text-blue-500" />
        </div>
      </div>
    </Card>
  );
};

export { FindingCard };
export type { Finding };

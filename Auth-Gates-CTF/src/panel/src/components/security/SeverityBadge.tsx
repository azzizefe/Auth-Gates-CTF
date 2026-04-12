import React from 'react';
import { Badge } from '../ui/Badge';

export type Severity = 'low' | 'medium' | 'high' | 'critical' | 'info';

interface SeverityBadgeProps {
  severity: Severity | string;
  className?: string;
}

const SeverityBadge = ({ severity, className }: SeverityBadgeProps) => {
  const normalized = severity?.toLowerCase() as Severity;

  const config: Record<Severity, { variant: any; label: string }> = {
    info: { variant: 'info', label: 'INFO' },
    low: { variant: 'success', label: 'LOW' },
    medium: { variant: 'warning', label: 'MEDIUM' },
    high: { variant: 'danger', label: 'HIGH' },
    critical: { variant: 'danger', label: 'CRITICAL' },
  };

  const { variant, label } = config[normalized] || { variant: 'ghost', label: normalized?.toUpperCase() || 'UNKNOWN' };

  return (
    <Badge 
      variant={variant} 
      className={cn(
        className,
        normalized === 'critical' && 'animate-pulse ring-1 ring-red-500/50'
      )}
    >
      {label}
    </Badge>
  );
};

// Helper function locally if needed or import from where it's defined
function cn(...inputs: any[]) {
    return inputs.filter(Boolean).join(' ');
}

export { SeverityBadge };

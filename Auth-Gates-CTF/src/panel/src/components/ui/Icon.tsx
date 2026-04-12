import React from 'react';
import { LucideIcon } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface IconProps extends React.SVGProps<SVGSVGElement> {
  icon: LucideIcon;
  variant?: 'cyan' | 'purple' | 'blue' | 'red' | 'green' | 'yellow' | 'default';
  size?: number;
}

const Icon = ({
  icon: LucideIcon,
  variant = 'default',
  size = 16,
  className,
  ...props
}: IconProps) => {
  const variants = {
    default: 'text-slate-500',
    cyan: 'text-cyan-400',
    purple: 'text-purple-400',
    blue: 'text-blue-500',
    red: 'text-red-500',
    green: 'text-green-500',
    yellow: 'text-yellow-500',
  };

  return (
    <LucideIcon
      size={size}
      className={cn(variants[variant], className)}
      {...props}
    />
  );
};

export { Icon };
export type { LucideIcon };

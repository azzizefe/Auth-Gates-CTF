import React from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface GridProps extends React.HTMLAttributes<HTMLDivElement> {
  cols?: number | { sm?: number, md?: number, lg?: number, xl?: number };
  gap?: number;
}

const Grid = ({
  className,
  cols = 1,
  gap = 6,
  ...props
}: GridProps) => {
  const getColClass = () => {
    if (typeof cols === 'number') return `grid-cols-${cols}`;
    
    const classes = [];
    if (cols.sm) classes.push(`sm:grid-cols-${cols.sm}`);
    if (cols.md) classes.push(`md:grid-cols-${cols.md}`);
    if (cols.lg) classes.push(`lg:grid-cols-${cols.lg}`);
    if (cols.xl) classes.push(`xl:grid-cols-${cols.xl}`);
    return classes.join(' ');
  };

  return (
    <div
      className={cn(
        'grid',
        getColClass(),
        `gap-${gap}`,
        className
      )}
      {...props}
    />
  );
};

export { Grid };

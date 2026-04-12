import React from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface FlexProps extends React.HTMLAttributes<HTMLDivElement> {
  direction?: 'row' | 'col';
  justify?: 'start' | 'end' | 'center' | 'between' | 'around';
  align?: 'start' | 'end' | 'center' | 'baseline' | 'stretch';
  gap?: number;
}

const Flex = ({
  className,
  direction = 'row',
  justify = 'start',
  align = 'center',
  gap = 4,
  ...props
}: FlexProps) => {
  const directions = {
    row: 'flex-row',
    col: 'flex-col',
  };

  const justifies = {
    start: 'justify-start',
    end: 'justify-end',
    center: 'justify-center',
    between: 'justify-between',
    around: 'justify-around',
  };

  const aligns = {
    start: 'items-start',
    end: 'items-end',
    center: 'items-center',
    baseline: 'items-baseline',
    stretch: 'items-stretch',
  };

  return (
    <div
      className={cn(
        'flex',
        directions[direction],
        justifies[justify],
        aligns[align],
        `gap-${gap}`,
        className
      )}
      {...props}
    />
  );
};

export { Flex };

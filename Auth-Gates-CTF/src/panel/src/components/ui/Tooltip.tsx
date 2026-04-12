import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface TooltipProps {
  content: React.ReactNode;
  children: React.ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right';
  className?: string;
  delay?: number;
}

const Tooltip = ({
  content,
  children,
  position = 'top',
  className,
  delay = 0.2,
}: TooltipProps) => {
  const [isVisible, setIsVisible] = useState(false);

  const positions = {
    top: '-translate-x-1/2 -translate-y-full mb-2 left-1/2 top-0',
    bottom: '-translate-x-1/2 translate-y-full mt-2 left-1/2 bottom-0',
    left: '-translate-x-full -translate-y-1/2 mr-2 top-1/2 left-0',
    right: 'translate-x-full -translate-y-1/2 ml-2 top-1/2 right-0',
  };

  const arrows = {
    top: 'left-1/2 -translate-x-1/2 top-full border-t-[#0a0d14] border-x-transparent border-b-transparent',
    bottom: 'left-1/2 -translate-x-1/2 bottom-full border-b-[#0a0d14] border-x-transparent border-t-transparent',
    left: 'top-1/2 -translate-y-1/2 left-full border-l-[#0a0d14] border-y-transparent border-r-transparent',
    right: 'top-1/2 -translate-y-1/2 right-full border-r-[#0a0d14] border-y-transparent border-l-transparent',
  };

  return (
    <div
      className="relative inline-block"
      onMouseEnter={() => setIsVisible(true)}
      onMouseLeave={() => setIsVisible(false)}
    >
      {children}
      <AnimatePresence>
        {isVisible && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.1, delay }}
            className={cn(
              'absolute z-[1000] w-max max-w-xs whitespace-normal rounded-md border border-white/5 bg-[#0a0d14] px-3 py-2 text-[10px] font-medium text-slate-300 shadow-xl glass-panel',
              positions[position],
              className
            )}
          >
            {content}
            <div className={cn('absolute border-[4px]', arrows[position])} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export { Tooltip };

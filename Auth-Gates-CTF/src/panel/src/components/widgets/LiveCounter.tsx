import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface LiveCounterProps {
  value: number;
  className?: string;
  label?: string;
}

const LiveCounter = ({ value, className, label }: LiveCounterProps) => {
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    setDisplayValue(value);
  }, [value]);

  const digits = displayValue.toString().split('');

  return (
    <div className={cn('flex flex-col space-y-1', className)}>
      {label && (
        <span className="text-[10px] font-black uppercase tracking-widest text-slate-600">
          {label}
        </span>
      )}
      <div className="flex overflow-hidden font-mono text-3xl font-black text-white">
        <AnimatePresence mode="popLayout" initial={false}>
          {digits.map((digit, idx) => (
            <motion.span
              key={`${idx}-${digit}`}
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -20, opacity: 0 }}
              transition={{ type: 'spring', damping: 15, stiffness: 200 }}
              className="inline-block"
            >
              {digit}
            </motion.span>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};

export { LiveCounter };

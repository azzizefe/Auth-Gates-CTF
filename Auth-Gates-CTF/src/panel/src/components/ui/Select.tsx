import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Check, X } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface Option {
  label: string;
  value: string | number;
}

interface SelectProps {
  options: Option[];
  value?: string | number | (string | number)[];
  onChange: (value: any) => void;
  placeholder?: string;
  label?: string;
  multiple?: boolean;
  className?: string;
  disabled?: boolean;
}

const Select = ({
  options,
  value,
  onChange,
  placeholder = 'Select option...',
  label,
  multiple = false,
  className,
  disabled = false,
}: SelectProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (option: Option) => {
    if (multiple) {
      const currentValues = Array.isArray(value) ? value : [];
      if (currentValues.includes(option.value)) {
        onChange(currentValues.filter((v) => v !== option.value));
      } else {
        onChange([...currentValues, option.value]);
      }
    } else {
      onChange(option.value);
      setIsOpen(false);
    }
  };

  const getLabel = () => {
    if (multiple) {
      const currentValues = Array.isArray(value) ? value : [];
      if (currentValues.length === 0) return placeholder;
      return `${currentValues.length} selected`;
    }
    const selectedOption = options.find((o) => o.value === value);
    return selectedOption ? selectedOption.label : placeholder;
  };

  return (
    <div className={cn('relative w-full space-y-1.5', className)} ref={containerRef}>
      {label && (
        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">
          {label}
        </label>
      )}
      
      <button
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={cn(
          'flex h-10 w-full items-center justify-between rounded-lg border border-white/5 bg-white/5 px-4 text-xs transition-all hover:bg-white/10 glass-panel',
          isOpen && 'border-blue-500/50 ring-1 ring-blue-500/20',
          disabled && 'opacity-50 cursor-not-allowed'
        )}
      >
        <span className={cn('truncate', !value && 'text-slate-500')}>
          {getLabel()}
        </span>
        <ChevronDown className={cn('h-4 w-4 text-slate-500 transition-transform duration-200', isOpen && 'rotate-180')} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute z-50 mt-2 w-full overflow-hidden rounded-lg border border-white/5 bg-[#0a0d14] shadow-2xl glass-panel"
          >
            <div className="max-h-60 overflow-y-auto p-1 scrollbar-thin">
              {options.map((option) => {
                const isSelected = multiple 
                  ? (Array.isArray(value) && value.includes(option.value))
                  : value === option.value;
                
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleSelect(option)}
                    className={cn(
                      'flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-xs transition-colors hover:bg-white/5',
                      isSelected && 'bg-blue-600/10 text-blue-400'
                    )}
                  >
                    <span>{option.label}</span>
                    {isSelected && <Check className="h-3 w-3" />}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export { Select };

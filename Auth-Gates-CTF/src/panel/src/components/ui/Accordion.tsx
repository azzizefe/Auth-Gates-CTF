import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface AccordionItemProps {
  id: string;
  title: React.ReactNode;
  children: React.ReactNode;
  isOpen: boolean;
  onToggle: (id: string) => void;
  className?: string;
  titleClassName?: string;
}

const AccordionItem = ({
  id,
  title,
  children,
  isOpen,
  onToggle,
  className,
  titleClassName,
}: AccordionItemProps) => {
  return (
    <div className={cn('border-b border-white/5 last:border-0', className)}>
      <button
        onClick={() => onToggle(id)}
        className={cn(
          'flex w-full items-center justify-between py-4 text-left transition-colors hover:text-white',
          isOpen ? 'text-white' : 'text-slate-400',
          titleClassName
        )}
      >
        <div className="flex-grow text-xs font-black uppercase tracking-widest">{title}</div>
        <ChevronDown
          className={cn('h-4 w-4 transform transition-transform duration-200', isOpen && 'rotate-180')}
        />
      </button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="pb-4 pt-1 text-xs text-slate-400 leading-relaxed">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

interface AccordionProps {
  items: { id: string; title: React.ReactNode; content: React.ReactNode }[];
  allowMultiple?: boolean;
  className?: string;
}

const Accordion = ({ items, allowMultiple = false, className }: AccordionProps) => {
  const [openIds, setOpenIds] = useState<string[]>([]);

  const handleToggle = (id: string) => {
    if (allowMultiple) {
      setOpenIds(openIds.includes(id) ? openIds.filter((idx) => idx !== id) : [...openIds, id]);
    } else {
      setOpenIds(openIds.includes(id) ? [] : [id]);
    }
  };

  return (
    <div className={cn('flex flex-col rounded-xl border border-white/5 bg-white/[0.02] px-6', className)}>
      {items.map((item) => (
        <AccordionItem
          key={item.id}
          id={item.id}
          title={item.title}
          isOpen={openIds.includes(item.id)}
          onToggle={handleToggle}
        >
          {item.content}
        </AccordionItem>
      ))}
    </div>
  );
};

export { Accordion };

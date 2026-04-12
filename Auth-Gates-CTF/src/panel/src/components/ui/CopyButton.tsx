import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface CopyButtonProps {
  value: string;
  className?: string;
  size?: number;
}

const CopyButton = ({ value, className, size = 14 }: CopyButtonProps) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  return (
    <button
      onClick={handleCopy}
      className={cn(
        'flex items-center space-x-2 rounded-md border border-white/5 bg-white/5 p-2 text-slate-400 transition-all hover:bg-white/10 hover:text-white',
        copied && 'border-green-500/30 bg-green-500/10 text-green-400',
        className
      )}
      title="Copy to clipboard"
    >
      {copied ? <Check size={size} /> : <Copy size={size} />}
    </button>
  );
};

export { CopyButton };

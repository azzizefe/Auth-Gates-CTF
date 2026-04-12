import React from 'react';
import { CopyButton } from './CopyButton';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface CodeBlockProps {
  code: string;
  language?: string;
  showLineNumbers?: boolean;
  maxHeight?: string;
  className?: string;
}

const CodeBlock = ({
  code,
  language,
  showLineNumbers = false,
  maxHeight = '400px',
  className,
}: CodeBlockProps) => {
  const lines = code.trim().split('\n');

  return (
    <div className={cn('group relative overflow-hidden rounded-xl border border-white/5 bg-[#05070a] glass-panel', className)}>
      {language && (
        <div className="absolute top-0 right-12 z-10 rounded-bl-lg bg-white/5 px-2 py-1 text-[10px] font-black uppercase tracking-widest text-slate-500">
          {language}
        </div>
      )}
      <div className="absolute top-2 right-2 z-10 opacity-0 transition-opacity group-hover:opacity-100">
        <CopyButton value={code} size={12} />
      </div>

      <div
        className="overflow-auto scrollbar-thin p-6"
        style={{ maxHeight }}
      >
        <pre className="flex text-xs leading-relaxed font-mono">
          {showLineNumbers && (
            <div className="mr-6 select-none text-right text-slate-700">
              {lines.map((_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>
          )}
          <code className="text-slate-300">
            {lines.map((line, i) => (
              <div key={i} className="whitespace-pre">
                {line || ' '}
              </div>
            ))}
          </code>
        </pre>
      </div>

      {/* Cyber Accents */}
      <div className="absolute bottom-0 left-0 h-[1px] w-full bg-gradient-to-r from-blue-500/20 via-transparent to-transparent" />
    </div>
  );
};

export { CodeBlock };

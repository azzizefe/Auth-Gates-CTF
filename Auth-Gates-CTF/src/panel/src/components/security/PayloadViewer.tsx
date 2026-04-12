import React from 'react';
import { CodeBlock } from '../ui/CodeBlock';
import { Badge } from '../ui/Badge';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface PayloadViewerProps {
  payload: any;
  title?: string;
  className?: string;
}

const PayloadViewer = ({ payload, title = 'Payload', className }: PayloadViewerProps) => {
  const isString = typeof payload === 'string';
  let formatted = payload;
  let language = 'text';

  try {
    if (isString) {
      if (payload.trim().startsWith('{') || payload.trim().startsWith('[')) {
        formatted = JSON.stringify(JSON.parse(payload), null, 2);
        language = 'json';
      } else if (payload.trim().startsWith('<')) {
        language = 'html';
      }
    } else {
      formatted = JSON.stringify(payload, null, 2);
      language = 'json';
    }
  } catch (e) {
    // Keep as is
  }

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex items-center justify-between">
        <h6 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">{title}</h6>
        <Badge variant={language === 'json' ? 'cyan' : 'ghost'} className="text-[8px]">{language.toUpperCase()}</Badge>
      </div>
      <CodeBlock 
        code={formatted} 
        language={language} 
        showLineNumbers 
        maxHeight="500px"
      />
    </div>
  );
};

export { PayloadViewer };

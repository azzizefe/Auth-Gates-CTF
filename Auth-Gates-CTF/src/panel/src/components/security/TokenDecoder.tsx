import React, { useMemo } from 'react';
import { CodeBlock } from '../ui/CodeBlock';
import { Badge } from '../ui/Badge';
import { Key } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface TokenDecoderProps {
  token: string;
  className?: string;
}

const TokenDecoder = ({ token, className }: TokenDecoderProps) => {
  const decoded = useMemo(() => {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return null;

      const header = JSON.parse(atob(parts[0]));
      const payload = JSON.parse(atob(parts[1]));
      
      return { header, payload, signature: parts[2] };
    } catch (e) {
      return null;
    }
  }, [token]);

  if (!decoded) {
    return (
      <div className={cn('rounded-xl border border-dashed border-red-500/20 bg-red-500/5 p-8 text-center', className)}>
        <p className="text-[10px] font-black uppercase tracking-widest text-red-400">Invalid JWT Token Structure</p>
      </div>
    );
  }

  return (
    <div className={cn('space-y-6', className)}>
      <div className="flex items-center space-x-2">
        <Key size={14} className="text-purple-400" />
        <h5 className="text-[10px] font-black uppercase tracking-widest text-slate-300">JWT Decoder</h5>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <Badge variant="ghost" className="text-[8px] bg-purple-500/10 text-purple-400 border-purple-500/20">HEADER</Badge>
          <CodeBlock 
            code={JSON.stringify(decoded.header, null, 2)} 
            language="json" 
            className="border-purple-500/10"
          />
        </div>
        <div className="space-y-2">
          <Badge variant="ghost" className="text-[8px] bg-cyan-500/10 text-cyan-400 border-cyan-500/20">PAYLOAD</Badge>
          <CodeBlock 
            code={JSON.stringify(decoded.payload, null, 2)} 
            language="json" 
            className="border-cyan-500/10"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Badge variant="ghost" className="text-[8px] bg-pink-500/10 text-pink-400 border-pink-500/20">SIGNATURE</Badge>
        <div className="rounded-lg border border-pink-500/10 bg-pink-500/5 p-4 font-mono text-[10px] text-slate-500 break-all">
          {decoded.signature}
        </div>
      </div>
    </div>
  );
};

export { TokenDecoder };

import React, { useRef, useState, useEffect } from 'react';
import { motion } from 'framer-motion';

interface AuditEntry {
    id: string;
    msg: string;
    type: string;
    time: string;
}

interface VirtualAuditLogProps {
    logs: AuditEntry[];
}

const VirtualAuditLog: React.FC<VirtualAuditLogProps> = ({ logs }) => {
    const parentRef = useRef<HTMLDivElement>(null);
    const [scrollTop, setScrollTop] = useState(0);

    const itemHeight = 36; // Constant height for rows
    const viewportHeight = 300; // Fixed height container
    const buffer = 5;

    const visibleItems = Math.ceil(viewportHeight / itemHeight);
    const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - buffer);
    const endIndex = Math.min(logs.length, startIndex + visibleItems + 2 * buffer);

    const items = logs.slice(startIndex, endIndex).map((log, i) => ({
        ...log,
        index: startIndex + i
    }));

    useEffect(() => {
        const handleScroll = () => {
            if (parentRef.current) {
                setScrollTop(parentRef.current.scrollTop);
            }
        };

        const current = parentRef.current;
        current?.addEventListener('scroll', handleScroll);
        return () => current?.removeEventListener('scroll', handleScroll);
    }, []);

    const getTypeColor = (type: string) => {
        switch (type) {
            case 'success': return 'text-green-500';
            case 'warning': return 'text-yellow-500';
            case 'error': return 'text-red-500';
            default: return 'text-blue-400';
        }
    };

    return (
        <div 
            ref={parentRef}
            className="flex-1 overflow-auto bg-[#0a0d14]/50 border border-white/5 rounded-xl font-mono text-[11px] custom-scrollbar"
            style={{ height: viewportHeight }}
        >
            <div 
                className="relative w-full" 
                style={{ height: logs.length * itemHeight }}
            >
                {items.map((log) => (
                    <div
                        key={log.id}
                        className="absolute left-0 w-full px-4 border-b border-white/5 flex items-center gap-4 group hover:bg-white/5 transition-colors"
                        style={{ 
                            height: itemHeight, 
                            top: log.index * itemHeight 
                        }}
                    >
                        <span className="text-slate-600 w-16 shrink-0 font-bold">{log.time}</span>
                        <span className={`uppercase font-black px-1.5 py-0.5 rounded text-[9px] border border-current opacity-60 ${getTypeColor(log.type)}`}>
                            {log.type}
                        </span>
                        <span className="text-slate-300 truncate group-hover:text-white transition-colors">
                            {log.msg}
                        </span>
                    </div>
                ))}
            </div>
            
            {logs.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full text-slate-600 gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-slate-800 animate-pulse"></div>
                    <span className="uppercase tracking-widest text-[9px] font-black">Waiting for interception...</span>
                </div>
            )}
        </div>
    );
};

export default VirtualAuditLog;

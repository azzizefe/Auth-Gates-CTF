import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Terminal, Shield, Activity, Target, Zap } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type ActivityType = 'probe' | 'finding' | 'waf' | 'system' | 'ml';

interface ActivityItem {
  id: string;
  type: ActivityType;
  message: string;
  timestamp: string;
  meta?: string;
}

interface ActivityFeedProps {
  activities: ActivityItem[];
  className?: string;
}

const ActivityFeed = ({ activities, className }: ActivityFeedProps) => {
  const icons = {
    probe: <Target size={14} className="text-blue-400" />,
    finding: <Shield size={14} className="text-red-500" />,
    waf: <Shield size={14} className="text-yellow-500" />,
    system: <Terminal size={14} className="text-slate-500" />,
    ml: <Zap size={14} className="text-purple-400" />,
  };

  return (
    <div className={cn('flex flex-col space-y-3', className)}>
      <div className="flex items-center space-x-2 px-2">
        <Activity size={12} className="text-cyan-400" />
        <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Live Telemetry Feed</h5>
      </div>
      
      <div className="space-y-1 overflow-y-auto pr-2 scrollbar-thin max-h-[400px]">
        <AnimatePresence initial={false}>
          {activities.map((item) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="group flex items-start space-x-3 rounded-lg p-2 transition-colors hover:bg-white/[0.03]"
            >
              <div className="mt-0.5 flex-shrink-0">{icons[item.type]}</div>
              <div className="flex flex-grow flex-col space-y-0.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-medium text-slate-300">
                    {item.message}
                  </span>
                  <span className="text-[8px] font-bold text-slate-600">
                    {new Date(item.timestamp).toLocaleTimeString([], { hour12: false })}
                  </span>
                </div>
                {item.meta && (
                  <span className="font-mono text-[9px] text-slate-500 group-hover:text-cyan-500/50 transition-colors">
                    [{item.meta}]
                  </span>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <div className="flex items-center justify-center pt-2 border-t border-white/5">
        <span className="text-[8px] font-black animate-pulse text-cyan-500/50 uppercase tracking-widest">
           Monitoring active stream...
        </span>
      </div>
    </div>
  );
};

export { ActivityFeed };
export type { ActivityItem };

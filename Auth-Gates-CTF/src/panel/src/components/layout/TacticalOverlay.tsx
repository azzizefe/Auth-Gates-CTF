import React from 'react';
import { 
  Activity, 
  Cpu, 
  Database, 
  Zap, 
  Settings, 
  Play, 
  Pause, 
  Square 
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Badge } from '../ui/Badge';
import { Flex } from '../layout/Flex';
import { Button } from '../ui/Button';

interface TacticalOverlayProps {
  isRunning: boolean;
  onStop?: () => void;
  onPause?: () => void;
}

const TacticalOverlay: React.FC<TacticalOverlayProps> = ({ isRunning, onStop, onPause }) => {
  const { t } = useTranslation();
  const [metrics, setMetrics] = React.useState<any>({
    active_tasks_count: 0,
    worker_count: 0,
    active_scans: 0,
    queued_scans: 0
  });

  React.useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const [runtimeRes, loadRes] = await Promise.all([
          fetch('/api/metrics/runtime'),
          fetch('/api/metrics/load')
        ]);
        if (runtimeRes.ok && loadRes.ok) {
          const runtime = await runtimeRes.json();
          const load = await loadRes.json();
          setMetrics({ ...runtime, ...load });
        }
      } catch (err) {
        // Silently fail, just don't update HUD
      }
    };

    const interval = setInterval(fetchMetrics, 3000);
    fetchMetrics();
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="fixed bottom-8 right-8 z-[100] flex flex-col items-end gap-4 pointer-events-none">
      <AnimatePresence>
        {isRunning && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="pointer-events-auto"
          >
            <div className="glass-panel rounded-2xl p-4 border-blue-500/30 cyber-glow-cyan flex flex-col gap-4 min-w-[200px]">
              {/* HUD Header */}
              <Flex justify="between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-ping" />
                  <span className="text-[10px] font-black text-blue-500 uppercase tracking-widest">Active Engagement HUD</span>
                </div>
                <Badge variant="info">v0.1.0-TACO</Badge>
              </Flex>

              {/* Vitals Grid */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-black/40 border border-white/5 p-2 rounded-lg">
                  <p className="text-[8px] text-slate-600 uppercase font-black mb-1">Queue Size</p>
                  <p className="text-sm font-mono text-cyan-400 font-black">{metrics.queued_scans}/100</p>
                </div>
                <div className="bg-black/40 border border-white/5 p-2 rounded-lg">
                  <p className="text-[8px] text-slate-600 uppercase font-black mb-1">Active Scans</p>
                  <p className="text-sm font-mono text-blue-500 font-black">{metrics.active_scans}/5</p>
                </div>
                <div className="bg-black/40 border border-white/5 p-2 rounded-lg">
                  <p className="text-[8px] text-slate-600 uppercase font-black mb-1">Tasks</p>
                  <p className="text-sm font-mono text-slate-300 font-black">{metrics.active_tasks_count}</p>
                </div>
                <div className="bg-black/40 border border-white/5 p-2 rounded-lg">
                  <p className="text-[8px] text-slate-600 uppercase font-black mb-1">Workers</p>
                  <p className="text-sm font-mono text-slate-300 font-black">{metrics.worker_count}</p>
                </div>
              </div>

              {/* HUD Controls */}
              <Flex gap={2}>
                <Button variant="danger" size="sm" onClick={onStop} className="flex-1 h-8">
                  <Square className="w-2.5 h-2.5 mr-1.5 fill-current" /> EM-STOP
                </Button>
                <Button variant="secondary" size="sm" onClick={onPause} className="w-10 h-8 p-0">
                  <Pause className="w-2.5 h-2.5" />
                </Button>
              </Flex>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Persistent Vitals (Always visible but unobtrusive) */}
      <motion.div 
        layout
        className="glass-panel pointer-events-auto rounded-full px-6 py-2 border-white/5 flex items-center gap-6"
      >
        <Flex gap={2}>
          <Cpu className="w-3.5 h-3.5 text-blue-500" />
          <span className="text-[10px] font-black text-slate-500 tracking-widest">{metrics.worker_count} CORES active</span>
        </Flex>
        <div className="w-px h-3 bg-white/10" />
        <Flex gap={2}>
          <Zap className="w-3.5 h-3.5 text-yellow-500" />
          <span className="text-[10px] font-black text-slate-500 tracking-widest uppercase">Engine: Stable</span>
        </Flex>
      </motion.div>
    </div>
  );
};

export default TacticalOverlay;

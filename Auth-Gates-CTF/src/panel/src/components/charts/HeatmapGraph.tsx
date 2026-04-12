import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Card } from '../ui/Card';
import { Flex } from '../layout/Flex';
import { Badge } from '../ui/Badge';

interface HeatmapCell {
  rps: number;
  concurrency: number;
  successRate: number; // 0 to 1
  totalRequests: number;
}

interface HeatmapGraphProps {
  data: HeatmapCell[];
}

const HeatmapGraph: React.FC<HeatmapGraphProps> = ({ data }) => {
  const { t } = useTranslation();

  const rpsValues = React.useMemo(() => Array.from(new Set(data.map(d => d.rps))).sort((a, b) => a - b), [data]);
  const concurrencyValues = React.useMemo(() => Array.from(new Set(data.map(d => d.concurrency))).sort((a, b) => a - b), [data]);

  const getCellColor = (rate: number) => {
    if (rate >= 0.9) return 'bg-green-500';
    if (rate >= 0.7) return 'bg-yellow-500';
    if (rate >= 0.4) return 'bg-orange-500';
    return 'bg-red-500';
  };

  return (
    <Card className="p-8 h-full flex flex-col min-h-[400px]">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h3 className="text-[11px] font-black text-slate-500 uppercase tracking-[0.3em]">
            Rate-Limit Boundary Matrix
          </h3>
          <p className="text-[9px] text-slate-700 uppercase font-bold tracking-widest mt-1">Success Rate Analysis (RPS vs Concurrency)</p>
        </div>
        <Flex gap={2}>
          <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded bg-green-500" /><span className="text-[8px] font-black uppercase tracking-widest text-slate-600">Stable</span></div>
          <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded bg-yellow-500" /><span className="text-[8px] font-black uppercase tracking-widest text-slate-600">Degraded</span></div>
          <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded bg-red-500" /><span className="text-[8px] font-black uppercase tracking-widest text-slate-600">Limited</span></div>
        </Flex>
      </div>

      <div className="flex-1 overflow-auto custom-scrollbar flex flex-col items-center justify-center p-4">
        <div className="relative">
          {/* Y-Axis Label (Concurrency) */}
          <div className="absolute -left-12 top-1/2 -translate-y-1/2 -rotate-90 text-[8px] font-black text-slate-600 uppercase tracking-[0.4em] whitespace-nowrap">
            Concurrency Level
          </div>
          
          {/* Main Matrix */}
          <div className="flex flex-col gap-1.5">
            {concurrencyValues.reverse().map((concurrency) => (
              <div key={concurrency} className="flex gap-1.5 items-center">
                <span className="w-6 text-[8px] font-mono text-slate-600 text-right mr-2">{concurrency}</span>
                <div className="flex gap-1.5">
                  {rpsValues.map((rps) => {
                    const cell = data.find(d => d.rps === rps && d.concurrency === concurrency);
                    return (
                      <motion.div
                        key={`${rps}-${concurrency}`}
                        whileHover={{ scale: 1.1, zIndex: 10 }}
                        className={`w-6 h-6 rounded-sm cursor-pointer transition-colors relative group border border-white/5 ${
                          cell ? getCellColor(cell.successRate) : 'bg-white/5 opacity-10'
                        }`}
                        title={`RPS: ${rps}, Concurrency: ${concurrency}${cell ? `, Success: ${Math.round(cell.successRate * 100)}%` : ''}`}
                      >
                        {cell && (
                          <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity" />
                        )}
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-black border border-white/10 rounded shadow-2xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 whitespace-nowrap">
                          <p className="text-[8px] font-black text-white uppercase tracking-widest">Target Intel</p>
                          <div className="mt-1 space-y-0.5">
                            <p className="text-[10px] text-slate-400 font-mono">RPS: <span className="text-white">{rps}</span></p>
                            <p className="text-[10px] text-slate-400 font-mono">CONC: <span className="text-white">{concurrency}</span></p>
                            {cell && <p className="text-[10px] text-green-400 font-mono">RATE: {Math.round(cell.successRate * 100)}%</p>}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            ))}
            {/* X-Axis Labels (RPS) */}
            <div className="flex gap-1.5 ml-8 mt-2">
              {rpsValues.map((rps) => (
                <span key={rps} className="w-6 text-[8px] font-mono text-slate-600 text-center">{rps}</span>
              ))}
            </div>
          </div>
          
          {/* X-Axis Label (RPS) */}
          <div className="mt-6 text-center text-[8px] font-black text-slate-600 uppercase tracking-[0.4em]">
            Requests Per Second (RPS)
          </div>
        </div>
      </div>
    </Card>
  );
};

export default HeatmapGraph;

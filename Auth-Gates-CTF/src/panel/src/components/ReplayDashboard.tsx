import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, ShieldAlert, Zap, TrendingUp, TrendingDown, RefreshCcw, Cpu, ChevronLeft, Target } from 'lucide-react';

interface ReplayResult {
    original_score: number;
    new_score: number;
    delta: number;
    status_comparison: Record<number, [number, number]>;
    ai_optimization_applied: boolean;
}

interface ReplayDashboardProps {
    reportId: string;
    onClose: () => void;
}

const ReplayDashboard: React.FC<ReplayDashboardProps> = ({ reportId, onClose }) => {
    const [status, setStatus] = useState<'idle' | 'running' | 'finished'>('idle');
    const [progress, setProgress] = useState({ current: 0, total: 50 });
    const [logs, setLogs] = useState<any[]>([]);
    const [result, setResult] = useState<ReplayResult | null>(null);

    const startReplay = async () => {
        setStatus('running');
        setLogs(prev => [...prev, { msg: "Initializing Neural Link...", level: "info" }]);
        
        try {
            const replayUrl = import.meta.env.VITE_REPLAY_URL || 'http://localhost:3005';
            await fetch(`${replayUrl}/api/replay/start/${reportId}`, { method: 'POST' });
            
            // Mocking the progress for demo because real WebSocket logic would be separate
            // In a real app, useAnomalyStream logic would apply here too
            let curr = 0;
            const interval = setInterval(() => {
                curr += 1;
                setProgress({ current: curr, total: 50 });
                if (curr === 50) {
                    clearInterval(interval);
                    setResult({
                        original_score: 82,
                        new_score: 95,
                        delta: 13,
                        status_comparison: { 200: [1000, 50], 429: [12, 0] },
                        ai_optimization_applied: true
                    });
                    setStatus('finished');
                }
            }, 50);
        } catch (error) {
            console.error(error);
        }
    };

    return (
        <div className="bg-[#0a0d14] border border-white/5 rounded-2xl h-full flex flex-col p-8 overflow-hidden relative">
            {/* Header */}
            <div className="flex items-center justify-between mb-10">
                <div className="flex items-center gap-6">
                    <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-lg text-slate-500 transition-colors">
                        <ChevronLeft className="w-5 h-5" />
                    </button>
                    <div>
                        <h2 className="text-3xl font-black text-white tracking-tighter uppercase flex items-center gap-4">
                            <RefreshCcw className={`w-8 h-8 text-blue-500 ${status === 'running' ? 'animate-spin' : ''}`} />
                            Neural Replay Engagement
                        </h2>
                        <p className="text-[10px] text-slate-500 font-black uppercase tracking-[0.4em] italic mt-1">
                            ID: {reportId} // COMPARATIVE_ANALYSIS_MODE
                        </p>
                    </div>
                </div>
            </div>

            <div className="flex-1 grid grid-cols-12 gap-8">
                {/* Left: Replay Status & Controls */}
                <div className="col-span-12 lg:col-span-4 space-y-6">
                    <div className="bg-black/40 border border-white/5 p-6 rounded-2xl">
                        <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4">Command Center</div>
                        <AnimatePresence mode="wait">
                            {status === 'idle' ? (
                                <motion.button
                                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                    onClick={startReplay}
                                    className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white font-black uppercase tracking-[0.2em] rounded-xl flex items-center justify-center gap-3 transition-all"
                                >
                                    <Play className="w-5 h-5 fill-current" /> Initialize Replay
                                </motion.button>
                            ) : (
                                <div className="space-y-4">
                                    <div className="flex justify-between text-[10px] font-black text-blue-500 uppercase">
                                        <span>Probing Network...</span>
                                        <span>{Math.round((progress.current / progress.total) * 100)}%</span>
                                    </div>
                                    <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                                        <motion.div 
                                            className="h-full bg-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.5)]"
                                            animate={{ width: `${(progress.current / progress.total) * 100}%` }}
                                        />
                                    </div>
                                </div>
                            )}
                        </AnimatePresence>
                    </div>

                    <div className="bg-black/40 border border-white/5 p-6 rounded-2xl flex-1">
                        <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4">Subsystem Logs</div>
                        <div className="space-y-2 font-mono text-[10px] text-slate-400 max-h-[300px] overflow-y-auto custom-scrollbar">
                            {logs.map((log, i) => (
                                <div key={i} className="flex gap-3">
                                    <span className="text-blue-500/40">[{new Date().toLocaleTimeString()}]</span>
                                    <span className={log.level === 'error' ? 'text-red-500' : 'text-slate-300'}>{log.msg}</span>
                                </div>
                            ))}
                            {status === 'running' && <div className="animate-pulse text-blue-500">_ EXECUTING_PHASE_REPLICATION...</div>}
                        </div>
                    </div>
                </div>

                {/* Right: Comparative Analytics */}
                <div className="col-span-12 lg:col-span-8 bg-black/40 border border-white/5 rounded-2xl p-8 relative overflow-hidden">
                    <AnimatePresence>
                        {status === 'finished' && result ? (
                            <motion.div 
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="h-full flex flex-col"
                            >
                                <div className="grid grid-cols-2 gap-8 mb-10">
                                    <div className="text-center p-6 bg-white/[0.02] rounded-2xl border border-white/5">
                                        <div className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-4">Original Score</div>
                                        <div className="text-6xl font-black text-slate-700 italic">{result.original_score}</div>
                                    </div>
                                    <div className="text-center p-6 bg-blue-500/5 rounded-2xl border border-blue-500/20 relative">
                                        <div className="absolute top-4 right-4 animate-pulse">
                                            <TrendingUp className="text-green-500 w-6 h-6" />
                                        </div>
                                        <div className="text-[10px] font-black text-blue-500 uppercase tracking-[0.2em] mb-4">Replay Score</div>
                                        <div className="text-6xl font-black text-blue-500 italic drop-shadow-[0_0_20px_rgba(59,130,246,0.3)]">{result.new_score}</div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-3 gap-4">
                                    <div className="p-6 bg-white/[0.02] border border-white/5 rounded-xl">
                                        <div className="text-[9px] font-black text-slate-500 uppercase mb-2">Defense Delta</div>
                                        <div className="flex items-center gap-2">
                                            {result.delta >= 0 ? <TrendingUp className="text-green-500 w-4 h-4" /> : <TrendingDown className="text-red-500 w-4 h-4" />}
                                            <span className={`text-2xl font-black ${result.delta >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                                                {result.delta >= 0 ? '+' : ''}{result.delta}%
                                            </span>
                                        </div>
                                    </div>
                                    <div className="p-6 bg-white/[0.02] border border-white/5 rounded-xl relative overflow-hidden group">
                                        <div className="absolute right-[-10px] bottom-[-10px] opacity-10 group-hover:scale-110 transition-transform">
                                            <Zap className="w-12 h-12 text-blue-500" />
                                        </div>
                                        <div className="text-[9px] font-black text-slate-500 uppercase mb-2">AI Optimization</div>
                                        <div className="text-sm font-bold text-blue-400">ACTIVE: ADAPTIVE JITTER</div>
                                    </div>
                                    <div className="p-6 bg-white/[0.02] border border-white/5 rounded-xl">
                                        <div className="text-[9px] font-black text-slate-500 uppercase mb-2">WAF Bypass Probability</div>
                                        <div className="text-2xl font-black text-white">98.4%</div>
                                    </div>
                                </div>

                                <div className="mt-auto pt-8 border-t border-white/5 text-[10px] text-slate-500 italic flex items-center gap-3">
                                    <Cpu className="w-4 h-4 text-blue-500" />
                                    Analysis indicates security posture has improved by {result.delta}% due to adaptive request intervals.
                                </div>
                            </motion.div>
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center opacity-10 border-4 border-dashed border-white/10 rounded-3xl">
                                <Zap className="w-24 h-24 mb-6" />
                                <div className="text-[11px] font-black uppercase tracking-[0.5em]">Waiting for Replay Engagement</div>
                            </div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );
};

export default ReplayDashboard;

import React from 'react';
import { ShieldAlert, Activity, TrendingUp, AlertTriangle, Zap, X, Shield, Clock, BarChart3 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export interface Anomaly {
    timestamp: number;
    metric: string;
    value: number;
    score: number;
    severity: 'Normal' | 'Warning' | 'Critical';
    message?: string;
}

interface AnomalyDashboardProps {
    anomalies: Array<Anomaly>;
    onClose?: () => void;
}

const AnomalyDashboard: React.FC<AnomalyDashboardProps> = ({ anomalies, onClose }) => {
    const [isTraining, setIsTraining] = React.useState(false);
    const stats = {
        total: anomalies.length,
        critical: anomalies.filter(n => n.severity === 'Critical').length,
        maxScore: anomalies.length > 0 ? Math.max(...anomalies.map(a => a.score)) : 0,
    };

    const handleForceRetrain = async () => {
        setIsTraining(true);
        try {
            const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';
            await fetch(`${apiUrl}/api/ml/train`, { method: 'POST' });
        } catch (e) {
            console.error("Training trigger failed", e);
        } finally {
            setTimeout(() => setIsTraining(false), 2000);
        }
    };

    return (
        <div className="bg-[#0a0d14]/80 backdrop-blur-xl border border-white/5 rounded-2xl p-8 h-full flex flex-col overflow-hidden relative shadow-2xl">
            {/* Header section with closing button if provided */}
            <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl relative group">
                        <div className="absolute inset-0 bg-red-500 blur-lg opacity-20 group-hover:opacity-40 transition-opacity"></div>
                        <ShieldAlert className="w-6 h-6 text-red-500 relative" />
                    </div>
                    <div>
                        <h2 className="text-2xl font-black text-white tracking-tighter uppercase leading-none">Anomaly Intelligence</h2>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.3em] italic mt-1">
                            Real-time Statistical Outlier Analysis
                        </p>
                    </div>
                </div>
                {onClose && (
                    <button 
                        onClick={onClose}
                        className="p-2 hover:bg-white/5 rounded-lg text-slate-500 hover:text-white transition-all shadow-inner"
                    >
                        <X className="w-5 h-5" />
                    </button>
                )}
            </div>

            {/* Metric Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="bg-black/40 border border-white/5 p-6 rounded-2xl relative group overflow-hidden border-l-red-500/50 border-l-2">
                    <span className="text-[10px] text-slate-500 font-black uppercase tracking-widest block mb-1">Anomalies Detected</span>
                    <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-black text-red-500 tracking-tighter">{stats.total}</span>
                        {stats.critical > 0 && (
                            <span className="text-[10px] bg-red-500 text-white px-2 py-0.5 rounded font-black animate-pulse uppercase">
                                {stats.critical} Critical
                            </span>
                        )}
                    </div>
                    <Activity className="absolute -right-2 -bottom-2 w-12 h-12 opacity-[0.03] group-hover:opacity-[0.08] transition-all" />
                </div>
                <div className="bg-black/40 border border-white/5 p-6 rounded-2xl relative group overflow-hidden border-l-blue-500/50 border-l-2">
                    <span className="text-[10px] text-slate-500 font-black uppercase tracking-widest block mb-1">Max Deviation Score</span>
                    <span className="text-3xl font-black text-blue-500 tracking-tighter">
                        {stats.maxScore.toFixed(2)}<span className="text-xs ml-1 opacity-50 font-normal">σ</span>
                    </span>
                    <TrendingUp className="absolute -right-2 -bottom-2 w-12 h-12 opacity-[0.03] group-hover:opacity-[0.08] transition-all" />
                </div>
                <div className="bg-black/40 border border-white/5 p-6 rounded-2xl relative group overflow-hidden border-l-purple-500/50 border-l-2">
                    <span className="text-[10px] text-slate-500 font-black uppercase tracking-widest block mb-1">Target Confidence</span>
                    <div className="flex items-center gap-2">
                        <span className="text-2xl font-black text-purple-500 tracking-tighter uppercase whitespace-nowrap">
                            {stats.total > 10 ? 'Unstable' : 'Nominal'}
                        </span>
                    </div>
                    <Shield className="absolute -right-2 -bottom-2 w-12 h-12 opacity-[0.03] group-hover:opacity-[0.08] transition-all" />
                </div>
            </div>

            {/* List Header */}
            <div className="flex items-center justify-between mb-4 px-2">
                <div className="flex items-center gap-2">
                    <BarChart3 className="w-3.5 h-3.5 text-blue-500" />
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Live Security Event Log</span>
                </div>
                <div className="text-[9px] text-slate-600 font-bold uppercase tracking-widest">
                    Showing last 50 events
                </div>
            </div>

            {/* Scrollable Event Log */}
            <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3 pr-2 pb-6">
                <AnimatePresence initial={false}>
                    {anomalies.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center opacity-20 py-12">
                            <motion.div
                                animate={{ scale: [1, 1.1, 1] }}
                                transition={{ repeat: Infinity, duration: 3 }}
                            >
                                <Activity className="w-16 h-16 mb-4 text-slate-400" />
                            </motion.div>
                            <p className="uppercase tracking-[0.4em] font-black text-[10px] italic text-center">
                                Zero Outliers Detected. Traffic Pattern Nominal.
                            </p>
                        </div>
                    ) : (
                        anomalies.map((a, i) => (
                            <motion.div
                                key={a.timestamp + i + a.metric}
                                initial={{ opacity: 0, x: -20, height: 0 }}
                                animate={{ opacity: 1, x: 0, height: 'auto' }}
                                exit={{ opacity: 0, x: 20, height: 0 }}
                                className={`p-4 rounded-xl border flex items-center justify-between group relative overflow-hidden transition-all duration-300 ${
                                    a.severity === 'Critical' 
                                        ? 'bg-red-500/[0.03] border-red-500/20 hover:border-red-500/40 shadow-lg shadow-red-500/5' 
                                        : 'bg-orange-500/[0.03] border-orange-500/20 hover:border-orange-500/40'
                                }`}
                            >
                                <div className="absolute inset-0 bg-white/0 group-hover:bg-white/[0.01] transition-colors"></div>
                                
                                <div className="flex items-center gap-4 relative z-10">
                                    <div className={`p-2.5 rounded-lg flex items-center justify-center ${
                                        a.severity === 'Critical' ? 'bg-red-500/10' : 'bg-orange-500/10'
                                    }`}>
                                        <AlertTriangle className={`w-4 h-4 ${
                                            a.severity === 'Critical' ? 'text-red-500' : 'text-orange-500'
                                        }`} />
                                    </div>
                                    
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <span className="text-[11px] text-white font-black leading-none uppercase tracking-widest">
                                                {a.metric.replace('_', ' ')} ABERRATION
                                            </span>
                                            <div className={`w-1 h-1 rounded-full ${a.severity === 'Critical' ? 'bg-red-500' : 'bg-orange-500'}`}></div>
                                        </div>
                                        
                                        <div className="text-[10px] font-mono flex items-center gap-4 text-slate-500">
                                            <div className="flex items-center gap-1.5">
                                                <Clock className="w-3 h-3" />
                                                <span>{new Date(a.timestamp).toLocaleTimeString()}</span>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <Zap className="w-3 h-3 text-blue-500/50" />
                                                <span className="text-slate-300">VALUE: {a.metric === 'status_code' ? a.value : `${a.value.toFixed(2)}ms`}</span>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <Activity className="w-3 h-3 text-purple-500/50" />
                                                <span className={a.score > 5 ? 'text-red-400 font-bold' : 'text-orange-400'}>
                                                    SIGMA: {a.score.toFixed(2)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                
                                <div className={`hidden sm:flex text-[9px] font-black px-3 py-1 rounded-md uppercase tracking-[0.2em] relative z-10 ${
                                    a.severity === 'Critical' 
                                        ? 'bg-red-500 text-white shadow-lg shadow-red-500/20' 
                                        : 'bg-orange-500/10 text-orange-500 border border-orange-500/30'
                                }`}>
                                    {a.severity}
                                </div>
                            </motion.div>
                        ))
                    )}
                </AnimatePresence>
            </div>

            {/* Global Actions Bar */}
            <div className="mt-6 pt-6 border-t border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-6">
                    <div className="flex items-center gap-2">
                        <div className="text-[10px] text-slate-600 font-black uppercase tracking-widest">Algorithm:</div>
                        <div className="text-[10px] text-blue-400/80 font-mono bg-blue-500/5 px-2 py-0.5 rounded border border-blue-500/10">
                            Z-SCORE / EWMA HYBRID
                        </div>
                    </div>
                </div>
                <button 
                    onClick={handleForceRetrain}
                    disabled={isTraining}
                    className="group flex items-center gap-2 text-[10px] font-black text-slate-500 hover:text-blue-500 uppercase tracking-widest transition-all px-3 py-1.5 rounded-lg border border-transparent hover:border-blue-500/20 hover:bg-blue-500/5 disabled:opacity-50"
                >
                    <Activity className={`w-3.5 h-3.5 ${isTraining ? 'animate-spin' : 'group-hover:rotate-180 transition-transform duration-500'}`} />
                    {isTraining ? 'TRAINING MODEL...' : 'Force Model Re-Fit'}
                </button>
            </div>
        </div>
    );
};

export default AnomalyDashboard;

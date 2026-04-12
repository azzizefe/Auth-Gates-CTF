import React, { useState, useEffect } from 'react';
import { 
    Clock, 
    Trash2, 
    ChevronRight, 
    Filter, 
    Search, 
    Calendar,
    ArrowUpRight,
    Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';

interface ScanRecord {
    id: string;
    target_name: string;
    target_url: string;
    started_at: string;
    finished_at: string;
    findings_count: number;
    anomalies_count: number;
    status: string;
    score: number;
}

interface ScanHistoryViewProps {
    onViewReport: (id: string) => void;
}

const ScanHistoryView: React.FC<ScanHistoryViewProps> = ({ onViewReport }) => {
    const { t } = useTranslation();
    const [scans, setScans] = useState<ScanRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filter, setFilter] = useState<'all' | 'critical' | 'clean'>('all');

    const fetchHistory = async () => {
        setLoading(true);
        try {
            const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';
            const res = await fetch(`${apiUrl}/api/scans`);
            if (res.ok) {
                setScans(await res.json());
            }
        } catch (e) {
            console.error("Failed to fetch history", e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchHistory();
    }, []);

    const handleDelete = async (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (!confirm(t('common.confirm_delete') || "Are you sure you want to delete this record?")) return;
        
        try {
            const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';
            const res = await fetch(`${apiUrl}/api/scans/${id}`, { method: 'DELETE' });
            if (res.ok) {
                setScans(prev => prev.filter(s => s.id !== id));
            }
        } catch (e) {
            console.error("Delete failed", e);
        }
    };

    const filteredScans = scans.filter(s => {
        const matchesSearch = s.target_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                             s.target_url.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesFilter = filter === 'all' || 
                             (filter === 'critical' && s.score < 50) || 
                             (filter === 'clean' && s.score >= 90);
        return matchesSearch && matchesFilter;
    });

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-black text-white tracking-tighter flex items-center gap-3">
                        <Clock className="w-6 h-6 text-blue-500" />
                        {t('nav.reports')}
                    </h2>
                    <p className="text-slate-500 text-xs uppercase tracking-[0.2em] font-bold mt-1">
                        {t('reports.subtitle') || 'Historical Record of Penetration Engagements'}
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <div className="relative group">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-blue-500 transition-colors" />
                        <input 
                            type="text" 
                            placeholder={t('reports.search_placeholder') || 'SEARCH ARCHIVES...'}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="bg-white/5 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-xs font-mono text-white focus:outline-none focus:border-blue-500/50 w-64 transition-all"
                        />
                    </div>
                    <div className="flex bg-white/5 p-1 rounded-lg border border-white/10">
                        {(['all', 'critical', 'clean'] as const).map(f => (
                            <button
                                key={f}
                                onClick={() => setFilter(f)}
                                className={`px-3 py-1 rounded text-[10px] font-black uppercase tracking-widest transition-all ${filter === f ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-slate-300'}`}
                            >
                                {f}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
                {loading ? (
                    <div className="py-20 flex flex-col items-center justify-center text-slate-500">
                        <Loader2 className="w-10 h-10 animate-spin mb-4" />
                        <span className="text-xs font-black tracking-widest uppercase">{t('common.loading')}</span>
                    </div>
                ) : filteredScans.length === 0 ? (
                    <div className="py-20 flex flex-col items-center justify-center text-slate-700 bg-white/2 border border-dashed border-white/5 rounded-2xl">
                        <Calendar className="w-12 h-12 mb-4 opacity-20" />
                        <span className="text-xs font-black tracking-widest uppercase">{t('reports.no_records') || 'No Records Found In Selected Sector'}</span>
                    </div>
                ) : (
                    <AnimatePresence>
                        {filteredScans.map(scan => (
                            <motion.div
                                key={scan.id}
                                layout
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                onClick={() => onViewReport(scan.id)}
                                className="group relative bg-[#0a0d14] border border-white/5 hover:border-blue-500/30 rounded-xl p-5 flex items-center justify-between cursor-pointer transition-all hover:bg-white/2 overflow-hidden"
                            >
                                <div className="absolute left-0 top-0 bottom-0 w-1 bg-slate-800 group-hover:bg-blue-500 transition-colors" />
                                
                                <div className="flex items-center gap-6">
                                    <div className="flex flex-col items-center justify-center w-14 h-14 rounded-lg bg-white/5 border border-white/10">
                                        <span className={`text-lg font-black ${scan.score >= 90 ? 'text-green-500' : scan.score >= 50 ? 'text-yellow-500' : 'text-red-500'}`}>
                                            {scan.score}
                                        </span>
                                        <span className="text-[8px] font-black uppercase text-slate-600">SECURE</span>
                                    </div>

                                    <div>
                                        <h4 className="text-white font-black tracking-tight group-hover:text-blue-400 transition-colors">
                                            {scan.target_name}
                                        </h4>
                                        <div className="flex items-center gap-4 mt-1">
                                            <span className="text-[10px] font-mono text-slate-500">{scan.target_url}</span>
                                            <div className="w-1 h-1 rounded-full bg-slate-800" />
                                            <span className="text-[10px] font-bold text-slate-600 flex items-center gap-1.5">
                                                <Clock className="w-3 h-3" />
                                                {new Date(scan.finished_at).toLocaleString()}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-8">
                                    <div className="flex gap-6">
                                        <div className="text-center">
                                            <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{t('reports.findings') || 'Findings'}</div>
                                            <div className="text-sm font-black text-red-500">{scan.findings_count}</div>
                                        </div>
                                        <div className="text-center">
                                            <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{t('reports.anomalies') || 'Anomalies'}</div>
                                            <div className="text-sm font-black text-yellow-500">{scan.anomalies_count}</div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <button 
                                            onClick={(e) => handleDelete(scan.id, e)}
                                            className="p-2.5 rounded-lg bg-white/5 text-slate-600 hover:text-red-500 hover:bg-red-500/10 transition-all opacity-0 group-hover:opacity-100"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                        <div className="p-2.5 rounded-lg bg-blue-600/10 text-blue-500 group-hover:bg-blue-600 group-hover:text-white transition-all">
                                            <ArrowUpRight className="w-4 h-4" />
                                        </div>
                                    </div>
                                </div>
                                
                                <div className="absolute right-0 top-0 w-24 h-24 bg-blue-500/5 blur-3xl rounded-full translate-x-12 translate-y--12 -z-1" />
                            </motion.div>
                        ))}
                    </AnimatePresence>
                )}
            </div>
        </div>
    );
};

export default ScanHistoryView;

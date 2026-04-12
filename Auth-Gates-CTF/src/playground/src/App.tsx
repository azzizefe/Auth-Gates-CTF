import React, { useState, useEffect, useRef } from 'react';
import {
    Shield,
    ShieldOff,
    Zap,
    Play,
    Settings2,
    History,
    BarChart3,
    AlertCircle,
    Database,
    ArrowRight,
    RefreshCw,
    Trash2,
    ArrowLeft,
    Cpu,
    Activity,
    GitCompareArrows,
    Radio,
    FileCode2,
    Layers
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Line
} from 'recharts';
import AlgoComparison from './components/AlgoComparison';
import TrafficGenerator from './components/TrafficGenerator';
import ScenarioEditor from './components/ScenarioEditor';

// --- Types ---
interface SimulationReport {
    id: string;
    timestamp: number;
    protectionEnabled: boolean;
    capacity: number;
    refillRate: number;
    totalAccepted: number;
    totalRejected: number;
    successRate: string;
    algorithm: string;
}

interface LogEntry {
    id: number;
    message: string;
    type: 'success' | 'error' | 'info' | 'warning';
    time: string;
}

interface HistoryEntry {
    time: string;
    accepted: number;
    rejected: number;
    total: number;
    tokens: number;
}

type TabId = 'simulator' | 'comparison' | 'traffic' | 'editor';

interface TabInfo {
    id: TabId;
    label: string;
    icon: React.ReactNode;
    color: string;
}

const TABS: TabInfo[] = [
    { id: 'simulator', label: 'Simülatör', icon: <Cpu className="w-4 h-4" />, color: 'text-blue-400 border-blue-500' },
    { id: 'comparison', label: 'Karşılaştırma', icon: <GitCompareArrows className="w-4 h-4" />, color: 'text-purple-400 border-purple-500' },
    { id: 'traffic', label: 'Trafik Üreteci', icon: <Radio className="w-4 h-4" />, color: 'text-emerald-400 border-emerald-500' },
    { id: 'editor', label: 'Senaryo Editörü', icon: <FileCode2 className="w-4 h-4" />, color: 'text-amber-400 border-amber-500' },
];

const STORAGE_KEY = 'auth-gates-playground-reports';

const App = () => {
    // --- State ---
    const [activeTab, setActiveTab] = useState<TabId>('simulator');
    const [protectionEnabled, setProtectionEnabled] = useState(true);
    const [isSpamming, setIsSpamming] = useState(false);
    const [algorithm, setAlgorithm] = useState('token-bucket'); 
    const [capacity, setCapacity] = useState(20);
    const [refillRate, setRefillRate] = useState(5); 
    const [tokens, setTokens] = useState(20);
    
    // Algorithm Specific State
    const [windowCounter, setWindowCounter] = useState(0);
    const [windowSize, setWindowSize] = useState(5);
    const [lastWindowReset, setLastWindowReset] = useState(Date.now());
    const [queue, setQueue] = useState<number[]>([]); 
    const [requestLog, setRequestLog] = useState<number[]>([]); 

    // Stats
    const [totalAccepted, setTotalAccepted] = useState(0);
    const [totalRejected, setTotalRejected] = useState(0);
    const [history, setHistory] = useState<HistoryEntry[]>([]);
    const [logs, setLogs] = useState<LogEntry[]>([]);
    const [simulationReports, setSimulationReports] = useState<SimulationReport[]>([]);

    const currentSecAccepted = useRef(0);
    const currentSecRejected = useRef(0);
    const lastRefillTime = useRef(Date.now());
    const logIdCounter = useRef(0);

    const educationalContent: Record<string, { title: string, desc: string, icon: any }> = {
        'token-bucket': {
            title: 'Token Bucket (Jeton Kovası)',
            desc: 'Jetonlar kovaya sabit bir hızla eklenir. Her istek 1 jeton tüketir. Kova boşsa istek reddedilir. Kısa süreli ani trafik patlamalarına (Burst) izin verir.',
            icon: Database
        },
        'leaky-bucket': {
            title: 'Leaky Bucket (Sızdıran Kova)',
            desc: 'İstekler bir kuyruğa girer ve kova sabit bir hızla "sızdırır" (işlenir). Kuyruk doluysa yeni istekler reddedilir. Trafiği tamamen pürüzsüz ve sabit bir hıza zorlar.',
            icon: ArrowRight
        },
        'fixed-window': {
            title: 'Fixed Window (Sabit Pencere)',
            desc: 'Belirli bir zaman dilimi (örn. 1 dk) için sayaç tutar. Sayaç aşılırsa pencere sıfırlanana kadar istekler reddedilir. Pencere geçişlerinde anlık limit aşımına neden olabilir.',
            icon: RefreshCw
        },
        'sliding-window': {
            title: 'Sliding Window (Kayan Pencere)',
            desc: 'Her isteğin zaman damgasını tutar. Son X saniye içindeki toplam isteği kontrol eder. Sabit Pencereye göre çok daha hassas ve adil bir sınırlama sağlar.',
            icon: History
        }
    };

    // --- Persistence ---
    useEffect(() => {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) setSimulationReports(JSON.parse(saved));
    }, []);

    // --- Simulation Engine ---
    useEffect(() => {
        const refillInterval = setInterval(() => {
            const now = Date.now();
            const delta = (now - lastRefillTime.current) / 1000;
            lastRefillTime.current = now;

            if (algorithm === 'token-bucket') {
                setTokens((prev) => Math.min(capacity, prev + delta * refillRate));
            } else if (algorithm === 'leaky-bucket') {
                setQueue((prev) => prev.slice(Math.floor(delta * refillRate)));
            }
        }, 100);
        return () => clearInterval(refillInterval);
    }, [algorithm, refillRate, capacity]);

    useEffect(() => {
        if (algorithm !== 'fixed-window') return;
        const resetInterval = setInterval(() => {
            if (Date.now() - lastWindowReset >= windowSize * 1000) {
                setWindowCounter(0);
                setLastWindowReset(Date.now());
                addLog('Pencere Sıfırlandı', 'info');
            }
        }, 100);
        return () => clearInterval(resetInterval);
    }, [algorithm, windowSize, lastWindowReset]);

    useEffect(() => {
        let spamInterval: any;
        if (isSpamming) {
            spamInterval = setInterval(handleRequest, 150);
        }
        return () => clearInterval(spamInterval);
    }, [isSpamming, tokens, protectionEnabled, capacity]);

    useEffect(() => {
        const chartInterval = setInterval(() => {
            let metric = 0;
            if (algorithm === 'token-bucket') metric = Math.floor(tokens);
            else if (algorithm === 'fixed-window') metric = capacity - windowCounter;
            else if (algorithm === 'leaky-bucket') metric = capacity - queue.length;
            else if (algorithm === 'sliding-window') metric = capacity - requestLog.filter(t => t > Date.now() - windowSize * 1000).length;

            const newEntry: HistoryEntry = {
                time: new Date().toLocaleTimeString([], { hour12: false, minute: '2-digit', second: '2-digit' }),
                accepted: currentSecAccepted.current,
                rejected: currentSecRejected.current,
                total: currentSecAccepted.current + currentSecRejected.current,
                tokens: Math.max(0, metric)
            };

            setHistory(prev => [...prev.slice(-19), newEntry]);
            currentSecAccepted.current = 0;
            currentSecRejected.current = 0;
        }, 1000);
        return () => clearInterval(chartInterval);
    }, [tokens, algorithm, windowCounter, queue.length, requestLog, capacity, windowSize]);

    const handleRequest = () => {
        let success = false;
        if (!protectionEnabled) {
            success = true;
        } else {
            switch (algorithm) {
                case 'token-bucket':
                    if (tokens >= 1) { setTokens(prev => prev - 1); success = true; }
                    break;
                case 'fixed-window':
                    if (windowCounter < capacity) { setWindowCounter(prev => prev + 1); success = true; }
                    break;
                case 'leaky-bucket':
                    if (queue.length < capacity) { setQueue(prev => [...prev, Date.now()]); success = true; }
                    break;
                case 'sliding-window':
                    const now = Date.now();
                    const valid = requestLog.filter(t => t > now - windowSize * 1000);
                    if (valid.length < capacity) { setRequestLog([...valid, now]); success = true; }
                    break;
            }
        }

        if (success) {
            setTotalAccepted(p => p + 1);
            currentSecAccepted.current += 1;
            addLog('200 OK - İSTEK KABUL EDİLDİ', 'success');
        } else {
            setTotalRejected(p => p + 1);
            currentSecRejected.current += 1;
            addLog('429 TOO MANY REQUESTS', 'error');
        }
    };

    const addLog = (message: string, type: 'success' | 'error' | 'info' | 'warning') => {
        const id = logIdCounter.current++;
        setLogs(prev => [{ id, message, type, time: new Date().toLocaleTimeString() }, ...prev].slice(0, 8));
    };

    const saveReport = () => {
        const newReport: SimulationReport = {
            id: Date.now().toString(),
            timestamp: Date.now(),
            protectionEnabled,
            capacity,
            refillRate,
            totalAccepted,
            totalRejected,
            successRate: ((totalAccepted / (totalAccepted + totalRejected || 1)) * 100).toFixed(1),
            algorithm
        };
        const updated = [newReport, ...simulationReports].slice(0, 5);
        setSimulationReports(updated);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        addLog('Simülasyon Verisi Kaydedildi', 'info');
    };

    return (
        <div className="min-h-screen bg-[#020617] text-slate-300 font-sans selection:bg-blue-500/30 relative overflow-hidden flex flex-col">
            {/* Cyberdeck Background Effects */}
            <div className="fixed inset-0 pointer-events-none opacity-20" style={{ backgroundImage: 'radial-gradient(#1e293b 1px, transparent 1px)', backgroundSize: '24px 24px' }}></div>
            <div className="fixed inset-0 pointer-events-none z-[999] opacity-[0.03] pointer-events-none">
                <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,_rgba(0,0,0,0.25)_50%),_linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_2px,3px_100%]"></div>
            </div>

            {/* Top Bar */}
            <header className="border-b border-white/5 bg-black/40 backdrop-blur-xl p-4 sticky top-0 z-50">
                <div className="max-w-7xl mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-6">
                        <a href="http://localhost:3000" className="p-2 hover:bg-white/5 rounded-lg text-slate-500 transition-colors flex items-center gap-2 group">
                            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                            <span className="text-[10px] font-black uppercase tracking-widest hidden md:block">Geri Dön</span>
                        </a>
                        <div className="h-6 w-px bg-white/5 mx-2 hidden md:block" />
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-600/10 border border-blue-500/20 rounded-lg">
                                <Cpu className="w-5 h-5 text-blue-500" />
                            </div>
                            <div>
                                <h1 className="text-sm font-black text-white tracking-widest uppercase italic">Auth-Gates Playground</h1>
                                <p className="text-[9px] text-blue-500/60 font-black uppercase tracking-[0.3em] leading-none mt-1">Algorithmic Training Lab v3.0</p>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="hidden lg:flex flex-col items-end">
                            <span className="text-[9px] font-black text-slate-500 uppercase">System Status</span>
                            <span className="text-[10px] font-bold text-green-500 flex items-center gap-1.5 uppercase">
                                <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                                Operational
                            </span>
                        </div>
                        <button onClick={() => { setTotalAccepted(0); setTotalRejected(0); setHistory([]); setLogs([]); }} className="p-2 hover:bg-white/5 rounded-lg text-slate-500 transition-colors">
                            <RefreshCw className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </header>

            {/* Tab Navigation */}
            <nav className="border-b border-white/5 bg-black/20 backdrop-blur-sm sticky top-[73px] z-40">
                <div className="max-w-7xl mx-auto px-6 flex items-center gap-1 overflow-x-auto">
                    {TABS.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center gap-2 px-5 py-3.5 text-[10px] font-black uppercase tracking-widest transition-all border-b-2 whitespace-nowrap ${
                                activeTab === tab.id
                                    ? `${tab.color} bg-white/[0.02]`
                                    : 'text-slate-600 border-transparent hover:text-slate-400 hover:border-white/10'
                            }`}
                        >
                            {tab.icon}
                            {tab.label}
                        </button>
                    ))}
                </div>
            </nav>

            {/* Tab Content */}
            <main className="flex-1 max-w-7xl mx-auto w-full p-6">
                <AnimatePresence mode="wait">
                    {/* === Simulator Tab === */}
                    {activeTab === 'simulator' && (
                        <motion.div
                            key="simulator"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.2 }}
                            className="grid grid-cols-12 gap-6"
                        >
                            {/* Left: Configuration */}
                            <div className="col-span-12 lg:col-span-4 space-y-6">
                                <section className="bg-black/40 border border-white/5 rounded-2xl p-6 relative overflow-hidden group">
                                    <div className="absolute top-0 right-0 p-4 opacity-[0.03]">
                                        <Settings2 className="w-24 h-24" />
                                    </div>
                                    <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] mb-6 flex items-center gap-2">
                                         Endpoint Configurator
                                    </h3>

                                    <div className="grid grid-cols-2 p-1 bg-black/40 rounded-xl border border-white/5 mb-6">
                                        <button onClick={() => setProtectionEnabled(true)} className={`py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${protectionEnabled ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-slate-500 hover:text-slate-300'}`}>Korumalı</button>
                                        <button onClick={() => setProtectionEnabled(false)} className={`py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${!protectionEnabled ? 'bg-red-600 text-white shadow-lg shadow-red-600/20' : 'text-slate-500 hover:text-slate-300'}`}>Açık</button>
                                    </div>

                                    <div className="space-y-6">
                                        <div>
                                            <h4 className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-3">Algoritma Seçimi</h4>
                                            <div className="grid grid-cols-2 gap-2">
                                                {Object.keys(educationalContent).map(id => (
                                                    <button key={id} onClick={() => { setAlgorithm(id); setTotalAccepted(0); setTotalRejected(0); setHistory([]); }}
                                                        className={`py-3 px-2 rounded-xl text-[9px] font-black border transition-all uppercase tracking-tighter ${algorithm === id ? 'bg-blue-600/10 border-blue-500 text-blue-400' : 'bg-white/[0.02] border-white/5 text-slate-500 hover:border-white/10'}`}
                                                    >
                                                        {educationalContent[id].title.split(' (')[0]}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="space-y-4 pt-4 border-t border-white/5">
                                            <div>
                                                <div className="flex justify-between text-[10px] font-bold mb-3 uppercase tracking-widest">
                                                    <span className="text-slate-500">Kapasite / Bucket Size</span>
                                                    <span className="text-blue-500">{capacity} PKT</span>
                                                </div>
                                                <input type="range" min="1" max="50" value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} className="w-full h-1.5 bg-white/5 rounded-lg appearance-none cursor-pointer accent-blue-600" />
                                            </div>
                                            <div>
                                                <div className="flex justify-between text-[10px] font-bold mb-3 uppercase tracking-widest">
                                                    <span className="text-slate-500">Yenileme Hızı / Refill</span>
                                                    <span className="text-blue-500">{refillRate} REQ/S</span>
                                                </div>
                                                <input type="range" min="0.1" max="20" step="0.1" value={refillRate} onChange={(e) => setRefillRate(Number(e.target.value))} className="w-full h-1.5 bg-white/5 rounded-lg appearance-none cursor-pointer accent-blue-600" />
                                            </div>
                                        </div>
                                    </div>
                                </section>

                                <section className="bg-blue-600/5 border border-blue-600/20 rounded-2xl p-6 relative overflow-hidden">
                                    <div className="absolute top-0 right-0 p-4 opacity-5">
                                        {React.createElement(educationalContent[algorithm].icon, { className: "w-16 h-16 text-blue-500" })}
                                    </div>
                                    <h4 className="text-[10px] font-black text-blue-500 uppercase tracking-widest mb-1 italic">Teorik Katman</h4>
                                    <h3 className="text-sm font-black text-white mb-2 uppercase tracking-tighter">{educationalContent[algorithm].title}</h3>
                                    <p className="text-[11px] text-slate-400 font-medium leading-relaxed italic">"{educationalContent[algorithm].desc}"</p>
                                </section>
                            </div>

                            {/* Center: Live Simulation */}
                            <div className="col-span-12 lg:col-span-5 space-y-6">
                                <section className="bg-black/40 border border-white/5 rounded-2xl p-6 shadow-2xl overflow-hidden relative">
                                    <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] mb-6 flex items-center gap-2">
                                        Neural Simulation Engine
                                    </h3>
                                    
                                    <div className="relative h-64 bg-black/40 border border-white/5 rounded-2xl flex flex-col items-center justify-end pb-8 group overflow-hidden">
                                        <div className="absolute inset-0 bg-gradient-to-t from-blue-500/[0.03] to-transparent" />
                                        
                                        <div className="w-full px-16 h-48 flex items-end justify-center relative">
                                            {algorithm === 'token-bucket' && (
                                                <motion.div 
                                                    animate={{ height: `${(tokens / capacity) * 100}%` }}
                                                    className="w-full bg-gradient-to-t from-blue-600 to-blue-400 border-t-2 border-blue-300 rounded-t-xl shadow-[0_0_40px_-10px_rgba(37,99,235,0.4)]"
                                                >
                                                    <div className="w-full h-full opacity-20 bg-[linear-gradient(45deg,transparent_25%,rgba(255,255,255,0.1)_25%,rgba(255,255,255,0.1)_50%,transparent_50%,transparent_75%,rgba(255,255,255,0.1)_75%,rgba(255,255,255,0.1))] bg-[length:10px_10px]" />
                                                </motion.div>
                                            )}
                                            {algorithm === 'leaky-bucket' && (
                                                <div className="flex flex-col-reverse gap-1.5 w-full max-h-full pb-4 items-center">
                                                    <AnimatePresence>
                                                        {Array.from({ length: queue.length }).map((_, i) => (
                                                            <motion.div key={i} initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }}
                                                                className="h-2 w-full max-w-[200px] bg-blue-500 rounded-full shadow-[0_0_10px_rgba(59,130,246,0.3)]"
                                                            />
                                                        ))}
                                                    </AnimatePresence>
                                                </div>
                                            )}
                                            {(algorithm === 'fixed-window' || algorithm === 'sliding-window') && (
                                                <div className="flex flex-wrap gap-2 justify-center content-end pb-6">
                                                    {Array.from({ length: capacity }).map((_, i) => (
                                                        <div key={i} className={`w-3 h-3 rounded-sm border transition-all duration-300 ${i < (algorithm === 'fixed-window' ? windowCounter : requestLog.length) ? 'bg-red-500/80 border-red-400 shadow-[0_0_10px_rgba(239,68,68,0.4)]' : 'bg-blue-500/20 border-blue-500/30'}`} />
                                                    ))}
                                                </div>
                                            )}
                                        </div>

                                        <div className="mt-4 text-center">
                                            <div className="text-4xl font-black text-white italic tracking-tighter drop-shadow-2xl">
                                                {algorithm === 'token-bucket' ? `${Math.floor(tokens)}` : 
                                                 algorithm === 'leaky-bucket' ? `${queue.length}` :
                                                 algorithm === 'fixed-window' ? `${windowCounter}` : `${requestLog.length}`}
                                                <span className="text-sm font-bold text-slate-500 not-italic ml-2">/ {capacity}</span>
                                            </div>
                                            <div className="text-[9px] font-black text-slate-500 uppercase tracking-[0.4em] mt-1">Hücre Doluluk Oranı</div>
                                        </div>
                                    </div>

                                    <div className="mt-6 space-y-3">
                                        <div className="grid grid-cols-2 gap-3">
                                            <button onClick={handleRequest} className="py-4 bg-white/5 border border-white/5 hover:border-blue-500/50 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-white transition-all">Tekil İstek Gönder</button>
                                            <button onClick={() => { for(let i=0; i<5; i++) setTimeout(handleRequest, i*50) }} className="py-4 bg-white/5 border border-white/5 hover:border-orange-500/50 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-white transition-all">Burst Paket Gönder (5x)</button>
                                        </div>
                                        <button onClick={() => setIsSpamming(!isSpamming)} className={`w-full py-5 rounded-xl text-[11px] font-black uppercase tracking-[0.3em] transition-all shadow-2xl ${isSpamming ? 'bg-red-600 shadow-red-600/20 text-white animate-pulse' : 'bg-blue-600 shadow-blue-600/20 text-white hover:bg-blue-500'}`}>
                                            {isSpamming ? '>> STRESS TEST DURDUR' : '>> STRESS TEST BAŞLAT'}
                                        </button>
                                    </div>
                                </section>
                            </div>

                            {/* Right: Monitoring & History */}
                            <div className="col-span-12 lg:col-span-3 space-y-6">
                                <section className="bg-black/40 border border-white/5 rounded-2xl p-6 h-[250px] relative overflow-hidden group">
                                    <div className="absolute top-0 right-0 p-4 opacity-5">
                                        <Activity className="w-16 h-16 text-blue-500" />
                                    </div>
                                    <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] mb-6">Real-time Stream</h3>
                                    <div className="h-[150px] w-full mt-4">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <AreaChart data={history}>
                                                <defs>
                                                    <linearGradient id="colorAcc" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#22c55e" stopOpacity={0.1} /><stop offset="95%" stopColor="#22c55e" stopOpacity={0} /></linearGradient>
                                                    <linearGradient id="colorRej" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#ef4444" stopOpacity={0.1} /><stop offset="95%" stopColor="#ef4444" stopOpacity={0} /></linearGradient>
                                                </defs>
                                                <Area type="monotone" dataKey="accepted" stroke="#22c55e" strokeWidth={1} fill="url(#colorAcc)" />
                                                <Area type="monotone" dataKey="rejected" stroke="#ef4444" strokeWidth={1} fill="url(#colorRej)" />
                                            </AreaChart>
                                        </ResponsiveContainer>
                                    </div>
                                </section>

                                <section className="bg-black/40 border border-white/5 rounded-2xl p-6 h-[400px] flex flex-col">
                                    <div className="flex items-center justify-between mb-6">
                                        <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">Traffic Logs</h3>
                                        <button onClick={() => setLogs([])} className="p-1.5 hover:bg-white/5 rounded-lg text-slate-600"><Trash2 className="w-3.5 h-3.5" /></button>
                                    </div>
                                    <div className="flex-1 space-y-2 font-mono text-[9px] overflow-y-auto pr-2 custom-scrollbar">
                                        {logs.map(log => (
                                            <div key={log.id} className="flex items-center justify-between border-b border-white/[0.03] pb-1.5 last:border-0 group">
                                                <span className={log.type === 'error' ? 'text-red-500' : log.type === 'success' ? 'text-green-500' : 'text-blue-500/60'}>{log.message}</span>
                                                <span className="text-[8px] text-slate-700 opacity-0 group-hover:opacity-100 transition-opacity">{log.time}</span>
                                            </div>
                                        ))}
                                    </div>
                                </section>
                            </div>
                        </motion.div>
                    )}

                    {/* === Comparison Tab === */}
                    {activeTab === 'comparison' && (
                        <motion.div
                            key="comparison"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.2 }}
                        >
                            <AlgoComparison />
                        </motion.div>
                    )}

                    {/* === Traffic Generator Tab === */}
                    {activeTab === 'traffic' && (
                        <motion.div
                            key="traffic"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.2 }}
                        >
                            <TrafficGenerator />
                        </motion.div>
                    )}

                    {/* === Scenario Editor Tab === */}
                    {activeTab === 'editor' && (
                        <motion.div
                            key="editor"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.2 }}
                        >
                            <ScenarioEditor />
                        </motion.div>
                    )}
                </AnimatePresence>
            </main>

            {/* Custom Styles */}
            <style dangerouslySetInnerHTML={{ __html: `
                .custom-scrollbar::-webkit-scrollbar { width: 3px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.05); border-radius: 10px; }
                input[type=range]::-webkit-slider-thumb {
                   -webkit-appearance: none; height: 14px; width: 14px; border-radius: 50%;
                   background: #3b82f6; cursor: pointer; border: 2px solid white; box-shadow: 0 0 10px rgba(59, 130, 246, 0.5);
                }
            `}} />
        </div>
    );
};

export default App;
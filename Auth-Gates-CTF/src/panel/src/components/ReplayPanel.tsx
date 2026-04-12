import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Play, 
    Shield, 
    Zap, 
    Trash2, 
    Copy, 
    Check, 
    Clock, 
    Target, 
    Cpu, 
    Terminal, 
    Key, 
    ExternalLink,
    AlertTriangle,
    CheckCircle2,
    XCircle,
    RotateCcw
} from 'lucide-react';

interface CapturedToken {
    id: string;
    raw: string;
    token_type: string;
    captured_at: string;
    source_url: string;
    jwt_payload?: {
        exp?: number;
        sub?: string;
        claims: any;
    };
}

interface ReplayResult {
    attempt: number;
    status_code: number;
    latency_ms: number;
    timestamp: string;
    verdict: 'Accepted' | 'Rejected' | 'Expired' | 'RateLimited' | 'Error';
    body_preview: string;
}

const ReplayPanel: React.FC = () => {
    const [tokens, setTokens] = useState<CapturedToken[]>([]);
    const [selectedToken, setSelectedToken] = useState<CapturedToken | null>(null);
    const [targetUrl, setTargetUrl] = useState('');
    const [repeatCount, setRepeatCount] = useState(10);
    const [delay, setDelay] = useState(500);
    const [spoofIp, setSpoofIp] = useState(true);
    
    const [isAttacking, setIsAttacking] = useState(false);
    const [taskId, setTaskId] = useState<string | null>(null);
    const [results, setResults] = useState<ReplayResult[]>([]);
    const [copiedId, setCopiedId] = useState<string | null>(null);

    const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';

    const fetchTokens = async () => {
        try {
            const resp = await fetch(`${baseUrl}/api/replay/tokens`);
            const data = await resp.json();
            setTokens(data);
        } catch (e) {
            console.error("Failed to fetch tokens", e);
        }
    };

    const clearTokens = async () => {
        if (!confirm("Are you sure you want to clear all captured tokens?")) return;
        try {
            await fetch(`${baseUrl}/api/replay/tokens/clear`, { method: 'POST' });
            setTokens([]);
            setSelectedToken(null);
        } catch (e) {
            console.error("Failed to clear tokens", e);
        }
    };

    const startAttack = async () => {
        if (!selectedToken || !targetUrl) return;
        
        setIsAttacking(true);
        setResults([]);
        setTaskId(null);

        try {
            const resp = await fetch(`${baseUrl}/api/replay/start-attack`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    target_url: targetUrl,
                    token_id: selectedToken.id,
                    delay_ms: delay,
                    repeat_count: repeatCount,
                    spoof_ip: spoofIp,
                    custom_headers: {}
                })
            });
            const data = await resp.json();
            setTaskId(data.task_id);
        } catch (e) {
            console.error("Attack failed to start", e);
            setIsAttacking(false);
        }
    };

    useEffect(() => {
        fetchTokens();
        const interval = setInterval(fetchTokens, 5000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        if (!taskId) return;

        const pollResults = async () => {
            try {
                const resp = await fetch(`${baseUrl}/api/replay/attack-results/${taskId}`);
                const data = await resp.json();
                if (data.status === 'finished') {
                    setResults(data.results);
                    setIsAttacking(false);
                    setTaskId(null);
                }
            } catch (e) {
                console.error("Polling failed", e);
            }
        };

        const interval = setInterval(pollResults, 1000);
        return () => clearInterval(interval);
    }, [taskId]);

    const copyToClipboard = (text: string, id: string) => {
        navigator.clipboard.writeText(text);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
    };

    const getVerdictColor = (verdict: string) => {
        switch (verdict) {
            case 'Accepted': return 'text-green-500';
            case 'Rejected': return 'text-red-500';
            case 'Expired': return 'text-orange-500';
            case 'RateLimited': return 'text-yellow-500';
            case 'Error': return 'text-red-700 font-bold';
            default: return 'text-slate-500';
        }
    };

    const getVerdictIcon = (verdict: string) => {
        switch (verdict) {
            case 'Accepted': return <CheckCircle2 className="w-4 h-4 text-green-500" />;
            case 'Rejected': return <XCircle className="w-4 h-4 text-red-500" />;
            case 'Expired': return <Clock className="w-4 h-4 text-orange-500" />;
            case 'RateLimited': return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
            case 'Error': return <XCircle className="w-4 h-4 text-red-700" />;
            default: return <RotateCcw className="w-4 h-4 text-slate-500" />;
        }
    };

    return (
        <div className="flex flex-col h-full space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-3xl font-black text-white tracking-tighter uppercase flex items-center gap-4">
                        <Zap className="w-8 h-8 text-yellow-500" />
                        Replay Attack Lab
                    </h2>
                    <p className="text-[10px] text-slate-500 font-black uppercase tracking-[0.4em] italic mt-1">
                        Token interception & cross-session reuse engine
                    </p>
                </div>
                <button 
                    onClick={clearTokens}
                    className="flex items-center gap-2 px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 rounded-xl transition-all text-xs font-bold uppercase tracking-widest"
                >
                    <Trash2 className="w-4 h-4" /> Clear Tokens
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0">
                {/* Token List */}
                <div className="lg:col-span-4 bg-[#0a0d14] border border-white/5 rounded-2xl flex flex-col min-h-0">
                    <div className="p-4 border-b border-white/5 flex items-center justify-between">
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Intercepted Sessions</span>
                        <span className="px-2 py-0.5 bg-blue-500/10 text-blue-500 text-[10px] font-bold rounded-full">{tokens.length}</span>
                    </div>
                    <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                        {tokens.map(token => (
                            <motion.div
                                key={token.id}
                                layoutId={token.id}
                                onClick={() => {
                                    setSelectedToken(token);
                                    if (!targetUrl) setTargetUrl(token.source_url);
                                }}
                                className={`p-4 rounded-xl border cursor-pointer transition-all group ${
                                    selectedToken?.id === token.id 
                                    ? 'bg-blue-500/10 border-blue-500/50 shadow-[0_0_20px_rgba(59,130,246,0.1)]' 
                                    : 'bg-white/[0.02] border-white/5 hover:border-white/20'
                                }`}
                            >
                                <div className="flex justify-between items-start mb-2">
                                    <div className="flex items-center gap-2">
                                        <div className={`p-1.5 rounded-lg ${token.token_type === 'JWT' ? 'bg-purple-500/20 text-purple-500' : 'bg-blue-500/20 text-blue-500'}`}>
                                            <Key className="w-3.5 h-3.5" />
                                        </div>
                                        <span className="text-[10px] font-black text-white uppercase">{token.token_type}</span>
                                    </div>
                                    <span className="text-[9px] font-bold text-slate-500 italic">
                                        {new Date(token.captured_at).toLocaleTimeString()}
                                    </span>
                                </div>
                                <div className="text-[10px] text-slate-400 font-mono truncate mb-2 opacity-60">
                                    {token.raw}
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-1.5 text-[9px] font-bold text-slate-500 uppercase tracking-tight truncate">
                                        <Target className="w-3 h-3" /> {new URL(token.source_url).pathname}
                                    </div>
                                    <button 
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            copyToClipboard(token.raw, token.id);
                                        }}
                                        className="p-1.5 hover:bg-white/10 rounded-lg text-slate-500 transition-colors"
                                    >
                                        {copiedId === token.id ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                                    </button>
                                </div>
                            </motion.div>
                        ))}
                        {tokens.length === 0 && (
                            <div className="h-full flex flex-col items-center justify-center text-slate-600 opacity-50 py-20">
                                <RotateCcw className="w-12 h-12 mb-4 animate-spin-slow" />
                                <span className="text-[10px] font-black uppercase tracking-widest">Awaiting Traversal Capture...</span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Engagement Area */}
                <div className="lg:col-span-8 flex flex-col space-y-6 min-h-0">
                    {/* Configurator */}
                    <div className="bg-[#0a0d14] border border-white/5 rounded-2xl p-6">
                        <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-6 flex items-center gap-2">
                            <Cpu className="w-4 h-4 text-blue-500" />
                            Engagement Configuration
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-4">
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Target Endpoint</label>
                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                            <Target className="w-4 h-4 text-slate-500 group-focus-within:text-blue-500 transition-colors" />
                                        </div>
                                        <input 
                                            value={targetUrl}
                                            onChange={(e) => setTargetUrl(e.target.value)}
                                            placeholder="https://target-ctf.com/api/v1/user"
                                            className="w-full bg-black/40 border border-white/5 rounded-xl py-3 pl-11 pr-4 text-sm font-bold text-white placeholder:text-slate-700 focus:outline-none focus:border-blue-500/50 transition-all"
                                        />
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Repeat Count</label>
                                        <input 
                                            type="number"
                                            value={repeatCount}
                                            onChange={(e) => setRepeatCount(parseInt(e.target.value))}
                                            className="w-full bg-black/40 border border-white/5 rounded-xl py-3 px-4 text-sm font-bold text-white focus:outline-none focus:border-blue-500/50"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Delay (ms)</label>
                                        <input 
                                            type="number"
                                            value={delay}
                                            onChange={(e) => setDelay(parseInt(e.target.value))}
                                            className="w-full bg-black/40 border border-white/5 rounded-xl py-3 px-4 text-sm font-bold text-white focus:outline-none focus:border-blue-500/50"
                                        />
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-col justify-between">
                                <div className="space-y-4">
                                    <div 
                                        onClick={() => setSpoofIp(!spoofIp)}
                                        className="flex items-center justify-between p-4 bg-white/[0.02] border border-white/5 rounded-xl cursor-pointer hover:bg-white/[0.04] transition-all"
                                    >
                                        <div className="flex items-center gap-3">
                                            <Shield className={`w-5 h-5 ${spoofIp ? 'text-blue-500' : 'text-slate-600'}`} />
                                            <div>
                                                <div className="text-[10px] font-black text-white uppercase tracking-widest">IP Spoofing (XFF)</div>
                                                <div className="text-[9px] text-slate-500 font-bold italic">Randomize client IP per request</div>
                                            </div>
                                        </div>
                                        <div className={`w-10 h-5 rounded-full relative transition-colors ${spoofIp ? 'bg-blue-600' : 'bg-slate-800'}`}>
                                            <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${spoofIp ? 'left-6' : 'left-1'}`} />
                                        </div>
                                    </div>
                                </div>
                                <button 
                                    onClick={startAttack}
                                    disabled={!selectedToken || !targetUrl || isAttacking}
                                    className={`w-full py-4 rounded-xl flex items-center justify-center gap-3 font-black uppercase tracking-[0.2em] transition-all ${
                                        selectedToken && targetUrl && !isAttacking
                                        ? 'bg-blue-500 hover:bg-blue-400 text-white shadow-[0_0_30px_rgba(59,130,246,0.3)]'
                                        : 'bg-slate-900 border border-white/5 text-slate-600 cursor-not-allowed'
                                    }`}
                                >
                                    {isAttacking ? (
                                        <>
                                            <RotateCcw className="w-5 h-5 animate-spin" /> ENGAGEMENT IN PROGRESS...
                                        </>
                                    ) : (
                                        <>
                                            <Play className="w-5 h-5 fill-current" /> Initialize Replay Attack
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Results Table */}
                    <div className="bg-[#0a0d14] border border-white/5 rounded-2xl flex-1 min-h-0 flex flex-col">
                        <div className="p-4 border-b border-white/5 flex items-center justify-between">
                            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Real-time engagement log</span>
                            <div className="flex gap-4">
                                <div className="flex items-center gap-1.5">
                                    <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-tighter">Accepted: {results.filter(r => r.verdict === 'Accepted').length}</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
                                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-tighter">Rejected: {results.filter(r => r.verdict === 'Rejected').length}</span>
                                </div>
                            </div>
                        </div>
                        <div className="flex-1 overflow-y-auto p-0 custom-scrollbar">
                            <table className="w-full text-left border-collapse">
                                <thead className="sticky top-0 bg-[#0a0d14] z-10">
                                    <tr className="border-b border-white/5">
                                        <th className="px-6 py-3 text-[9px] font-black text-slate-500 uppercase tracking-widest">#</th>
                                        <th className="px-6 py-3 text-[9px] font-black text-slate-500 uppercase tracking-widest">Status</th>
                                        <th className="px-6 py-3 text-[9px] font-black text-slate-500 uppercase tracking-widest">Verdict</th>
                                        <th className="px-6 py-3 text-[9px] font-black text-slate-500 uppercase tracking-widest">Latency</th>
                                        <th className="px-6 py-3 text-[9px] font-black text-slate-500 uppercase tracking-widest">Response Details</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <AnimatePresence>
                                        {results.map((res, i) => (
                                            <motion.tr 
                                                initial={{ opacity: 0, x: -10 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                key={i} 
                                                className="border-b border-white/[0.02] hover:bg-white/[0.01] transition-colors group"
                                            >
                                                <td className="px-6 py-4 text-[10px] font-bold text-slate-600">{res.attempt}</td>
                                                <td className="px-6 py-4">
                                                    <span className={`px-2 py-0.5 rounded text-[10px] font-black ${
                                                        res.status_code === 200 ? 'bg-green-500/10 text-green-500' : 
                                                        res.status_code >= 400 ? 'bg-red-500/10 text-red-500' : 'bg-slate-500/10 text-slate-500'
                                                    }`}>
                                                        {res.status_code}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-2">
                                                        {getVerdictIcon(res.verdict)}
                                                        <span className={`text-[10px] font-black uppercase ${getVerdictColor(res.verdict)}`}>
                                                            {res.verdict}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-[10px] font-bold text-slate-400 font-mono">{res.latency_ms.toFixed(1)}ms</td>
                                                <td className="px-6 py-4 text-[10px] font-mono text-slate-500 italic max-w-xs truncate group-hover:text-slate-300 transition-colors">
                                                    {res.body_preview}
                                                </td>
                                            </motion.tr>
                                        ))}
                                    </AnimatePresence>
                                    {results.length === 0 && !isAttacking && (
                                        <tr>
                                            <td colSpan={5} className="px-6 py-20 text-center">
                                                <Terminal className="w-12 h-12 text-blue-500/20 mx-auto mb-4" />
                                                <span className="text-[10px] font-black text-slate-600 uppercase tracking-[0.3em]">Awaiting Execution Sequence...</span>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ReplayPanel;

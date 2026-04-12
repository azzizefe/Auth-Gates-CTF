import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Terminal, 
    Shield, 
    Zap, 
    Wand2, 
    Play, 
    Search, 
    ChevronRight, 
    Code2, 
    AlertTriangle,
    Eye,
    CheckCircle2,
    XCircle,
    Activity,
    BookOpen
} from 'lucide-react';

interface PayloadTemplate {
    id: string;
    category: string;
    raw: string;
    description: string;
    risk_level: number;
}

interface TestResult {
    success: boolean;
    status?: number;
    latency_ms?: number;
    body?: string;
    error?: string;
}

const PayloadLab: React.FC = () => {
    const [templates, setTemplates] = useState<PayloadTemplate[]>([]);
    const [selectedTemplate, setSelectedTemplate] = useState<PayloadTemplate | null>(null);
    const [rawPayload, setRawPayload] = useState('');
    const [mutatedPayload, setMutatedPayload] = useState('');
    const [targetUrl, setTargetUrl] = useState('');
    const [testMethod, setTestMethod] = useState('GET');
    
    const [techniques, setTechniques] = useState<string[]>([]);
    const [isMutating, setIsMutating] = useState(false);
    const [isTesting, setIsTesting] = useState(false);
    const [result, setResult] = useState<TestResult | null>(null);

    const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';

    const mutationOptions = [
        { id: 'double_url', label: 'Double URL Encode', icon: <Search className="w-3.5 h-3.5" />, desc: 'admin -> %2561dmin' },
        { id: 'random_case', label: 'Random Casing', icon: <Code2 className="w-3.5 h-3.5" />, desc: 'SELECT -> sElEcT' },
        { id: 'sql_comments', label: 'SQL Junk Comments', icon: <Shield className="w-3.5 h-3.5" />, desc: 'UNION/**/SELECT' },
        { id: 'obfuscate_spaces', label: 'Space Obfuscation', icon: <Wand2 className="w-3.5 h-3.5" />, desc: 'space -> +' },
        { id: 'html_entities', label: 'HTML Entity Wrap', icon: <Eye className="w-3.5 h-3.5" />, desc: '< -> &#x3c;' },
    ];

    const fetchTemplates = async () => {
        try {
            const resp = await fetch(`${baseUrl}/api/payloads/templates`);
            const data = await resp.json();
            setTemplates(data);
        } catch (e) {
            console.error("Failed to fetch templates", e);
        }
    };

    const applyMutations = async () => {
        if (!rawPayload || techniques.length === 0) {
            setMutatedPayload(rawPayload);
            return;
        }
        setIsMutating(true);
        try {
            const resp = await fetch(`${baseUrl}/api/payloads/mutate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    payload: rawPayload,
                    techniques: techniques
                })
            });
            const data = await resp.json();
            setMutatedPayload(data.mutated);
        } catch (e) {
            console.error("Mutation failed", e);
        } finally {
            setIsMutating(false);
        }
    };

    const runTest = async () => {
        if (!targetUrl || !mutatedPayload) return;
        setIsTesting(true);
        setResult(null);
        try {
            const resp = await fetch(`${baseUrl}/api/payloads/test`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    url: targetUrl,
                    payload: mutatedPayload,
                    method: testMethod,
                    headers: {}
                })
            });
            const data = await resp.json();
            setResult(data);
        } catch (e) {
            setResult({ success: false, error: "Network error" });
        } finally {
            setIsTesting(false);
        }
    };

    useEffect(() => {
        fetchTemplates();
    }, []);

    useEffect(() => {
        applyMutations();
    }, [rawPayload, techniques]);

    const toggleTechnique = (id: string) => {
        setTechniques(prev => prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id]);
    };

    return (
        <div className="flex flex-col h-full space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-3xl font-black text-white tracking-tighter uppercase flex items-center gap-4">
                        <Wand2 className="w-8 h-8 text-purple-500" />
                        WAF Bypass Payload Lab
                    </h2>
                    <p className="text-[10px] text-slate-500 font-black uppercase tracking-[0.4em] italic mt-1">
                        Advanced mutation engine & defensive wall probe
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0">
                {/* Templates & Categories */}
                <div className="lg:col-span-3 bg-[#0a0d14] border border-white/5 rounded-2xl flex flex-col min-h-0">
                    <div className="p-4 border-b border-white/5 flex items-center justify-between">
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                            <BookOpen className="w-3.5 h-3.5 text-purple-500" /> Template Library
                        </span>
                    </div>
                    <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
                        {templates.map(tmp => (
                            <div 
                                key={tmp.id}
                                onClick={() => {
                                    setSelectedTemplate(tmp);
                                    setRawPayload(tmp.raw);
                                }}
                                className={`p-3 rounded-xl border transition-all cursor-pointer group ${
                                    selectedTemplate?.id === tmp.id 
                                    ? 'bg-purple-500/10 border-purple-500/50' 
                                    : 'bg-white/[0.02] border-white/5 hover:border-white/20'
                                }`}
                            >
                                <div className="flex justify-between items-start mb-1">
                                    <span className="text-[9px] font-black text-slate-500 uppercase">{tmp.category}</span>
                                    <div className="flex gap-0.5">
                                        {Array.from({ length: 5 }).map((_, i) => (
                                            <div key={i} className={`w-1 h-1 rounded-full ${i < (tmp.risk_level/2) ? 'bg-red-500' : 'bg-slate-800'}`} />
                                        ))}
                                    </div>
                                </div>
                                <div className="text-[11px] font-bold text-white mb-1">{tmp.description}</div>
                                <div className="text-[9px] text-slate-600 font-mono truncate">{tmp.raw}</div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Mutation Engine */}
                <div className="lg:col-span-5 flex flex-col space-y-6 min-h-0">
                    <div className="bg-[#0a0d14] border border-white/5 rounded-2xl p-6 flex flex-col flex-1">
                        <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                            <Zap className="w-4 h-4 text-yellow-500" /> Mutation Sandbox
                        </div>
                        
                        <div className="space-y-4 flex-1 flex flex-col">
                            <div className="flex-1 flex flex-col space-y-2">
                                <label className="text-[10px] font-black text-white/40 uppercase tracking-widest ml-1">Raw Payload</label>
                                <textarea 
                                    value={rawPayload}
                                    onChange={(e) => setRawPayload(e.target.value)}
                                    className="flex-1 w-full bg-black/40 border border-white/5 rounded-xl p-4 text-xs font-mono text-purple-300 placeholder:text-slate-800 focus:outline-none focus:border-purple-500/50 resize-none"
                                    placeholder="Enter raw exploit code..."
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                {mutationOptions.map(opt => (
                                    <div 
                                        key={opt.id}
                                        onClick={() => toggleTechnique(opt.id)}
                                        className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center gap-3 ${
                                            techniques.includes(opt.id)
                                            ? 'bg-purple-500/10 border-purple-500/50'
                                            : 'bg-white/[0.02] border-white/5 hover:border-white/10'
                                        }`}
                                    >
                                        <div className={`p-1.5 rounded-lg ${techniques.includes(opt.id) ? 'bg-purple-500 text-white' : 'bg-white/5 text-slate-500'}`}>
                                            {opt.icon}
                                        </div>
                                        <div>
                                            <div className={`text-[10px] font-black uppercase ${techniques.includes(opt.id) ? 'text-purple-400' : 'text-slate-500'}`}>{opt.label}</div>
                                            <div className="text-[8px] text-slate-600 font-bold italic">{opt.desc}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="relative group p-4 bg-black/60 border-2 border-dashed border-white/5 rounded-xl min-h-[100px]">
                                <div className="absolute top-2 right-4 text-[9px] font-black text-purple-500/40 uppercase tracking-widest flex items-center gap-2">
                                    {isMutating && <Activity className="w-3 h-3 animate-spin" />} Mutated Preview
                                </div>
                                <div className="text-xs font-mono text-purple-400 break-all leading-relaxed whitespace-pre-wrap">
                                    {isMutating ? 'Calculating bypass sequence...' : mutatedPayload || 'Awaiting mutation rules...'}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Execution & Results */}
                <div className="lg:col-span-4 flex flex-col space-y-6 min-h-0">
                    <div className="bg-[#0a0d14] border border-white/5 rounded-2xl p-6">
                        <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-6 flex items-center gap-2">
                            <Target className="w-4 h-4 text-red-500" /> Test Engagement
                        </div>
                        <div className="space-y-4">
                            <div className="flex gap-2">
                                <select 
                                    value={testMethod}
                                    onChange={(e) => setTestMethod(e.target.value)}
                                    className="bg-black/40 border border-white/5 rounded-xl px-4 py-3 text-xs font-black text-blue-500 focus:outline-none focus:border-blue-500/50"
                                >
                                    <option>GET</option>
                                    <option>POST</option>
                                    <option>PUT</option>
                                </select>
                                <input 
                                    value={targetUrl}
                                    onChange={(e) => setTargetUrl(e.target.value)}
                                    placeholder="https://target.com/search"
                                    className="flex-1 bg-black/40 border border-white/5 rounded-xl px-4 py-3 text-xs font-bold text-white placeholder:text-slate-700 focus:outline-none focus:border-red-500/50"
                                />
                            </div>
                            <button 
                                onClick={runTest}
                                disabled={isTesting || !targetUrl || !mutatedPayload}
                                className={`w-full py-4 rounded-xl flex items-center justify-center gap-3 font-black uppercase tracking-[0.2em] transition-all ${
                                    targetUrl && mutatedPayload && !isTesting
                                    ? 'bg-red-600 hover:bg-red-500 text-white shadow-[0_0_30px_rgba(239,68,68,0.3)]'
                                    : 'bg-slate-900 border border-white/5 text-slate-600 cursor-not-allowed'
                                }`}
                            >
                                {isTesting ? <Activity className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5 fill-current" />}
                                {isTesting ? 'EXECUTING PROBE...' : 'Infect Target'}
                            </button>
                        </div>
                    </div>

                    <div className="bg-[#0a0d14] border border-white/5 rounded-2xl p-6 flex-1 min-h-0 flex flex-col overflow-hidden">
                        <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-6">Execution Telemetry</div>
                        
                        <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4">
                            {result ? (
                                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                                    {result.success ? (
                                        <div className="space-y-6">
                                            <div className="grid grid-cols-2 gap-4">
                                                <div className="p-4 bg-white/[0.02] border border-white/5 rounded-xl">
                                                    <div className="text-[9px] font-black text-slate-500 uppercase mb-1">Status Code</div>
                                                    <div className="flex items-center gap-2">
                                                        {result.status === 200 ? <CheckCircle2 className="w-4 h-4 text-green-500" /> : <XCircle className="w-4 h-4 text-red-500" />}
                                                        <span className={`text-xl font-black ${result.status === 200 ? 'text-green-500' : 'text-red-500'}`}>{result.status}</span>
                                                    </div>
                                                </div>
                                                <div className="p-4 bg-white/[0.02] border border-white/5 rounded-xl">
                                                    <div className="text-[9px] font-black text-slate-500 uppercase mb-1">Latency</div>
                                                    <div className="text-xl font-black text-blue-400 font-mono">{result.latency_ms?.toFixed(1)}ms</div>
                                                </div>
                                            </div>
                                            
                                            {result.status === 200 ? (
                                                <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-xl flex items-center gap-3">
                                                    <Shield className="w-5 h-5 text-green-500" />
                                                    <span className="text-[10px] font-black text-green-400 uppercase tracking-widest">WAF BYPASSED SUCCESSFULLY</span>
                                                </div>
                                            ) : (
                                                <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3">
                                                    <AlertTriangle className="w-5 h-5 text-red-500" />
                                                    <span className="text-[10px] font-black text-red-500 uppercase tracking-widest">REQUEST BLOCKED BY DEFENSE</span>
                                                </div>
                                            )}

                                            <div className="space-y-2">
                                                <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Response Sample</div>
                                                <div className="bg-black/60 p-4 rounded-xl border border-white/5 font-mono text-[10px] text-slate-400 break-all h-40 overflow-y-auto custom-scrollbar">
                                                    {result.body}
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="p-6 text-center space-y-4">
                                            <XCircle className="w-12 h-12 text-red-600 mx-auto opacity-50" />
                                            <div className="text-xs font-bold text-red-400">{result.error}</div>
                                        </div>
                                    )}
                                </motion.div>
                            ) : (
                                <div className="h-full flex flex-col items-center justify-center opacity-20 py-20">
                                    <Terminal className="w-16 h-16 mb-4" />
                                    <span className="text-[10px] font-black uppercase tracking-widest">Awaiting engagement result...</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PayloadLab;

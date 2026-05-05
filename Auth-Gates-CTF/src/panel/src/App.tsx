import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
    Shield,
    ShieldAlert,
    Activity,
    Terminal as TerminalIcon,
    Settings,
    Play,
    Plus,
    Trash2,
    Network,
    BarChart3,
    Lock,
    Globe,
    Database,
    X,
    ChevronRight,
    Zap,
    Key,
    Code,
    FileText,
    Wand2,
    Cpu,
    Flag
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import AnomalyDashboard from './components/AnomalyDashboard';
import ReplayPanel from './components/ReplayPanel';
import PayloadLab from './components/PayloadLab';
import CommandPalette from './components/CommandPalette';
import PluginInventory from './components/PluginInventory';
import CTFMode from './components/CTF/CTFMode';
import { useAnomalyStream } from './hooks/useAnomalyStream';
import { useTheme } from './context/ThemeContext';
import { useSettings } from './hooks/useSettings';
import ScanHistoryView from './components/ScanHistoryView';
import TargetManagerView from './components/TargetManagerView';
import SettingsView from './components/SettingsView';
import { useTranslation } from 'react-i18next';
import NotificationCenter from './components/NotificationCenter';
import { useNotifications } from './context/NotificationContext';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';

// New Modular Views
import MainDashboard from './views/MainDashboard';
import TelemetryView from './views/TelemetryView';
import HeatmapGraph from './components/charts/HeatmapGraph';
import TacticalOverlay from './components/layout/TacticalOverlay';

interface Target {
    id: string;
    name: string;
    url: string;
    method: string;
    protocol: string;
    headers: string;
    body?: string;
    auth: any;
    phases: any[];
    preTestLoginEnabled: boolean;
    preTestUrl: string;
    preTestBody: string;
    evasionProfile: 'None' | 'FastMutation' | 'AdvancedStealth';
    status: string;
}

// INITIAL_TARGETS moved to backend config
const INITIAL_TARGETS: Target[] = [];

const App = () => {
    // 1. Basic Context & Config Hooks
    const { t } = useTranslation();
    const { settings } = useSettings();
    const { theme, toggleTheme } = useTheme();
    const { addNotification } = useNotifications();
    
    const wsUrl = settings.wsUrl;
    const apiUrl = settings.apiUrl;

    // 2. State & Refs
    const [targets, setTargets] = useState<Target[]>(INITIAL_TARGETS);
    const [activeTargetId, setActiveTargetId] = useState<string | null>(null);
    const [isRunning, setIsRunning] = useState(false);
    const [logs, setLogs] = useState<{ id: string, msg: string, type: string, time: string }[]>([]);
    const [stats, setStats] = useState<{
        accepted: number,
        rejected: number,
        breakdown: Record<string, number>,
        total: number,
        latencySamples: number[],
        securityHeaders: [string, string][]
    }>({ 
        accepted: 0, 
        rejected: 0, 
        breakdown: {}, 
        total: 0, 
        latencySamples: [], 
        securityHeaders: [] 
    });
    const [statsHistory, setStatsHistory] = useState<{time: string, rps: number, latency: number}[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [helpModalOpen, setHelpModalOpen] = useState(false);
    const [aiCommentary, setAiCommentary] = useState<string>(t('dashboard.ai.init'));
    const [lastWafDetected, setLastWafDetected] = useState<string | null>(null);
    const [activeView, setActiveView] = useState<
        'dashboard' | 'anomalies' | 'reports' | 'replay-lab' | 'telemetry' |
        'heatmap' | 'targets' | 'plugin-intelligence' | 'payload-lab' | 'settings' | 'ctf'
    >('dashboard');
    const [availablePlugins, setAvailablePlugins] = useState<{name: string, description: string}[]>([]);
    const [healthStatus, setHealthStatus] = useState<'nominal' | 'degraded' | 'offline'>('nominal');
    
    const [newTarget, setNewTarget] = useState({
        name: '',
        url: 'http://localhost:8080/api/test',
        method: 'GET',
        protocol: 'Http',
        authType: 'None',
        authToken: '',
        authKey: 'x-api-key',
        authValue: '',
        authUser: '',
        authPass: '',
        headers: '{}',
        body: '',
        preTestLoginEnabled: false,
        preTestUrl: '',
        preTestBody: '',
        evasionProfile: 'None',
        phases: [{ id: Date.now(), label: 'Exploration', count: 20, concurrency: 5 }]
    });

    const commentaryLoop = useRef<any>(null);
    const logCounter = useRef(0);
    const lastTotalRef = useRef(0);

    // 3. Memoized Values
    const activeTarget = useMemo(() => targets.find(t => t.id === activeTargetId), [targets, activeTargetId]);

    // 4. Helper Functions (useCallback)
    const addLog = useCallback((msg: string, type = 'info') => {
        const id = `${Date.now()}-${logCounter.current++}`;
        setLogs(prev => [{ id, msg, type, time: new Date().toLocaleTimeString() }, ...prev].slice(0, 100));
    }, []);

    const exportReport = useCallback(() => {
        if (!activeTarget) return;
        const data = {
            target: activeTarget,
            stats,
            logs,
            timestamp: new Date().toISOString(),
            version: '1.0.0-PRO'
        };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `report-${activeTarget.name.replace(/\s+/g, '-').toLowerCase()}-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        addLog('📥 Project report exported successfully', 'success');
    }, [activeTarget, stats, logs, addLog]);

    const updatePhase = useCallback((id: number, field: string, value: any) => {
        setNewTarget(prev => ({
            ...prev,
            phases: prev.phases.map(p => p.id === id ? { ...p, [field]: value } : p)
        }));
    }, []);

    const handleAddTarget = useCallback(() => {
        const id = Date.now().toString();
        
        let authObj: any = { type: newTarget.authType };
        if (newTarget.authType === 'Bearer') authObj.value = newTarget.authToken;
        if (newTarget.authType === 'Cookie') authObj.value = newTarget.authToken;
        if (newTarget.authType === 'ApiKey') { authObj.key = newTarget.authKey; authObj.value = newTarget.authValue; }
        if (newTarget.authType === 'Basic') { authObj.user = newTarget.authUser; authObj.pass = newTarget.authPass; }

        const target: Target = {
            id,
            name: newTarget.name || `Target ${id}`,
            url: newTarget.url,
            method: newTarget.method,
            protocol: newTarget.protocol,
            headers: newTarget.headers,
            body: newTarget.body,
            auth: authObj,
            phases: newTarget.phases,
            preTestLoginEnabled: newTarget.preTestLoginEnabled,
            preTestUrl: newTarget.preTestUrl,
            preTestBody: newTarget.preTestBody,
            evasionProfile: newTarget.evasionProfile as 'None' | 'FastMutation' | 'AdvancedStealth',
            status: 'idle'
        };
        
        setTargets(prev => [...prev.filter(x => x.id !== target.id), target]);
        setActiveTargetId(id);
        setIsModalOpen(false);
    }, [newTarget]);

    // 5. Complex Engine Handlers (useCallback)
    const handleEngineMessage = useCallback((msg: any) => {
        if (msg.type === 'Log') {
            addLog(msg.data.msg, msg.data.level || 'info');
        } else if (msg.type === 'Update') {
            const update = msg.data;
            setStats(prev => {
                const newBreakdown = { ...prev.breakdown };
                const statusKey = update.status.toString();
                newBreakdown[statusKey] = (newBreakdown[statusKey] || 0) + 1;
                
                const total = Object.values(newBreakdown).reduce((a, b) => a + b, 0);
                const rejected = newBreakdown['429'] || 0;
                const accepted = total - rejected;
                
                const newLatency = [...prev.latencySamples, update.elapsed_ms].slice(-100);
                
                return {
                    ...prev,
                    total,
                    accepted,
                    rejected,
                    breakdown: newBreakdown,
                    latencySamples: newLatency
                };
            });
            
            if (update.waf_detected) {
                setLastWafDetected(t('dashboard.ai.waf_detected') || "SHIELD ACTIVE: WAF SIGNATURE MATCHED");
                addNotification('warning', `WAF Triggered: ${update.status} code returned during probe.`);
            }
        } else if (msg.type === 'Final') {
            addLog(`🔱 Final Report Synchronized for ${msg.data.target_name}`, 'success');
            addNotification('success', `Scan complete: ${msg.data.target_name} analysis is ready.`);
        } else if (msg.type === 'Raw') {
            const data = msg.data;
            if (data.includes('✅') || data.includes('SUCCESS')) {
                addLog(data, 'success');
            } else if (data.includes('🚨') || data.includes('RATE LIMITED')) {
                addLog(data, 'error');
            } else if (data.includes('🚀') || data.includes('STARTING')) {
                addLog(data, 'warning');
            } else {
                addLog(data, 'info');
            }
        }
    }, [addLog, t, addNotification]);

    const startAnalysis = useCallback(async () => {
        if (!activeTarget) return;
        setIsRunning(true);
        setStats({ accepted: 0, rejected: 0, breakdown: {}, total: 0, latencySamples: [], securityHeaders: [] });
        setLogs([]);
        setLastWafDetected(null);
        setAiCommentary("ATTACK INITIALIZED. SCANNING FOR RATE LIMIT BOUNDARIES...");

        if (commentaryLoop.current) clearInterval(commentaryLoop.current);
        const commentaryBank = [
            "MONITORING THROUGHPUT...",
            "ANALYZING CLOUDFLARE FINGERPRINTS...",
            "SCALING CONCURRENCY VECTORS...",
            "OBSERVING DELAY PATTERNS...",
            "REFINING PAYLOAD STRUCTURES...",
            "EVADING HEURISTIC DETECTION..."
        ];
        commentaryLoop.current = setInterval(() => {
            setAiCommentary(commentaryBank[Math.floor(Math.random() * commentaryBank.length)]);
        }, 4000);

        addLog(`🚀 Launching Penetration: ${activeTarget.name}`, 'warning');

        try {
            const customHeaders = JSON.parse(activeTarget.headers || '{}');
            
            let auth: any = { type: 'None' };
            switch (activeTarget.auth?.type) {
                case 'Bearer': auth = { type: 'Bearer', value: activeTarget.auth.value }; break;
                case 'ApiKey': auth = { type: 'ApiKey', value: { key: activeTarget.auth.key, value: activeTarget.auth.value } }; break;
                case 'Basic': auth = { type: 'Basic', value: { user: activeTarget.auth.user, pass: activeTarget.auth.pass } }; break;
                case 'Cookie': auth = { type: 'Cookie', value: activeTarget.auth.value }; break;
            }

            const config = {
                name: activeTarget.name,
                protocol: activeTarget.protocol,
                url: activeTarget.url,
                method: activeTarget.method,
                auth,
                evasion_profile: activeTarget.evasionProfile,
                custom_headers: customHeaders,
                body: activeTarget.body || null,
                phases: activeTarget.phases.map((p: any) => ({
                    label: p.label,
                    count: parseInt(p.count),
                    concurrency: parseInt(p.concurrency)
                })),
                pre_test_login: activeTarget.preTestLoginEnabled ? {
                    name: "Login-Step",
                    protocol: activeTarget.protocol,
                    url: activeTarget.preTestUrl,
                    method: "POST",
                    auth: { type: "None" },
                    custom_headers: { "Content-Type": "application/json" },
                    body: activeTarget.preTestBody,
                    phases: [],
                    pre_test_login: null
                } : null
            };

            const response = await fetch(`${apiUrl}/api/run`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ config })
            });

            if (!response.ok) throw new Error(`Engine unreachable (${response.status})`);
            
            const result = await response.json();
            
            if (result.success && result.report) {
                const report = result.report;
                const rejected = report.status_breakdown['429'] || 0;
                const total = report.total_requests;
                const accepted = total - rejected;
                
                setStats({
                    accepted,
                    rejected,
                    total,
                    breakdown: report.status_breakdown || {},
                    latencySamples: report.latency_samples || [],
                    securityHeaders: report.security_headers || []
                });
                addLog(`✅ Analysis Synchronized: ${total} probes validated.`, 'success');
            }
        } catch (error: any) {
            addLog(`❌ Fatal Error: ${error.message}`, 'error');
        } finally {
            setIsRunning(false);
            if (commentaryLoop.current) clearInterval(commentaryLoop.current);
            setAiCommentary(t('dashboard.ai.standing_by') || "AWAITING COMMAND...");
        }
    }, [activeTarget, apiUrl, addLog, t]);

    // 6. Custom Logic Hooks & Effects (Always last in init order)
    const { anomalies, status: wsStatus } = useAnomalyStream(wsUrl, handleEngineMessage);

    useKeyboardShortcuts({
        'Ctrl+N': () => setIsModalOpen(true),
        'Ctrl+R': () => window.location.reload(),
        'Ctrl+E': exportReport,
        '?': () => setHelpModalOpen(true)
    });

    useEffect(() => {
        const checkHealth = async () => {
            try {
                const res = await fetch('/api/health');
                if (res.ok) setHealthStatus('nominal');
                else setHealthStatus('degraded');
            } catch {
                setHealthStatus('offline');
            }
        };
        const interval = setInterval(checkHealth, 5000);
        checkHealth();
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        if (!isRunning) {
            setStatsHistory([]);
            lastTotalRef.current = 0;
            return;
        }

        const interval = setInterval(() => {
            setStatsHistory(prev => {
                const currentTotal = stats.total;
                const rps = currentTotal - lastTotalRef.current;
                lastTotalRef.current = currentTotal;
                
                const avgLatency = stats.latencySamples.length > 0 
                    ? stats.latencySamples.reduce((a, b) => a + b, 0) / stats.latencySamples.length 
                    : 0;

                const newHistory = [...prev, {
                    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                    rps,
                    latency: Math.round(avgLatency)
                }].slice(-60);

                return newHistory;
            });
        }, 1000);

        return () => clearInterval(interval);
    }, [isRunning, stats.total, stats.latencySamples]);

    useEffect(() => {
        const fetchTargets = async () => {
            try {
                const res = await fetch(`${apiUrl}/api/targets`);
                if (res.ok) setTargets(await res.json());
            } catch (e) { console.error("Target fetch failed", e); }
        };

        const fetchPlugins = async () => {
            try {
                const res = await fetch(`${apiUrl}/api/plugins`);
                if (res.ok) setAvailablePlugins(await res.json());
            } catch (e) { console.error("Plugin fetch failed", e); }
        };

        fetchTargets();
        fetchPlugins();
    }, [apiUrl]);

    return (
        <div className="min-h-screen bg-[#020617] text-slate-300 font-sans selection:bg-blue-500/30 relative overflow-hidden flex flex-col">
            <CommandPalette 
                onNavigate={setActiveView} 
                onOpenPlayground={() => window.open('http://localhost:3003', '_blank')} 
            />
            {/* Cyberdeck Effects */}
            <style>{`
                @keyframes flicker {
                    0% { opacity: 0.97; }
                    5% { opacity: 0.95; }
                    10% { opacity: 0.9; }
                    15% { opacity: 0.95; }
                    25% { opacity: 0.98; }
                    30% { opacity: 0.92; }
                    100% { opacity: 0.98; }
                }
                .custom-scrollbar::-webkit-scrollbar { width: 4px; height: 4px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: rgba(255, 255, 255, 0.02); }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(59, 130, 246, 0.2); border-radius: 10px; }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(59, 130, 246, 0.5); }
                @keyframes fade-in {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-in { animation: fade-in 0.4s ease-out forwards; }
            `}</style>
            
            {/* Cyberdeck Overlay */}
            <div className="fixed inset-0 pointer-events-none z-0 opacity-[0.03]">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,_#3b82f6_0%,_transparent_50%)]"></div>
                <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,_rgba(0,0,0,0.25)_50%),_linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_2px,3px_100%] animate-[flicker_0.15s_infinite]"></div>
            </div>

            {/* Header */}
            <header className="h-16 border-b border-white/5 bg-[#0a0d14]/95 backdrop-blur-md flex items-center justify-between px-6 shrink-0 z-[60] relative overflow-hidden">
                <div className="absolute inset-0 bg-blue-500/5 opacity-50"></div>
                {/* Left: Logo */}
                <div className="flex items-center gap-4 relative">
                    <div className="relative group">
                        <div className="absolute inset-0 bg-blue-500 blur-lg opacity-20 animate-pulse"></div>
                        <div className="relative bg-gradient-to-br from-blue-600 to-blue-800 p-2 rounded-xl border border-blue-400/30">
                            <Activity className="w-6 h-6 text-white" />
                        </div>
                    </div>
                    <div>
                        <h1 className="text-white font-black tracking-tighter text-xl">AUTH <span className="text-blue-500">GATES</span></h1>
                        <div className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-ping"></span>
                            <p className="text-[10px] text-slate-500 uppercase tracking-[0.3em] font-bold">{t('dashboard.status.engine_connected')}: 8080</p>
                        </div>
                    </div>
                </div>

                {/* Center: AI Analyst + Nav */}
                <div className="flex items-center gap-3 mx-auto">
                    {/* AI Analyst Terminal */}
                    <div className="hidden lg:flex flex-col gap-0.5 bg-black/40 border border-white/5 rounded-lg px-4 py-1.5 w-56 backdrop-blur-md relative group overflow-hidden mr-4">
                        <div className="absolute inset-0 bg-blue-500/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                        <div className="flex items-center justify-between pointer-events-none">
                            <span className="text-[8px] font-black text-blue-500 uppercase tracking-[0.3em]">{t('dashboard.ai.insight')}</span>
                        </div>
                        <div className="text-[10px] font-mono text-blue-400 truncate uppercase tracking-widest italic animate-[pulse_4s_infinite]">
                            {aiCommentary}
                        </div>
                    </div>

                    <button onClick={() => setActiveView('dashboard')} className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeView === 'dashboard' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'bg-white/5 text-slate-500 hover:text-slate-300'}`}>{t('nav.dashboard')}</button>
                    <button onClick={() => setActiveView('telemetry')} className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5 ${activeView === 'telemetry' ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-600/20' : 'bg-white/5 text-slate-500 hover:text-slate-300'}`}><TerminalIcon className="w-3 h-3" />TELEMETRY</button>
                    <button onClick={() => setActiveView('heatmap')} className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5 ${activeView === 'heatmap' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'bg-white/5 text-slate-500 hover:text-slate-300'}`}><BarChart3 className="w-3 h-3" />HEATMAP</button>
                    <button onClick={() => setActiveView('anomalies')} className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5 ${activeView === 'anomalies' ? 'bg-red-600 text-white shadow-lg shadow-red-600/20' : 'bg-white/5 text-slate-500 hover:text-slate-300'}`}><ShieldAlert className="w-3 h-3" />{t('nav.anomalies')}{anomalies.length > 0 && <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>}</button>
                    <button onClick={() => setActiveView('reports')} className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5 ${activeView === 'reports' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'bg-white/5 text-slate-500 hover:text-slate-300'}`}><FileText className="w-3 h-3" />{t('nav.reports')}</button>
                    <button onClick={() => setActiveView('targets')} className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5 ${activeView === 'targets' ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20' : 'bg-white/5 text-slate-500 hover:text-slate-300'}`}><Database className="w-3 h-3 text-emerald-400" />{t('nav.targets')}</button>
                    <button onClick={() => setActiveView('replay-lab')} className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5 ${activeView === 'replay-lab' ? 'bg-yellow-600 text-black shadow-lg shadow-yellow-600/20' : 'bg-white/5 text-slate-500 hover:text-slate-300'}`}><Zap className="w-3 h-3 text-yellow-500" />{t('nav.replay')}</button>
                    <button onClick={() => setActiveView('plugin-intelligence')} className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5 ${activeView === 'plugin-intelligence' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'bg-white/5 text-slate-500 hover:text-slate-300'}`}><Cpu className="w-3 h-3 text-indigo-400" />{t('nav.plugins')}</button>
                    <button onClick={() => setActiveView('payload-lab')} className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5 ${activeView === 'payload-lab' ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/20' : 'bg-white/5 text-slate-500 hover:text-slate-300'}`}><Wand2 className="w-3 h-3 text-purple-400" />{t('nav.payloads')}</button>
                    <button onClick={() => setActiveView('settings')} className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5 ${activeView === 'settings' ? 'bg-slate-700 text-white shadow-lg shadow-slate-600/20' : 'bg-white/5 text-slate-500 hover:text-slate-300'}`}><Settings className="w-3 h-3 text-slate-300" />{t('nav.settings')}</button>
                    <button onClick={() => setActiveView('ctf')} className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5 ${activeView === 'ctf' ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/20' : 'bg-white/5 text-slate-500 hover:text-slate-300'}`}><Flag className="w-3 h-3 text-orange-400" />{t('nav.training')}</button>
                    <a href="http://localhost:3003" target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 rounded-lg bg-white/5 text-slate-500 hover:text-blue-400 text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5 border border-transparent hover:border-blue-500/30"><Activity className="w-3 h-3" />{t('nav.playground')}</a>
                </div>

                {/* Right: Status + Actions */}
                <div className="flex items-center gap-4 relative">
                    <div className="hidden md:flex items-center gap-4">
                        <div className="flex flex-col items-end">
                            <span className="text-[10px] text-slate-500 uppercase font-black tracking-widest">{t('dashboard.status.integrity')}</span>
                            <span className={`text-[10px] font-black uppercase tracking-tighter ${healthStatus === 'nominal' ? 'text-green-500' : healthStatus === 'degraded' ? 'text-yellow-500' : 'text-red-500'}`}>
                                {t(`common.${healthStatus}`)}
                            </span>
                        </div>
                        <div className="flex flex-col items-end border-l border-white/10 pl-4">
                            <span className="text-[10px] text-slate-500 uppercase font-black tracking-widest">{t('dashboard.status.telemetry')}</span>
                            <span className={`text-[10px] font-black uppercase tracking-tighter ${wsStatus === 'connected' ? 'text-blue-400' : wsStatus === 'reconnecting' ? 'text-yellow-500 animate-pulse' : 'text-slate-600'}`}>
                                {wsStatus}
                            </span>
                        </div>
                        <button onClick={toggleTheme} className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 transition-all text-slate-400 hover:text-white">
                            <Zap className={`w-3 h-3 ${theme === 'dark' ? 'text-yellow-500' : 'text-blue-500'}`} />
                            <div className={`w-7 h-3.5 rounded-full relative transition-colors ${theme === 'dark' ? 'bg-blue-600' : 'bg-slate-700'}`}>
                                <div className={`absolute top-0.5 w-2.5 h-2.5 bg-white rounded-full transition-all ${theme === 'dark' ? 'right-0.5' : 'left-0.5'}`}></div>
                            </div>
                        </button>
                    </div>
                    <button 
                        onClick={() => setIsModalOpen(true)}
                        className="group relative overflow-hidden bg-white/5 hover:bg-white/10 text-white px-5 py-2 rounded-lg border border-white/10 transition-all flex items-center gap-2"
                    >
                        <div className="absolute inset-0 bg-gradient-to-r from-blue-500/0 via-blue-500/10 to-blue-500/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700"></div>
                        <Plus className="w-4 h-4 text-blue-500" /> <span className="text-xs font-bold">{t('dashboard.actions.new_target')}</span>
                    </button>
                    <NotificationCenter />
                </div>
            </header>

            <div className="flex flex-1 overflow-hidden">
                {/* Left Sidebar */}
                <aside className="w-72 border-r border-white/5 bg-[#080a0f] flex flex-col">
                    <div className="p-4 border-b border-white/5 flex items-center justify-between">
                        <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                            <Database className="w-3.5 h-3.5 text-blue-500" /> {t('nav.targets')}
                        </div>
                        <span className="text-[10px] bg-white/5 px-1.5 py-0.5 rounded text-slate-500">{targets.length}</span>
                    </div>
                    <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                        {targets.map(target => (
                            <motion.div
                                layoutId={target.id}
                                key={target.id}
                                onClick={() => setActiveTargetId(target.id)}
                                className={`group p-4 rounded-xl border transition-all cursor-pointer relative overflow-hidden ${activeTargetId === target.id ? 'bg-blue-600/10 border-blue-500/50' : 'bg-[#0c0f16] border-white/5 hover:border-white/20'}`}
                            >
                                {activeTargetId === target.id && (
                                    <motion.div 
                                        layoutId="active-indicator"
                                        className="absolute left-0 top-0 bottom-0 w-1 bg-blue-500"
                                    />
                                )}
                                <div className="flex items-center justify-between mb-2">
                                    <div className="flex gap-1.5 items-center">
                                        <span className={`text-[8px] px-1 py-0.5 rounded font-black tracking-tighter ${target.method === 'GET' ? 'bg-cyan-500/10 text-cyan-400' : 'bg-red-500/10 text-red-500'}`}>
                                            {target.method}
                                        </span>
                                        <div className="w-1 h-1 rounded-full bg-slate-800"></div>
                                        <span className="text-[8px] font-black tracking-[0.2em] text-slate-600 uppercase">
                                            {target.protocol}
                                        </span>
                                    </div>
                                    <button 
                                        onClick={(e) => { e.stopPropagation(); setTargets(targets.filter(x => x.id !== target.id)); }} 
                                        className="opacity-0 group-hover:opacity-100 text-slate-600 hover:text-red-500 transition-all"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                                <div className={`font-bold text-sm truncate ${activeTargetId === target.id ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'}`}>{target.name}</div>
                                <div className="text-[10px] text-slate-600 truncate mt-1.5 font-mono">{target.url}</div>
                                
                                <div className="mt-3 flex items-center justify-between">
                                    <div className="flex gap-1">
                                        {target.phases.map((_, i) => (
                                            <div key={i} className={`h-1 w-4 rounded-full ${activeTargetId === target.id ? 'bg-blue-500/40' : 'bg-white/5'}`} />
                                        ))}
                                    </div>
                                    <ChevronRight className={`w-3 h-3 transition-transform ${activeTargetId === target.id ? 'text-blue-500 translate-x-0' : 'text-slate-700 -translate-x-2'}`} />
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </aside>

                {/* Main Content */}
                <main className="flex-1 overflow-y-auto bg-[#05070a] p-8 custom-scrollbar">
                    <div className="max-w-6xl mx-auto h-full">
                        <AnimatePresence mode="wait">
                            {activeView === 'dashboard' ? (
                                !activeTarget ? (
                                    <motion.div 
                                        key="no-target"
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -20 }}
                                        className="h-full flex flex-col items-center justify-center space-y-6"
                                    >
                                        <div className="relative">
                                            <Shield className="w-24 h-24 text-slate-900" />
                                            <Lock className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 text-slate-800" />
                                        </div>
                                        <div className="text-center">
                                            <h2 className="text-slate-500 font-bold text-lg mb-2">{t('dashboard.no_engagement_title') || 'No Active Engagement'}</h2>
                                            <p className="text-slate-700 text-sm max-w-xs uppercase tracking-widest leading-loose">{t('dashboard.no_engagement_desc') || 'Select a target from the inventory or initialize a new vector to begin analysis.'}</p>
                                        </div>
                                    </motion.div>
                                ) : (
                                    <motion.div
                                        key="dashboard-active"
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -10 }}
                                        className="space-y-8"
                                    >
                                        <TacticalOverlay isRunning={isRunning} onStop={() => setIsRunning(false)} />
                                        {/* Execution Header */}
                                        <div className="relative group">
                                            <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl blur opacity-10 group-hover:opacity-20 transition duration-1000"></div>
                                            <div className="relative bg-[#0a0d14] border border-white/5 rounded-2xl p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-10">
                                                <div className="space-y-4">
                                                    <div className="flex items-center gap-4">
                                                        <h2 className="text-3xl font-black text-white tracking-tighter">{activeTarget.name}</h2>
                                                        <div className="flex items-center gap-2 bg-blue-500/10 border border-blue-500/20 px-3 py-1 rounded-full">
                                                            <Zap className="w-3.5 h-3.5 text-blue-500 fill-blue-500" />
                                                            <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest">{activeTarget.protocol}</span>
                                                        </div>
                                                    </div>
                                                    <div className="space-y-2">
                                                        <div className="flex items-center gap-2.5 text-xs text-slate-400">
                                                            <Globe className="w-4 h-4 text-blue-500" />
                                                            <span className="font-mono bg-white/5 px-2 py-0.5 rounded break-all">{activeTarget.url}</span>
                                                        </div>
                                                        <div className="flex items-center gap-6">
                                                            <div className="flex items-center gap-2 text-[10px] text-slate-500 font-bold uppercase">
                                                                <Lock className="w-3.5 h-3.5" /> 
                                                                Auth: <span className="text-blue-500">{activeTarget.auth?.type || 'None'}</span>
                                                            </div>
                                                            <div className="flex items-center gap-2 text-[10px] text-slate-500 font-bold uppercase">
                                                                <Network className="w-3.5 h-3.5" /> 
                                                                Phases: <span className="text-blue-500">{activeTarget.phases.length}</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                                
                                                <div className="flex flex-col sm:flex-row gap-3">
                                                    <button
                                                        onClick={exportReport}
                                                        disabled={stats.total === 0}
                                                        className="min-w-[120px] h-16 rounded-xl font-black bg-white/5 hover:bg-white/10 text-slate-400 border border-white/10 transition-all flex items-center justify-center gap-2 disabled:opacity-30 disabled:cursor-not-allowed"
                                                    >
                                                        <Database className="w-4 h-4" />
                                                        <span className="uppercase tracking-widest text-[9px]">{t('dashboard.actions.export')}</span>
                                                    </button>
                                                    <button
                                                        onClick={startAnalysis}
                                                        disabled={isRunning}
                                                        className={`group relative min-w-[240px] h-16 rounded-xl font-black transition-all overflow-hidden flex items-center justify-center gap-3 shadow-2xl ${isRunning ? 'bg-slate-900 text-slate-600 scale-95 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-500 text-white hover:scale-[1.02] shadow-blue-600/20 active:scale-95'}`}
                                                    >
                                                        <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20 origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-500"></div>
                                                        {isRunning ? (
                                                            <>
                                                                <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                                                                <span className="uppercase tracking-[0.2em] text-xs">{t('dashboard.actions.executing')}</span>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Play className="w-5 h-5 fill-current transition-transform group-hover:translate-x-1" />
                                                                <span className="uppercase tracking-[0.2em] text-xs">{t('dashboard.actions.initiate')}</span>
                                                            </>
                                                        )}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                        <MainDashboard 
                                            stats={stats}
                                            statsHistory={statsHistory}
                                            logs={logs}
                                            anomalies={anomalies}
                                            lastWafDetected={lastWafDetected}
                                            onFlushLogs={() => setLogs([])}
                                            onMutateHeaders={() => addLog("🧬 Regenerating bypass headers...", "warning")}
                                        />
                                    </motion.div>
                                )
                            ) : activeView === 'telemetry' ? (
                                <motion.div key="telemetry" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                                    <TelemetryView logs={logs} />
                                </motion.div>
                            ) : activeView === 'heatmap' ? (
                                <motion.div key="heatmap" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}>
                                    <HeatmapGraph data={[
                                        { rps: 10, concurrency: 1, successRate: 1.0, totalRequests: 100 },
                                        { rps: 50, concurrency: 5, successRate: 0.98, totalRequests: 500 },
                                        { rps: 100, concurrency: 10, successRate: 0.85, totalRequests: 1000 },
                                        { rps: 200, concurrency: 20, successRate: 0.60, totalRequests: 2000 },
                                        { rps: 500, concurrency: 50, successRate: 0.30, totalRequests: 5000 },
                                        { rps: 10, concurrency: 10, successRate: 0.95, totalRequests: 100 },
                                        { rps: 50, concurrency: 20, successRate: 0.80, totalRequests: 500 },
                                        { rps: 100, concurrency: 40, successRate: 0.45, totalRequests: 1000 },
                                    ]} />
                                </motion.div>
                            ) : activeView === 'plugin-intelligence' ? (
                                <motion.div key="plugins" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                                    <PluginInventory />
                                </motion.div>
                            ) : activeView === 'ctf' ? (
                                <motion.div key="ctf" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
                                    <CTFMode />
                                </motion.div>
                            ) : activeView === 'anomalies' ? (
                                <motion.div key="anomalies" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }}>
                                    <AnomalyDashboard anomalies={anomalies} onClose={() => setActiveView('dashboard')} />
                                </motion.div>
                            ) : activeView === 'reports' ? (
                                <motion.div key="reports" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                                    <ScanHistoryView onViewReport={() => { setActiveView('reports'); }} />
                                </motion.div>
                            ) : activeView === 'targets' ? (
                                <motion.div key="targets" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                                    <TargetManagerView onTargetAdded={(tgt) => {
                                        const mappedTarget: Target = {
                                            status: 'Idle',
                                            preTestLoginEnabled: false,
                                            preTestUrl: '',
                                            preTestBody: '',
                                            ...tgt,
                                            evasionProfile: (tgt as any).evasion_profile || (tgt as any).evasionProfile || 'None'
                                        };
                                        setTargets(prev => [...prev.filter(x => x.id !== mappedTarget.id), mappedTarget]);
                                        setActiveTargetId(mappedTarget.id);
                                        setActiveView('dashboard');
                                    }} />
                                </motion.div>
                            ) : activeView === 'settings' ? (
                                <motion.div key="settings" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
                                    <SettingsView />
                                </motion.div>
                            ) : activeView === 'replay-lab' ? (
                                <motion.div key="replay-lab" initial={{ opacity: 0, scale: 1.02 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }}>
                                    <ReplayPanel />
                                </motion.div>
                            ) : activeView === 'payload-lab' ? (
                                <motion.div key="payload-lab" initial={{ opacity: 0, scale: 1.02 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }}>
                                    <PayloadLab />
                                </motion.div>
                            ) : null}
                        </AnimatePresence>
                    </div>
                </main>
            </div>

            {/* NEW TARGET MODAL */}
            <AnimatePresence>
                {isModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 sm:p-12">
                        <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsModalOpen(false)}
                            className="absolute inset-0 bg-black/80 backdrop-blur-md"
                        />
                        <motion.div 
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            className="relative w-full max-w-4xl bg-[#0d1017] border border-white/10 rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
                        >
                            {/* Modal Header */}
                            <div className="px-8 py-6 border-b border-white/5 flex items-center justify-between shrink-0">
                                <div className="flex items-center gap-4">
                                    <div className="bg-blue-600/20 p-2 rounded-lg">
                                        <Plus className="w-5 h-5 text-blue-500" />
                                    </div>
                                    <h3 className="text-xl font-black text-white tracking-tighter uppercase">Initialize New Engagement</h3>
                                </div>
                                <button onClick={() => setIsModalOpen(false)} className="text-slate-500 hover:text-white transition-colors">
                                    <X className="w-6 h-6" />
                                </button>
                            </div>

                            {/* Modal Body - Scrollable */}
                            <div className="flex-1 overflow-y-auto p-8 custom-scrollbar space-y-8">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    {/* Left: General Config */}
                                    <div className="space-y-6">
                                        <div className="space-y-4">
                                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">Engagement Identity</label>
                                            <input 
                                                type="text" 
                                                placeholder="e.g. Production Login API"
                                                value={newTarget.name}
                                                onChange={e => setNewTarget({...newTarget, name: e.target.value})}
                                                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500/50 transition-all font-bold placeholder:text-slate-800"
                                            />
                                        </div>
                                        <div className="grid grid-cols-3 gap-3">
                                            <div className="space-y-4 col-span-1">
                                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">Method</label>
                                                <select value={newTarget.method} onChange={e => setNewTarget({...newTarget, method: e.target.value})} className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500/50 appearance-none font-black text-center">
                                                    <option>GET</option><option>POST</option><option>PUT</option><option>DELETE</option>
                                                </select>
                                            </div>
                                            <div className="space-y-4 col-span-1">
                                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">Protocol</label>
                                                <select value={newTarget.protocol} onChange={e => setNewTarget({...newTarget, protocol: e.target.value})} className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500/50 appearance-none font-black text-center">
                                                    <option>Http</option>
                                                    <option>WebSocket</option>
                                                    {availablePlugins.map(p => {
                                                        const pName = p.name.charAt(0).toUpperCase() + p.name.slice(1);
                                                        if (pName === "Http" || pName === "Websocket") return null;
                                                        return <option key={p.name} value={pName}>{pName}</option>;
                                                    })}
                                                </select>
                                            </div>
                                            <div className="space-y-4 col-span-1">
                                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">Auth</label>
                                                <select value={newTarget.authType} onChange={e => setNewTarget({...newTarget, authType: e.target.value})} className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500/50 appearance-none font-black text-center">
                                                    <option>None</option><option>Bearer</option><option>ApiKey</option><option>Basic</option><option>Cookie</option>
                                                </select>
                                            </div>
                                        </div>
                                        <div className="space-y-4">
                                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">Evasion Intelligence Profile</label>
                                            <div className="grid grid-cols-3 gap-3">
                                                {['None', 'FastMutation', 'AdvancedStealth'].map(p => (
                                                    <button key={p} onClick={() => setNewTarget({...newTarget, evasionProfile: p})} className={`py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${newTarget.evasionProfile === p ? 'bg-blue-600 border-blue-400 text-white shadow-lg shadow-blue-600/20' : 'bg-black/40 border-white/5 text-slate-500 hover:border-white/20'}`}>
                                                        {p === 'FastMutation' ? 'Fast Decay' : p === 'AdvancedStealth' ? 'Stealth' : 'None'}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                        <div className="space-y-4">
                                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">Uplink URL</label>
                                            <div className="relative">
                                                <Globe className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
                                                <input type="text" placeholder="https://..." value={newTarget.url} onChange={e => setNewTarget({...newTarget, url: e.target.value})} className="w-full bg-black/40 border border-white/10 rounded-xl pl-12 pr-4 py-3 text-white focus:outline-none focus:border-blue-500/50 transition-all font-mono text-xs" />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Right: Auth & headers */}
                                    <div className="space-y-6">
                                        {newTarget.authType !== 'None' && (
                                            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="bg-blue-500/5 border border-blue-500/20 rounded-2xl p-6 space-y-4">
                                                <div className="flex items-center gap-2 mb-2">
                                                    <Lock className="w-4 h-4 text-blue-500" />
                                                    <span className="text-[10px] font-black text-blue-500 uppercase tracking-widest">Authentication Parameters</span>
                                                </div>
                                                
                                                {newTarget.authType === 'Bearer' || newTarget.authType === 'Cookie' ? (
                                                    <div className="space-y-2">
                                                        <label className="text-[9px] font-bold text-slate-600 uppercase">{newTarget.authType} Token Value</label>
                                                        <input type="password" value={newTarget.authToken} onChange={e => setNewTarget({...newTarget, authToken: e.target.value})} className="w-full bg-black/60 border border-white/10 rounded-lg px-4 py-2 text-white text-xs font-mono" placeholder="Paste sensitive data here..." />
                                                    </div>
                                                ) : newTarget.authType === 'ApiKey' ? (
                                                    <div className="grid grid-cols-2 gap-3">
                                                        <div className="space-y-2">
                                                            <label className="text-[9px] font-bold text-slate-600 uppercase">Header Name</label>
                                                            <input type="text" value={newTarget.authKey} onChange={e => setNewTarget({...newTarget, authKey: e.target.value})} className="w-full bg-black/60 border border-white/10 rounded-lg px-4 py-2 text-white text-xs font-mono" />
                                                        </div>
                                                        <div className="space-y-2">
                                                            <label className="text-[9px] font-bold text-slate-600 uppercase">Key Value</label>
                                                            <input type="password" value={newTarget.authValue} onChange={e => setNewTarget({...newTarget, authValue: e.target.value})} className="w-full bg-black/60 border border-white/10 rounded-lg px-4 py-2 text-white text-xs font-mono" />
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="grid grid-cols-2 gap-3">
                                                        <div className="space-y-2">
                                                            <label className="text-[9px] font-bold text-slate-600 uppercase">Username</label>
                                                            <input type="text" value={newTarget.authUser} onChange={e => setNewTarget({...newTarget, authUser: e.target.value})} className="w-full bg-black/60 border border-white/10 rounded-lg px-4 py-2 text-white text-xs font-mono" />
                                                        </div>
                                                        <div className="space-y-2">
                                                            <label className="text-[9px] font-bold text-slate-600 uppercase">Password</label>
                                                            <input type="password" value={newTarget.authPass} onChange={e => setNewTarget({...newTarget, authPass: e.target.value})} className="w-full bg-black/60 border border-white/10 rounded-lg px-4 py-2 text-white text-xs font-mono" />
                                                        </div>
                                                    </div>
                                                )}
                                            </motion.div>
                                        )}

                                        <div className="space-y-4">
                                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                                                <Code className="w-3.5 h-3.5" /> Payload Headers (JSON)
                                            </label>
                                            <textarea 
                                                value={newTarget.headers}
                                                onChange={e => setNewTarget({...newTarget, headers: e.target.value})}
                                                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-blue-400 focus:outline-none focus:border-blue-500/50 transition-all font-mono text-xs h-32 custom-scrollbar"
                                                placeholder='{"Accept": "application/json"}'
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Login-then-Test Section */}
                                <div className="bg-orange-500/5 border border-orange-500/10 rounded-2xl p-6 space-y-4">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className="bg-orange-600/20 p-2 rounded-lg">
                                                <Key className="w-4 h-4 text-orange-500" />
                                            </div>
                                            <div>
                                                <h4 className="text-sm font-black text-white uppercase">Login-then-Test Flow</h4>
                                                <p className="text-[10px] text-slate-500 uppercase tracking-widest">Authenticate before primary engagement</p>
                                            </div>
                                        </div>
                                        <button 
                                            onClick={() => setNewTarget({ ...newTarget, preTestLoginEnabled: !newTarget.preTestLoginEnabled })}
                                            className={`w-12 h-6 rounded-full transition-all relative ${newTarget.preTestLoginEnabled ? 'bg-orange-600' : 'bg-slate-800'}`}
                                        >
                                            <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${newTarget.preTestLoginEnabled ? 'left-7' : 'left-1'}`}></div>
                                        </button>
                                    </div>

                                    {newTarget.preTestLoginEnabled && (
                                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="space-y-4 pt-2 overflow-hidden">
                                            <div className="space-y-2">
                                                <label className="text-[9px] font-bold text-slate-600 uppercase">Login Endpoint URL</label>
                                                <input type="text" placeholder="https://api.example.com/v1/login" value={newTarget.preTestUrl} onChange={e => setNewTarget({ ...newTarget, preTestUrl: e.target.value })} className="w-full bg-black/60 border border-white/10 rounded-lg px-4 py-2 text-white text-xs font-mono" />
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-[9px] font-bold text-slate-600 uppercase">Login Body (JSON)</label>
                                                <textarea rows={2} placeholder='{"username": "admin", "password": "..."}' value={newTarget.preTestBody} onChange={e => setNewTarget({ ...newTarget, preTestBody: e.target.value })} className="w-full bg-black/60 border border-white/10 rounded-lg px-4 py-2 text-white text-xs font-mono resize-none" />
                                            </div>
                                        </motion.div>
                                    )}
                                </div>

                                {/* Strategic Scaling Phases */}
                                <div className="space-y-6">
                                    <div className="flex items-center justify-between">
                                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                                            <Zap className="w-3.5 h-3.5 text-orange-500" /> Offensive Scaling Strategy
                                        </label>
                                        <button onClick={() => setNewTarget({...newTarget, phases: [...newTarget.phases, { id: Date.now(), label: 'Escalation', count: 100, concurrency: 20 }]})} className="text-[10px] font-black text-blue-500 hover:text-blue-400 transition-colors uppercase tracking-widest flex items-center gap-1.5">
                                            <Plus className="w-3.5 h-3.5" /> Add Phase
                                        </button>
                                    </div>
                                    
                                    <div className="space-y-3">
                                        {newTarget.phases.map((phase, idx) => (
                                            <motion.div key={phase.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="bg-black/20 border border-white/5 rounded-xl p-4 flex items-center gap-6">
                                                <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center font-black text-slate-500 text-xs">{idx + 1}</div>
                                                <div className="flex-1 grid grid-cols-3 gap-6">
                                                    <div className="space-y-1.5">
                                                        <label className="text-[8px] font-black text-slate-700 uppercase">Phase Label</label>
                                                        <input type="text" value={phase.label} onChange={e => updatePhase(phase.id, 'label', e.target.value)} className="w-full bg-transparent border-b border-white/10 py-1 text-white text-xs font-bold focus:outline-none focus:border-blue-500" />
                                                    </div>
                                                    <div className="space-y-1.5">
                                                        <label className="text-[8px] font-black text-slate-700 uppercase">Probes</label>
                                                        <input type="number" value={phase.count} onChange={e => updatePhase(phase.id, 'count', parseInt(e.target.value))} className="w-full bg-transparent border-b border-white/10 py-1 text-blue-500 text-xs font-black focus:outline-none focus:border-blue-500" />
                                                    </div>
                                                    <div className="space-y-1.5">
                                                        <label className="text-[8px] font-black text-slate-700 uppercase">Concurrency</label>
                                                        <input type="number" value={phase.concurrency} onChange={e => updatePhase(phase.id, 'concurrency', parseInt(e.target.value))} className="w-full bg-transparent border-b border-white/10 py-1 text-blue-500 text-xs font-black focus:outline-none focus:border-blue-500" />
                                                    </div>
                                                </div>
                                                <button onClick={() => setNewTarget({...newTarget, phases: newTarget.phases.filter(p => p.id !== phase.id)})} className="p-2 text-slate-700 hover:text-red-500 transition-colors">
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </motion.div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Modal Footer */}
                            <div className="px-8 py-6 border-t border-white/5 bg-black/20 flex items-center justify-end gap-4 shrink-0">
                                <button onClick={() => setIsModalOpen(false)} className="px-6 py-2.5 rounded-xl text-xs font-black text-slate-500 hover:text-white transition-colors uppercase tracking-widest">Cancel</button>
                                <button onClick={handleAddTarget} className="bg-blue-600 hover:bg-blue-500 text-white px-10 py-2.5 rounded-xl text-xs font-black transition-all shadow-xl shadow-blue-900/20 active:scale-95 uppercase tracking-widest">Confirm Configuration</button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* WS Disconnected Overlay - Only block if fully disconnected */}
            <AnimatePresence>
                {wsStatus === 'disconnected' && (
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[2000] bg-black/90 backdrop-blur-md flex flex-col items-center justify-center pointer-events-auto"
                    >
                        <div className="relative mb-8">
                            <div className="absolute inset-0 bg-red-500 blur-3xl opacity-20 animate-pulse"></div>
                            <ShieldAlert className="w-20 h-20 text-red-500 relative" />
                        </div>
                        <h2 className="text-2xl font-black text-white uppercase tracking-[0.5em] mb-2">Link Terminated</h2>
                        <p className="text-slate-500 text-xs font-mono uppercase tracking-widest max-w-sm text-center leading-loose">
                            Critical failure: Engine is unreachable. 
                            <br/> Check if backend is running on port 8080.
                        </p>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Reconnecting Toast - Non-blocking */}
            <AnimatePresence>
                {wsStatus === 'reconnecting' && (
                    <motion.div 
                        initial={{ y: 50, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: 50, opacity: 0 }}
                        className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[3000] bg-blue-600/10 border border-blue-500/30 backdrop-blur-xl px-6 py-3 rounded-2xl flex items-center gap-4 pointer-events-auto"
                    >
                        <div className="flex gap-1">
                            {[1, 2, 3].map(i => (
                                <motion.div 
                                    key={i}
                                    animate={{ scaleY: [1, 2, 1], opacity: [0.3, 1, 0.3] }}
                                    transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                                    className="w-1 h-4 bg-blue-500 rounded-full"
                                />
                            ))}
                        </div>
                        <span className="text-[10px] font-black text-blue-500 uppercase tracking-[0.2em]">Re-establishing Uplink...</span>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Help / Keyboard Shortcuts Modal */}
            <AnimatePresence>
                {helpModalOpen && (
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[10000] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4"
                        onClick={() => setHelpModalOpen(false)}
                    >
                        <motion.div 
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            className="w-full max-w-xl bg-[#0a0d14] border border-white/10 rounded-3xl overflow-hidden shadow-2xl"
                            onClick={e => e.stopPropagation()}
                        >
                            <div className="p-8 border-b border-white/5 bg-white/[0.02] flex items-center justify-between">
                                <div>
                                    <h2 className="text-2xl font-black text-white uppercase tracking-tighter">Command Protocols</h2>
                                    <p className="text-slate-500 text-xs font-mono mt-1 uppercase tracking-widest">Keyboard Shortcuts &amp; Hotkeys</p>
                                </div>
                                <button onClick={() => setHelpModalOpen(false)} className="p-2 hover:bg-white/5 rounded-xl transition-colors">
                                    <X className="w-6 h-6 text-slate-500" />
                                </button>
                            </div>
                            <div className="p-8 space-y-6">
                                {[
                                    { key: 'Ctrl + K', desc: 'Open Command Palette' },
                                    { key: 'Ctrl + N', desc: 'Initialize New Target Vector' },
                                    { key: 'Ctrl + R', desc: 'Synchronize System State (Refresh)' },
                                    { key: 'Ctrl + E', desc: 'Download Intelligence Report' },
                                    { key: '?', desc: 'Toggle this Protocol HUD' },
                                ].map((s, idx) => (
                                    <div key={idx} className="flex items-center justify-between group">
                                        <span className="text-sm text-slate-400 font-medium group-hover:text-slate-200 transition-colors">{s.desc}</span>
                                        <div className="flex gap-1.5">
                                            {s.key.split(' + ').map((k, i) => (
                                                <span key={i} className="px-3 py-1 bg-white/5 border border-white/10 rounded-lg text-[10px] font-black text-blue-500 uppercase tracking-widest shadow-inner">{k}</span>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="p-6 bg-blue-500/5 text-center">
                                <span className="text-[9px] text-blue-500/40 font-black uppercase tracking-[0.4em]">Auth-Gates Core Productivity Unit</span>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default App;

import React, { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Cpu, Sliders, RefreshCw, Save, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import axios from 'axios';

interface EngineSettingsData {
    server: {
        host: string;
        port: number;
        logs_dir: string;
        reports_dir: string;
    };
    engine: {
        default_timeout_ms: number;
        max_redirects: number;
        user_agent: string;
        connection_pool_size: number;
    };
    ml: {
        latency_sigma: number;
        size_sigma: number;
        status_sigma: number;
        window_size: number;
        ewma_alpha: number;
    };
    report: {
        output_dir: string;
        max_reports: number;
        auto_generate: boolean;
    };
    security: {
        allow_private_ips: boolean;
        max_payload_size: number;
        api_key: string | null;
    };
}

const EngineSettings: React.FC = () => {
    const { t } = useTranslation();
    const [config, setConfig] = useState<EngineSettingsData | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchConfig = async () => {
        setLoading(true);
        try {
            const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:3001';
            const res = await axios.get(`${apiBase}/api/config`);
            setConfig(res.data);
            setError(null);
        } catch (err) {
            console.error("Failed to load engine config", err);
            setError("COULD NOT ESTABLISH LINK TO ENGINE API");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchConfig();
    }, []);

    const handleSave = async () => {
        if (!config) return;
        setSaving(true);
        try {
            const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:3001';
            await axios.put(`${apiBase}/api/config`, config);
            setError(null);
            // Show some success toast logic here if available
        } catch (err) {
            console.error("Failed to save engine config", err);
            setError("PROTOCOL ERROR: CONFIGURE SYNC FAILED");
        } finally {
            setSaving(false);
        }
    };

    if (loading) return (
        <div className="flex flex-col items-center justify-center p-12 space-y-4">
            <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">Synchronizing Registry...</span>
        </div>
    );

    if (error && !config) return (
        <div className="bg-red-500/10 border border-red-500/20 p-8 rounded-2xl flex flex-col items-center gap-4">
            <ShieldCheck className="w-10 h-10 text-red-500" />
            <span className="text-xs font-black text-red-500 uppercase tracking-widest">{error}</span>
            <button onClick={fetchConfig} className="text-[10px] font-black text-white bg-red-600 px-4 py-2 rounded-lg">RETRY LINK</button>
        </div>
    );

    return (
        <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* ML Sensitivity Controls */}
                <div className="bg-[#0a0d14] border border-white/5 rounded-2xl p-6 space-y-6">
                    <div className="flex items-center justify-between gap-3 mb-2">
                        <div className="flex items-center gap-3">
                            <Sliders className="w-4 h-4 text-purple-500" />
                            <h3 className="text-sm font-black text-white uppercase tracking-widest">ML Sensitivity Matrix</h3>
                        </div>
                        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-green-500/10 border border-green-500/20">
                            <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                            <span className="text-[8px] font-black text-green-500 uppercase tracking-tighter">REGISTRY INTEGRITY: SECURE</span>
                        </div>
                    </div>
                    
                    <div className="space-y-4">
                        {config && Object.entries(config.ml).map(([key, val]) => (
                            <div key={key} className="space-y-2">
                                <div className="flex justify-between items-center">
                                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{key.replace('_', ' ')}</label>
                                    <span className="text-[10px] font-mono text-purple-400">{val}</span>
                                </div>
                                <input 
                                    type="range"
                                    min={key === 'ewma_alpha' ? 0.1 : 1}
                                    max={key === 'ewma_alpha' ? 1.0 : 10}
                                    step={key === 'ewma_alpha' ? 0.1 : 0.5}
                                    value={val}
                                    onChange={(e) => setConfig({
                                        ...config,
                                        ml: { ...config.ml, [key]: parseFloat(e.target.value) }
                                    })}
                                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-purple-500"
                                />
                            </div>
                        ))}
                    </div>
                </div>

                {/* Engine Runtime Parameters */}
                <div className="bg-[#0a0d14] border border-white/5 rounded-2xl p-6 space-y-6">
                    <div className="flex items-center gap-3 mb-2">
                        <Cpu className="w-4 h-4 text-blue-500" />
                        <h3 className="text-sm font-black text-white uppercase tracking-widest">Engine Runtime</h3>
                    </div>
                    
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Connection Pool Size</label>
                            <input 
                                type="number"
                                value={config?.engine.connection_pool_size}
                                onChange={(e) => config && setConfig({
                                    ...config,
                                    engine: { ...config.engine, connection_pool_size: parseInt(e.target.value) }
                                })}
                                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-white focus:border-blue-500/50 outline-none"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Default Timeout (MS)</label>
                            <input 
                                type="number"
                                value={config?.engine.default_timeout_ms}
                                onChange={(e) => config && setConfig({
                                    ...config,
                                    engine: { ...config.engine, default_timeout_ms: parseInt(e.target.value) }
                                })}
                                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-white focus:border-blue-500/50 outline-none"
                            />
                        </div>
                    </div>
                </div>

                {/* Security and SSRF Controls */}
                <div className="bg-[#0a0d14] border border-white/5 rounded-2xl p-6 space-y-6">
                    <div className="flex items-center gap-3 mb-2">
                        <ShieldCheck className="w-4 h-4 text-orange-500" />
                        <h3 className="text-sm font-black text-white uppercase tracking-widest">Security Registry</h3>
                    </div>
                    
                    <div className="space-y-4">
                        <div className="flex items-center justify-between p-3 rounded-xl bg-white/2 border border-white/5">
                            <div className="flex flex-col">
                                <span className="text-xs font-bold text-slate-300">Lab Mode (Internal Scanning)</span>
                                <span className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">ALLOW PRIVATE IP RANGES</span>
                            </div>
                            <button 
                                onClick={() => config && setConfig({
                                    ...config,
                                    security: { ...config.security, allow_private_ips: !config.security.allow_private_ips }
                                })}
                                className={`w-10 h-5 rounded-full relative transition-colors ${config?.security.allow_private_ips ? 'bg-orange-600' : 'bg-slate-800'}`}
                            >
                                <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${config?.security.allow_private_ips ? 'right-1' : 'left-1'}`} />
                            </button>
                        </div>

                        <div className="space-y-2">
                            <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest">X-API-Key Protocol</label>
                            <input 
                                type="password"
                                placeholder="NO KEY CONFIGURED"
                                value={config?.security.api_key || ''}
                                onChange={(e) => config && setConfig({
                                    ...config,
                                    security: { ...config.security, api_key: e.target.value || null }
                                })}
                                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-white focus:border-orange-500/50 outline-none"
                            />
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex justify-end pt-4">
                <button 
                    onClick={handleSave}
                    disabled={saving}
                    className={`flex items-center gap-3 px-8 py-3 rounded-xl font-black uppercase tracking-[0.2em] text-xs transition-all ${saving ? 'bg-slate-800 text-slate-500' : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/20'}`}
                >
                    {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    {saving ? 'SYNCING...' : 'APPLY ENGINE PROTOCOLS'}
                </button>
            </div>
        </div>
    );
};

export default EngineSettings;

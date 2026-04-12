import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Cpu, 
    Layers, 
    CheckCircle2, 
    AlertCircle, 
    RefreshCcw,
    Zap,
    Search,
    Code,
    Activity
} from 'lucide-react';

interface PluginMeta {
    name: string;
    description: string;
}

const PluginInventory: React.FC = () => {
    const [plugins, setPlugins] = useState<PluginMeta[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [search, setSearch] = useState("");

    const fetchPlugins = async () => {
        setLoading(true);
        try {
            const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';
            const response = await fetch(`${apiUrl}/api/plugins`);
            if (!response.ok) throw new Error("Failed to fetch plugins");
            const data = await response.json();
            setPlugins(data);
            setError(null);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPlugins();
    }, []);

    const filteredPlugins = plugins.filter(p => 
        p.name.toLowerCase().includes(search.toLowerCase()) || 
        p.description.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h2 className="text-3xl font-black text-white tracking-tighter flex items-center gap-3">
                        <Cpu className="w-8 h-8 text-blue-500" />
                        PLUGIN INTELLIGENCE
                    </h2>
                    <p className="text-slate-500 text-xs font-bold uppercase tracking-[0.3em] mt-2">
                        MODULAR SECURITY PROBERS & ANALYTICS
                    </p>
                </div>

                <div className="flex items-center gap-4">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                        <input 
                            type="text"
                            placeholder="FILTER CORES..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="bg-black/40 border border-white/5 rounded-xl pl-10 pr-4 py-2 text-xs font-black tracking-widest text-blue-400 focus:outline-none focus:border-blue-500/30 w-64 transition-all"
                        />
                    </div>
                    <button 
                        onClick={fetchPlugins}
                        className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 transition-all border border-white/5"
                    >
                        <RefreshCcw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[1, 2, 3].map(i => (
                        <div key={i} className="h-48 rounded-2xl bg-white/5 animate-pulse border border-white/5" />
                    ))}
                </div>
            ) : error ? (
                <div className="bg-red-500/10 border border-red-500/20 p-8 rounded-2xl flex flex-col items-center justify-center text-center">
                    <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
                    <h3 className="text-red-500 font-bold uppercase tracking-widest">Connection Failed</h3>
                    <p className="text-slate-500 text-xs mt-2">{error}</p>
                    <button 
                        onClick={fetchPlugins}
                        className="mt-6 px-6 py-2 bg-red-600/20 text-red-500 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-red-500/30 transition-all"
                    >
                        Retry Uplink
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <AnimatePresence>
                        {filteredPlugins.map((plugin, idx) => (
                            <motion.div
                                key={plugin.name}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: idx * 0.1 }}
                                className="group relative bg-[#0a0d14] border border-white/5 rounded-2xl overflow-hidden hover:border-blue-500/30 transition-all duration-500"
                            >
                                <div className="absolute inset-0 bg-blue-500/0 group-hover:bg-blue-500/[0.02] transition-colors"></div>
                                <div className="p-6 relative">
                                    <div className="flex items-start justify-between mb-4">
                                        <div className="p-3 bg-blue-600/10 border border-blue-500/20 rounded-xl">
                                            {plugin.name === 'http' ? <Zap className="w-5 h-5 text-blue-500" /> :
                                             plugin.name === 'graphql' ? <Code className="w-5 h-5 text-purple-500" /> :
                                             plugin.name === 'grpc' ? <Layers className="w-5 h-5 text-cyan-500" /> :
                                             <Activity className="w-5 h-5 text-green-500" />}
                                        </div>
                                        <div className="flex items-center gap-1.5 bg-green-500/10 border border-green-500/20 px-2.5 py-1 rounded-full">
                                            <CheckCircle2 className="w-3 h-3 text-green-500" />
                                            <span className="text-[8px] font-black text-green-500 uppercase">Active</span>
                                        </div>
                                    </div>

                                    <h3 className="text-xl font-black text-white tracking-widest uppercase mb-2 group-hover:text-blue-400 transition-colors">
                                        {plugin.name}
                                    </h3>
                                    <p className="text-slate-500 text-xs leading-relaxed font-medium mb-6">
                                        {plugin.description}
                                    </p>

                                    <div className="flex items-center justify-between border-t border-white/5 pt-4">
                                        <div className="flex items-center gap-4">
                                            <div className="flex flex-col">
                                                <span className="text-[8px] text-slate-600 uppercase font-black">Type</span>
                                                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Protocol Prober</span>
                                            </div>
                                            <div className="w-px h-6 bg-white/5"></div>
                                            <div className="flex flex-col">
                                                <span className="text-[8px] text-slate-600 uppercase font-black">Version</span>
                                                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">v1.1.0-STABLE</span>
                                            </div>
                                        </div>
                                        
                                        <div className="w-1.5 h-1.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]"></div>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>
            )}

            {/* Empty State */}
            {!loading && filteredPlugins.length === 0 && (
                <div className="h-64 flex flex-col items-center justify-center text-center opacity-40">
                    <Search className="w-12 h-12 mb-4" />
                    <p className="text-sm font-black uppercase tracking-widest">No matching security cores found</p>
                </div>
            )}

            {/* Footer Insight */}
            <div className="bg-blue-600/5 border border-blue-500/10 p-6 rounded-2xl flex items-center gap-6">
                <div className="p-4 bg-blue-600/20 rounded-xl">
                    <Activity className="w-6 h-6 text-blue-500" />
                </div>
                <div>
                    <h4 className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-1">Architecture Note</h4>
                    <p className="text-xs text-slate-500 font-medium max-w-2xl leading-relaxed">
                        Security plugins are dynamically loaded into the Auth-Gates engine. Each core provides specialized probing logic, header analysis, and evasion technique support tailored to its target protocol.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default PluginInventory;

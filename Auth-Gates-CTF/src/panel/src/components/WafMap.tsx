import React from 'react';
import { Shield, ShieldAlert, Cpu, Lock, Globe, Zap } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface WafMapProps {
    provider: string | null;
    stats: { total: number, rejected: number };
}

const WafMap: React.FC<WafMapProps> = ({ provider, stats }) => {
    const { t } = useTranslation();
    const effectiveness = stats.total > 0 ? (stats.rejected / stats.total) * 100 : 0;
    
    return (
        <div className="w-full h-full min-h-[200px] flex flex-col relative overflow-hidden group">
            <div className="flex items-center justify-between mb-6">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{t('charts.waf_map')}</span>
                <span className={`text-[9px] font-black px-2 py-0.5 rounded ${provider ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 'bg-green-500/10 text-green-500 border border-green-500/20'}`}>
                    {provider ? 'SHIELD DETECTED' : 'CLEAR PATH'}
                </span>
            </div>

            <div className="flex-1 flex items-center justify-center relative">
                {/* Background Radar Effect */}
                <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-32 h-32 border border-white/5 rounded-full animate-ping duration-[3s]"></div>
                    <div className="w-48 h-48 border border-white/5 rounded-full animate-ping duration-[4s] delay-700"></div>
                </div>

                {/* Hexagon Shield Icon */}
                <div className="relative z-10">
                    <div className={`w-24 h-24 flex items-center justify-center rounded-3xl transition-all duration-700 ${provider ? 'bg-red-600/20 border-2 border-red-500 shadow-[0_0_30px_rgba(239,68,68,0.3)]' : 'bg-blue-600/10 border-2 border-blue-500/30 shadow-[0_0_30px_rgba(59,130,246,0.1)]'}`}>
                        {provider ? (
                            <ShieldAlert className="w-10 h-10 text-red-500 animate-pulse" />
                        ) : (
                            <Shield className="w-10 h-10 text-blue-500" />
                        )}
                    </div>
                    
                    {/* Status Nodes */}
                    <div className="absolute -top-4 -right-4 w-10 h-10 bg-black/80 border border-white/10 rounded-xl flex items-center justify-center shadow-lg transform rotate-12 group-hover:rotate-0 transition-transform">
                        <Cpu className={`w-5 h-5 ${provider ? 'text-red-400' : 'text-slate-600'}`} />
                    </div>
                    <div className="absolute -bottom-2 -left-6 w-12 h-12 bg-black/80 border border-white/10 rounded-xl flex items-center justify-center shadow-lg transform -rotate-12 group-hover:rotate-0 transition-transform">
                        <Lock className={`w-6 h-6 ${provider ? 'text-amber-400' : 'text-slate-600'}`} />
                    </div>
                </div>

                {/* Tactical Stats Overlay */}
                <div className="absolute bottom-0 left-0 right-0 grid grid-cols-2 gap-4">
                    <div className="bg-black/40 border border-white/5 p-3 rounded-xl backdrop-blur-sm">
                        <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest block mb-1">PROV_ID</span>
                        <span className="text-[10px] font-mono text-white truncate block">{provider || 'NONE'}</span>
                    </div>
                    <div className="bg-black/40 border border-white/5 p-3 rounded-xl backdrop-blur-sm">
                        <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest block mb-1">EFF_INDEX</span>
                        <span className="text-[10px] font-mono text-amber-500">{effectiveness.toFixed(1)}%</span>
                    </div>
                </div>
            </div>
            
            {/* Scanned Nodes Animation */}
            <div className="absolute top-20 right-10 flex flex-col gap-1 opacity-20">
                {[1, 2, 3].map(i => (
                    <div key={i} className="w-1 h-1 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: `${i*0.2}s` }}></div>
                ))}
            </div>
        </div>
    );
};

export default WafMap;

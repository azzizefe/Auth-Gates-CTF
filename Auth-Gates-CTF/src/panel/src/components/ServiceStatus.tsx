import React, { useState, useEffect } from 'react';
import { Activity, Zap, Cpu, FileText, RefreshCw, XCircle, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Service {
    id: string;
    name: string;
    port: number;
    icon: any;
    status: 'online' | 'offline' | 'checking';
    url: string;
}

const ServiceStatus: React.FC = () => {
    const [services, setServices] = useState<Service[]>([
        { id: 'engine', name: 'Analyzer Engine', port: 3001, icon: Cpu, status: 'checking', url: 'http://localhost:3001/ws' },
        { id: 'playground', name: 'Training Lab', port: 3003, icon: Zap, status: 'checking', url: 'http://localhost:3003' },
        { id: 'reports', name: 'Report Engine', port: 3004, icon: FileText, status: 'checking', url: 'http://localhost:3004/health' },
        { id: 'replay', name: 'Replay Engine', port: 3005, icon: RefreshCw, status: 'checking', url: 'http://localhost:3005' }
    ]);

    const checkHealth = async () => {
        const updated = await Promise.all(services.map(async (service) => {
            try {
                // Using a relative path or direct fetch with a timeout
                const controller = new AbortController();
                const id = setTimeout(() => controller.abort(), 2000);
                
                // For WebSocket services, we just try to see if the port is reachable
                // (In a real scenario, we might use a proper /health endpoint)
                const response = await fetch(service.url, { 
                    method: 'GET', 
                    mode: 'no-cors',
                    signal: controller.signal 
                });
                clearTimeout(id);
                return { ...service, status: 'online' as const };
            } catch (e) {
                return { ...service, status: 'offline' as const };
            }
        }));
        setServices(updated);
    };

    useEffect(() => {
        checkHealth();
        const interval = setInterval(checkHealth, 10000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="bg-black/40 border border-white/5 rounded-2xl p-6 shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-4 opacity-5">
                <Activity className="w-16 h-16 text-blue-500" />
            </div>
            <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] mb-6 flex items-center gap-2">
                System Health Registry
            </h3>

            <div className="space-y-3">
                {services.map((service) => (
                    <div key={service.id} className="flex items-center justify-between p-3 bg-white/[0.02] border border-white/5 rounded-xl hover:border-white/10 transition-all group/item">
                        <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-lg ${service.status === 'online' ? 'bg-blue-500/10 text-blue-500' : 'bg-red-500/10 text-red-500'} transition-colors`}>
                                <service.icon className="w-4 h-4" />
                            </div>
                            <div>
                                <div className="text-[11px] font-bold text-slate-300 uppercase tracking-tight">{service.name}</div>
                                <div className="text-[9px] text-slate-500 font-mono">PORT: {service.port}</div>
                            </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                            <AnimatePresence mode="wait">
                                {service.status === 'online' ? (
                                    <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} className="flex items-center gap-1.5 px-2 py-0.5 bg-green-500/10 border border-green-500/20 rounded-md">
                                        <CheckCircle2 className="w-3 h-3 text-green-500" />
                                        <span className="text-[8px] font-black text-green-500 uppercase">Online</span>
                                    </motion.div>
                                ) : service.status === 'offline' ? (
                                    <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} className="flex items-center gap-1.5 px-2 py-0.5 bg-red-500/10 border border-red-500/20 rounded-md">
                                        <XCircle className="w-3 h-3 text-red-500" />
                                        <span className="text-[8px] font-black text-red-500 uppercase">Offline</span>
                                    </motion.div>
                                ) : (
                                    <RefreshCw className="w-3 h-3 text-slate-600 animate-spin" />
                                )}
                            </AnimatePresence>
                        </div>
                    </div>
                ))}
            </div>

            <div className="mt-6 pt-4 border-t border-white/5 flex items-center justify-between">
                <div className="text-[9px] text-slate-600 font-black uppercase italic tracking-widest">Auto-Ping Enabled</div>
                <div className="text-[9px] text-blue-500/60 font-mono">@ARS_LINK_ESTABLISHED</div>
            </div>
        </div>
    );
};

export default ServiceStatus;

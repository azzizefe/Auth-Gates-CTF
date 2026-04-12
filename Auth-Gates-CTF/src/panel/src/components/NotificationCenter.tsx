import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, X, CheckCheck, AlertTriangle, Info, ShieldAlert, Trash2 } from 'lucide-react';
import { useNotifications, NotificationType } from '../context/NotificationContext';
import { formatDistanceToNow } from 'date-fns';

const NotificationCenter: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const { notifications, markAsRead, clearAll, unreadCount } = useNotifications();

    const getIcon = (type: NotificationType) => {
        switch (type) {
            case 'success': return <CheckCheck className="w-4 h-4 text-emerald-500" />;
            case 'warning': return <AlertTriangle className="w-4 h-4 text-amber-500" />;
            case 'error': return <ShieldAlert className="w-4 h-4 text-rose-500" />;
            case 'info': return <Info className="w-4 h-4 text-blue-500" />;
        }
    };

    return (
        <div className="relative">
            <button 
                onClick={() => setIsOpen(!isOpen)}
                className="relative p-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all group"
            >
                <Bell className="w-5 h-5 text-slate-400 group-hover:text-white transition-colors" />
                {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-[#0a0d14]">
                        {unreadCount}
                    </span>
                )}
            </button>

            <AnimatePresence>
                {isOpen && (
                    <>
                        <motion.div 
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            className="fixed inset-0 z-[100]"
                            onClick={() => setIsOpen(false)}
                        />
                        <motion.div 
                            initial={{ opacity: 0, y: 10, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 10, scale: 0.95 }}
                            className="absolute right-0 mt-4 w-96 max-h-[600px] bg-[#0d1117] border border-white/10 rounded-2xl shadow-2xl z-[101] overflow-hidden flex flex-col"
                        >
                            <div className="p-4 border-b border-white/5 bg-white/[0.02] flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">Signals & Alerts</h3>
                                    <span className="px-2 py-0.5 bg-blue-500/10 text-blue-400 text-[10px] font-black rounded-full border border-blue-500/20">
                                        SYSTEM-V1
                                    </span>
                                </div>
                                <button 
                                    onClick={clearAll}
                                    className="p-1.5 text-slate-500 hover:text-rose-400 transition-colors rounded-lg hover:bg-rose-500/5"
                                    title="Clear All"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-1">
                                {notifications.length > 0 ? (
                                    notifications.map((n) => (
                                        <div 
                                            key={n.id}
                                            onClick={() => markAsRead(n.id)}
                                            className={`p-4 rounded-xl border transition-all cursor-pointer group ${n.read ? 'bg-transparent border-transparent grayscale opacity-60' : 'bg-white/[0.03] border-white/5 hover:border-white/10'}`}
                                        >
                                            <div className="flex gap-4">
                                                <div className="mt-1">{getIcon(n.type)}</div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm text-slate-300 font-medium leading-relaxed">
                                                        {n.message}
                                                    </p>
                                                    <div className="flex items-center justify-between mt-2">
                                                        <span className="text-[10px] text-slate-500 font-mono">
                                                            {formatDistanceToNow(new Date(n.timestamp), { addSuffix: true })}
                                                        </span>
                                                        {!n.read && (
                                                            <div className="w-1.5 h-1.5 bg-blue-500 rounded-full shadow-[0_0_8px_rgba(59,130,246,0.5)]" />
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="py-20 text-center">
                                        <Bell className="w-12 h-12 text-slate-800 mx-auto mb-4 opacity-20" />
                                        <p className="text-slate-600 text-sm font-medium">Silent sector. No active alerts.</p>
                                    </div>
                                )}
                            </div>

                            <div className="p-3 border-t border-white/5 bg-white/[0.01] text-center">
                                <span className="text-[9px] text-slate-600 font-bold uppercase tracking-[0.2em]">
                                    Auth-Gates HUD Persistence Layer
                                </span>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
};

export default NotificationCenter;

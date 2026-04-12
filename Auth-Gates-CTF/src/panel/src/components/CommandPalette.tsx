import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Hash, Layout, FileText, Zap, Box, Terminal, X, ArrowRight } from 'lucide-react';
import Fuse from 'fuse.js';

interface Command {
    id: string;
    label: string;
    description: string;
    icon: any;
    action: () => void;
    category: 'Navigation' | 'Actions' | 'Labs';
}

interface CommandPaletteProps {
    onNavigate: (view: 'dashboard' | 'anomalies' | 'reports' | 'replay-lab' | 'telemetry' | 'heatmap' | 'targets' | 'plugin-intelligence' | 'payload-lab' | 'settings' | 'ctf') => void;
    onOpenPlayground: () => void;
}

const CommandPalette: React.FC<CommandPaletteProps> = ({ onNavigate, onOpenPlayground }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [selectedIndex, setSelectedIndex] = useState(0);

    const commands: Command[] = [
        { id: 'dash', label: 'Main Dashboard', description: 'Overview of all targets and real-time metrics', icon: Layout, category: 'Navigation', action: () => onNavigate('dashboard') },
        { id: 'tele', label: 'Telemetry Stream', description: 'Real-time signal inspection and log analysis', icon: Terminal, category: 'Navigation', action: () => onNavigate('telemetry') },
        { id: 'heat', label: 'Traffic Heatmap', description: 'Visual distribution of geographic/network load', icon: Database, category: 'Navigation', action: () => onNavigate('heatmap') },
        { id: 'anom', label: 'Anomaly Intelligence', description: 'Deep-dive into ML-detected traffic patterns', icon: Zap, category: 'Navigation', action: () => onNavigate('anomalies') },
        { id: 'memo', label: 'Audit Archives', description: 'Access generated PDF reports and logs', icon: FileText, category: 'Navigation', action: () => onNavigate('reports') },
        { id: 'tgt', label: 'Target Inventory', description: 'Manage asset perimeter and attack vectors', icon: Database, category: 'Navigation', action: () => onNavigate('targets') },
        { id: 'repl', label: 'Replay Lab', description: 'Token interception and cross-session reuse', icon: Zap, category: 'Labs', action: () => onNavigate('replay-lab') },
        { id: 'pins', label: 'Plugin Registry', description: 'Manage engine extensions and intelligence modules', icon: Box, category: 'Labs', action: () => onNavigate('plugin-intelligence') },
        { id: 'payl', label: 'Payload Lab', description: 'Advanced vector generation and mutation', icon: Zap, category: 'Labs', action: () => onNavigate('payload-lab') },
        { id: 'sett', label: 'System Settings', description: 'Configure API endpoints and UI aesthetics', icon: Box, category: 'Actions', action: () => onNavigate('settings') },
        { id: 'acad', label: 'Training Academy', description: 'Capture The Flag (CTF) training modules', icon: FileText, category: 'Labs', action: () => onNavigate('ctf') },
        { id: 'play', label: 'Token Bucket Playground', description: 'Launch interactive rate-limit simulator', icon: Box, category: 'Labs', action: onOpenPlayground }
    ];

    const fuse = useMemo(() => new Fuse(commands, {
        keys: ['label', 'description', 'category'],
        threshold: 0.3,
        distance: 100
    }), []);

    const filteredCommands = useMemo(() => {
        if (!query) return commands;
        return fuse.search(query).map(result => result.item);
    }, [query, fuse]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
                e.preventDefault();
                setIsOpen(prev => !prev);
            }
            if (e.key === 'Escape') setIsOpen(false);
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[9999] flex items-start justify-center pt-[15vh] px-4 pointer-events-none">
            <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/80 backdrop-blur-sm pointer-events-auto"
                onClick={() => setIsOpen(false)}
            />
            
            <motion.div 
                initial={{ opacity: 0, scale: 0.95, y: -20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="w-full max-w-2xl bg-[#0a0d14] border border-white/10 rounded-2xl shadow-[0_0_100px_rgba(0,0,0,0.5)] pointer-events-auto overflow-hidden"
            >
                <div className="flex items-center gap-4 px-6 py-4 border-b border-white/5 bg-white/[0.02]">
                    <Search className="w-5 h-5 text-blue-500/50" />
                    <input 
                        autoFocus
                        placeholder="Search system commands... (Alt+Shift+S)"
                        className="flex-1 bg-transparent border-none outline-none text-slate-200 text-lg font-medium placeholder:text-slate-600"
                        value={query}
                        onChange={(e) => { setQuery(e.target.value); setSelectedIndex(0); }}
                    />
                    <div className="flex items-center gap-1.5 px-2 py-1 bg-white/5 rounded-lg border border-white/5 text-[10px] text-slate-500 font-bold uppercase">
                        ESC
                    </div>
                </div>

                <div className="p-3 max-h-[450px] overflow-y-auto custom-scrollbar">
                    {filteredCommands.length > 0 ? (
                        <div className="space-y-1">
                            {filteredCommands.map((command, idx) => (
                                <button
                                    key={command.id}
                                    onClick={() => { command.action(); setIsOpen(false); }}
                                    onMouseEnter={() => setSelectedIndex(idx)}
                                    className={`w-full flex items-center justify-between p-4 rounded-xl transition-all group ${idx === selectedIndex ? 'bg-blue-600/10 border border-blue-500/30' : 'border border-transparent hover:bg-white/[0.03]'}`}
                                >
                                    <div className="flex items-center gap-4">
                                        <div className={`p-2.5 rounded-lg ${idx === selectedIndex ? 'bg-blue-600 text-white' : 'bg-white/5 text-slate-500'} transition-colors`}>
                                            <command.icon className="w-5 h-5" />
                                        </div>
                                        <div className="text-left">
                                            <div className="text-sm font-bold text-slate-200 uppercase tracking-tight">{command.label}</div>
                                            <div className="text-[10px] text-slate-500 italic mt-0.5">{command.description}</div>
                                        </div>
                                    </div>
                                    <ArrowRight className={`w-4 h-4 text-blue-500 transition-all ${idx === selectedIndex ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-2'}`} />
                                </button>
                            ))}
                        </div>
                    ) : (
                        <div className="py-12 text-center">
                            <Hash className="w-12 h-12 text-slate-800 mx-auto mb-4" />
                            <p className="text-slate-500 text-sm font-medium">No system protocols found matching "{query}"</p>
                        </div>
                    )}
                </div>

                <div className="px-6 py-4 bg-white/[0.02] border-t border-white/5 flex items-center justify-between">
                    <div className="flex items-center gap-6">
                        <div className="flex items-center gap-2 text-[10px] text-slate-600 font-bold uppercase">
                            <span className="p-1 px-1.5 bg-white/5 rounded border border-white/5 text-slate-500">↑↓</span>
                            to navigate
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-slate-600 font-bold uppercase">
                            <span className="p-1 px-1.5 bg-white/5 rounded border border-white/5 text-slate-500">ENTER</span>
                            to execute
                        </div>
                    </div>
                    <div className="text-[9px] text-blue-500/40 font-black uppercase tracking-[0.2em]">ARS_QUICK_SWITCH_V1.1</div>
                </div>
            </motion.div>
        </div>
    );
};

export default CommandPalette;

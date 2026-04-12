import React, { useState, useEffect } from 'react';
import { Shield, Target, Trophy, Info, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ScenarioCatalog from './ScenarioCatalog';
import ScenarioPlayer from './ScenarioPlayer';

const CTFMode: React.FC = () => {
    const [scenarios, setScenarios] = useState<any[]>([]);
    const [progress, setProgress] = useState<any[]>([]);
    const [selectedScenario, setSelectedScenario] = useState<any | null>(null);
    const [activeEngagement, setActiveEngagement] = useState<any | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchData = async () => {
        try {
            const [scenesRes, progRes] = await Promise.all([
                fetch('/api/ctf/scenarios'),
                fetch('/api/ctf/progress')
            ]);
            const scenes = await scenesRes.json();
            const prog = await progRes.json();
            setScenarios(scenes);
            setProgress(prog);
            setLoading(false);
        } catch (err) {
            console.error("Failed to fetch CTF data:", err);
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 3000); // Poll for progress
        return () => clearInterval(interval);
    }, []);

    const handleStartScenario = async (scenario: any) => {
        try {
            const res = await fetch(`/api/ctf/start/${scenario.id}`, { method: 'POST' });
            const prog = await res.json();
            setActiveEngagement(prog);
            setSelectedScenario(scenario);
        } catch (err) {
            console.error("Failed to start scenario:", err);
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center h-full gap-4">
                <div className="w-12 h-12 border-4 border-blue-600/20 border-t-blue-600 rounded-full animate-spin"></div>
                <span className="text-xs font-black text-slate-500 uppercase tracking-widest">Loading Academy Data...</span>
            </div>
        );
    }

    return (
        <div className="space-y-8 pb-12">
            {/* Header Section */}
            {!selectedScenario && (
                <div className="bg-[#0a0d14] border border-white/5 rounded-3xl p-10 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-600/5 blur-[120px] rounded-full pointer-events-none"></div>
                    
                    <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
                        <div className="max-w-2xl">
                            <div className="flex items-center gap-3 mb-6">
                                <span className="bg-blue-600/10 text-blue-500 text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest border border-blue-500/20">
                                    Guided Training Academy
                                </span>
                            </div>
                            <h1 className="text-5xl font-black text-white tracking-tighter uppercase mb-6 leading-tight">
                                Master the <span className="text-blue-500">Security Layers</span>
                            </h1>
                            <p className="text-slate-400 text-sm leading-relaxed mb-8">
                                Welcome to the Auth-Gates CTF Arena. Here, you'll engage with controlled vulnerable environments to test your skills in Rate Limiting, JWT exploitation, and WAF bypass techniques. Follow the tactical instructions to secure flags and earn points.
                            </p>
                            <div className="flex items-center gap-8">
                                <div className="flex flex-col">
                                    <span className="text-2xl font-black text-white">{scenarios.length}</span>
                                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Available Missions</span>
                                </div>
                                <div className="w-px h-10 bg-white/5"></div>
                                <div className="flex flex-col">
                                    <span className="text-2xl font-black text-green-500">
                                        {progress.filter(p => p.is_finished).length}
                                    </span>
                                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Completed</span>
                                </div>
                                <div className="w-px h-10 bg-white/5"></div>
                                <div className="flex flex-col">
                                    <span className="text-2xl font-black text-yellow-500">
                                        {progress.reduce((acc, p) => acc + p.score, 0)}
                                    </span>
                                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Total XP Earned</span>
                                </div>
                            </div>
                        </div>

                        <div className="hidden lg:block w-72 h-72 bg-gradient-to-br from-blue-600/20 to-indigo-600/20 rounded-full border border-white/5 p-4 animate-pulse">
                            <div className="w-full h-full bg-[#0a101a] rounded-full border border-white/5 flex items-center justify-center p-8">
                                <Trophy className="w-full h-full text-blue-500/30" />
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <AnimatePresence mode="wait">
                {selectedScenario ? (
                    <motion.div
                        key="player"
                        initial={{ opacity: 0, scale: 0.98 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.98 }}
                    >
                        <ScenarioPlayer 
                            scenario={selectedScenario}
                            progress={progress.find(p => p.scenario_id === selectedScenario.id)}
                            onBack={() => setSelectedScenario(null)}
                        />
                    </motion.div>
                ) : (
                    <motion.div
                        key="catalog"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="space-y-8"
                    >
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="w-1.5 h-6 bg-blue-600 rounded-full"></div>
                                <h2 className="text-2xl font-black text-white uppercase tracking-widest">Tactical Missions</h2>
                            </div>
                            <div className="flex items-center gap-4 px-4 py-2 bg-white/5 rounded-xl border border-white/5">
                                <Search className="w-4 h-4 text-slate-500" />
                                <input 
                                    type="text" 
                                    placeholder="SEARCH VECTOR..." 
                                    className="bg-transparent border-none text-[10px] font-black text-white focus:ring-0 uppercase tracking-widest w-48"
                                />
                            </div>
                        </div>

                        <ScenarioCatalog 
                            scenarios={scenarios} 
                            progress={progress}
                            onSelect={handleStartScenario}
                        />

                        <div className="p-8 bg-blue-600/10 border border-blue-500/20 rounded-2xl flex items-start gap-6">
                            <div className="bg-blue-600 p-3 rounded-xl">
                                <Info className="w-6 h-6 text-white" />
                            </div>
                            <div>
                                <h4 className="text-white font-black text-sm uppercase tracking-widest mb-2">Protocol Note: Simulated Environments</h4>
                                <p className="text-blue-200/60 text-[11px] leading-relaxed">
                                    Each mission spawns a local instance on <code>http://localhost:3002</code>. Use the main Dashboard or Payload Lab to interact with these targets. The system will automatically detect successful exploitations and update your mission progress in real-time.
                                </p>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default CTFMode;

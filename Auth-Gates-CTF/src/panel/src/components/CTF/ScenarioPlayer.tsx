import React, { useState, useEffect } from 'react';
import { 
    ChevronLeft, 
    Target, 
    Terminal, 
    Lightbulb, 
    ShieldCheck, 
    Clock, 
    Flag, 
    ArrowRight,
    Circle,
    CheckCircle2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Step {
    order: number;
    instruction: string;
    expected_action: string;
    hint_id?: string;
}

interface ScenarioPlayerProps {
    scenario: any;
    progress: any;
    onBack: () => void;
}

const ScenarioPlayer: React.FC<ScenarioPlayerProps> = ({ scenario, progress, onBack }) => {
    const [activeHintId, setActiveHintId] = useState<string | null>(null);

    const currentStepIndex = progress?.completed_steps?.length || 0;
    const isScenarioFinished = progress?.is_finished;

    return (
        <div className="flex flex-col lg:flex-row gap-8 h-[calc(100vh-250px)]">
            {/* Left Column: Mission Control */}
            <div className="lg:w-1/3 flex flex-col gap-6">
                <button 
                    onClick={onBack}
                    className="flex items-center gap-2 text-slate-500 hover:text-white transition-colors text-[10px] uppercase font-black tracking-widest mb-4"
                >
                    <ChevronLeft className="w-4 h-4" />
                    Abort Mission
                </button>

                <div className="bg-[#0a0d14] border border-white/5 rounded-2xl p-8 flex flex-col gap-6">
                    <div className="flex items-center gap-4">
                        <div className="bg-blue-600/20 p-3 rounded-xl">
                            <Target className="w-6 h-6 text-blue-500" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-black text-white tracking-widest uppercase">{scenario.title}</h2>
                            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-tighter">Mission ID: {scenario.id}</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-6 py-4 border-y border-white/5">
                        <div className="flex flex-col">
                            <span className="text-[9px] text-slate-600 uppercase font-black mb-1">Status</span>
                            <span className={`text-xs font-bold uppercase ${isScenarioFinished ? 'text-green-500' : 'text-blue-400'}`}>
                                {isScenarioFinished ? 'SECURED' : 'INFILTRATING'}
                            </span>
                        </div>
                        <div className="flex flex-col border-l border-white/5 pl-6">
                            <span className="text-[9px] text-slate-600 uppercase font-black mb-1">Time Elapsed</span>
                            <span className="text-xs font-bold text-slate-200">04:12s</span>
                        </div>
                        <div className="flex flex-col border-l border-white/5 pl-6">
                            <span className="text-[9px] text-slate-600 uppercase font-black mb-1">Points Left</span>
                            <span className="text-xs font-bold text-yellow-500">{progress?.score || scenario.points}</span>
                        </div>
                    </div>

                    <div className="space-y-6">
                        <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                            <ArrowRight className="w-3 h-3 text-blue-500" />
                            Engagement Pipeline
                        </h4>
                        
                        <div className="space-y-4">
                            {scenario.steps.map((step: Step, idx: number) => {
                                const isDone = progress?.completed_steps?.includes(idx + 1);
                                const isCurrent = !isDone && idx === currentStepIndex;

                                return (
                                    <div 
                                        key={idx}
                                        className={`flex items-start gap-4 p-4 rounded-xl border transition-all ${
                                            isDone ? 'bg-green-500/5 border-green-500/10' : 
                                            isCurrent ? 'bg-blue-500/5 border-blue-500/30' : 
                                            'opacity-40 border-transparent'
                                        }`}
                                    >
                                        <div className="mt-1">
                                            {isDone ? <CheckCircle2 className="w-4 h-4 text-green-500" /> : <Circle className={`w-4 h-4 ${isCurrent ? 'text-blue-500' : 'text-slate-700'}`} />}
                                        </div>
                                        <div className="flex-1">
                                            <p className={`text-[11px] leading-relaxed ${isDone ? 'text-slate-400 line-through' : 'text-slate-200'}`}>
                                                {step.instruction}
                                            </p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                <AnimatePresence>
                    {activeHintId && (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 10 }}
                            className="bg-yellow-500/10 border border-yellow-500/20 rounded-2xl p-6"
                        >
                            <h5 className="text-[10px] font-black text-yellow-500 uppercase tracking-widest flex items-center gap-2 mb-3">
                                <Lightbulb className="w-3 h-3" />
                                Intel Decrypted (Penalty Applied)
                            </h5>
                            <p className="text-xs text-yellow-200/70 leading-relaxed italic">
                                {scenario.hints.find((h: any) => h.id === activeHintId)?.text}
                            </p>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Right Column: Tactical Console */}
            <div className="flex-1 flex flex-col gap-6">
                <div className="flex-1 bg-[#0a0d14] border border-white/5 rounded-2xl flex flex-col overflow-hidden">
                    <div className="px-8 py-5 border-b border-white/5 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <Terminal className="w-4 h-4 text-slate-500" />
                            <h3 className="text-[11px] font-black text-slate-500 uppercase tracking-[0.3em]">Operational Console</h3>
                        </div>
                        <div className="flex gap-2">
                           <div className="w-2 h-2 rounded-full bg-red-500/50"></div>
                           <div className="w-2 h-2 rounded-full bg-yellow-500/50"></div>
                           <div className="w-2 h-2 rounded-full bg-green-500/50"></div>
                        </div>
                    </div>

                    <div className="flex-1 p-8 font-mono overflow-y-auto custom-scrollbar">
                        <div className="space-y-4">
                            <div className="flex gap-4">
                                <span className="text-blue-500 shrink-0">auth-gates@ctf:~$</span>
                                <span className="text-slate-200">initialize-engagement --profile stealth --target http://localhost:3002</span>
                            </div>
                            <div className="text-slate-500 text-xs italic">
                                [SYSTEM] Scenario baseline established. Routing traffic through analyzer...
                            </div>
                            <div className="text-green-500 text-xs">
                                [SUCCESS] Proxy connection stable. Targeting port 3002.
                            </div>
                            <div className="text-blue-400 text-xs">
                                [INFO] Use the main dashboard to interact with this target.
                            </div>

                            <AnimatePresence>
                                {isScenarioFinished && (
                                    <motion.div
                                        initial={{ opacity: 0, scale: 0.95 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        className="mt-8 p-12 flex flex-col items-center justify-center text-center border border-green-500/30 bg-green-500/5 rounded-3xl"
                                    >
                                        <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mb-6">
                                            <Flag className="w-10 h-10 text-green-500" />
                                        </div>
                                        <h2 className="text-3xl font-black text-white tracking-widest uppercase mb-4">Objective Secured</h2>
                                        <p className="text-slate-400 text-sm mb-8 max-w-md">
                                            You've successfully identified and exploited the vulnerabilities in this microservice. Flag captured and points allocated.
                                        </p>
                                        <button 
                                            onClick={onBack}
                                            className="px-8 py-3 bg-green-600 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-green-500 transition-all shadow-xl shadow-green-600/20"
                                        >
                                            Return to Headquarters
                                        </button>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>
                </div>

                <div className="bg-[#0a0d14] border border-white/5 rounded-2xl p-6 flex items-center justify-between">
                    <div className="flex items-center gap-6">
                        <div className="flex items-center gap-3">
                            <ShieldCheck className="w-5 h-5 text-blue-500" />
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">WAF Status: ACTIVE</span>
                        </div>
                        <div className="flex items-center gap-3 border-l border-white/5 pl-6">
                            <Clock className="w-5 h-5 text-slate-600" />
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Session: {progress?.id || 'ALPHA-01'}</span>
                        </div>
                    </div>
                    {!isScenarioFinished && (
                        <button 
                            onClick={() => setActiveHintId(scenario.hints[0]?.id)}
                            className="flex items-center gap-2 px-6 py-2 bg-yellow-600/10 border border-yellow-500/20 text-yellow-500 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-yellow-500/20 transition-all"
                        >
                            <Lightbulb className="w-3 h-3" />
                            Request Intelligence
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ScenarioPlayer;

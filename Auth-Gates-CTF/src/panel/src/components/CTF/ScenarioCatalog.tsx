import React from 'react';
import { Shield, Lock, Zap, Gauge, Play, CheckCircle2, AlertTriangle, TrendingUp } from 'lucide-react';
import { motion } from 'framer-motion';

export interface Scenario {
    id: string;
    title: string;
    category: string;
    difficulty: string;
    description: string;
    points: number;
}

interface ScenarioCatalogProps {
    scenarios: Scenario[];
    progress: any[];
    onSelect: (scenario: Scenario) => void;
}

const ScenarioCatalog: React.FC<ScenarioCatalogProps> = ({ scenarios, progress, onSelect }) => {
    const getCategoryIcon = (category: string) => {
        switch (category) {
            case 'RateLimiting': return <Gauge className="w-4 h-4 text-blue-400" />;
            case 'Jwt': return <Lock className="w-4 h-4 text-purple-400" />;
            case 'Replay': return <Zap className="w-4 h-4 text-yellow-400" />;
            default: return <Shield className="w-4 h-4 text-slate-400" />;
        }
    };

    const getDifficultyColor = (difficulty: string) => {
        switch (difficulty) {
            case 'Beginner': return 'text-green-500 bg-green-500/10 border-green-500/20';
            case 'Intermediate': return 'text-yellow-500 bg-yellow-500/10 border-yellow-500/20';
            case 'Advanced': return 'text-orange-500 bg-orange-500/10 border-orange-500/20';
            case 'Expert': return 'text-red-500 bg-red-500/10 border-red-500/20';
            default: return 'text-slate-500 bg-white/5 border-white/10';
        }
    };

    const isCompleted = (id: string) => {
        return progress.find(p => p.scenario_id === id)?.is_finished;
    };

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {scenarios.map((scenario) => (
                <motion.div
                    key={scenario.id}
                    whileHover={{ scale: 1.02, y: -5 }}
                    className={`relative p-8 rounded-2xl border transition-all group overflow-hidden ${
                        isCompleted(scenario.id) 
                        ? 'bg-green-500/5 border-green-500/20' 
                        : 'bg-[#0a0d14] border-white/5 hover:border-blue-500/30'
                    }`}
                >
                    {/* Background Glow */}
                    <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 blur-[50px] rounded-full group-hover:bg-blue-500/10 transition-all"></div>

                    <div className="flex items-start justify-between mb-6">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-white/5">
                                {getCategoryIcon(scenario.category)}
                            </div>
                            <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded border ${getDifficultyColor(scenario.difficulty)}`}>
                                {scenario.difficulty}
                            </span>
                        </div>
                        {isCompleted(scenario.id) && (
                            <CheckCircle2 className="w-5 h-5 text-green-500" />
                        )}
                    </div>

                    <h3 className="text-xl font-black text-white mb-3 tracking-tighter uppercase group-hover:text-blue-400 transition-colors">
                        {scenario.title}
                    </h3>
                    
                    <p className="text-slate-500 text-xs leading-relaxed mb-8 h-12 overflow-hidden line-clamp-3">
                        {scenario.description}
                    </p>

                    <div className="flex items-center justify-between mt-auto pt-6 border-t border-white/5">
                        <div className="flex items-center gap-2">
                            <TrendingUp className="w-3 h-3 text-blue-500" />
                            <span className="text-xs font-bold text-slate-400">{scenario.points} PTS</span>
                        </div>
                        <button
                            onClick={() => onSelect(scenario)}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${
                                isCompleted(scenario.id)
                                ? 'bg-white/5 text-slate-400 hover:bg-white/10'
                                : 'bg-blue-600 text-white hover:bg-blue-500 hover:scale-105 active:scale-95 shadow-lg shadow-blue-600/20'
                            }`}
                        >
                            <Play className="w-3 h-3" />
                            {isCompleted(scenario.id) ? 'Review Mission' : 'Commence Engagement'}
                        </button>
                    </div>
                </motion.div>
            ))}
        </div>
    );
};

export default ScenarioCatalog;

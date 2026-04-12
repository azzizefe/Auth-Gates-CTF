import React from 'react';
import { motion } from 'framer-motion';

interface AnomalyScoreGaugeProps {
    score: number;
    maxScore?: number;
    label: string;
    severity: 'Normal' | 'Warning' | 'Critical';
}

const AnomalyScoreGauge: React.FC<AnomalyScoreGaugeProps> = ({ score, maxScore = 10, label, severity }) => {
    const percentage = Math.min((score / maxScore) * 100, 100);
    const radius = 40;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (percentage / 100) * circumference;

    const getColor = () => {
        if (severity === 'Critical') return '#ef4444'; // red-500
        if (severity === 'Warning') return '#f97316'; // orange-500
        return '#3b82f6'; // blue-500
    };

    const color = getColor();

    return (
        <div className="flex flex-col items-center justify-center p-4 bg-black/20 rounded-2xl border border-white/5 relative group overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent pointer-events-none"></div>
            
            <div className="relative w-24 h-24">
                {/* Background Track */}
                <svg className="w-full h-full -rotate-90">
                    <circle
                        cx="48"
                        cy="48"
                        r={radius}
                        fill="transparent"
                        stroke="rgba(255,255,255,0.03)"
                        strokeWidth="8"
                    />
                    {/* Active Progress */}
                    <motion.circle
                        cx="48"
                        cy="48"
                        r={radius}
                        fill="transparent"
                        stroke={color}
                        strokeWidth="8"
                        strokeDasharray={circumference}
                        initial={{ strokeDashoffset: circumference }}
                        animate={{ strokeDashoffset: offset }}
                        transition={{ duration: 1, ease: "easeOut" }}
                        strokeLinecap="round"
                    />
                </svg>
                
                {/* Center Text */}
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <motion.span 
                        key={score}
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="text-xl font-black text-white leading-none"
                    >
                        {score.toFixed(1)}
                    </motion.span>
                    <span className="text-[8px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">Sigma</span>
                </div>
            </div>

            <div className="mt-3 text-center">
                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">{label}</div>
                <div className={`text-[8px] font-bold uppercase tracking-[0.2em] ${
                    severity === 'Critical' ? 'text-red-500' : severity === 'Warning' ? 'text-orange-500' : 'text-blue-500'
                }`}>
                    {severity} STYLUS
                </div>
            </div>

            {/* Micro-glow effect */}
            <div 
                className="absolute -bottom-4 -right-4 w-12 h-12 blur-2xl opacity-10 group-hover:opacity-20 transition-opacity rounded-full"
                style={{ backgroundColor: color }}
            ></div>
        </div>
    );
};

export default AnomalyScoreGauge;

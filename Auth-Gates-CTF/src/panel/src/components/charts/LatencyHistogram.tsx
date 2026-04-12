import React, { useMemo } from 'react';
import { 
    BarChart, 
    Bar, 
    XAxis, 
    YAxis, 
    CartesianGrid, 
    Tooltip, 
    ResponsiveContainer,
    Cell,
    ReferenceLine
} from 'recharts';
import { useTranslation } from 'react-i18next';

interface LatencyHistogramProps {
    samples: number[];
}

const LatencyHistogram: React.FC<LatencyHistogramProps> = ({ samples }) => {
    const { t } = useTranslation();

    const data = useMemo(() => {
        if (samples.length === 0) return [];

        const buckets = [
            { name: '< 50ms', min: 0, max: 50, count: 0, color: '#22c55e' },
            { name: '50-150ms', min: 50, max: 150, count: 0, color: '#3b82f6' },
            { name: '150-300ms', min: 150, max: 300, count: 0, color: '#eab308' },
            { name: '300-500ms', min: 300, max: 500, count: 0, color: '#f97316' },
            { name: '> 500ms', min: 500, max: Infinity, count: 0, color: '#ef4444' }
        ];

        samples.forEach(s => {
            const bucket = buckets.find(b => s >= b.min && s < b.max);
            if (bucket) bucket.count++;
        });

        return buckets;
    }, [samples]);

    const percentiles = useMemo(() => {
        if (samples.length === 0) return { p50: 0, p95: 0, p99: 0 };
        const sorted = [...samples].sort((a, b) => a - b);
        return {
            p50: sorted[Math.floor(sorted.length * 0.5)],
            p95: sorted[Math.floor(sorted.length * 0.95)],
            p99: sorted[Math.floor(sorted.length * 0.99)]
        };
    }, [samples]);

    return (
        <div className="w-full h-full min-h-[200px] flex flex-col">
            <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{t('charts.latency_dist')}</span>
                <div className="flex gap-3">
                    <div className="flex flex-col items-end">
                        <span className="text-[8px] text-slate-600 font-bold">P99</span>
                        <span className="text-[10px] font-mono text-red-500">{percentiles.p99}ms</span>
                    </div>
                </div>
            </div>
            
            <div className="flex-1">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                        <XAxis 
                            dataKey="name" 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{ fill: '#64748b', fontSize: 8, fontWeight: 900 }}
                        />
                        <YAxis 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{ fill: '#64748b', fontSize: 8, fontWeight: 900 }} 
                        />
                        <Tooltip 
                            contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px', fontSize: '10px' }}
                            itemStyle={{ fontWeight: 'bold' }}
                            cursor={{ fill: '#ffffff05' }}
                        />
                        <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                            {data.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} fillOpacity={0.8} />
                            ))}
                        </Bar>
                        <ReferenceLine x={percentiles.p50} stroke="#3b82f6" strokeDasharray="3 3" />
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
};

export default LatencyHistogram;

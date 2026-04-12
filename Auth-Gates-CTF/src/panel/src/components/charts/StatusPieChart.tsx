import React, { useMemo } from 'react';
import { 
    PieChart, 
    Pie, 
    Cell, 
    ResponsiveContainer, 
    Tooltip,
    Legend
} from 'recharts';
import { useTranslation } from 'react-i18next';

interface StatusPieChartProps {
    breakdown: Record<string, number>;
}

const StatusPieChart: React.FC<StatusPieChartProps> = ({ breakdown }) => {
    const { t } = useTranslation();

    const data = useMemo(() => {
        const groups: Record<string, { label: string, value: number, color: string }> = {
            '2xx': { label: 'SUCCESS (2xx)', value: 0, color: '#22c55e' },
            '3xx': { label: 'REDIRECT (3xx)', value: 0, color: '#3b82f6' },
            '4xx': { label: 'CLIENT ERR (4xx)', value: 0, color: '#f97316' },
            '5xx': { label: 'SERVER ERR (5xx)', value: 0, color: '#ef4444' },
            '429': { label: 'RATE LIMITED (429)', value: 0, color: '#a855f7' }
        };

        Object.entries(breakdown).forEach(([code, count]) => {
            if (code === '429') groups['429'].value += count;
            else if (code.startsWith('2')) groups['2xx'].value += count;
            else if (code.startsWith('3')) groups['3xx'].value += count;
            else if (code.startsWith('4')) groups['4xx'].value += count;
            else if (code.startsWith('5')) groups['5xx'].value += count;
        });

        return Object.values(groups).filter(v => v.value > 0);
    }, [breakdown]);

    return (
        <div className="w-full h-full min-h-[200px] flex flex-col">
            <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{t('charts.status_dist')}</span>
            </div>
            
            <div className="flex-1">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={data}
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                            stroke="none"
                        >
                            {data.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} fillOpacity={0.8} />
                            ))}
                        </Pie>
                        <Tooltip 
                            contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px', fontSize: '10px' }}
                            itemStyle={{ fontWeight: 'bold' }}
                        />
                        <Legend 
                            layout="vertical" 
                            align="right" 
                            verticalAlign="middle"
                            iconType="circle"
                            formatter={(value: string, entry: any) => (
                                <span className="text-[9px] font-black text-slate-500 uppercase tracking-wider ml-1">
                                    {value}
                                </span>
                            )}
                        />
                    </PieChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
};

export default StatusPieChart;

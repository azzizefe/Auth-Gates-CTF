import React from 'react';
import { 
    AreaChart, 
    Area, 
    XAxis, 
    YAxis, 
    CartesianGrid, 
    Tooltip, 
    ResponsiveContainer,
    YAxis as RechartsYAxis
} from 'recharts';
import { useTranslation } from 'react-i18next';

interface TimeSeriesChartProps {
    history: { time: string, rps: number, latency: number }[];
}

const TimeSeriesChart: React.FC<TimeSeriesChartProps> = ({ history }) => {
    const { t } = useTranslation();

    return (
        <div className="w-full h-full min-h-[200px] flex flex-col">
            <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{t('charts.performance_trend')}</span>
                <div className="flex gap-4">
                    <div className="flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                        <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">RPS</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-full bg-purple-500"></div>
                        <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{t('dashboard.status.latency')}</span>
                    </div>
                </div>
            </div>
            
            <div className="flex-1">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={history} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                        <defs>
                            <linearGradient id="colorRps" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                            </linearGradient>
                            <linearGradient id="colorLatency" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#a855f7" stopOpacity={0.3}/>
                                <stop offset="95%" stopColor="#a855f7" stopOpacity={0}/>
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                        <XAxis 
                            dataKey="time" 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{ fill: '#64748b', fontSize: 8, fontWeight: 900 }}
                            hide={history.length < 5}
                        />
                        <YAxis 
                            yAxisId="left"
                            axisLine={false} 
                            tickLine={false} 
                            tick={{ fill: '#3b82f6', fontSize: 8, fontWeight: 900 }} 
                        />
                        <YAxis 
                            yAxisId="right"
                            orientation="right"
                            axisLine={false} 
                            tickLine={false} 
                            tick={{ fill: '#a855f7', fontSize: 8, fontWeight: 900 }} 
                        />
                        <Tooltip 
                            contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px', fontSize: '10px' }}
                            itemStyle={{ fontWeight: 'bold' }}
                        />
                        <Area 
                            yAxisId="left"
                            type="monotone" 
                            dataKey="rps" 
                            stroke="#3b82f6" 
                            fillOpacity={1} 
                            fill="url(#colorRps)" 
                            isAnimationActive={false}
                        />
                        <Area 
                            yAxisId="right"
                            type="monotone" 
                            dataKey="latency" 
                            stroke="#a855f7" 
                            fillOpacity={1} 
                            fill="url(#colorLatency)" 
                            isAnimationActive={false}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
};

export default TimeSeriesChart;

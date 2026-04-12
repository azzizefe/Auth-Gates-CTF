import React from 'react';
import { 
  Shield, 
  ShieldAlert, 
  Activity, 
  Network, 
  Terminal as TerminalIcon, 
  Database,
  BarChart3,
  Lock
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Grid } from '../components/layout/Grid';
import { Flex } from '../components/layout/Flex';
import { Badge } from '../components/ui/Badge';
import TimeSeriesChart from '../components/charts/TimeSeriesChart';
import LatencyHistogram from '../components/charts/LatencyHistogram';
import StatusPieChart from '../components/charts/StatusPieChart';
import VirtualAuditLog from '../components/VirtualAuditLog';
import WafMap from '../components/WafMap';
import ServiceStatus from '../components/ServiceStatus';
import AnomalyScoreGauge from '../components/AnomalyScoreGauge';
import { ResponsiveContainer, AreaChart, Area, CartesianGrid, XAxis, YAxis, Tooltip, BarChart, Bar, Cell } from 'recharts';

interface MainDashboardProps {
  stats: any;
  statsHistory: any[];
  logs: any[];
  anomalies: any[];
  lastWafDetected: string | null;
  onFlushLogs: () => void;
  onMutateHeaders: () => void;
}

const MainDashboard: React.FC<MainDashboardProps> = ({
  stats,
  statsHistory,
  logs,
  anomalies,
  lastWafDetected,
  onFlushLogs,
  onMutateHeaders
}) => {
  const { t } = useTranslation();

  const chartData = React.useMemo(() => {
    return Object.entries(stats.breakdown).map(([status, count]) => ({
      name: status,
      value: count,
      color: status === '200' ? '#22c55e' : status === '429' ? '#ef4444' : '#3b82f6'
    }));
  }, [stats.breakdown]);

  const latencyData = React.useMemo(() => {
    return stats.latencySamples.map((ms: number, i: number) => ({
      time: i,
      ms: ms
    }));
  }, [stats.latencySamples]);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* 1. Tactical Visualization Grid — Top Charts */}
      <Grid cols={{ sm: 1, md: 2, lg: 4 }} gap={6}>
        <Card className="lg:col-span-2 min-h-[300px]">
          <TimeSeriesChart history={statsHistory} />
        </Card>
        <Card className="min-h-[300px]">
          <LatencyHistogram samples={stats.latencySamples} />
        </Card>
        <Card className="min-h-[300px]">
          <StatusPieChart breakdown={stats.breakdown} />
        </Card>
      </Grid>

      {/* 2. Key Metrics Summary Cards */}
      <Grid cols={{ sm: 2, md: 4 }} gap={6}>
        {[
          { label: t('dashboard.stats.probes'), value: stats.accepted, color: 'text-green-500', icon: Shield, variant: 'success' },
          { label: t('dashboard.stats.rate_limits'), value: stats.rejected, color: 'text-red-500', icon: ShieldAlert, variant: 'danger' },
          { label: t('dashboard.stats.total'), value: stats.total, color: 'text-blue-400', icon: Network, variant: 'info' },
          { label: t('dashboard.stats.risk_score'), value: stats.total > 0 ? ((stats.rejected / stats.total) * 100).toFixed(0) : '0', color: 'text-purple-400', icon: Activity, variant: 'ml' }
        ].map((card, i) => (
          <Card key={i} className="group p-6">
            <card.icon className="absolute -right-2 -bottom-2 w-16 h-16 opacity-[0.03] group-hover:opacity-[0.08] group-hover:scale-110 transition-all duration-500" />
            <Flex justify="between" className="mb-3 opacity-60">
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest leading-none">
                {card.label}
              </span>
              <Badge variant={card.variant as any} className="h-1.5 w-1.5 p-0 rounded-full" />
            </Flex>
            <div className={`text-4xl font-black ${card.color} tracking-tighter`}>{card.value}</div>
            {card.label === t('dashboard.stats.risk_score') && <span className="absolute right-6 bottom-6 text-[10px] font-bold text-slate-700">SIGMA-9</span>}
          </Card>
        ))}
      </Grid>

      {/* 3. Analyst Intelligence & Live Logs */}
      <Grid cols={{ sm: 1, lg: 12 }} gap={6}>
        <div className="lg:col-span-8 space-y-6">
          {/* Internal Analyst intelligence Panel */}
          <Card className="overflow-hidden p-8">
            <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
              <Database className="w-32 h-32" />
            </div>
            <Flex direction="col" align="start" className="relative space-y-6">
              <h3 className="text-[11px] font-black text-slate-500 uppercase tracking-[0.3em] flex items-center gap-3">
                <Shield className="w-4 h-4 text-blue-500" /> {t('dashboard.lab.analyst_intelligence')}
              </h3>
              <Grid cols={{ sm: 1, md: 2 }} gap={8}>
                <div className="space-y-4">
                  <p className="text-slate-400 leading-relaxed italic text-[11px]">
                    "System behavioral analysis suggests the target employs {lastWafDetected || 'Standard HTTP'} protection. 
                    Automated bypass vector generation recommended for continued engagement."
                  </p>
                  <div className="flex gap-2">
                    <Badge variant="ml">Behavioral-Analysis</Badge>
                    <Badge variant="info">WAF-Fingerprinting</Badge>
                  </div>
                </div>
                <div className="bg-black/40 border border-white/5 p-5 rounded-xl space-y-4">
                  <Flex justify="between">
                    <span className="font-black text-slate-400 uppercase tracking-widest text-[9px]">{t('dashboard.lab.generator_ready')}</span>
                    <Badge variant="success">{t('common.ready')}</Badge>
                  </Flex>
                  <div className="bg-slate-900 border border-white/5 p-3 rounded-lg font-mono text-blue-400/80 leading-relaxed text-[10px] overflow-hidden">
                    "X-Forwarded-For": "127.0.0.1",<br/>
                    "X-Originating-IP": "10.0.0.1",<br/>
                    "X-Real-IP": "192.168.1.1"
                  </div>
                  <Button variant="cyber" size="sm" onClick={onMutateHeaders} className="w-full">
                    {t('dashboard.lab.mutate')}
                  </Button>
                </div>
              </Grid>
            </Flex>
          </Card>

          {/* Audit Logs — Lower Section */}
          <div className="flex flex-col h-[400px]">
            <Flex justify="between" className="mb-4">
              <Flex gap={3}>
                <TerminalIcon className="w-4 h-4 text-blue-500" />
                <h3 className="text-[11px] font-black text-slate-500 uppercase tracking-widest">
                  {t('dashboard.stats.telemetry_title')}
                </h3>
              </Flex>
              <Button variant="ghost" size="sm" onClick={onFlushLogs} className="h-6">
                {t('dashboard.stats.flush')}
              </Button>
            </Flex>
            <VirtualAuditLog logs={logs} />
          </div>
        </div>

        {/* 4. Side Indicators (WAF Map & Service Status) */}
        <div className="lg:col-span-4 space-y-6">
          <Card className="min-h-[300px]">
            <WafMap provider={lastWafDetected} stats={stats} />
          </Card>
          <ServiceStatus />
          
          {/* Network Health Indicators */}
          <Card className="flex flex-col items-center justify-center text-center p-6 min-h-[120px]">
            <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Network Health</div>
            <div className={`text-2xl font-black italic ${anomalies.length > 5 ? 'text-red-500 animate-pulse' : 'text-green-500'}`}>
              {anomalies.length > 5 ? 'VULNERABLE' : 'STABLE'}
            </div>
            <div className="text-[8px] text-slate-700 font-bold uppercase tracking-widest mt-1">Sigma-9 Confidence</div>
          </Card>
        </div>
      </Grid>

      {/* 5. Latency and Distribution Pipeline — Detailed Section */}
      <Grid cols={{ sm: 1, lg: 12 }} gap={6}>
        <Card className="lg:col-span-12 xl:col-span-5 p-8 flex flex-col min-h-[400px]">
          <h3 className="text-[11px] font-black text-slate-500 uppercase tracking-[0.3em] mb-8 flex items-center gap-3">
            <Activity className="w-4 h-4 text-blue-500" /> Latency Pipeline
          </h3>
          <div className="flex-1 w-full min-h-[250px]">
            {latencyData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={latencyData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorMs" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ffffff03" />
                  <XAxis dataKey="time" hide />
                  <YAxis stroke="#475569" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ background: '#0a0d14', border: '1px solid #ffffff10', borderRadius: '12px', fontSize: '11px' }} />
                  <Area type="monotone" dataKey="ms" stroke="#3b82f6" fillOpacity={1} fill="url(#colorMs)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-800 italic text-xs uppercase tracking-widest">
                Latency Data Pending
              </div>
            )}
          </div>
        </Card>

        <Card className="lg:col-span-12 xl:col-span-4 p-8 flex flex-col min-h-[400px]">
          <h3 className="text-[11px] font-black text-slate-500 uppercase tracking-[0.3em] mb-8 flex items-center gap-3">
            <BarChart3 className="w-4 h-4 text-orange-400" /> Response Distribution
          </h3>
          <div className="flex-1 w-full min-h-[250px]">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ffffff03" />
                  <XAxis dataKey="name" stroke="#475569" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#475569" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip cursor={{ fill: '#ffffff05' }} contentStyle={{ background: '#0a0d14', border: '1px solid #ffffff10', borderRadius: '12px', fontSize: '11px' }} />
                  <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                    {chartData.map((entry: any, index: number) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-800 italic text-xs uppercase tracking-widest">
                No Data to Display
              </div>
            )}
          </div>
        </Card>

        <Card className="lg:col-span-12 xl:col-span-3 rounded-2xl flex flex-col min-h-[400px] overflow-hidden p-0">
          <div className="px-8 py-6 border-b border-white/5 flex items-center justify-between">
            <h3 className="text-[11px] font-black text-slate-500 uppercase tracking-[0.3em] flex items-center gap-3">
              <Lock className="w-4 h-4 text-blue-500" /> Header Intel
            </h3>
          </div>
          <div className="flex-1 p-6 space-y-4 overflow-y-auto custom-scrollbar">
            {stats.securityHeaders.length === 0 && (
              <div className="text-slate-800 italic uppercase tracking-widest text-[10px]">
                Pending Extraction...
              </div>
            )}
            {stats.securityHeaders.map(([k, v]: [string, string], i: number) => (
              <div key={i} className="space-y-1 group">
                <div className="text-[9px] font-black text-blue-500 uppercase tracking-tighter opacity-60 group-hover:opacity-100 transition-opacity">
                  {k}
                </div>
                <div className="text-[11px] text-slate-200 font-mono bg-white/5 px-2 py-1 rounded border border-white/5 group-hover:border-blue-500/30 transition-colors break-all">
                  {v}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </Grid>

      {/* 6. Anomalies Mini Grid */}
      <Grid cols={{ sm: 2, lg: 4 }} gap={6}>
        <AnomalyScoreGauge label="Latency Dev" score={anomalies.filter(a => a.metric === 'latency').reduce((max, a) => Math.max(max, a.score), 0)} severity={anomalies.filter(a => a.metric === 'latency').some(a => a.severity === 'Critical') ? 'Critical' : 'Normal'} />
        <AnomalyScoreGauge label="Size Dev" score={anomalies.filter(a => a.metric === 'size').reduce((max, a) => Math.max(max, a.score), 0)} severity={anomalies.filter(a => a.metric === 'size').some(a => a.severity === 'Critical') ? 'Critical' : 'Normal'} />
        <AnomalyScoreGauge label="Status Dev" score={anomalies.filter(a => a.metric === 'status_code').reduce((max, a) => Math.max(max, a.score), 0)} severity={anomalies.filter(a => a.metric === 'status_code').some(a => a.severity === 'Critical') ? 'Critical' : 'Normal'} />
        <Card className="flex flex-col items-center justify-center p-6 group">
          <Flex direction="col" align="center" gap={2}>
            <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Telemetry Stream</div>
            <div className="flex gap-1.5">
              {[1, 0.8, 0.6, 0.4, 0.2].map((op, i) => (
                <motion.div 
                  key={i} 
                  animate={{ height: [8, 16, 8] }} 
                  transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.1 }}
                  className="w-1 bg-blue-500/50 rounded-full" 
                  style={{ opacity: op }}
                />
              ))}
            </div>
            <div className="text-[8px] text-blue-500/40 font-black uppercase tracking-widest">Active Link</div>
          </Flex>
        </Card>
      </Grid>
    </div>
  );
};

export default MainDashboard;

import React from 'react';
import { 
  Terminal, 
  Search, 
  Filter, 
  Download, 
  ChevronRight, 
  Database, 
  Globe, 
  Clock, 
  ShieldAlert,
  ArrowRight
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Flex } from '../components/layout/Flex';
import { Badge } from '../components/ui/Badge';

interface TelemetryLog {
  id: string;
  msg: string;
  type: string;
  time: string;
  method?: string;
  status?: number;
  url?: string;
  headers?: any;
  body?: string;
}

interface TelemetryViewProps {
  logs: TelemetryLog[];
}

const TelemetryView: React.FC<TelemetryViewProps> = ({ logs }) => {
  const { t } = useTranslation();
  const [selectedLog, setSelectedLog] = React.useState<TelemetryLog | null>(null);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [filterType, setFilterType] = React.useState('all');

  const filteredLogs = React.useMemo(() => {
    return logs.filter(log => {
      const matchesSearch = log.msg.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesType = filterType === 'all' || log.type === filterType;
      return matchesSearch && matchesType;
    });
  }, [logs, searchTerm, filterType]);

  return (
    <div className="flex h-[calc(100vh-160px)] gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* 1. Log Stream List */}
      <div className="flex-1 flex flex-col min-w-0">
        <Card className="flex-1 flex flex-col p-0 overflow-hidden">
          <div className="p-4 border-b border-white/5 flex items-center justify-between bg-black/20">
            <Flex gap={3}>
              <Terminal className="w-4 h-4 text-blue-500" />
              <h3 className="text-[11px] font-black text-slate-500 uppercase tracking-widest">Global Telemetry Stream</h3>
            </Flex>
            <Flex gap={2}>
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-600" />
                <input 
                  type="text"
                  placeholder="Filter signals..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full bg-black/40 border border-white/5 rounded-lg pl-9 pr-3 py-1.5 text-[10px] font-mono focus:outline-none focus:border-blue-500/30 transition-all"
                />
              </div>
              <select 
                value={filterType}
                onChange={e => setFilterType(e.target.value)}
                className="bg-black/40 border border-white/5 rounded-lg px-3 py-1.5 text-[10px] font-black uppercase text-slate-500 focus:outline-none"
              >
                <option value="all">All Signals</option>
                <option value="info">Info</option>
                <option value="warning">Warning</option>
                <option value="error">Error</option>
                <option value="success">Success</option>
              </select>
            </Flex>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-1 bg-[#05070a]">
            {filteredLogs.map((log) => (
              <motion.div
                key={log.id}
                layout
                onClick={() => setSelectedLog(log)}
                className={`group flex items-center gap-4 p-3 rounded-lg cursor-pointer transition-all border ${
                  selectedLog?.id === log.id 
                    ? 'bg-blue-600/10 border-blue-500/30' 
                    : 'bg-transparent border-transparent hover:bg-white/5'
                }`}
              >
                <div className="w-16 shrink-0 text-[10px] font-mono text-slate-600">
                  {log.time.split(' ')[0]}
                </div>
                <Badge 
                  variant={log.type as any} 
                  className="w-16 flex justify-center py-0.5"
                >
                  {log.type}
                </Badge>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-mono text-slate-300 truncate group-hover:text-white transition-colors">
                    {log.msg}
                  </p>
                </div>
                <ChevronRight className={`w-3.5 h-3.5 transition-all ${
                  selectedLog?.id === log.id ? 'translate-x-0 text-blue-500' : '-translate-x-2 opacity-0 group-hover:opacity-100'
                }`} />
              </motion.div>
            ))}
            {filteredLogs.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center opacity-20 pointer-events-none">
                <Database className="w-12 h-12 mb-4" />
                <p className="text-xs uppercase tracking-[0.3em] font-black">No Signals Detected</p>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* 2. Inspection Panel */}
      <AnimatePresence mode="wait">
        {selectedLog && (
          <motion.div
            initial={{ opacity: 0, x: 20, width: 0 }}
            animate={{ opacity: 1, x: 0, width: '450px' }}
            exit={{ opacity: 0, x: 20, width: 0 }}
            className="shrink-0"
          >
            <Card className="h-full flex flex-col p-0 overflow-hidden border-blue-500/20 cyber-glow-cyan bg-[#0a0d14]">
              <div className="p-6 border-b border-white/10 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-white uppercase tracking-tighter">Signal Inspector</h3>
                  <p className="text-[9px] text-slate-500 uppercase font-bold tracking-widest mt-1">ID: {selectedLog.id.split('-')[0]}</p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setSelectedLog(null)}>
                  Close
                </Button>
              </div>

              <div className="flex-1 overflow-y-auto custom-scrollbar p-8 space-y-8">
                {/* Meta Information */}
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Clock className="w-3.5 h-3.5 text-blue-500" />
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Arrival Telemetry</span>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-white/5 p-3 rounded-lg border border-white/5">
                      <p className="text-[9px] text-slate-600 uppercase font-black mb-1">Timestamp</p>
                      <p className="text-[11px] font-mono text-slate-300">{selectedLog.time}</p>
                    </div>
                    <div className="bg-white/5 p-3 rounded-lg border border-white/5">
                      <p className="text-[9px] text-slate-600 uppercase font-black mb-1">Signal Class</p>
                      <p className="text-[11px] font-mono text-slate-300">{selectedLog.type.toUpperCase()}</p>
                    </div>
                  </div>
                </div>

                {/* HTTP Data (If present) */}
                {(selectedLog.method || selectedLog.url) && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <Globe className="w-3.5 h-3.5 text-cyan-400" />
                      <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">HTTP Interface</span>
                    </div>
                    <div className="bg-black/40 border border-white/5 rounded-xl p-4 space-y-3">
                      <Flex gap={2}>
                        <Badge variant="info">{selectedLog.method}</Badge>
                        <span className="text-[10px] font-mono text-slate-400 break-all">{selectedLog.url}</span>
                      </Flex>
                      {selectedLog.status && (
                        <Flex gap={2}>
                          <span className="text-[10px] text-slate-500 uppercase font-bold tracking-widest text-[9px]">Status:</span>
                          <span className={`text-[10px] font-black ${selectedLog.status === 200 ? 'text-green-500' : 'text-red-500'}`}>{selectedLog.status}</span>
                        </Flex>
                      )}
                    </div>
                  </div>
                )}

                {/* Raw Body / Message */}
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Database className="w-3.5 h-3.5 text-purple-400" />
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Raw Buffer Intelligence</span>
                  </div>
                  <div className="relative">
                    <div className="absolute top-3 right-3 opacity-20">
                      <ArrowRight className="w-4 h-4 text-slate-500" />
                    </div>
                    <pre className="bg-black/60 border border-white/5 rounded-xl p-5 text-[10px] font-mono text-blue-400/80 leading-relaxed whitespace-pre-wrap break-all min-h-[150px]">
                      {selectedLog.msg}
                    </pre>
                  </div>
                </div>

                {/* Security Anomalies */}
                {selectedLog.type === 'error' && (
                  <div className="bg-red-500/5 border border-red-500/20 rounded-xl p-4 flex gap-4">
                    <ShieldAlert className="w-5 h-5 text-red-500 shrink-0" />
                    <div>
                      <p className="text-[10px] font-black text-red-500 uppercase tracking-widest mb-1">Anomaly Detected</p>
                      <p className="text-[11px] text-slate-400">This signal indicates a potential security barrier or anomalous system response (Status Code Match).</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="p-6 border-t border-white/10 bg-black/40">
                <Button variant="secondary" size="md" className="w-full">
                  <Download className="w-3.5 h-3.5 mr-2" /> Download Signal Local
                </Button>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default TelemetryView;

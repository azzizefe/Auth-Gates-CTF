import React, { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, Cell
} from 'recharts';
import { GitCompareArrows, Trophy, Play, RotateCcw, Zap, ShieldCheck, ShieldOff } from 'lucide-react';
import { ALL_ALGORITHMS, getAlgorithm } from '../algorithms';
import type { Request, SimResult, AlgorithmConfig } from '../algorithms';

interface AlgoComparisonProps {
  onClose?: () => void;
}

interface ComparisonResult {
  algoId: string;
  algoName: string;
  accepted: number;
  rejected: number;
  acceptRate: number;
  results: SimResult[];
}

const generateDefaultTraffic = (count: number): Request[] => {
  const requests: Request[] = [];
  const baseTime = Date.now();
  for (let i = 0; i < count; i++) {
    // Somewhat bursty traffic: mix of steady + spikes
    const jitter = Math.random() < 0.2 ? Math.random() * 50 : Math.random() * 200 + 100;
    requests.push({
      id: i + 1,
      timestamp: baseTime + i * 100 + jitter,
    });
  }
  // Sort by timestamp
  return requests.sort((a, b) => a.timestamp - b.timestamp);
};

const AlgoComparison: React.FC<AlgoComparisonProps> = ({ onClose }) => {
  const [algoA, setAlgoA] = useState('token-bucket');
  const [algoB, setAlgoB] = useState('fixed-window');
  const [requestCount, setRequestCount] = useState(50);
  const [config, setConfig] = useState<AlgorithmConfig>({
    capacity: 20,
    refillRate: 5,
    windowSize: 5,
  });
  const [results, setResults] = useState<ComparisonResult[] | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const runComparison = useCallback(() => {
    setIsRunning(true);
    const traffic = generateDefaultTraffic(requestCount);

    const algos = [algoA, algoB];
    const compResults: ComparisonResult[] = algos.map((id) => {
      const algo = getAlgorithm(id);
      if (!algo) return { algoId: id, algoName: id, accepted: 0, rejected: 0, acceptRate: 0, results: [] };
      algo.reset();
      const simResults = algo.simulate(traffic, config);
      const accepted = simResults.filter((r) => r.accepted).length;
      const rejected = simResults.filter((r) => !r.accepted).length;
      return {
        algoId: id,
        algoName: algo.describe().shortName,
        accepted,
        rejected,
        acceptRate: traffic.length > 0 ? (accepted / traffic.length) * 100 : 0,
        results: simResults,
      };
    });

    setTimeout(() => {
      setResults(compResults);
      setIsRunning(false);
    }, 600);
  }, [algoA, algoB, requestCount, config]);

  const winnerId = useMemo(() => {
    if (!results || results.length < 2) return null;
    return results[0].accepted >= results[1].accepted ? results[0].algoId : results[1].algoId;
  }, [results]);

  // Build timeline chart data
  const timelineData = useMemo(() => {
    if (!results || results.length < 2) return [];
    const maxLen = Math.max(results[0].results.length, results[1].results.length);
    const data: any[] = [];
    let cumA = 0, cumB = 0;
    for (let i = 0; i < maxLen; i++) {
      const rA = results[0].results[i];
      const rB = results[1].results[i];
      if (rA?.accepted) cumA++;
      if (rB?.accepted) cumB++;
      data.push({
        index: i + 1,
        [`${results[0].algoName} Kabul`]: cumA,
        [`${results[1].algoName} Kabul`]: cumB,
        aAccepted: rA?.accepted ? 1 : 0,
        bAccepted: rB?.accepted ? 1 : 0,
      });
    }
    return data;
  }, [results]);

  const barData = useMemo(() => {
    if (!results) return [];
    return results.map((r) => ({
      name: r.algoName,
      Kabul: r.accepted,
      Red: r.rejected,
      id: r.algoId,
    }));
  }, [results]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-purple-600/10 border border-purple-500/20 rounded-lg">
            <GitCompareArrows className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <h2 className="text-sm font-black text-white uppercase tracking-widest">Algoritma Karşılaştırması</h2>
            <p className="text-[9px] text-purple-500/60 font-bold uppercase tracking-[0.3em]">Side-by-Side Analysis Engine</p>
          </div>
        </div>
      </div>

      {/* Selectors */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Algo A */}
        <div className="bg-black/40 border border-white/5 rounded-xl p-4 space-y-3">
          <h4 className="text-[9px] font-black text-blue-400 uppercase tracking-[0.3em]">Algoritma A</h4>
          <div className="grid grid-cols-2 gap-2">
            {ALL_ALGORITHMS.map((a) => (
              <button
                key={a.id}
                onClick={() => setAlgoA(a.id)}
                className={`py-2 px-2 rounded-lg text-[9px] font-black uppercase tracking-tighter border transition-all ${
                  algoA === a.id
                    ? 'bg-blue-600/10 border-blue-500 text-blue-400'
                    : 'bg-white/[0.02] border-white/5 text-slate-500 hover:border-white/10'
                }`}
              >
                {a.describe().shortName}
              </button>
            ))}
          </div>
        </div>

        {/* Algo B */}
        <div className="bg-black/40 border border-white/5 rounded-xl p-4 space-y-3">
          <h4 className="text-[9px] font-black text-orange-400 uppercase tracking-[0.3em]">Algoritma B</h4>
          <div className="grid grid-cols-2 gap-2">
            {ALL_ALGORITHMS.map((a) => (
              <button
                key={a.id}
                onClick={() => setAlgoB(a.id)}
                className={`py-2 px-2 rounded-lg text-[9px] font-black uppercase tracking-tighter border transition-all ${
                  algoB === a.id
                    ? 'bg-orange-600/10 border-orange-500 text-orange-400'
                    : 'bg-white/[0.02] border-white/5 text-slate-500 hover:border-white/10'
                }`}
              >
                {a.describe().shortName}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Config Row */}
      <div className="bg-black/40 border border-white/5 rounded-xl p-4 grid grid-cols-2 md:grid-cols-4 gap-4">
        <div>
          <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">İstek Sayısı</label>
          <input type="range" min={10} max={200} value={requestCount} onChange={(e) => setRequestCount(Number(e.target.value))}
            className="w-full h-1.5 bg-white/5 rounded-lg appearance-none cursor-pointer accent-purple-600" />
          <span className="text-[10px] text-purple-400 font-bold">{requestCount}</span>
        </div>
        <div>
          <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">Kapasite</label>
          <input type="range" min={1} max={50} value={config.capacity} onChange={(e) => setConfig({ ...config, capacity: Number(e.target.value) })}
            className="w-full h-1.5 bg-white/5 rounded-lg appearance-none cursor-pointer accent-purple-600" />
          <span className="text-[10px] text-purple-400 font-bold">{config.capacity}</span>
        </div>
        <div>
          <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">Dolum Hızı</label>
          <input type="range" min={1} max={20} value={config.refillRate} onChange={(e) => setConfig({ ...config, refillRate: Number(e.target.value) })}
            className="w-full h-1.5 bg-white/5 rounded-lg appearance-none cursor-pointer accent-purple-600" />
          <span className="text-[10px] text-purple-400 font-bold">{config.refillRate}/s</span>
        </div>
        <div>
          <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">Pencere (s)</label>
          <input type="range" min={1} max={30} value={config.windowSize} onChange={(e) => setConfig({ ...config, windowSize: Number(e.target.value) })}
            className="w-full h-1.5 bg-white/5 rounded-lg appearance-none cursor-pointer accent-purple-600" />
          <span className="text-[10px] text-purple-400 font-bold">{config.windowSize}s</span>
        </div>
      </div>

      {/* Action */}
      <div className="flex gap-3">
        <button
          onClick={runComparison}
          disabled={isRunning || algoA === algoB}
          className={`flex-1 py-4 rounded-xl text-[11px] font-black uppercase tracking-[0.3em] transition-all shadow-2xl flex items-center justify-center gap-2 ${
            isRunning
              ? 'bg-purple-600/50 text-purple-200 cursor-wait'
              : algoA === algoB
              ? 'bg-white/5 text-slate-600 cursor-not-allowed'
              : 'bg-purple-600 shadow-purple-600/20 text-white hover:bg-purple-500'
          }`}
        >
          {isRunning ? <RotateCcw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
          {isRunning ? 'Simülasyon Çalışıyor...' : algoA === algoB ? 'Farklı Algoritma Seçin' : 'Karşılaştırmayı Başlat'}
        </button>
        {results && (
          <button onClick={() => setResults(null)} className="py-4 px-6 rounded-xl bg-white/5 border border-white/5 text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-all">
            <RotateCcw className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Results */}
      <AnimatePresence>
        {results && results.length === 2 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            {/* Winner Banner */}
            {winnerId && (
              <div className="bg-gradient-to-r from-yellow-600/10 to-amber-600/10 border border-yellow-500/20 rounded-xl p-4 flex items-center gap-4">
                <Trophy className="w-8 h-8 text-yellow-400" />
                <div>
                  <h3 className="text-sm font-black text-yellow-300 uppercase tracking-widest">
                    Kazanan: {results.find((r) => r.algoId === winnerId)?.algoName}
                  </h3>
                  <p className="text-[10px] text-yellow-500/60 font-bold">En fazla isteği kabul eden algoritma (en az yanlış red)</p>
                </div>
              </div>
            )}

            {/* Score Cards */}
            <div className="grid grid-cols-2 gap-4">
              {results.map((r, idx) => (
                <div
                  key={r.algoId}
                  className={`bg-black/40 border rounded-xl p-5 relative overflow-hidden ${
                    r.algoId === winnerId ? 'border-yellow-500/30' : 'border-white/5'
                  }`}
                >
                  {r.algoId === winnerId && (
                    <div className="absolute top-2 right-2">
                      <Trophy className="w-4 h-4 text-yellow-400" />
                    </div>
                  )}
                  <h4 className={`text-[9px] font-black uppercase tracking-[0.3em] mb-4 ${idx === 0 ? 'text-blue-400' : 'text-orange-400'}`}>
                    {r.algoName}
                  </h4>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] text-slate-500 font-bold uppercase">Kabul</span>
                      <span className="text-sm font-black text-green-400">{r.accepted}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] text-slate-500 font-bold uppercase">Red</span>
                      <span className="text-sm font-black text-red-400">{r.rejected}</span>
                    </div>
                    <div className="flex items-center justify-between border-t border-white/5 pt-2 mt-2">
                      <span className="text-[9px] text-slate-500 font-bold uppercase">Kabul Oranı</span>
                      <span className="text-sm font-black text-white">{r.acceptRate.toFixed(1)}%</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Bar Chart */}
            <div className="bg-black/40 border border-white/5 rounded-xl p-6">
              <h4 className="text-[9px] font-black text-slate-500 uppercase tracking-[0.3em] mb-4">Karşılaştırma Grafiği</h4>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                    <Tooltip
                      contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', fontSize: '10px' }}
                      labelStyle={{ color: '#fff', fontWeight: 'bold' }}
                    />
                    <Bar dataKey="Kabul" fill="#22c55e" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Red" fill="#ef4444" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Timeline */}
            <div className="bg-black/40 border border-white/5 rounded-xl p-6">
              <h4 className="text-[9px] font-black text-slate-500 uppercase tracking-[0.3em] mb-4">Kümülatif Kabul Zaman Çizelgesi</h4>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={timelineData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                    <XAxis dataKey="index" tick={{ fontSize: 8, fill: '#64748b' }} />
                    <YAxis tick={{ fontSize: 8, fill: '#64748b' }} />
                    <Tooltip
                      contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', fontSize: '10px' }}
                    />
                    <Bar dataKey={`${results[0].algoName} Kabul`} fill="#3b82f6" radius={[2, 2, 0, 0]} />
                    <Bar dataKey={`${results[1].algoName} Kabul`} fill="#f97316" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Decision Grid */}
            <div className="bg-black/40 border border-white/5 rounded-xl p-6">
              <h4 className="text-[9px] font-black text-slate-500 uppercase tracking-[0.3em] mb-4">İstek Karar Matrisi (ilk 60)</h4>
              <div className="grid grid-cols-2 gap-4">
                {results.map((r, idx) => (
                  <div key={r.algoId}>
                    <h5 className={`text-[9px] font-black uppercase tracking-widest mb-2 ${idx === 0 ? 'text-blue-400' : 'text-orange-400'}`}>
                      {r.algoName}
                    </h5>
                    <div className="flex flex-wrap gap-1">
                      {r.results.slice(0, 60).map((sr) => (
                        <div
                          key={sr.requestId}
                          className={`w-2.5 h-2.5 rounded-sm transition-colors ${
                            sr.accepted
                              ? 'bg-green-500/70 shadow-[0_0_4px_rgba(34,197,94,0.3)]'
                              : 'bg-red-500/70 shadow-[0_0_4px_rgba(239,68,68,0.3)]'
                          }`}
                          title={`#${sr.requestId}: ${sr.accepted ? 'Kabul' : 'Red'}`}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AlgoComparison;

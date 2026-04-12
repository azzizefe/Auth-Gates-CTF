import React, { useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import { Radio, Waves, TrendingUp, Clock, Sliders, Play, RotateCcw, Sparkles } from 'lucide-react';
import { ALL_ALGORITHMS, getAlgorithm } from '../algorithms';
import type { Request, AlgorithmConfig } from '../algorithms';

interface TrafficGeneratorProps {
  onTrafficGenerated?: (traffic: Request[]) => void;
}

type TrafficProfile = 'normal' | 'ddos' | 'ramp' | 'periodic' | 'custom';

interface ProfileInfo {
  id: TrafficProfile;
  name: string;
  desc: string;
  icon: React.ReactNode;
  color: string;
}

const PROFILES: ProfileInfo[] = [
  { id: 'normal', name: 'Normal Kullanım', desc: 'Poisson dağılımlı doğal trafik', icon: <Waves className="w-4 h-4" />, color: 'text-green-400 border-green-500/30 bg-green-600/10' },
  { id: 'ddos', name: 'DDoS Patlaması', desc: 'Kısa sürede yoğun istek', icon: <Sparkles className="w-4 h-4" />, color: 'text-red-400 border-red-500/30 bg-red-600/10' },
  { id: 'ramp', name: 'Kademeli Artış', desc: 'Ramp-up trafik paterni', icon: <TrendingUp className="w-4 h-4" />, color: 'text-yellow-400 border-yellow-500/30 bg-yellow-600/10' },
  { id: 'periodic', name: 'Periyodik Yoğunluk', desc: 'İş saatleri trafik döngüsü', icon: <Clock className="w-4 h-4" />, color: 'text-cyan-400 border-cyan-500/30 bg-cyan-600/10' },
  { id: 'custom', name: 'Özel Trafik', desc: 'Slider ile RPS ayarla', icon: <Sliders className="w-4 h-4" />, color: 'text-purple-400 border-purple-500/30 bg-purple-600/10' },
];

/** Poisson-distributed inter-arrival times */
function poissonInterval(lambdaPerSecond: number): number {
  return -Math.log(1 - Math.random()) / lambdaPerSecond * 1000;
}

function generateTraffic(profile: TrafficProfile, durationSec: number, customRps: number): Request[] {
  const requests: Request[] = [];
  const startTime = Date.now();
  let id = 1;

  switch (profile) {
    case 'normal': {
      let t = 0;
      const lambda = 5; // ~5 req/sec avg
      while (t < durationSec * 1000) {
        t += poissonInterval(lambda);
        if (t < durationSec * 1000) {
          requests.push({ id: id++, timestamp: startTime + t });
        }
      }
      break;
    }
    case 'ddos': {
      // 2 seconds calm, 2 seconds burst, repeat
      let t = 0;
      while (t < durationSec * 1000) {
        const phase = Math.floor(t / 2000) % 2;
        const interval = phase === 0 ? poissonInterval(3) : 10 + Math.random() * 20; // burst = ~50-100 rps
        t += interval;
        if (t < durationSec * 1000) {
          requests.push({ id: id++, timestamp: startTime + t });
        }
      }
      break;
    }
    case 'ramp': {
      let t = 0;
      while (t < durationSec * 1000) {
        const progress = t / (durationSec * 1000);
        const currentRps = 1 + progress * 30; // 1 to 31 rps linearly
        t += poissonInterval(currentRps);
        if (t < durationSec * 1000) {
          requests.push({ id: id++, timestamp: startTime + t });
        }
      }
      break;
    }
    case 'periodic': {
      let t = 0;
      while (t < durationSec * 1000) {
        // Sine wave pattern: low at "night", high at "day"
        const phase = (t / (durationSec * 1000)) * Math.PI * 4;
        const rps = 3 + Math.sin(phase) * 10 + 10;
        t += poissonInterval(Math.max(1, rps));
        if (t < durationSec * 1000) {
          requests.push({ id: id++, timestamp: startTime + t });
        }
      }
      break;
    }
    case 'custom': {
      let t = 0;
      while (t < durationSec * 1000) {
        t += poissonInterval(Math.max(0.5, customRps));
        if (t < durationSec * 1000) {
          requests.push({ id: id++, timestamp: startTime + t });
        }
      }
      break;
    }
  }

  return requests;
}

const TrafficGenerator: React.FC<TrafficGeneratorProps> = ({ onTrafficGenerated }) => {
  const [profile, setProfile] = useState<TrafficProfile>('normal');
  const [duration, setDuration] = useState(10);
  const [customRps, setCustomRps] = useState(10);
  const [selectedAlgo, setSelectedAlgo] = useState('token-bucket');
  const [config, setConfig] = useState<AlgorithmConfig>({ capacity: 20, refillRate: 5, windowSize: 5 });
  const [generatedTraffic, setGeneratedTraffic] = useState<Request[] | null>(null);
  const [simResults, setSimResults] = useState<any[] | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [animIndex, setAnimIndex] = useState(0);

  const handleGenerate = useCallback(() => {
    const traffic = generateTraffic(profile, duration, customRps);
    setGeneratedTraffic(traffic);
    onTrafficGenerated?.(traffic);

    // Run simulation
    const algo = getAlgorithm(selectedAlgo);
    if (algo) {
      algo.reset();
      const results = algo.simulate(traffic, config);

      // Build timeline data (1 sec buckets)
      const buckets: Record<number, { accepted: number; rejected: number; total: number }> = {};
      const startTime = traffic[0]?.timestamp || Date.now();
      for (const r of results) {
        const bucket = Math.floor((r.timestamp - startTime) / 1000);
        if (!buckets[bucket]) buckets[bucket] = { accepted: 0, rejected: 0, total: 0 };
        buckets[bucket].total++;
        if (r.accepted) buckets[bucket].accepted++;
        else buckets[bucket].rejected++;
      }

      const chartData = Object.entries(buckets).map(([sec, data]) => ({
        time: `${sec}s`,
        ...data,
      }));

      setSimResults(chartData);
    }

    // Animate particles
    setIsAnimating(true);
    setAnimIndex(0);
    const interval = setInterval(() => {
      setAnimIndex((prev) => {
        if (prev >= Math.min(traffic.length, 60)) {
          clearInterval(interval);
          setIsAnimating(false);
          return prev;
        }
        return prev + 1;
      });
    }, 50);
  }, [profile, duration, customRps, selectedAlgo, config, onTrafficGenerated]);

  const stats = useMemo(() => {
    if (!generatedTraffic || !simResults) return null;
    const algo = getAlgorithm(selectedAlgo);
    if (!algo) return null;
    algo.reset();
    const results = algo.simulate(generatedTraffic, config);
    const accepted = results.filter(r => r.accepted).length;
    const rejected = results.filter(r => !r.accepted).length;
    return { total: generatedTraffic.length, accepted, rejected, rate: ((accepted / generatedTraffic.length) * 100).toFixed(1) };
  }, [generatedTraffic, selectedAlgo, config, simResults]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2 bg-emerald-600/10 border border-emerald-500/20 rounded-lg">
          <Radio className="w-5 h-5 text-emerald-400" />
        </div>
        <div>
          <h2 className="text-sm font-black text-white uppercase tracking-widest">Trafik Üreteci</h2>
          <p className="text-[9px] text-emerald-500/60 font-bold uppercase tracking-[0.3em]">Traffic Pattern Simulator</p>
        </div>
      </div>

      {/* Profile Selection */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
        {PROFILES.map((p) => (
          <button
            key={p.id}
            onClick={() => setProfile(p.id)}
            className={`p-3 rounded-xl border transition-all text-left ${
              profile === p.id ? p.color : 'bg-white/[0.02] border-white/5 text-slate-500 hover:border-white/10'
            }`}
          >
            <div className="flex items-center gap-2 mb-1">
              {p.icon}
              <span className="text-[9px] font-black uppercase tracking-tighter">{p.name}</span>
            </div>
            <p className="text-[8px] text-slate-500 leading-relaxed">{p.desc}</p>
          </button>
        ))}
      </div>

      {/* Config */}
      <div className="bg-black/40 border border-white/5 rounded-xl p-4 grid grid-cols-2 md:grid-cols-4 gap-4">
        <div>
          <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">Süre (s)</label>
          <input type="range" min={3} max={30} value={duration} onChange={(e) => setDuration(Number(e.target.value))}
            className="w-full h-1.5 bg-white/5 rounded-lg appearance-none cursor-pointer accent-emerald-600" />
          <span className="text-[10px] text-emerald-400 font-bold">{duration}s</span>
        </div>
        {profile === 'custom' && (
          <div>
            <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">RPS</label>
            <input type="range" min={1} max={50} value={customRps} onChange={(e) => setCustomRps(Number(e.target.value))}
              className="w-full h-1.5 bg-white/5 rounded-lg appearance-none cursor-pointer accent-purple-600" />
            <span className="text-[10px] text-purple-400 font-bold">{customRps} req/s</span>
          </div>
        )}
        <div>
          <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">Kapasite</label>
          <input type="range" min={1} max={50} value={config.capacity} onChange={(e) => setConfig({ ...config, capacity: Number(e.target.value) })}
            className="w-full h-1.5 bg-white/5 rounded-lg appearance-none cursor-pointer accent-emerald-600" />
          <span className="text-[10px] text-emerald-400 font-bold">{config.capacity}</span>
        </div>
        <div>
          <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">Dolum Hızı</label>
          <input type="range" min={1} max={20} value={config.refillRate} onChange={(e) => setConfig({ ...config, refillRate: Number(e.target.value) })}
            className="w-full h-1.5 bg-white/5 rounded-lg appearance-none cursor-pointer accent-emerald-600" />
          <span className="text-[10px] text-emerald-400 font-bold">{config.refillRate}/s</span>
        </div>
      </div>

      {/* Algorithm selector for simulation */}
      <div className="bg-black/40 border border-white/5 rounded-xl p-4">
        <h4 className="text-[9px] font-black text-slate-500 uppercase tracking-[0.3em] mb-3">Test Edilecek Algoritma</h4>
        <div className="grid grid-cols-3 md:grid-cols-5 gap-2">
          {ALL_ALGORITHMS.map((a) => (
            <button
              key={a.id}
              onClick={() => setSelectedAlgo(a.id)}
              className={`py-2 px-2 rounded-lg text-[9px] font-black uppercase tracking-tighter border transition-all ${
                selectedAlgo === a.id
                  ? 'bg-emerald-600/10 border-emerald-500 text-emerald-400'
                  : 'bg-white/[0.02] border-white/5 text-slate-500 hover:border-white/10'
              }`}
            >
              {a.describe().shortName}
            </button>
          ))}
        </div>
      </div>

      {/* Generate Button */}
      <button
        onClick={handleGenerate}
        disabled={isAnimating}
        className={`w-full py-5 rounded-xl text-[11px] font-black uppercase tracking-[0.3em] transition-all shadow-2xl flex items-center justify-center gap-2 ${
          isAnimating
            ? 'bg-emerald-600/50 text-emerald-200 cursor-wait animate-pulse'
            : 'bg-emerald-600 shadow-emerald-600/20 text-white hover:bg-emerald-500'
        }`}
      >
        {isAnimating ? <RotateCcw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
        {isAnimating ? 'Trafik Üretiliyor...' : 'Trafik Üret & Simüle Et'}
      </button>

      {/* Particle Animation */}
      {generatedTraffic && (
        <div className="bg-black/40 border border-white/5 rounded-xl p-6 relative overflow-hidden">
          <h4 className="text-[9px] font-black text-slate-500 uppercase tracking-[0.3em] mb-4">Parçacık Görselleştirme (İlk 60 İstek)</h4>
          <div className="flex flex-wrap gap-1.5 min-h-[60px]">
            <AnimatePresence>
              {generatedTraffic.slice(0, 60).map((req, i) => {
                if (i >= animIndex) return null;
                const algo = getAlgorithm(selectedAlgo);
                algo?.reset();
                const res = algo?.simulate(generatedTraffic.slice(0, i + 1), config);
                const isAccepted = res?.[i]?.accepted ?? true;
                return (
                  <motion.div
                    key={req.id}
                    initial={{ scale: 0, opacity: 0, y: -20 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                    className={`w-3.5 h-3.5 rounded-full ${
                      isAccepted
                        ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]'
                        : 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.4)]'
                    }`}
                    title={`#${req.id}: ${isAccepted ? 'Kabul' : 'Red'}`}
                  />
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-4 gap-3">
          <div className="bg-black/40 border border-white/5 rounded-xl p-4 text-center">
            <div className="text-2xl font-black text-white">{stats.total}</div>
            <div className="text-[8px] font-black text-slate-500 uppercase tracking-widest mt-1">Toplam</div>
          </div>
          <div className="bg-black/40 border border-green-500/10 rounded-xl p-4 text-center">
            <div className="text-2xl font-black text-green-400">{stats.accepted}</div>
            <div className="text-[8px] font-black text-slate-500 uppercase tracking-widest mt-1">Kabul</div>
          </div>
          <div className="bg-black/40 border border-red-500/10 rounded-xl p-4 text-center">
            <div className="text-2xl font-black text-red-400">{stats.rejected}</div>
            <div className="text-[8px] font-black text-slate-500 uppercase tracking-widest mt-1">Red</div>
          </div>
          <div className="bg-black/40 border border-blue-500/10 rounded-xl p-4 text-center">
            <div className="text-2xl font-black text-blue-400">{stats.rate}%</div>
            <div className="text-[8px] font-black text-slate-500 uppercase tracking-widest mt-1">Oran</div>
          </div>
        </div>
      )}

      {/* Timeline Chart */}
      {simResults && (
        <div className="bg-black/40 border border-white/5 rounded-xl p-6">
          <h4 className="text-[9px] font-black text-slate-500 uppercase tracking-[0.3em] mb-4">Zamana Göre İstek Dağılımı</h4>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={simResults}>
                <defs>
                  <linearGradient id="tgAccG" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22c55e" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="tgRejG" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                <XAxis dataKey="time" tick={{ fontSize: 9, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 9, fill: '#64748b' }} />
                <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', fontSize: '10px' }} />
                <Area type="monotone" dataKey="accepted" stroke="#22c55e" fill="url(#tgAccG)" strokeWidth={2} name="Kabul" />
                <Area type="monotone" dataKey="rejected" stroke="#ef4444" fill="url(#tgRejG)" strokeWidth={2} name="Red" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};

export default TrafficGenerator;

import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileCode2, Plus, Trash2, Download, Upload, Play, Save, RotateCcw } from 'lucide-react';

interface ScenarioStep {
  id: string;
  second: number;
  rps: number;
}

interface SavedScenario {
  id: string;
  name: string;
  steps: ScenarioStep[];
  createdAt: number;
}

const STORAGE_KEY = 'auth-gates-playground-scenarios';

const ScenarioEditor: React.FC = () => {
  const [steps, setSteps] = useState<ScenarioStep[]>([
    { id: '1', second: 0, rps: 5 },
    { id: '2', second: 3, rps: 15 },
    { id: '3', second: 6, rps: 30 },
    { id: '4', second: 8, rps: 5 },
  ]);
  const [scenarioName, setScenarioName] = useState('Yeni Senaryo');
  const [savedScenarios, setSavedScenarios] = useState<SavedScenario[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [exportFormat, setExportFormat] = useState<'json' | 'yaml'>('json');
  const [showExport, setShowExport] = useState(false);
  const [engineTarget, setEngineTarget] = useState('http://localhost:8080');
  const [isSending, setIsSending] = useState(false);
  const [sendResult, setSendResult] = useState<string | null>(null);

  const addStep = useCallback(() => {
    const lastStep = steps[steps.length - 1];
    const newSecond = lastStep ? lastStep.second + 3 : 0;
    setSteps([...steps, { id: Date.now().toString(), second: newSecond, rps: 10 }]);
  }, [steps]);

  const removeStep = useCallback((id: string) => {
    setSteps(steps.filter((s) => s.id !== id));
  }, [steps]);

  const updateStep = useCallback((id: string, field: 'second' | 'rps', value: number) => {
    setSteps(steps.map((s) => (s.id === id ? { ...s, [field]: value } : s)));
  }, [steps]);

  const saveScenario = useCallback(() => {
    const scenario: SavedScenario = {
      id: Date.now().toString(),
      name: scenarioName,
      steps: [...steps],
      createdAt: Date.now(),
    };
    const updated = [scenario, ...savedScenarios].slice(0, 10);
    setSavedScenarios(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }, [scenarioName, steps, savedScenarios]);

  const loadScenario = useCallback((scenario: SavedScenario) => {
    setScenarioName(scenario.name);
    setSteps([...scenario.steps]);
  }, []);

  const deleteScenario = useCallback((id: string) => {
    const updated = savedScenarios.filter((s) => s.id !== id);
    setSavedScenarios(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }, [savedScenarios]);

  const exportData = useCallback(() => {
    const data = { name: scenarioName, steps: steps.map(({ second, rps }) => ({ second, rps })) };

    if (exportFormat === 'json') {
      return JSON.stringify(data, null, 2);
    } else {
      // Simple YAML export
      let yaml = `name: "${data.name}"\nsteps:\n`;
      for (const step of data.steps) {
        yaml += `  - second: ${step.second}\n    rps: ${step.rps}\n`;
      }
      return yaml;
    }
  }, [scenarioName, steps, exportFormat]);

  const downloadExport = useCallback(() => {
    const content = exportData();
    const ext = exportFormat === 'json' ? 'json' : 'yaml';
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `scenario_${scenarioName.replace(/\s+/g, '_').toLowerCase()}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  }, [exportData, exportFormat, scenarioName]);

  const sendToEngine = useCallback(async () => {
    setIsSending(true);
    setSendResult(null);
    try {
      const payload = {
        scenario_name: scenarioName,
        steps: steps.map(({ second, rps }) => ({ second, rps })),
        target_url: engineTarget,
      };
      const response = await fetch(`${engineTarget}/api/probe/scenario`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (response.ok) {
        setSendResult('✓ Senaryo engine\'e başarıyla gönderildi');
      } else {
        setSendResult(`✗ Hata: ${response.status} ${response.statusText}`);
      }
    } catch (err: any) {
      setSendResult(`✗ Bağlantı hatası: ${err.message}`);
    } finally {
      setIsSending(false);
    }
  }, [scenarioName, steps, engineTarget]);

  // Build a mini visual preview of the scenario timeline
  const maxSecond = Math.max(...steps.map((s) => s.second), 10);
  const maxRps = Math.max(...steps.map((s) => s.rps), 1);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-amber-600/10 border border-amber-500/20 rounded-lg">
            <FileCode2 className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h2 className="text-sm font-black text-white uppercase tracking-widest">Senaryo Editörü</h2>
            <p className="text-[9px] text-amber-500/60 font-bold uppercase tracking-[0.3em]">Custom Scenario Builder</p>
          </div>
        </div>
      </div>

      {/* Scenario Name */}
      <div className="bg-black/40 border border-white/5 rounded-xl p-4">
        <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">Senaryo Adı</label>
        <input
          type="text"
          value={scenarioName}
          onChange={(e) => setScenarioName(e.target.value)}
          className="w-full bg-white/[0.03] border border-white/10 rounded-lg px-4 py-3 text-sm text-white font-bold focus:border-amber-500/50 focus:outline-none transition-colors"
          placeholder="Senaryo adını girin..."
        />
      </div>

      {/* Steps */}
      <div className="bg-black/40 border border-white/5 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-[9px] font-black text-slate-500 uppercase tracking-[0.3em]">Adımlar (Saniye + RPS)</h4>
          <button
            onClick={addStep}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600/10 border border-amber-500/20 text-amber-400 text-[9px] font-black uppercase tracking-widest hover:bg-amber-600/20 transition-colors"
          >
            <Plus className="w-3 h-3" /> Adım Ekle
          </button>
        </div>

        <AnimatePresence>
          {steps.map((step, idx) => (
            <motion.div
              key={step.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20, height: 0 }}
              className="grid grid-cols-[auto_1fr_1fr_auto] gap-3 items-center"
            >
              <span className="text-[10px] font-black text-slate-600 w-6 text-right">#{idx + 1}</span>
              <div>
                <label className="text-[8px] font-bold text-slate-600 uppercase block mb-1">Saniye</label>
                <input
                  type="number"
                  min={0}
                  max={300}
                  value={step.second}
                  onChange={(e) => updateStep(step.id, 'second', Number(e.target.value))}
                  className="w-full bg-white/[0.03] border border-white/10 rounded-lg px-3 py-2 text-sm text-white font-mono focus:border-amber-500/50 focus:outline-none transition-colors"
                />
              </div>
              <div>
                <label className="text-[8px] font-bold text-slate-600 uppercase block mb-1">RPS</label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={step.rps}
                  onChange={(e) => updateStep(step.id, 'rps', Number(e.target.value))}
                  className="w-full bg-white/[0.03] border border-white/10 rounded-lg px-3 py-2 text-sm text-white font-mono focus:border-amber-500/50 focus:outline-none transition-colors"
                />
              </div>
              <button
                onClick={() => removeStep(step.id)}
                disabled={steps.length <= 1}
                className="p-2 rounded-lg text-slate-600 hover:text-red-400 hover:bg-red-600/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed mt-4"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Visual Preview */}
      <div className="bg-black/40 border border-white/5 rounded-xl p-4">
        <h4 className="text-[9px] font-black text-slate-500 uppercase tracking-[0.3em] mb-4">Zaman Çizelgesi Önizlemesi</h4>
        <div className="relative h-24 border-l border-b border-white/10">
          {steps.map((step, idx) => {
            const x = (step.second / maxSecond) * 100;
            const h = (step.rps / maxRps) * 100;
            return (
              <motion.div
                key={step.id}
                initial={{ height: 0 }}
                animate={{ height: `${h}%` }}
                className="absolute bottom-0 w-6 bg-gradient-to-t from-amber-600 to-amber-400 rounded-t-sm"
                style={{ left: `${x}%` }}
                title={`t=${step.second}s, RPS=${step.rps}`}
              >
                <div className="absolute -top-5 left-1/2 -translate-x-1/2 text-[7px] font-bold text-amber-400 whitespace-nowrap">
                  {step.rps}
                </div>
                <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 text-[7px] font-bold text-slate-600 whitespace-nowrap">
                  {step.second}s
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        <button
          onClick={saveScenario}
          className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-amber-600/10 border border-amber-500/20 text-amber-400 text-[9px] font-black uppercase tracking-widest hover:bg-amber-600/20 transition-colors"
        >
          <Save className="w-3.5 h-3.5" /> Kaydet
        </button>
        <button
          onClick={() => setShowExport(!showExport)}
          className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-cyan-600/10 border border-cyan-500/20 text-cyan-400 text-[9px] font-black uppercase tracking-widest hover:bg-cyan-600/20 transition-colors"
        >
          <Download className="w-3.5 h-3.5" /> Dışa Aktar
        </button>
        <button
          onClick={() => { setSteps([{ id: '1', second: 0, rps: 5 }]); setScenarioName('Yeni Senaryo'); }}
          className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-white/5 border border-white/5 text-slate-400 text-[9px] font-black uppercase tracking-widest hover:text-white transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Sıfırla
        </button>
        <button
          onClick={sendToEngine}
          disabled={isSending}
          className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-[9px] font-black uppercase tracking-widest transition-colors ${
            isSending
              ? 'bg-red-600/30 border border-red-500/20 text-red-300 cursor-wait'
              : 'bg-red-600/10 border border-red-500/20 text-red-400 hover:bg-red-600/20'
          }`}
        >
          <Play className="w-3.5 h-3.5" /> {isSending ? 'Gönderiliyor...' : 'Engine\'de Çalıştır'}
        </button>
      </div>

      {/* Send Result */}
      {sendResult && (
        <div className={`text-[10px] font-bold p-3 rounded-lg border ${
          sendResult.startsWith('✓')
            ? 'bg-green-600/10 border-green-500/20 text-green-400'
            : 'bg-red-600/10 border-red-500/20 text-red-400'
        }`}>
          {sendResult}
        </div>
      )}

      {/* Engine Target */}
      <div className="bg-black/40 border border-white/5 rounded-xl p-4">
        <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">Engine Hedef URL</label>
        <input
          type="text"
          value={engineTarget}
          onChange={(e) => setEngineTarget(e.target.value)}
          className="w-full bg-white/[0.03] border border-white/10 rounded-lg px-4 py-2.5 text-[11px] text-white font-mono focus:border-red-500/50 focus:outline-none transition-colors"
          placeholder="http://localhost:8080"
        />
      </div>

      {/* Export Panel */}
      <AnimatePresence>
        {showExport && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-black/40 border border-cyan-500/20 rounded-xl p-4 space-y-3 overflow-hidden"
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="grid grid-cols-2 p-1 bg-black/40 rounded-lg border border-white/5">
                <button
                  onClick={() => setExportFormat('json')}
                  className={`px-4 py-1.5 rounded-md text-[9px] font-black uppercase transition-all ${
                    exportFormat === 'json' ? 'bg-cyan-600 text-white' : 'text-slate-500'
                  }`}
                >
                  JSON
                </button>
                <button
                  onClick={() => setExportFormat('yaml')}
                  className={`px-4 py-1.5 rounded-md text-[9px] font-black uppercase transition-all ${
                    exportFormat === 'yaml' ? 'bg-cyan-600 text-white' : 'text-slate-500'
                  }`}
                >
                  YAML
                </button>
              </div>
              <button
                onClick={downloadExport}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600/10 border border-cyan-500/20 text-cyan-400 text-[9px] font-black uppercase hover:bg-cyan-600/20 transition-colors"
              >
                <Download className="w-3 h-3" /> İndir
              </button>
            </div>
            <pre className="bg-black/60 border border-white/5 rounded-lg p-4 text-[10px] text-slate-400 font-mono overflow-x-auto max-h-48 custom-scrollbar">
              {exportData()}
            </pre>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Saved Scenarios */}
      {savedScenarios.length > 0 && (
        <div className="bg-black/40 border border-white/5 rounded-xl p-4 space-y-3">
          <h4 className="text-[9px] font-black text-slate-500 uppercase tracking-[0.3em]">Kaydedilmiş Senaryolar</h4>
          <div className="space-y-2">
            {savedScenarios.map((sc) => (
              <div
                key={sc.id}
                className="flex items-center justify-between bg-white/[0.02] border border-white/5 rounded-lg p-3 hover:border-amber-500/20 transition-all group"
              >
                <div>
                  <span className="text-[11px] font-bold text-white">{sc.name}</span>
                  <span className="text-[9px] text-slate-600 ml-3">{sc.steps.length} adım • {new Date(sc.createdAt).toLocaleString()}</span>
                </div>
                <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => loadScenario(sc)}
                    className="px-2 py-1 rounded text-[8px] font-bold text-amber-400 hover:bg-amber-600/10 transition-colors uppercase"
                  >
                    <Upload className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => deleteScenario(sc.id)}
                    className="px-2 py-1 rounded text-[8px] font-bold text-red-400 hover:bg-red-600/10 transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ScenarioEditor;

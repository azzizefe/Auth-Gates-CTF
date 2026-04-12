import React, { useState } from 'react';
import { 
  FilePlus2, 
  Type, 
  AlignLeft, 
  Layout, 
  CheckCircle2, 
  Loader2,
  X,
  Zap,
  BookOpen,
  Eye,
  Share2,
  Clipboard,
  ShieldCheck,
  QrCode
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

interface ReportGeneratorProps {
  onClose: () => void;
  onSuccess: (id: string) => void;
  // Optional: pass the current scan data for quick exports
  currentData?: any;
}

const ReportGenerator: React.FC<ReportGeneratorProps> = ({ onClose, onSuccess, currentData }) => {
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [template, setTemplate] = useState<'default' | 'academic' | 'minimal'>('default');
  const [loading, setLoading] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const resp = await fetch(`${API_BASE}/api/reports/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, summary, template })
      });
      const data = await resp.json();
      if (data.id) {
        onSuccess(data.id);
        onClose();
      }
    } catch (err) {
      console.error('Failed to generate report:', err);
      alert('Rapor oluşturulamadı. Lütfen sunucu bağlantısını kontrol edin.');
    } finally {
      setLoading(false);
    }
  };

  const copyAsMarkdown = () => {
    if (!currentData) return;
    const md = `
# Security Audit Report: ${currentData.target_name}
**Date:** ${new Date().toLocaleString()}
**Status:** ${currentData.rate_limited ? '🚨 TARGET RATE LIMITED' : '✅ TARGET STABLE'}

## Performance Metrics
- Total Requests: ${currentData.total_requests}
- Avg Latency: ${currentData.avg_latency.toFixed(2)}ms

## Findings
${(currentData.findings || []).map((f: any) => `### [${f.severity}] ${f.title}\n${f.description}`).join('\n\n')}
    `.trim();
    
    navigator.clipboard.writeText(md);
    alert('Markdown copied to clipboard!');
  };

  const exportRedacted = () => {
    if (!currentData) return;
    const redacted = {
        ...currentData,
        target_url: "[REDACTED]",
        security_headers: currentData.security_headers.map(([k, v]: [string, string]) => [k, k.toLowerCase().includes('auth') || k.toLowerCase().includes('key') ? '[REDACTED]' : v])
    };
    const blob = new Blob([JSON.stringify(redacted, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `redacted-report-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden shadow-blue-500/10 lg:animate-in lg:zoom-in-95 duration-300">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-500/10 rounded-lg flex items-center justify-center border border-blue-500/20">
              <FilePlus2 className="text-blue-400 w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white leading-none mb-1">Yeni Denetim Raporu</h2>
              <p className="text-slate-400 text-xs">Mevcut tarama sonuçlarını profesyonel bir rapora dönüştürün.</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-full text-slate-400 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          <div className="flex items-center gap-2 mb-4">
             <button 
                onClick={copyAsMarkdown}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-white/5 border border-white/10 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-white hover:bg-white/10 transition-all"
             >
                <Clipboard className="w-3.5 h-3.5" /> Copy MD
             </button>
             <button 
                onClick={exportRedacted}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-white/5 border border-white/10 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-white hover:bg-white/10 transition-all"
             >
                <ShieldCheck className="w-3.5 h-3.5" /> Redacted JSON
             </button>
             <button 
                onClick={() => setShowQr(!showQr)}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-white/5 border border-white/10 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-white hover:bg-white/10 transition-all"
             >
                <QrCode className="w-3.5 h-3.5" /> Share QR
             </button>
          </div>

          {showQr && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                className="bg-white p-4 rounded-xl flex flex-col items-center justify-center gap-2 mb-6"
              >
                <QRCodeSVG value={window.location.href} size={150} level="H" />
                <span className="text-slate-900 text-[9px] font-black uppercase tracking-widest">Report Link Protocol</span>
              </motion.div>
          )}

          {/* Title */}
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-300 mb-2">
              <Type className="w-4 h-4 text-blue-400" />
              Rapor Başlığı
            </label>
            <input 
              type="text" 
              placeholder="Örn: Q2 API Güvenlik Denetimi"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 px-4 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-sans"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          {/* Summary */}
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-300 mb-2">
              <AlignLeft className="w-4 h-4 text-blue-400" />
              Yönetici Özeti (Opsiyonel)
            </label>
            <textarea 
              placeholder="Rapor için kısa bir özet veya not ekleyin..."
              rows={summary ? 3 : 2}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 px-4 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all resize-none"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
            />
          </div>

          {/* Template Selector */}
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-300 mb-3">
              <Layout className="w-4 h-4 text-blue-400" />
              Rapor Şablonu
            </label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { id: 'default', name: 'Standart', icon: Zap, desc: 'Tam detaylı' },
                { id: 'academic', name: 'Akademik', icon: BookOpen, desc: 'İU Formatı' },
                { id: 'minimal', name: 'Minimal', icon: Eye, desc: 'Sadece özet' },
              ].map((tpl) => (
                <button
                  key={tpl.id}
                  onClick={() => setTemplate(tpl.id as any)}
                  className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition-all ${
                    template === tpl.id 
                    ? 'bg-blue-600/10 border-blue-500 text-blue-400' 
                    : 'bg-slate-950 border-slate-800 text-slate-500 hover:border-slate-700'
                  }`}
                >
                  <tpl.icon className="w-6 h-6" />
                  <div className="text-center">
                    <div className="text-sm font-semibold">{tpl.name}</div>
                    <div className="text-[10px] opacity-70">{tpl.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-900/50 border-t border-slate-800 flex justify-end gap-3">
          <button 
            onClick={onClose}
            className="px-6 py-2.5 text-slate-400 hover:text-white transition-colors text-sm font-medium"
          >
            İptal
          </button>
          <button 
            onClick={handleGenerate}
            disabled={loading || !title}
            className={`flex items-center gap-2 px-8 py-2.5 rounded-xl text-sm font-bold transition-all ${
              loading || !title
              ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
              : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20'
            }`}
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            {loading ? 'Rapor Oluşturuluyor...' : 'Raporu Derle'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReportGenerator;

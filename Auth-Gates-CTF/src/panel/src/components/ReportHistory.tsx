import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Trash2, 
  Download, 
  ExternalLink, 
  Calendar, 
  Shield, 
  Search,
  AlertCircle,
  FileCode,
  FileType,
  CheckCircle2,
  FilePlus2
} from 'lucide-react';
import ReportGenerator from './ReportGenerator';

interface AuditReport {
  id: string;
  created_at: string;
  data: {
    target_name: string;
    target_url: string;
    score: number;
    anomalies_count: number;
    waf_info?: { detected: boolean };
    total_requests?: number;
    avg_latency?: number;
    findings?: any[];
    security_headers?: [string, string][];
  };
  summary: string;
  findings_count: number;
}

interface ReportHistoryProps {
  onSelect?: (id: string) => void;
  quickExportData?: any;
}

const ReportHistory: React.FC<ReportHistoryProps> = ({ onSelect, quickExportData }) => {
  const [reports, setReports] = useState<AuditReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showGenerator, setShowGenerator] = useState(false);
  const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';

  const fetchReports = async () => {
    try {
      const resp = await fetch(`${API_BASE}/api/reports`);
      const data = await resp.json();
      setReports(data);
    } catch (err) {
      console.error('Failed to fetch reports:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const deleteReport = async (id: string) => {
    if (!window.confirm('Bu raporu kalıcı olarak silmek istediğinize emin misiniz?')) return;
    try {
      await fetch(`${API_BASE}/api/reports/${id}`, { method: 'DELETE' });
      setReports(reports.filter(r => r.id !== id));
    } catch (err) {
      alert('Rapor silinemedi.');
    }
  };

  const downloadReport = (id: string, format: 'markdown' | 'html' | 'json' | 'sarif') => {
    window.open(`${API_BASE}/api/reports/${id}/${format}`, '_blank');
  };

  const filteredReports = reports.filter(r => 
    r.data.target_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
            <FileText className="text-blue-400" />
            Denetim Raporları
          </h1>
          <p className="text-slate-400">Geçmiş güvenlik denetimlerini görüntüleyin ve raporları dışa aktarın.</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => setShowGenerator(true)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-all shadow-lg shadow-blue-500/20 flex items-center gap-2 font-medium"
          >
            <FilePlus2 className="w-4 h-4" />
            Rapor Oluştur
          </button>
          <button 
            onClick={fetchReports}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-all border border-slate-700"
          >
            Yenile
          </button>
        </div>
      </div>

      {showGenerator && (
        <ReportGenerator 
          onClose={() => setShowGenerator(false)} 
          currentData={quickExportData}
          onSuccess={(newId) => {
            fetchReports();
          }}
        />
      )}

      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 w-5 h-5" />
        <input 
          type="text" 
          placeholder="Hedef adı veya Rapor ID ile ara..."
          className="w-full bg-slate-900/50 border border-slate-700 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-mono"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <div className="w-12 h-12 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
          <p className="text-slate-500 animate-pulse">Raporlar yükleniyor...</p>
        </div>
      ) : filteredReports.length === 0 ? (
        <div className="bg-slate-900/30 border border-dashed border-slate-700 rounded-2xl py-20 text-center">
            <FileText className="w-16 h-16 text-slate-700 mx-auto mb-4" />
            <h3 className="text-xl font-medium text-slate-400">Rapor Bulunamadı</h3>
            <p className="text-slate-500 mt-2">Henüz tamamlanmış bir denetim raporu yok.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredReports.map((report) => (
            <div 
              key={report.id}
              className="bg-slate-900/50 border border-slate-800 rounded-xl p-6 hover:border-slate-600 transition-all group"
            >
              <div className="flex flex-col lg:flex-row justify-between gap-6">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="px-2 py-0.5 bg-blue-500/10 text-blue-400 text-xs font-mono rounded border border-blue-500/20">
                      {report.id}
                    </span>
                    <span className="text-slate-500 text-sm flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      {new Date(report.created_at).toLocaleString('tr-TR')}
                    </span>
                  </div>
                  <h3 className="text-xl font-semibold text-white mb-2 flex items-center gap-2">
                    {report.data.target_name}
                    <span className={`text-sm px-2 py-0.5 rounded-full ${
                      report.data.score > 80 ? 'bg-emerald-500/10 text-emerald-400' :
                      report.data.score > 50 ? 'bg-amber-500/10 text-amber-400' : 'bg-red-500/10 text-red-400'
                    }`}>
                      Score: {report.data.score}
                    </span>
                  </h3>
                  <p className="text-slate-400 text-sm mb-4 line-clamp-2">{report.summary}</p>
                  
                  <div className="flex items-center gap-4 text-xs">
                    <div className="flex items-center gap-1.5 text-slate-500">
                      <Shield className="w-4 h-4 text-blue-400" />
                      <span className="text-slate-300 font-medium">{report.findings_count}</span> Bulgular
                    </div>
                    <div className={`flex items-center gap-1.5 ${report.data.anomalies_count > 0 ? 'text-amber-400' : 'text-slate-500'}`}>
                      <AlertCircle className="w-4 h-4" />
                      <span className="font-medium">{report.data.anomalies_count}</span> Anomaliler
                    </div>
                    {report.data.waf_info?.detected && (
                      <div className="flex items-center gap-1.5 text-blue-400">
                        <CheckCircle2 className="w-4 h-4" />
                        WAF Aktif
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row lg:flex-col gap-2 justify-center min-w-[200px]">
                  <div className="grid grid-cols-2 gap-2">
                    <button 
                      onClick={() => downloadReport(report.id, 'html')}
                      className="flex items-center justify-center gap-2 px-3 py-2 bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 rounded-lg text-sm transition-all border border-blue-600/20"
                      title="HTML Raporu"
                    >
                      <FileType className="w-4 h-4" />
                      HTML
                    </button>
                    <button 
                      onClick={() => downloadReport(report.id, 'markdown')}
                      className="flex items-center justify-center gap-2 px-3 py-2 bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 rounded-lg text-sm transition-all border border-indigo-600/20"
                      title="Markdown Raporu"
                    >
                      <FileText className="w-4 h-4" />
                      MD
                    </button>
                    <button 
                      onClick={() => downloadReport(report.id, 'json')}
                      className="flex items-center justify-center gap-2 px-3 py-2 bg-slate-700/20 hover:bg-slate-700/30 text-slate-300 rounded-lg text-sm transition-all border border-slate-700/30"
                      title="JSON Export"
                    >
                      <FileCode className="w-4 h-4" />
                      JSON
                    </button>
                    <button 
                      onClick={() => downloadReport(report.id, 'sarif')}
                      className="flex items-center justify-center gap-2 px-3 py-2 bg-purple-600/10 hover:bg-purple-600/20 text-purple-400 rounded-lg text-sm transition-all border border-purple-600/20"
                      title="SARIF 2.1 API"
                    >
                      <FileType className="w-4 h-4" />
                      SARIF
                    </button>
                  </div>
                  <button 
                    onClick={() => deleteReport(report.id)}
                    className="flex items-center justify-center gap-2 px-4 py-2 bg-red-500/5 hover:bg-red-500/10 text-red-400 rounded-lg text-sm transition-all border border-red-500/10"
                  >
                    <Trash2 className="w-4 h-4" />
                    Raporu Sil
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ReportHistory;

import React from 'react';
import { 
    Settings, 
    Monitor, 
    Globe, 
    Wifi, 
    Zap, 
    Trash2, 
    RotateCcw,
    Shield,
    Terminal,
    Eye
} from 'lucide-react';
import { useSettings } from '../hooks/useSettings';
import { useTranslation } from 'react-i18next';
import EngineSettings from './EngineSettings';

const SettingsView: React.FC = () => {
    const { t } = useTranslation();
    const { settings, updateSettings, resetSettings } = useSettings();
    const [activeTab, setActiveTab] = React.useState<'ui' | 'engine'>('ui');

    return (
        <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                    <h2 className="text-2xl font-black text-white tracking-tighter flex items-center gap-3">
                        <Settings className="w-6 h-6 text-blue-500" />
                        {t('settings.title')}
                    </h2>
                    <p className="text-slate-500 text-xs uppercase tracking-[0.2em] font-bold mt-1">
                        {t('settings.subtitle') || 'System Parameters and Interface Protocols'}
                    </p>
                </div>

                <div className="flex bg-[#0a0d14] p-1 rounded-xl border border-white/5">
                    <button 
                        onClick={() => setActiveTab('ui')}
                        className={`px-6 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'ui' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-slate-500 hover:text-slate-300'}`}
                    >
                        {t('settings.tabs.ui') || 'UI & AESTHETICS'}
                    </button>
                    <button 
                        onClick={() => setActiveTab('engine')}
                        className={`px-6 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'engine' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-slate-500 hover:text-slate-300'}`}
                    >
                        {t('settings.tabs.engine') || 'ENGINE REGISTRY'}
                    </button>
                </div>
            </div>

            {activeTab === 'ui' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-in fade-in zoom-in-95 duration-300">
                {/* Visual Settings */}
                <div className="bg-[#0a0d14] border border-white/5 rounded-2xl p-6 space-y-6">
                    <div className="flex items-center gap-3 mb-2">
                        <Monitor className="w-4 h-4 text-blue-500" />
                        <h3 className="text-sm font-black text-white uppercase tracking-widest">{t('settings.visual_title') || 'Interface Aesthetics'}</h3>
                    </div>

                    <div className="space-y-4">
                        <div className="group">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">{t('settings.theme.label')}</label>
                            <div className="grid grid-cols-3 gap-2">
                                {(['dark', 'light', 'amoled'] as const).map(t => (
                                    <button
                                        key={t}
                                        onClick={() => updateSettings({ theme: t })}
                                        className={`py-2 rounded-lg text-[10px] font-black uppercase tracking-widest border transition-all ${settings.theme === t ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-600/20' : 'bg-white/5 border-white/5 text-slate-500 hover:text-slate-300'}`}
                                    >
                                        {t === 'amoled' ? 'VOID' : t}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="flex items-center justify-between p-3 rounded-xl bg-white/2 border border-white/5">
                            <div className="flex items-center gap-3">
                                <Eye className="w-4 h-4 text-slate-600" />
                                <span className="text-xs font-bold text-slate-400">{t('settings.animations') || 'Atmospheric Animations'}</span>
                            </div>
                            <button 
                                onClick={() => updateSettings({ showAnimations: !settings.showAnimations })}
                                className={`w-10 h-5 rounded-full relative transition-colors ${settings.showAnimations ? 'bg-blue-600' : 'bg-slate-800'}`}
                            >
                                <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${settings.showAnimations ? 'right-1' : 'left-1'}`} />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Connectivity Settings */}
                <div className="bg-[#0a0d14] border border-white/5 rounded-2xl p-6 space-y-6">
                    <div className="flex items-center gap-3 mb-2">
                        <Wifi className="w-4 h-4 text-blue-500" />
                        <h3 className="text-sm font-black text-white uppercase tracking-widest">{t('settings.connectivity_title') || 'Neural Link (Connectivity)'}</h3>
                    </div>

                    <div className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">{t('settings.api_url')}</label>
                            <input 
                                type="text"
                                value={settings.apiUrl}
                                onChange={(e) => updateSettings({ apiUrl: e.target.value })}
                                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-xs font-mono text-white focus:border-blue-500/50 outline-none transition-all"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">{t('settings.ws_url')}</label>
                            <input 
                                type="text"
                                value={settings.wsUrl}
                                onChange={(e) => updateSettings({ wsUrl: e.target.value })}
                                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-xs font-mono text-white focus:border-blue-500/50 outline-none transition-all"
                            />
                        </div>
                    </div>
                </div>

                {/* Engine Defaults */}
                <div className="bg-[#0a0d14] border border-white/5 rounded-2xl p-6 space-y-6">
                    <div className="flex items-center gap-3 mb-2">
                        <Zap className="w-4 h-4 text-blue-500" />
                        <h3 className="text-sm font-black text-white uppercase tracking-widest">Engine Overrides</h3>
                    </div>

                    <div className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">Default Timeout (ms)</label>
                            <input 
                                type="number"
                                value={settings.defaultTimeout}
                                onChange={(e) => updateSettings({ defaultTimeout: parseInt(e.target.value) })}
                                className="w-full bg-white/15 border border-white/10 rounded-lg px-4 py-2 text-xs font-mono text-white focus:border-blue-500/50 outline-none transition-all"
                            />
                        </div>
                        <div className="group">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">{t('settings.language')}</label>
                            <div className="grid grid-cols-2 gap-2">
                                {(['tr', 'en'] as const).map(l => (
                                    <button
                                        key={l}
                                        onClick={() => updateSettings({ language: l })}
                                        className={`py-2 rounded-lg text-[10px] font-black uppercase tracking-widest border transition-all ${settings.language === l ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-600/20' : 'bg-white/5 border-white/5 text-slate-500 hover:text-slate-300'}`}
                                    >
                                        {l === 'tr' ? 'TURKISH (TÜRKÇE)' : 'ENGLISH (EN)'}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Danger Zone */}
                <div className="bg-red-500/5 border border-red-500/10 rounded-2xl p-6 space-y-6">
                    <div className="flex items-center gap-3 mb-2">
                        <Shield className="w-4 h-4 text-red-500" />
                        <h3 className="text-sm font-black text-red-500 uppercase tracking-widest">Critical Overrides</h3>
                    </div>

                    <div className="space-y-4">
                        <button 
                            onClick={resetSettings}
                            className="w-full py-3 rounded-xl bg-red-500/10 text-red-500 text-[10px] font-black uppercase tracking-widest border border-red-500/20 hover:bg-red-500 hover:text-white transition-all flex items-center justify-center gap-3"
                        >
                            <RotateCcw className="w-4 h-4" /> {t('settings.reset')}
                        </button>
                    </div>
                </div>
            </div>
            ) : (
                <EngineSettings />
            )}

            <div className="pt-8 border-t border-white/5 flex items-center justify-between opacity-50">
                <div className="flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-slate-500" />
                    <span className="text-[10px] font-mono text-slate-500">Auth-Gates Config v1.4.2 // Node 01</span>
                </div>
                <button className="text-[10px] font-black text-blue-500 uppercase tracking-[0.3em] hover:text-blue-400 transition-colors">
                    Check for Updates Engine
                </button>
            </div>
        </div>
    );
};

export default SettingsView;

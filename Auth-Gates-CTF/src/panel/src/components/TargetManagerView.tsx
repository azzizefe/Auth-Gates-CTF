import React, { useState, useEffect } from 'react';
import {
    Plus,
    Trash2,
    Edit,
    Database,
    Shield,
    Globe,
    Lock,
    Zap,
    Activity,
    Search,
    ChevronDown,
    Save,
    X,
    Folder
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Modal } from './ui/Modal';
import { Input } from './ui/Input';
import { Select } from './ui/Select';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';

interface Target {
    id: string;
    name: string;
    url: string;
    method: string;
    protocol: string;
    headers: string;
    body?: string;
    auth: any;
    phases: any[];
    evasionProfile: 'None' | 'FastMutation' | 'AdvancedStealth';
    status?: string;
    preTestLoginEnabled?: boolean;
    preTestUrl?: string;
    preTestBody?: string;
}

interface TargetManagerViewProps {
    onTargetAdded: (target: Target) => void;
}

const TargetManagerView: React.FC<TargetManagerViewProps> = ({ onTargetAdded }) => {
    const { t } = useTranslation();
    const [targets, setTargets] = useState<Target[]>([]);
    const [loading, setLoading] = useState(true);
    const [isAdding, setIsAdding] = useState(false);
    const [editingTarget, setEditingTarget] = useState<Target | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [formTarget, setFormTarget] = useState<Partial<Target>>({});

    const openModal = (target?: Target) => {
        if (target) {
            setEditingTarget(target);
            setFormTarget({ ...target });
        } else {
            setIsAdding(true);
            setFormTarget({
                name: '',
                url: '',
                method: 'GET',
                protocol: 'HTTP',
                headers: '{}',
                auth: { type: 'None' },
                phases: [{ id: Date.now(), name: 'Initial Probe', concurrency: 10, duration: 30 }],
                evasionProfile: 'None',
                preTestLoginEnabled: false
            });
        }
    };

    const addPhase = () => {
        setFormTarget(prev => ({
            ...prev,
            phases: [
                ...(prev.phases || []),
                {
                    id: Date.now(),
                    name: `Phase ${(prev.phases?.length || 0) + 1}`,
                    concurrency: 10,
                    duration: 30
                }
            ]
        }));
    };

    const removePhase = (id: number) => {
        setFormTarget(prev => ({
            ...prev,
            phases: prev.phases?.filter(p => p.id !== id)
        }));
    };

    const fetchTargets = async () => {
        setLoading(true);
        try {
            const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';
            const res = await fetch(`${apiUrl}/api/targets`);
            if (res.ok) {
                const data = await res.json();
                // Map snake_case to camelCase if necessary
                const mapped = data.map((t: any) => ({
                    ...t,
                    evasionProfile: t.evasion_profile || t.evasionProfile || 'None'
                }));
                setTargets(mapped);
            }
        } catch (e) {
            console.error("Failed to fetch targets", e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTargets();
    }, []);

    const handleDelete = async (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (!confirm(t('common.confirm_delete_target') || "Are you sure you want to delete this target?")) return;

        try {
            const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';
            const res = await fetch(`${apiUrl}/api/targets/${id}`, { method: 'DELETE' });
            if (res.ok) {
                setTargets(prev => prev.filter(t => t.id !== id));
            }
        } catch (e) {
            console.error("Delete failed", e);
        }
    };

    const handleSave = async (target: Target) => {
        try {
            const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';
            const method = target.id ? 'PUT' : 'POST';
            const url = target.id ? `${apiUrl}/api/targets/${target.id}` : `${apiUrl}/api/targets`;

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(target)
            });

            if (res.ok) {
                fetchTargets();
                setIsAdding(false);
                setEditingTarget(null);
            }
        } catch (e) {
            console.error("Save failed", e);
        }
    };

    const filteredTargets = targets.filter(t =>
        t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.url.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-black text-white tracking-tighter flex items-center gap-3">
                        <Database className="w-6 h-6 text-blue-500" />
                        {t('targets.title')}
                    </h2>
                    <p className="text-slate-500 text-xs uppercase tracking-[0.2em] font-bold mt-1">
                        {t('targets.subtitle') || 'Advanced Perimeter Asset Management'}
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                        <input
                            type="text"
                            placeholder={t('targets.filter_placeholder') || 'FILTER ASSETS...'}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="bg-white/5 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-xs font-mono text-white focus:outline-none focus:border-blue-500/50 w-64 transition-all"
                        />
                    </div>
                    <button
                        onClick={() => openModal()}
                        className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-xs font-black uppercase tracking-widest transition-all shadow-lg shadow-blue-600/20"
                    >
                        <Plus className="w-4 h-4" /> {t('targets.new_asset') || 'NEW ASSET'}
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <AnimatePresence>
                    {filteredTargets.map(target => (
                        <motion.div
                            key={target.id}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="group relative bg-[#0a0d14] border border-white/5 hover:border-blue-500/30 rounded-2xl p-6 transition-all hover:bg-white/2"
                        >
                            <div className="flex items-start justify-between mb-4">
                                <div className={`p-2.5 rounded-xl border ${target.protocol === 'WebSocket' ? 'bg-purple-500/10 border-purple-500/20 text-purple-400' : 'bg-blue-500/10 border-blue-500/20 text-blue-400'}`}>
                                    <Globe className="w-5 h-5" />
                                </div>
                                <div className="flex gap-1">
                                    <button
                                        onClick={() => openModal(target)}
                                        className="p-2 rounded-lg text-slate-600 hover:text-white hover:bg-white/5 transition-all"
                                    >
                                        <Edit className="w-4 h-4" />
                                    </button>
                                    <button
                                        onClick={(e) => handleDelete(target.id, e)}
                                        className="p-2 rounded-lg text-slate-600 hover:text-red-500 hover:bg-red-500/10 transition-all"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>

                            <h3 className="text-white font-black text-lg tracking-tight mb-1 group-hover:text-blue-400 transition-colors">
                                {target.name}
                            </h3>
                            <p className="text-[10px] font-mono text-slate-600 truncate mb-4">{target.url}</p>

                            <div className="flex flex-wrap gap-2 mb-6">
                                <span className="bg-white/5 px-2 py-0.5 rounded text-[8px] font-black text-slate-500 uppercase tracking-widest border border-white/5">
                                    {target.method}
                                </span>
                                <span className="bg-white/5 px-2 py-0.5 rounded text-[8px] font-black text-slate-500 uppercase tracking-widest border border-white/5">
                                    {target.protocol}
                                </span>
                                <span className="bg-white/5 px-2 py-0.5 rounded text-[8px] font-black text-slate-500 uppercase tracking-widest border border-white/5">
                                    {target.evasionProfile}
                                </span>
                            </div>

                            <button
                                onClick={() => onTargetAdded(target)}
                                className="w-full py-2.5 rounded-xl bg-blue-600/10 text-blue-500 text-[10px] font-black uppercase tracking-widest border border-blue-500/20 hover:bg-blue-600 hover:text-white transition-all group-hover:shadow-lg group-hover:shadow-blue-600/20"
                            >
                                {t('targets.load_to_deck') || 'LOAD INTO DECK'}
                            </button>
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>

            {/* Add/Edit Modal */}
            <Modal
                isOpen={isAdding || !!editingTarget}
                onClose={() => { setIsAdding(false); setEditingTarget(null); }}
                title={editingTarget ? t('targets.edit_target') || 'Edit Target' : t('targets.add_target') || 'Add New Target'}
                size="lg"
                footer={
                    <div className="flex gap-3">
                        <Button
                            variant="secondary"
                            onClick={() => { setIsAdding(false); setEditingTarget(null); }}
                        >
                            {t('common.cancel') || 'Cancel'}
                        </Button>
                        <Button
                            variant="primary"
                            onClick={() => handleSave(formTarget as Target)}
                        >
                            <Save className="w-4 h-4 mr-2" />
                            {t('common.save') || 'Save Changes'}
                        </Button>
                    </div>
                }
            >
                <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <Input
                            label={t('targets.name') || "Target Name"}
                            placeholder="e.g. Production API"
                            value={formTarget.name || ''}
                            onChange={(e) => setFormTarget(prev => ({ ...prev, name: e.target.value }))}
                        />
                        <Input
                            label={t('targets.url') || "Target URL"}
                            placeholder="https://api.example.com/v1"
                            value={formTarget.url || ''}
                            onChange={(e) => setFormTarget(prev => ({ ...prev, url: e.target.value }))}
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <Select
                            label={t('targets.method') || "Method"}
                            options={[
                                { label: 'GET', value: 'GET' },
                                { label: 'POST', value: 'POST' },
                                { label: 'PUT', value: 'PUT' },
                                { label: 'DELETE', value: 'DELETE' }
                            ]}
                            value={formTarget.method || 'GET'}
                            onChange={(val) => setFormTarget(prev => ({ ...prev, method: val }))}
                        />
                        <Select
                            label={t('targets.protocol') || "Protocol"}
                            options={[
                                { label: 'HTTP/HTTPS', value: 'HTTP' },
                                { label: 'WebSocket', value: 'WebSocket' },
                                { label: 'gRPC', value: 'gRPC' }
                            ]}
                            value={formTarget.protocol || 'HTTP'}
                            onChange={(val) => setFormTarget(prev => ({ ...prev, protocol: val }))}
                        />
                        <Select
                            label={t('targets.evasion') || "Evasion Profile"}
                            options={[
                                { label: 'None', value: 'None' },
                                { label: 'Fast Mutation', value: 'FastMutation' },
                                { label: 'Advanced Stealth', value: 'AdvancedStealth' }
                            ]}
                            value={formTarget.evasionProfile || 'None'}
                            onChange={(val) => setFormTarget(prev => ({ ...prev, evasionProfile: val }))}
                        />
                    </div>

                    <div className="space-y-3">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">
                            Phase Configuration
                        </label>
                        <div className="bg-black/40 border border-white/5 rounded-xl p-4 space-y-4">
                            {formTarget.phases?.map((phase, idx) => (
                                <div key={phase.id || idx} className="flex items-center gap-4 bg-white/5 p-3 rounded-lg border border-white/5 group/phase">
                                    <div className="flex-1">
                                        <div className="text-[9px] font-black text-blue-400 uppercase mb-1">{phase.name}</div>
                                        <div className="flex gap-4">
                                            <div className="flex flex-col gap-1">
                                                <span className="text-[7px] text-slate-500 uppercase">Concurrency</span>
                                                <input
                                                    type="number"
                                                    value={phase.concurrency}
                                                    onChange={(e) => {
                                                        const val = parseInt(e.target.value);
                                                        setFormTarget(prev => ({
                                                            ...prev,
                                                            phases: prev.phases?.map(p => p.id === phase.id ? { ...p, concurrency: val } : p)
                                                        }));
                                                    }}
                                                    className="bg-black/20 border border-white/5 rounded px-2 py-0.5 text-[10px] text-white w-16 outline-none focus:border-blue-500/50"
                                                />
                                            </div>
                                            <div className="flex flex-col gap-1">
                                                <span className="text-[7px] text-slate-500 uppercase">Duration (s)</span>
                                                <input
                                                    type="number"
                                                    value={phase.duration}
                                                    onChange={(e) => {
                                                        const val = parseInt(e.target.value);
                                                        setFormTarget(prev => ({
                                                            ...prev,
                                                            phases: prev.phases?.map(p => p.id === phase.id ? { ...p, duration: val } : p)
                                                        }));
                                                    }}
                                                    className="bg-black/20 border border-white/5 rounded px-2 py-0.5 text-[10px] text-white w-16 outline-none focus:border-blue-500/50"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-end gap-2">
                                        <Badge variant="info">Phase {idx + 1}</Badge>
                                        {formTarget.phases && formTarget.phases.length > 1 && (
                                            <button
                                                onClick={() => removePhase(phase.id)}
                                                className="opacity-0 group-hover/phase:opacity-100 text-slate-600 hover:text-red-500 transition-all"
                                            >
                                                <Trash2 className="w-3 h-3" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                            <button
                                onClick={addPhase}
                                className="w-full py-2 border border-dashed border-white/10 rounded-lg text-[9px] font-black text-slate-600 uppercase hover:text-white hover:border-white/20 transition-all flex items-center justify-center gap-2"
                            >
                                <Plus className="w-3 h-3" /> Add Sequence Phase
                            </button>
                        </div>
                    </div>

                    <Input
                        label={t('targets.headers') || "Custom Headers (JSON)"}
                        placeholder="{ 'X-API-Key': '...' }"
                        value={formTarget.headers || '{}'}
                        onChange={(e) => setFormTarget(prev => ({ ...prev, headers: e.target.value }))}
                        className="font-mono text-[10px]"
                    />
                </div>
            </Modal>
        </div>
    );
};

export default TargetManagerView;

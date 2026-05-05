import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLang } from '../../contexts/LanguageContext';
import {
  Video, VideoOff, HardDrive, AlertTriangle, CheckCircle2,
  Plus, RefreshCw, Edit2, Trash2, X, WifiOff, FileDown, ExternalLink,
  Camera, Server, Bell, ChevronRight, ChevronLeft,
  Save, Loader2, Signal, Zap, Clock, MapPin,
  ShieldCheck, Eye, EyeOff,
} from 'lucide-react';

const API = `/api`;
const fetchJson = (path, opts = {}) =>
  fetch(`${API}${path}`, { credentials: 'include', ...opts });

/* ── helpers ── */
const fmtDate = (ts) => {
  if (!ts) return '—';
  return new Date(ts).toLocaleString('ar-EG', { timeZone: 'Africa/Cairo', day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
};
const fmtTime = (ts) => {
  if (!ts) return '—';
  return new Date(ts).toLocaleTimeString('ar-EG', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', second: '2-digit' });
};
const INPUT = 'w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700/60 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-1 focus:ring-teal-500/60 placeholder:text-slate-400 dark:placeholder:text-slate-500';

/* ── Circular HDD gauge ── */
const StorageGauge = ({ usedGb, totalGb, label, t: tProp }) => {
  const tl = tProp || ((k) => k.split('.').pop());
  const pct = totalGb > 0 ? Math.min(100, Math.round((usedGb / totalGb) * 100)) : 0;
  const freeGb = totalGb > 0 ? (totalGb - usedGb).toFixed(0) : '—';
  const r = 28, circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  const color = pct > 90 ? '#f43f5e' : pct > 70 ? '#f59e0b' : '#14b8a6';
  return (
    <div className="flex items-center gap-3">
      <div className="relative w-16 h-16 flex-shrink-0">
        <svg viewBox="0 0 72 72" className="w-full h-full -rotate-90">
          <circle cx="36" cy="36" r={r} fill="none" stroke="#1e293b" strokeWidth="7" />
          <circle cx="36" cy="36" r={r} fill="none" stroke={color} strokeWidth="7"
            strokeDasharray={`${dash} ${circ}`} strokeLinecap="round" />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xs font-bold" style={{ color }}>{pct}%</span>
        </div>
      </div>
      <div>
        <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{totalGb ? `${parseFloat(totalGb).toFixed(0)} GB` : '—'}</p>
        <p className="text-xs text-slate-500">{tl('nvr.free')}: {freeGb} GB</p>
      </div>
    </div>
  );
};

/* ── Camera Tile ── */
const CameraTile = ({ ch, recording }) => {
  const online = ch.is_online;
  const isRecording = recording === true;
  return (
    <div className={`rounded-xl border overflow-hidden transition-all ${online ? 'bg-slate-900/70 border-teal-500/20 hover:border-teal-500/50' : 'bg-slate-900/50 border-rose-500/20 hover:border-rose-500/40'}`}>
      <div className={`aspect-video flex items-center justify-center relative ${online ? 'bg-gradient-to-br from-slate-800/80 to-slate-900' : 'bg-gradient-to-br from-slate-900 to-[#0a0f1a]'}`}>
        {online ? <Camera className="w-7 h-7 text-teal-400/30" /> : <VideoOff className="w-7 h-7 text-slate-700" />}
        {online && (
          <div className="absolute top-2 left-2 flex items-center gap-1 bg-black/60 rounded px-1.5 py-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
            <span className="text-[9px] text-slate-300 font-bold tracking-widest">LIVE</span>
          </div>
        )}
        {isRecording && (
          <div className="absolute top-2 left-2 flex items-center gap-1 bg-rose-600/80 rounded px-1.5 py-0.5" style={{ marginTop: online ? '20px' : '0' }}>
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            <span className="text-[9px] text-white font-bold tracking-widest">REC</span>
          </div>
        )}
        <div className="absolute top-2 right-2 bg-black/60 rounded px-1.5 py-0.5">
          <span className="text-[9px] text-slate-400">CH {ch.channel_id}</span>
        </div>
        {!online && (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-[10px] text-rose-400 bg-black/70 px-2 py-0.5 rounded font-bold tracking-wider">NO SIGNAL</span>
          </div>
        )}
      </div>
      <div className="px-2.5 py-2 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-200 truncate">{ch.name || `Camera ${ch.channel_id}`}</p>
          {ch.ip_address && <p className="text-[10px] text-slate-500 font-mono truncate">{ch.ip_address}</p>}
        </div>
        <div className={`w-2 h-2 rounded-full flex-shrink-0 ${online ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]' : 'bg-rose-500'}`} />
      </div>
    </div>
  );
};

/* ── NVR Sidebar Item ── */
const NVRSideItem = ({ nvr, selected, onClick, onEdit, onDelete }) => {
  const isOnline = nvr.status === 'online', isOffline = nvr.status === 'offline';
  return (
    <button onClick={onClick} className={`w-full text-right px-3 py-3 rounded-xl transition-all group relative ${selected ? 'bg-teal-50 dark:bg-teal-500/15 border border-teal-500/30 text-teal-600 dark:text-teal-300' : 'border border-transparent hover:bg-slate-100 dark:hover:bg-slate-800/50 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'}`}>
      {selected && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-8 bg-teal-400 rounded-r" />}
      <div className="flex items-center gap-2.5">
        <div className={`w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center ${isOnline ? 'bg-teal-500/15' : isOffline ? 'bg-rose-500/10' : 'bg-slate-700/50'}`}>
          <Video className={`w-4 h-4 ${isOnline ? 'text-teal-400' : isOffline ? 'text-rose-400' : 'text-slate-500'}`} />
        </div>
        <div className="flex-1 min-w-0 text-right">
          <p className="text-sm font-medium truncate">{nvr.name}</p>
          <p className="text-[10px] text-slate-500 font-mono">{nvr.ip}:{nvr.port}</p>
        </div>
        <div className={`w-2 h-2 rounded-full flex-shrink-0 ${isOnline ? 'bg-emerald-400 shadow-[0_0_5px_rgba(52,211,153,0.7)]' : isOffline ? 'bg-rose-500' : 'bg-slate-600'}`} />
      </div>
      {nvr.location && (
        <div className="flex items-center gap-1 mt-1 pr-10">
          <MapPin className="w-2.5 h-2.5 text-slate-600" />
          <span className="text-[10px] text-slate-600 truncate">{nvr.location}</span>
        </div>
      )}
      <div className="absolute left-2 top-2 hidden group-hover:flex gap-0.5">
        <button onClick={(e) => { e.stopPropagation(); onEdit(nvr); }} className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"><Edit2 className="w-3 h-3" /></button>
        <button onClick={(e) => { e.stopPropagation(); onDelete(nvr); }} className="p-1 rounded hover:bg-rose-50 dark:hover:bg-rose-500/20 text-slate-400 hover:text-rose-500 dark:hover:text-rose-400"><Trash2 className="w-3 h-3" /></button>
      </div>
    </button>
  );
};

/* ── Alert Row ── */
const AlertRow = ({ a, onResolve, t }) => {
  const icons = { camera_offline: <VideoOff className="w-3.5 h-3.5 text-rose-400" />, hdd_error: <HardDrive className="w-3.5 h-3.5 text-amber-400" />, hdd_full: <HardDrive className="w-3.5 h-3.5 text-amber-400" />, nvr_offline: <WifiOff className="w-3.5 h-3.5 text-rose-400" /> };
  const isCritical = a.severity === 'critical' && !a.resolved;
  return (
    <div className={`flex items-start gap-2.5 p-2.5 rounded-lg text-xs transition-all ${a.resolved ? 'opacity-40 bg-slate-100 dark:bg-slate-800/30' : isCritical ? 'bg-rose-500/8 border border-rose-500/20' : 'bg-amber-500/8 border border-amber-500/15'}`}>
      <div className={`w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0 ${a.resolved ? 'bg-slate-200 dark:bg-slate-700' : isCritical ? 'bg-rose-500/15' : 'bg-amber-500/15'}`}>
        {a.resolved ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : (icons[a.type] || <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />)}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">{a.nvr_name}</p>
        <p className="text-slate-500 dark:text-slate-400 mt-0.5 text-[11px] leading-relaxed">{a.message}</p>
        <p className="text-slate-600 mt-1 text-[10px]">{fmtDate(a.created_at)}</p>
      </div>
      {!a.resolved && (
        <button onClick={() => onResolve(a.id)} className="flex-shrink-0 px-2 py-1 rounded-md bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 text-[10px] font-semibold border border-emerald-500/20">{t ? t('nvr.resolve') : 'Resolve'}</button>
      )}
    </div>
  );
};

/* ── NVR Modal ── */
const NVRModal = ({ device, onClose, onSave, t: tProp }) => {
  const tl = tProp || ((k) => k.split('.').pop());
  const [form, setForm] = useState({ name: device?.name || '', ip: device?.ip || '', port: device?.port || 80, username: device?.username || '', password: '', brand: device?.brand || 'Hikvision', location: device?.location || '', enabled: device?.enabled !== false });
  const [saving, setSaving] = useState(false), [error, setError] = useState(''), [showPass, setShowPass] = useState(false);
  const h = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const submit = async () => {
    if (!form.name || !form.ip || !form.username) { setError(tl('nvr.field_name') + ', ' + tl('nvr.field_ip') + ', ' + tl('nvr.field_user')); return; }
    if (!device && !form.password) { setError(tl('nvr.field_pass') + ' required'); return; }
    setSaving(true); setError('');
    try {
      const res = await fetchJson(device ? `/nvr/${device.id}` : '/nvr', { method: device ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, port: parseInt(form.port) || 80 }) });
      if (!res.ok) throw new Error((await res.json()).error || 'خطأ');
      onSave(await res.json());
    } catch (e) { setError(e.message); } finally { setSaving(false); }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <motion.div initial={{ scale: 0.96, opacity: 0, y: 8 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.96, opacity: 0, y: 8 }} className="w-full max-w-lg bg-white dark:bg-[#0c1526] border border-slate-200 dark:border-slate-700/50 rounded-2xl shadow-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-teal-500/10 to-transparent border-b border-slate-200 dark:border-slate-700/50 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-teal-500/15 border border-teal-500/30 flex items-center justify-center"><Camera className="w-4 h-4 text-teal-400" /></div>
            <h2 className="font-semibold text-slate-900 dark:text-slate-100">{device ? tl('nvr.edit_nvr') : tl('nvr.add_nvr')}</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700/60 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-6 space-y-4">
          {error && <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-400 text-sm flex items-center gap-2"><AlertTriangle className="w-4 h-4 flex-shrink-0" />{error}</div>}
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-[11px] text-slate-600 dark:text-slate-500 mb-1.5 font-medium">{tl('nvr.field_name')}</label><input className={INPUT} placeholder="NVR الطابق الأول" value={form.name} onChange={(e) => h('name', e.target.value)} /></div>
            <div><label className="block text-[11px] text-slate-600 dark:text-slate-500 mb-1.5 font-medium">{tl('nvr.field_brand')}</label><select className={INPUT} value={form.brand} onChange={(e) => h('brand', e.target.value)}><option>Hikvision</option><option>Dahua</option><option>Other</option></select></div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2"><label className="block text-[11px] text-slate-600 dark:text-slate-500 mb-1.5 font-medium">{tl('nvr.field_ip')}</label><input className={INPUT} placeholder="192.168.1.64" value={form.ip} onChange={(e) => h('ip', e.target.value)} /></div>
            <div><label className="block text-[11px] text-slate-600 dark:text-slate-500 mb-1.5 font-medium">{tl('nvr.field_port')}</label><input className={INPUT} type="number" value={form.port} onChange={(e) => h('port', e.target.value)} /></div>
          </div>
          {parseInt(form.port) === 8000 && (
            <div className="p-3 rounded-lg bg-amber-500/8 border border-amber-500/20 text-amber-400 text-[11px] flex gap-2"><AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" /><span>{tl('nvr.port_warning')}</span></div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-[11px] text-slate-600 dark:text-slate-500 mb-1.5 font-medium">{tl('nvr.field_user')}</label><input className={INPUT} placeholder="admin" value={form.username} onChange={(e) => h('username', e.target.value)} /></div>
            <div>
              <label className="block text-[11px] text-slate-600 dark:text-slate-500 mb-1.5 font-medium">{tl('nvr.field_pass')} {device ? tl('nvr.field_pass_hint') : '*'}</label>
              <div className="relative">
                <input className={INPUT + ' pr-9'} type={showPass ? 'text' : 'password'} placeholder="••••••••" value={form.password} onChange={(e) => h('password', e.target.value)} />
                <button type="button" onClick={() => setShowPass(!showPass)} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300">{showPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}</button>
              </div>
            </div>
          </div>
          <div><label className="block text-[11px] text-slate-600 dark:text-slate-500 mb-1.5 font-medium">{tl('nvr.field_location')}</label><input className={INPUT} placeholder="غرفة الأمن — الدور الأرضي" value={form.location} onChange={(e) => h('location', e.target.value)} /></div>
          <label className="flex items-center gap-2.5 cursor-pointer select-none">
            <div onClick={() => h('enabled', !form.enabled)} className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${form.enabled ? 'bg-teal-500' : 'bg-slate-200 dark:bg-slate-700'}`}>
              <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${form.enabled ? 'left-5' : 'left-0.5'}`} />
            </div>
            <span className="text-sm text-slate-700 dark:text-slate-300">{form.enabled ? tl('nvr.monitoring_on') : tl('nvr.monitoring_off')}</span>
          </label>
        </div>
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-700/50 flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300">{tl('nvr.cancel')}</button>
          <button onClick={submit} disabled={saving} className="px-5 py-2 text-sm rounded-lg bg-teal-500 hover:bg-teal-400 text-white font-medium flex items-center gap-2 disabled:opacity-60 shadow-lg shadow-teal-500/20">
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />} {tl('nvr.save')}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

/* ═══════════════════════════════════════ MAIN ══════════════════════════════ */
export default function CameraMonitoring() {
  const { lang, t, isRTL } = useLang();
  const [devices, setDevices] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalDevice, setModalDevice] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedNVR, setSelectedNVR] = useState(null);
  const [nvrData, setNvrData] = useState({});
  const [recordingMap, setRecordingMap] = useState({}); // { [nvrId]: { '1': true, '2': false } }
  const [checkingId, setCheckingId] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState('cameras');
  const [now, setNow] = useState(new Date());
  const [countdown, setCountdown] = useState(300);
  const countRef = useRef(300);

  useEffect(() => {
    const t = setInterval(() => {
      setNow(new Date());
      countRef.current -= 1;
      setCountdown(countRef.current);
      if (countRef.current <= 0) { load(); countRef.current = 300; setCountdown(300); }
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [devRes, alRes] = await Promise.all([fetchJson('/nvr'), fetchJson('/nvr/alerts')]);
      const devData = await devRes.json(); const alData = await alRes.json();
      setDevices(Array.isArray(devData) ? devData : []);
      setAlerts(Array.isArray(alData) ? alData : []);
    } catch {} finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, []);
  useEffect(() => { if (devices.length && !selectedNVR) setSelectedNVR(devices[0].id); }, [devices]);

  const loadNVRDetails = useCallback(async (id) => {
    if (!id || nvrData[id]) return;
    try {
      const [chRes, hddRes] = await Promise.all([fetchJson(`/nvr/${id}/channels`), fetchJson(`/nvr/${id}/hdd`)]);
      const ch = await chRes.json(); const hd = await hddRes.json();
      setNvrData((prev) => ({ ...prev, [id]: { channels: Array.isArray(ch) ? ch : [], hdds: Array.isArray(hd) ? hd : [], lastCheck: null } }));
    } catch {}
  }, [nvrData]);

  useEffect(() => { if (selectedNVR) loadNVRDetails(selectedNVR); }, [selectedNVR]);

  const checkNVR = async (nvr) => {
    setCheckingId(nvr.id);
    try {
      const res = await fetchJson(`/nvr/${nvr.id}/status`); const data = await res.json();
      setNvrData((prev) => ({ ...prev, [nvr.id]: { ...prev[nvr.id], channels: data.channels || prev[nvr.id]?.channels || [], hdds: data.hdds || prev[nvr.id]?.hdds || [], hddError: data.hddError || null, live: data, lastCheck: new Date() } }));
      setDevices((prev) => prev.map((d) => d.id === nvr.id ? { ...d, status: data.online ? 'online' : 'offline', last_poll: new Date().toISOString() } : d));
      // Fetch recording status in background (no-op if endpoint unsupported)
      fetchJson(`/nvr/${nvr.id}/recording`).then((r) => r.json()).then((rec) => {
        if (rec && typeof rec === 'object' && !rec.error) setRecordingMap((prev) => ({ ...prev, [nvr.id]: rec }));
      }).catch(() => {});
    } catch {} finally { setCheckingId(null); }
  };

  const onSave = async () => { setModalOpen(false); setModalDevice(null); await load(); };
  const onDelete = async (nvr) => {
    if (!window.confirm(`حذف "${nvr.name}"؟`)) return;
    await fetchJson(`/nvr/${nvr.id}`, { method: 'DELETE' });
    if (selectedNVR === nvr.id) setSelectedNVR(null);
    await load();
  };
  const onResolve = async (id) => {
    await fetchJson(`/nvr/alerts/${id}/resolve`, { method: 'PATCH' });
    setAlerts((prev) => prev.map((a) => a.id === id ? { ...a, resolved: true } : a));
  };

  const total = devices.length, online = devices.filter((d) => d.status === 'online').length, offline = devices.filter((d) => d.status === 'offline').length, unresolvedAlerts = alerts.filter((a) => !a.resolved).length;
  const selDevice = devices.find((d) => d.id === selectedNVR);
  const selData = nvrData[selectedNVR] || {};
  const selChannels = selData.channels || [], selHdds = selData.hdds || [];
  const onlineCams = selChannels.filter((c) => c.is_online).length;
  const mins = String(Math.floor(countdown / 60)).padStart(2, '0'), secs = String(countdown % 60).padStart(2, '0');

  return (
    <div className="bg-slate-50 dark:bg-[#060d1a] min-h-screen text-slate-900 dark:text-slate-100 font-sans flex flex-col" dir={isRTL ? 'rtl' : 'ltr'}>

      {/* ── Top Bar ── */}
      <div className="flex-shrink-0 bg-white/95 dark:bg-[#080f1e]/90 border-b border-slate-200 dark:border-slate-800/80 px-4 py-3 backdrop-blur-sm">
        <div className="max-w-[1600px] mx-auto flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center shadow-lg shadow-teal-500/20">
              <Video className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-none">{t('nvr.title')}</h1>
              <p className="text-[10px] text-slate-500 mt-0.5">{t('nvr.subtitle')}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {[
              { v: total, label: 'NVR', c: 'text-slate-300', dot: 'bg-slate-500' },
              { v: online, label: t('nvr.connected'), c: 'text-emerald-400', dot: 'bg-emerald-400 shadow-[0_0_5px_rgba(52,211,153,0.8)]' },
              { v: offline, label: t('nvr.disconnected'), c: 'text-rose-400', dot: 'bg-rose-500' },
              { v: unresolvedAlerts, label: t('nvr.alert'), c: unresolvedAlerts > 0 ? 'text-amber-400' : 'text-slate-500', dot: unresolvedAlerts > 0 ? 'bg-amber-400 animate-pulse' : 'bg-slate-600' },
            ].map(({ v, label, c, dot }) => (
              <div key={label} className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-lg px-3 py-1.5">
                <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
                <span className={`text-sm font-bold ${c}`}>{v}</span>
                <span className="text-[10px] text-slate-500">{label}</span>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/40 rounded-lg px-3 py-1.5">
              <RefreshCw className="w-3 h-3 text-slate-500" />
              <span className="text-[10px] text-slate-500 font-mono">{mins}:{secs}</span>
            </div>
            <div className="hidden sm:flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/40 rounded-lg px-3 py-1.5">
              <Clock className="w-3 h-3 text-teal-500" />
              <span className="text-[11px] text-teal-400 font-mono">{fmtTime(now)}</span>
            </div>
            <button onClick={load} disabled={loading} className="p-2 rounded-lg border border-slate-300 dark:border-slate-700/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors">
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            </button>
            <button onClick={() => { setModalDevice({}); setModalOpen(true); }} className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-500 hover:bg-teal-400 text-white text-xs font-semibold shadow-lg shadow-teal-500/20 transition-colors">
              <Plus className="w-3.5 h-3.5" /> {t('nvr.add')}
            </button>
          </div>
        </div>
      </div>

      {/* ── Body ── */}
      <div className="flex-1 flex overflow-hidden" style={{ minHeight: 0 }}>

        {/* Sidebar */}
        <div className={`flex-shrink-0 flex flex-col border-l border-slate-200 dark:border-slate-800/60 transition-all duration-300 ${sidebarOpen ? 'w-64' : 'w-12'}`}>
          <div className="flex items-center justify-between px-3 py-3 border-b border-slate-200 dark:border-slate-800/60">
            {sidebarOpen && <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{t('nvr.devices_label')}</span>}
            <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 ml-auto">
              {sidebarOpen ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>
          {sidebarOpen ? (
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {loading && devices.length === 0 ? (
                <div className="flex justify-center pt-8"><Loader2 className="w-4 h-4 animate-spin text-teal-500" /></div>
              ) : devices.length === 0 ? (
                <div className="text-center pt-8 px-3">
                  <Server className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-700 mb-2" />
                  <p className="text-[11px] text-slate-500">{t('nvr.no_devices')}</p>
                  <button onClick={() => { setModalDevice({}); setModalOpen(true); }} className="mt-3 text-[11px] text-teal-400 hover:text-teal-300 underline">{t('nvr.add_link')}</button>
                </div>
              ) : (
                devices.map((nvr) => (
                  <NVRSideItem key={nvr.id} nvr={nvr} selected={selectedNVR === nvr.id} onClick={() => setSelectedNVR(nvr.id)}
                    onEdit={(d) => { setModalDevice(d); setModalOpen(true); }} onDelete={onDelete} />
                ))
              )}
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto py-2 flex flex-col gap-1 items-center">
              {devices.map((nvr) => {
                const isOnline = nvr.status === 'online', isOffline = nvr.status === 'offline';
                return (
                  <button key={nvr.id} onClick={() => { setSidebarOpen(true); setSelectedNVR(nvr.id); }} title={nvr.name}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center relative ${selectedNVR === nvr.id ? 'bg-teal-50 dark:bg-teal-500/20 border border-teal-500/40' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
                    <Video className={`w-4 h-4 ${isOnline ? 'text-teal-400' : isOffline ? 'text-rose-400' : 'text-slate-500'}`} />
                    <span className={`absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-400' : isOffline ? 'bg-rose-500' : 'bg-slate-600'}`} />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Main Panel */}
        <div className="flex-1 flex flex-col" style={{ minWidth: 0 }}>
          {!selDevice ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <div className="w-20 h-20 rounded-2xl bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 flex items-center justify-center mx-auto mb-4">
                  <Video className="w-10 h-10 text-slate-300 dark:text-slate-700" />
                </div>
                <p className="text-slate-500 text-sm">{t('nvr.select_device')}</p>
                {devices.length === 0 && (
                  <button onClick={() => { setModalDevice({}); setModalOpen(true); }} className="mt-4 px-5 py-2.5 rounded-xl bg-teal-500 text-white text-sm font-medium hover:bg-teal-400">
                    {t('nvr.add_first')}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* Device header */}
              <div className="flex-shrink-0 border-b border-slate-200 dark:border-slate-800/60 px-5 py-3 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${selDevice.status === 'online' ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]' : selDevice.status === 'offline' ? 'bg-rose-500' : 'bg-slate-600'}`} />
                  <h2 className="font-semibold text-slate-900 dark:text-slate-100">{selDevice.name}</h2>
                  <span className="text-[10px] bg-teal-500/10 text-teal-400 border border-teal-500/20 px-2 py-0.5 rounded-full">{selDevice.brand}</span>
                  <span className="text-xs text-slate-500 font-mono">{selDevice.ip}:{selDevice.port}</span>
                  {selDevice.location && <span className="hidden sm:flex items-center gap-1 text-[10px] text-slate-600"><MapPin className="w-2.5 h-2.5" />{selDevice.location}</span>}
                </div>
                <div className="flex items-center gap-2">
                  {selData.lastCheck && <span className="text-[10px] text-slate-600 hidden sm:block">{t('nvr.last_check')}: {fmtTime(selData.lastCheck)}</span>}
                  <button onClick={() => checkNVR(selDevice)} disabled={checkingId === selDevice.id}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-500/10 hover:bg-teal-500/20 border border-teal-500/25 text-teal-400 text-xs font-medium transition-colors">
                    {checkingId === selDevice.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />} {t('nvr.check_now')}
                  </button>
                  <a href={`/api/nvr/export/pdf?lang=${lang}`} target="_blank" rel="noreferrer"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/25 text-indigo-400 text-xs font-medium transition-colors">
                    <FileDown className="w-3.5 h-3.5" /> PDF
                  </a>
                  <a href={`/api/nvr/export/pdf?lang=${lang}&nvr_id=${selDevice.id}`} target="_blank" rel="noreferrer" title={t('nvr.export_pdf_this') || 'Export this NVR'}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-500/10 hover:bg-violet-500/20 border border-violet-500/25 text-violet-400 text-xs font-medium transition-colors">
                    <FileDown className="w-3.5 h-3.5" /> PDF (1)
                  </a>
                  <a href={`http://${selDevice.ip}:${selDevice.port || 80}`} target="_blank" rel="noreferrer noopener" title={t('nvr.open_web_ui') || 'Open NVR Web UI'}
                    className="p-1.5 rounded-lg hover:bg-teal-500/10 text-slate-500 hover:text-teal-400 transition-colors">
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button onClick={() => { setModalDevice(selDevice); setModalOpen(true); }} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"><Edit2 className="w-3.5 h-3.5" /></button>
                  <button onClick={() => onDelete(selDevice)} className="p-1.5 rounded-lg hover:bg-rose-500/10 text-slate-500 hover:text-rose-400"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>

              {/* Live result banner */}
              <AnimatePresence>
                {selData.live && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="flex-shrink-0 overflow-hidden">
                    {selData.live.error ? (
                      <div className="mx-4 mt-3 p-3 rounded-xl bg-rose-500/8 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
                        <WifiOff className="w-4 h-4 flex-shrink-0" />{selData.live.error}
                      </div>
                    ) : (
                      <div className="mx-4 mt-3 p-3 rounded-xl bg-emerald-500/8 border border-emerald-500/20 text-emerald-400 text-xs flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 flex-shrink-0" />
                          <span>{t('nvr.connected')} — {selData.live.deviceInfo?.model || selDevice.brand}</span>
                          {selData.live.deviceInfo?.firmwareVersion && <span className="text-emerald-600">v{selData.live.deviceInfo.firmwareVersion}</span>}
                        </div>
                        <span>{onlineCams}/{selChannels.length} {t('nvr.cameras_tab')}</span>
                      </div>
                    )}
                    {selData.hddError && (
                      <div className="mx-4 mt-2 p-2.5 rounded-xl bg-amber-500/8 border border-amber-500/20 text-amber-400 text-[11px] flex items-center gap-2">
                        <HardDrive className="w-3.5 h-3.5 flex-shrink-0" /><span className="font-mono break-all">{selData.hddError}</span>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Tabs */}
              <div className="flex-shrink-0 flex gap-1 px-4 pt-4 border-b border-slate-200 dark:border-slate-800/60">
                {[
                  { id: 'cameras', label: `${t('nvr.cameras_tab')} (${selChannels.length})`, icon: Camera },
                  { id: 'storage', label: `${t('nvr.storage_tab')} (${selHdds.length})`, icon: HardDrive },
                  { id: 'alerts', label: `${t('nvr.alerts_tab')}${unresolvedAlerts > 0 ? ` (${unresolvedAlerts})` : ''}`, icon: Bell },
                ].map(({ id, label, icon: Icon }) => (
                  <button key={id} onClick={() => setActiveTab(id)}
                    className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-t-lg border-b-2 transition-colors ${activeTab === id ? 'border-teal-400 text-teal-400 bg-teal-500/5' : 'border-transparent text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/30'}`}>
                    <Icon className="w-3.5 h-3.5" />{label}
                  </button>
                ))}
              </div>

              {/* Tab content */}
              <div className="flex-1 overflow-y-auto p-4">

                {/* CAMERAS */}
                {activeTab === 'cameras' && (
                  selChannels.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                      <Camera className="w-12 h-12 text-slate-300 dark:text-slate-700 mb-3" />
                      <p className="text-slate-500 text-sm mb-1">{t('nvr.no_cameras')}</p>
                      <p className="text-slate-600 text-xs">{t('nvr.no_cameras_hint')}</p>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-4 mb-4 text-xs">
                        <span className="flex items-center gap-1.5 text-emerald-400"><span className="w-2 h-2 rounded-full bg-emerald-400" />{onlineCams} {t('nvr.online')}</span>
                        <span className="flex items-center gap-1.5 text-rose-400"><span className="w-2 h-2 rounded-full bg-rose-500" />{selChannels.length - onlineCams} {t('nvr.offline')}</span>
                        <span className="text-slate-600">|</span>
                        <span className="text-slate-400">{t('nvr.availability')}: {selChannels.length > 0 ? Math.round((onlineCams / selChannels.length) * 100) : 0}%</span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3">
                        {selChannels.map((ch) => <CameraTile key={ch.channel_id || ch.id} ch={ch} recording={recordingMap[selectedNVR]?.[ch.channel_id]} />)}
                      </div>
                    </>
                  )
                )}

                {/* STORAGE */}
                {activeTab === 'storage' && (
                  selHdds.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                      <HardDrive className="w-12 h-12 text-slate-300 dark:text-slate-700 mb-3" />
                      {selData.hddError
                        ? <p className="text-amber-400 font-mono text-xs max-w-sm break-all">{selData.hddError}</p>
                        : <><p className="text-slate-500 text-sm mb-1">{t('nvr.no_storage')}</p><p className="text-slate-600 text-xs">{t('nvr.no_storage_hint')}</p></>}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {selHdds.map((hdd) => {
                        const totalGb = parseFloat(hdd.capacity_gb) || 0;
                        const usedGb = totalGb > 0 ? totalGb - parseFloat(hdd.free_space_gb || 0) : 0;
                        const pct = totalGb > 0 ? Math.round((usedGb / totalGb) * 100) : 0;
                        const color = pct > 90 ? '#f43f5e' : pct > 70 ? '#f59e0b' : '#14b8a6';
                        const statusMap = { ok: { cls: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20', label: t('nvr.status_ok') }, normal: { cls: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20', label: t('nvr.status_normal') }, error: { cls: 'text-rose-400 bg-rose-500/10 border-rose-500/20', label: t('nvr.status_error') }, full: { cls: 'text-amber-400 bg-amber-500/10 border-amber-500/20', label: t('nvr.status_full') }, abnormal: { cls: 'text-rose-400 bg-rose-500/10 border-rose-500/20', label: t('nvr.status_abnormal') }, unformatted: { cls: 'text-slate-400 bg-slate-500/10 border-slate-500/20', label: t('nvr.status_unformatted') } };
                        const st = statusMap[(hdd.status || '').toLowerCase()] || { cls: 'text-slate-400 bg-slate-500/10 border-slate-500/20', label: hdd.status || '—' };
                        return (
                          <div key={hdd.hdd_id || hdd.id} className="bg-white dark:bg-[#0c1526] border border-slate-200 dark:border-slate-700/50 rounded-2xl p-5">
                            <div className="flex items-start justify-between mb-5">
                              <div className="flex items-center gap-2.5">
                                <div className={`w-9 h-9 rounded-xl flex items-center justify-center border ${st.cls}`}><HardDrive className="w-4 h-4" /></div>
                                <div>
                                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{hdd.name || `${t('nvr.hdd')} ${hdd.hdd_id}`}</p>
                                  {hdd.type && <p className="text-[10px] text-slate-500 mt-0.5">{hdd.type}</p>}
                                </div>
                              </div>
                              <span className={`text-[10px] px-2 py-1 rounded-full border font-semibold ${st.cls}`}>{st.label}</span>
                            </div>
                            <StorageGauge usedGb={usedGb} totalGb={totalGb} label={t('nvr.total_capacity')} t={t} />
                            {totalGb > 0 && (
                              <div className="mt-4">
                                <div className="flex justify-between text-[10px] text-slate-500 mb-1.5"><span>{t('nvr.used')}: {usedGb.toFixed(1)} GB</span><span>{pct}%</span></div>
                                <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                                  <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, ease: 'easeOut' }} className="h-full rounded-full" style={{ backgroundColor: color }} />
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )
                )}

                {/* ALERTS */}
                {activeTab === 'alerts' && (
                  alerts.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                      <ShieldCheck className="w-12 h-12 text-emerald-500/60 dark:text-emerald-700 mb-3" />
                      <p className="text-slate-500 text-sm">{t('nvr.no_alerts')}</p>
                    </div>
                  ) : (
                    <div className="max-w-2xl space-y-2">
                      {alerts.filter((a) => !a.resolved).length > 0 && (
                        <><p className="text-[10px] font-semibold text-rose-400 uppercase tracking-widest mb-2">{t('nvr.active_alerts')} ({alerts.filter((a) => !a.resolved).length})</p>
                        {alerts.filter((a) => !a.resolved).map((a) => <AlertRow key={a.id} a={a} onResolve={onResolve} t={t} />)}</>
                      )}
                      {alerts.filter((a) => a.resolved).length > 0 && (
                        <><p className="text-[10px] font-semibold text-slate-600 uppercase tracking-widest mt-4 mb-2">{t('nvr.resolved_alerts')}</p>
                        {alerts.filter((a) => a.resolved).slice(0, 20).map((a) => <AlertRow key={a.id} a={a} onResolve={onResolve} t={t} />)}</>
                      )}
                    </div>
                  )
                )}

              </div>
            </>
          )}
        </div>
      </div>

      <AnimatePresence>
        {modalOpen && (
          <NVRModal device={modalDevice?.id ? modalDevice : null} onClose={() => { setModalOpen(false); setModalDevice(null); }} onSave={onSave} t={t} />
        )}
      </AnimatePresence>
    </div>
  );
}

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLang } from '../../contexts/LanguageContext';
import {
  Video, VideoOff, HardDrive, AlertTriangle, CheckCircle2,
  Plus, RefreshCw, Edit2, Trash2, X, Eye, Wifi, WifiOff,
  Camera, Server, Bell, Clock, ChevronDown, ChevronUp,
  Save, Loader2, MoreVertical, Signal, Database, Info,
} from 'lucide-react';

const API = `/api`;
const fetchJson = (path, opts = {}) =>
  fetch(`${API}${path}`, { credentials: 'include', ...opts });

/* ─── Styles ──────────────────────────────────────────────────────────────── */
const GLASS =
  'rounded-2xl bg-white/50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800/80 backdrop-blur-xl shadow-sm';
const BG =
  'bg-slate-50 dark:bg-[#030712] min-h-screen text-slate-900 dark:text-slate-100 font-sans';
const INPUT =
  'w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/50 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40 placeholder:text-slate-400';

/* ─── Helpers ─────────────────────────────────────────────────────────────── */
const formatDate = (ts) => {
  if (!ts) return '—';
  return new Date(ts).toLocaleString('ar-EG', { timeZone: 'Africa/Cairo' });
};

const StatusBadge = ({ online, unknown }) => {
  if (unknown)
    return <span className="px-2 py-0.5 rounded-full text-xs bg-slate-500/10 text-slate-400 border border-slate-500/20">غير معروف</span>;
  return online ? (
    <span className="px-2 py-0.5 rounded-full text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
      متاح
    </span>
  ) : (
    <span className="px-2 py-0.5 rounded-full text-xs bg-rose-500/10 text-rose-400 border border-rose-500/20 flex items-center gap-1">
      <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
      غير متاح
    </span>
  );
};

const HDDStatusBadge = ({ status }) => {
  const map = {
    ok: { cls: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', label: 'سليم' },
    error: { cls: 'bg-rose-500/10 text-rose-400 border-rose-500/20', label: 'خطأ' },
    full: { cls: 'bg-amber-500/10 text-amber-400 border-amber-500/20', label: 'ممتلئ' },
    unformatted: { cls: 'bg-slate-500/10 text-slate-400 border-slate-500/20', label: 'غير مهيأ' },
    abnormal: { cls: 'bg-rose-500/10 text-rose-400 border-rose-500/20', label: 'غير طبيعي' },
    unknown: { cls: 'bg-slate-500/10 text-slate-400 border-slate-500/20', label: 'غير معروف' },
    normal: { cls: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', label: 'طبيعي' },
  };
  const s = map[(status || '').toLowerCase()] || map.unknown;
  return <span className={`px-2 py-0.5 rounded-full text-xs border ${s.cls}`}>{s.label} ({status || '—'})</span>;
};

/* ─── Add/Edit NVR Modal ──────────────────────────────────────────────────── */
const NVRModal = ({ device, onClose, onSave }) => {
  const [form, setForm] = useState({
    name: device?.name || '',
    ip: device?.ip || '',
    port: device?.port || 80,
    username: device?.username || '',
    password: '',
    brand: device?.brand || 'Hikvision',
    location: device?.location || '',
    enabled: device?.enabled !== false,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handle = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    if (!form.name || !form.ip || !form.username) {
      setError('الاسم، IP، واسم المستخدم مطلوبون');
      return;
    }
    if (!device && !form.password) {
      setError('كلمة المرور مطلوبة');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const res = await fetchJson(device ? `/nvr/${device.id}` : '/nvr', {
        method: device ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, port: parseInt(form.port) || 80 }),
      });
      if (!res.ok) throw new Error((await res.json()).error || 'خطأ');
      const data = await res.json();
      onSave(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className={`${GLASS} w-full max-w-lg p-6`}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Camera className="w-5 h-5 text-teal-500" />
            {device ? 'تعديل NVR' : 'إضافة NVR جديد'}
          </h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700">
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">{error}</div>
        )}

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-500 mb-1">الاسم *</label>
              <input className={INPUT} placeholder="مثال: NVR الطابق الأول" value={form.name} onChange={(e) => handle('name', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">الماركة</label>
              <select className={INPUT} value={form.brand} onChange={(e) => handle('brand', e.target.value)}>
                <option>Hikvision</option>
                <option>Dahua</option>
                <option>Other</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs text-slate-500 mb-1">IP Address *</label>
              <input className={INPUT} placeholder="192.168.1.64" value={form.ip} onChange={(e) => handle('ip', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Port</label>
              <input className={INPUT} type="number" value={form.port} onChange={(e) => handle('port', e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-500 mb-1">اسم المستخدم *</label>
              <input className={INPUT} placeholder="admin" value={form.username} onChange={(e) => handle('username', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">كلمة المرور {device ? '(اتركها فارغة لعدم التغيير)' : '*'}</label>
              <input className={INPUT} type="password" placeholder="••••••••" value={form.password} onChange={(e) => handle('password', e.target.value)} />
            </div>
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">الموقع</label>
            <input className={INPUT} placeholder="مثال: غرفة الأمن — الدور الأرضي" value={form.location} onChange={(e) => handle('location', e.target.value)} />
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.enabled} onChange={(e) => handle('enabled', e.target.checked)} className="w-4 h-4 rounded accent-teal-500" />
            <span className="text-sm text-slate-700 dark:text-slate-300">تفعيل المراقبة</span>
          </label>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button onClick={onClose} className="px-4 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800">
            إلغاء
          </button>
          <button onClick={submit} disabled={saving} className="px-5 py-2 text-sm rounded-xl bg-teal-500 hover:bg-teal-600 text-white font-medium flex items-center gap-2 disabled:opacity-60">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            حفظ
          </button>
        </div>
      </motion.div>
    </div>
  );
};

/* ─── NVR Card ────────────────────────────────────────────────────────────── */
const NVRCard = ({ nvr, onRefresh, onEdit, onDelete }) => {
  const [expanded, setExpanded] = useState(false);
  const [liveData, setLiveData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [channels, setChannels] = useState([]);
  const [hdds, setHdds] = useState([]);
  const [dbLoading, setDbLoading] = useState(false);

  const fetchLive = async () => {
    setLoading(true);
    try {
      const res = await fetchJson(`/nvr/${nvr.id}/status`);
      const data = await res.json();
      setLiveData(data);
      if (data.channels) setChannels(data.channels);
      if (data.hdds) setHdds(data.hdds);
    } catch {
      setLiveData({ error: 'فشل الاتصال' });
    } finally {
      setLoading(false);
    }
  };

  const fetchDB = async () => {
    setDbLoading(true);
    try {
      const [chRes, hddRes] = await Promise.all([
        fetchJson(`/nvr/${nvr.id}/channels`),
        fetchJson(`/nvr/${nvr.id}/hdd`),
      ]);
      const ch = await chRes.json();
      const hd = await hddRes.json();
      setChannels(ch);
      setHdds(hd);
    } catch {}
    finally { setDbLoading(false); }
  };

  const onExpand = () => {
    if (!expanded) fetchDB();
    setExpanded(!expanded);
  };

  const statusIcon = nvr.status === 'online'
    ? <CheckCircle2 className="w-4 h-4 text-emerald-400" />
    : nvr.status === 'offline'
    ? <WifiOff className="w-4 h-4 text-rose-400" />
    : <Signal className="w-4 h-4 text-slate-400" />;

  return (
    <div className={`${GLASS} overflow-hidden`}>
      {/* Header */}
      <div className="p-5 flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center flex-shrink-0">
            <Video className="w-5 h-5 text-teal-500" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold text-slate-900 dark:text-white truncate">{nvr.name}</h3>
              <span className="text-xs px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-500 border border-teal-500/20">{nvr.brand}</span>
              {!nvr.enabled && <span className="text-xs px-2 py-0.5 rounded-full bg-slate-500/10 text-slate-400 border border-slate-500/20">معطل</span>}
            </div>
            <div className="flex items-center gap-3 mt-1 flex-wrap">
              <span className="text-xs text-slate-500 font-mono">{nvr.ip}:{nvr.port}</span>
              {nvr.location && <span className="text-xs text-slate-500">📍 {nvr.location}</span>}
            </div>
            <div className="flex items-center gap-2 mt-2">
              {statusIcon}
              <StatusBadge online={nvr.status === 'online'} unknown={!nvr.status || nvr.status === 'unknown'} />
              {nvr.last_poll && <span className="text-xs text-slate-400">آخر فحص: {formatDate(nvr.last_poll)}</span>}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          <button
            onClick={fetchLive}
            disabled={loading}
            title="فحص فوري"
            className="p-2 rounded-lg bg-teal-500/10 hover:bg-teal-500/20 text-teal-500 transition-colors"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          </button>
          <button onClick={() => onEdit(nvr)} className="p-2 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 transition-colors">
            <Edit2 className="w-4 h-4" />
          </button>
          <button onClick={() => onDelete(nvr)} className="p-2 rounded-lg hover:bg-rose-500/10 text-rose-400 transition-colors">
            <Trash2 className="w-4 h-4" />
          </button>
          <button onClick={onExpand} className="p-2 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 transition-colors">
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Live check result */}
      {liveData && (
        <div className="px-5 pb-4">
          {liveData.error ? (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">
              ❌ {liveData.error}
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-sm text-emerald-400">
              ✅ {liveData.deviceInfo?.model || 'NVR'} — {liveData.channels?.filter(c => c.is_online).length || 0}/{liveData.channels?.length || 0} كاميرا متاحة
            </div>
          )}
        </div>
      )}

      {/* Expanded: channels + HDD */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-slate-200 dark:border-slate-800/80"
          >
            <div className="p-5 space-y-5">
              {dbLoading ? (
                <div className="flex justify-center py-6"><Loader2 className="w-5 h-5 animate-spin text-teal-500" /></div>
              ) : (
                <>
                  {/* Cameras */}
                  <div>
                    <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2 mb-3">
                      <Camera className="w-4 h-4 text-teal-500" />
                      الكاميرات ({channels.length})
                    </h4>
                    {channels.length === 0 ? (
                      <p className="text-sm text-slate-400">لم يتم اكتشاف كاميرات بعد — اضغط على زر الفحص أعلاه</p>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {channels.map((ch) => (
                          <div
                            key={ch.channel_id || ch.id}
                            className={`p-3 rounded-xl border text-xs ${
                              ch.is_online
                                ? 'bg-emerald-500/5 border-emerald-500/20'
                                : 'bg-rose-500/5 border-rose-500/20'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 mb-1">
                              {ch.is_online ? (
                                <Camera className="w-3.5 h-3.5 text-emerald-400" />
                              ) : (
                                <VideoOff className="w-3.5 h-3.5 text-rose-400" />
                              )}
                              <span className={`font-medium truncate ${ch.is_online ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {ch.name || `Camera ${ch.channel_id}`}
                              </span>
                            </div>
                            <div className="text-slate-500">Ch: {ch.channel_id}</div>
                            {ch.ip_address && <div className="text-slate-500 font-mono truncate">{ch.ip_address}</div>}
                            {ch.last_seen && (
                              <div className="text-slate-500 mt-0.5">آخر اتصال: {formatDate(ch.last_seen)}</div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* HDDs */}
                  <div>
                    <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2 mb-3">
                      <HardDrive className="w-4 h-4 text-teal-500" />
                      الهارد ديسك ({hdds.length})
                    </h4>
                    {hdds.length === 0 ? (
                      <p className="text-sm text-slate-400">لا توجد بيانات هارد ديسك بعد</p>
                    ) : (
                      <div className="space-y-2">
                        {hdds.map((hdd) => {
                          const pct = hdd.capacity_gb > 0
                            ? Math.round(((hdd.capacity_gb - (hdd.free_space_gb || 0)) / hdd.capacity_gb) * 100)
                            : null;
                          return (
                            <div key={hdd.hdd_id || hdd.id} className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50">
                              <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
                                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{hdd.name || `HDD ${hdd.hdd_id}`}</span>
                                <HDDStatusBadge status={hdd.status} />
                              </div>
                              {hdd.capacity_gb && (
                                <>
                                  <div className="flex justify-between text-xs text-slate-500 mb-1">
                                    <span>المستخدم: {(hdd.capacity_gb - (hdd.free_space_gb || 0)).toFixed(1)} GB</span>
                                    <span>الإجمالي: {parseFloat(hdd.capacity_gb).toFixed(1)} GB</span>
                                  </div>
                                  {pct !== null && (
                                    <div className="h-2 rounded-full bg-slate-300 dark:bg-slate-700 overflow-hidden">
                                      <div
                                        className={`h-full rounded-full transition-all ${pct > 90 ? 'bg-rose-500' : pct > 70 ? 'bg-amber-500' : 'bg-teal-500'}`}
                                        style={{ width: `${pct}%` }}
                                      />
                                    </div>
                                  )}
                                </>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* ─── Alerts Panel ────────────────────────────────────────────────────────── */
const AlertsPanel = ({ alerts, onResolve }) => {
  const unresolved = alerts.filter((a) => !a.resolved);
  const resolved = alerts.filter((a) => a.resolved);

  const alertIcon = (type) => {
    if (type === 'camera_offline') return <VideoOff className="w-4 h-4 text-rose-400" />;
    if (type === 'hdd_error' || type === 'hdd_full') return <HardDrive className="w-4 h-4 text-amber-400" />;
    if (type === 'nvr_offline') return <WifiOff className="w-4 h-4 text-rose-400" />;
    return <AlertTriangle className="w-4 h-4 text-amber-400" />;
  };

  return (
    <div className={`${GLASS} p-5`}>
      <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
        <Bell className="w-5 h-5 text-amber-400" />
        التنبيهات ({unresolved.length} نشط)
      </h3>
      {unresolved.length === 0 && resolved.length === 0 && (
        <div className="py-8 text-center text-slate-400">
          <CheckCircle2 className="w-10 h-10 mx-auto mb-2 text-emerald-400" />
          <p>لا توجد تنبيهات</p>
        </div>
      )}
      <div className="space-y-2">
        {[...unresolved, ...resolved.slice(0, 10)].map((a) => (
          <div
            key={a.id}
            className={`p-3 rounded-xl border text-sm flex items-start gap-3 ${
              a.resolved
                ? 'bg-slate-100 dark:bg-slate-800/30 border-slate-200 dark:border-slate-700/50 opacity-60'
                : a.severity === 'critical'
                ? 'bg-rose-500/5 border-rose-500/20'
                : 'bg-amber-500/5 border-amber-500/20'
            }`}
          >
            <div className="flex-shrink-0 mt-0.5">{alertIcon(a.type)}</div>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-slate-800 dark:text-slate-200">{a.nvr_name}</div>
              <div className="text-slate-500 text-xs mt-0.5">{a.message}</div>
              <div className="text-slate-400 text-xs mt-1">
                {formatDate(a.created_at)}
                {a.resolved && <span className="mr-2 text-emerald-400">✓ تم الحل</span>}
              </div>
            </div>
            {!a.resolved && (
              <button
                onClick={() => onResolve(a.id)}
                className="flex-shrink-0 px-2 py-1 text-xs rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20"
              >
                حل
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

/* ─── Main Component ──────────────────────────────────────────────────────── */
export default function CameraMonitoring() {
  const { lang } = useLang();

  const [devices, setDevices] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [alertsLoading, setAlertsLoading] = useState(false);
  const [modalDevice, setModalDevice] = useState(null); // null=closed, {}=new, device=edit
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [tab, setTab] = useState('devices'); // devices | alerts

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchJson('/nvr');
      const data = await res.json();
      setDevices(Array.isArray(data) ? data : []);
    } catch {}
    finally { setLoading(false); }
  }, []);

  const loadAlerts = useCallback(async () => {
    setAlertsLoading(true);
    try {
      const res = await fetchJson('/nvr/alerts');
      const data = await res.json();
      setAlerts(Array.isArray(data) ? data : []);
    } catch {}
    finally { setAlertsLoading(false); }
  }, []);

  useEffect(() => { load(); loadAlerts(); }, []);

  const onSave = async (saved) => {
    setModalOpen(false);
    setModalDevice(null);
    await load();
  };

  const onDelete = async (nvr) => {
    if (!window.confirm(`هل تريد حذف "${nvr.name}"؟`)) return;
    await fetchJson(`/nvr/${nvr.id}`, { method: 'DELETE' });
    await load();
  };

  const onResolve = async (alertId) => {
    await fetchJson(`/nvr/alerts/${alertId}/resolve`, { method: 'PATCH' });
    await loadAlerts();
  };

  /* Stats */
  const total = devices.length;
  const online = devices.filter((d) => d.status === 'online').length;
  const offline = devices.filter((d) => d.status === 'offline').length;
  const unresolvedAlerts = alerts.filter((a) => !a.resolved).length;

  return (
    <div className={BG}>
      <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6" dir="rtl">
        {/* Header */}
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center shadow-lg">
                <Video className="w-5 h-5 text-white" />
              </div>
              مراقبة الكاميرات
            </h1>
            <p className="text-slate-500 text-sm mt-1">إدارة ومراقبة أجهزة NVR/DVR وكاميرات المراقبة</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => { load(); loadAlerts(); }}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={() => { setModalDevice({}); setModalOpen(true); }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-600 text-white text-sm font-medium shadow transition-colors"
            >
              <Plus className="w-4 h-4" />
              إضافة NVR
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'إجمالي الأجهزة', value: total, icon: Server, color: 'blue' },
            { label: 'متاح', value: online, icon: CheckCircle2, color: 'emerald' },
            { label: 'غير متاح', value: offline, icon: WifiOff, color: 'rose' },
            { label: 'تنبيهات نشطة', value: unresolvedAlerts, icon: Bell, color: 'amber' },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className={GLASS + ' p-4'}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-slate-500">{label}</span>
                <Icon className={`w-4 h-4 text-${color}-400`} />
              </div>
              <div className={`text-2xl font-bold text-${color}-400`}>{value}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-2">
          {[
            { id: 'devices', label: 'الأجهزة', icon: Video },
            { id: 'alerts', label: `التنبيهات ${unresolvedAlerts > 0 ? `(${unresolvedAlerts})` : ''}`, icon: Bell },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                tab === id
                  ? 'bg-teal-500/10 text-teal-500 border border-teal-500/30'
                  : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {/* Content */}
        {tab === 'devices' && (
          <>
            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-teal-500" />
              </div>
            ) : devices.length === 0 ? (
              <div className={`${GLASS} py-16 text-center`}>
                <Video className="w-12 h-12 mx-auto mb-3 text-slate-400 opacity-40" />
                <p className="text-slate-500 mb-4">لم يتم إضافة أي جهاز NVR بعد</p>
                <button
                  onClick={() => { setModalDevice({}); setModalOpen(true); }}
                  className="px-5 py-2.5 rounded-xl bg-teal-500 text-white text-sm font-medium hover:bg-teal-600"
                >
                  إضافة أول جهاز NVR
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {devices.map((nvr) => (
                  <NVRCard
                    key={nvr.id}
                    nvr={nvr}
                    onEdit={(d) => { setModalDevice(d); setModalOpen(true); }}
                    onDelete={onDelete}
                    onRefresh={load}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {tab === 'alerts' && (
          alertsLoading ? (
            <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-teal-500" /></div>
          ) : (
            <AlertsPanel alerts={alerts} onResolve={onResolve} />
          )
        )}
      </div>

      {/* Modal */}
      <AnimatePresence>
        {modalOpen && (
          <NVRModal
            device={modalDevice?.id ? modalDevice : null}
            onClose={() => { setModalOpen(false); setModalDevice(null); }}
            onSave={onSave}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

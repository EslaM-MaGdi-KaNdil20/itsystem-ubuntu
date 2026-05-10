import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast, Toaster } from 'react-hot-toast';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts';
import {
  Phone, PhoneCall, PhoneOff, Users, Building2, Link2, Link2Off,
  RefreshCw, Settings, LayoutGrid, Table2, Search, Shield, Wifi,
  Server, CheckCircle2, AlertCircle, Clock, Activity, Trash2,
  X, History, Unlock, TrendingUp, UserCheck, UserX,
} from 'lucide-react';
import { API_URL } from '../../utils/api';
import { useLang } from '../../contexts/LanguageContext';
import PageHeader from '../PageHeader';

const GLASS = 'rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 backdrop-blur-xl';
const API   = `${API_URL}/voip`;
const authFetch = (url, opts = {}) =>
  fetch(url, { ...opts, credentials: 'include', headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) } });

// ── Presence ──────────────────────────────────────────────────────────────────
const PRESENCE = {
  Idle:        { label: 'Idle',        label_ar: 'متاح',      cls: 'bg-emerald-100 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400', dot: 'bg-emerald-500',  hex: '#10b981' },
  InUse:       { label: 'In Use',      label_ar: 'مشغول',     cls: 'bg-red-100 dark:bg-red-500/10 text-red-700 dark:text-red-400',                dot: 'bg-red-500',      hex: '#ef4444' },
  Busy:        { label: 'Busy',        label_ar: 'مشغول',     cls: 'bg-red-100 dark:bg-red-500/10 text-red-700 dark:text-red-400',                dot: 'bg-red-500',      hex: '#f43f5e' },
  Ringing:     { label: 'Ringing',     label_ar: 'يرن',       cls: 'bg-amber-100 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400',        dot: 'bg-amber-500 animate-ping', hex: '#f59e0b' },
  Unavailable: { label: 'Unavailable', label_ar: 'غير متاح',  cls: 'bg-slate-100 dark:bg-slate-700/50 text-slate-500',                           dot: 'bg-slate-400',    hex: '#94a3b8' },
};
const getPresence = (p) => PRESENCE[p] || PRESENCE.Idle;

// ── Circular Progress ─────────────────────────────────────────────────────────
function CircleRate({ value, max, hex, label, sub }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  const r = 36, circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  return (
    <div className={`${GLASS} p-5 flex items-center gap-5 shadow-sm`}>
      <div className="relative w-20 h-20 shrink-0">
        <svg className="w-20 h-20 -rotate-90" viewBox="0 0 88 88">
          <circle cx="44" cy="44" r={r} fill="none" strokeWidth="8" className="stroke-slate-100 dark:stroke-slate-700/50" />
          <circle cx="44" cy="44" r={r} fill="none" strokeWidth="8"
            stroke={hex} strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round" />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xl font-bold text-slate-800 dark:text-white">{pct}%</span>
        </div>
      </div>
      <div>
        <p className="font-semibold text-slate-700 dark:text-slate-200 text-sm">{label}</p>
        <p className="text-xs text-slate-400 mt-0.5">{sub}</p>
        <p className="text-2xl font-bold mt-1" style={{ color: hex }}>{value} <span className="text-sm font-normal text-slate-400">/ {max}</span></p>
      </div>
    </div>
  );
}

// ── KPI Card ──────────────────────────────────────────────────────────────────
function KPICard({ label, value, icon: Icon, color, glow }) {
  return (
    <div className={`${GLASS} relative overflow-hidden p-5 shadow-sm hover:shadow-md transition-all`}>
      <div className="absolute -top-8 -right-8 w-24 h-24 rounded-full blur-2xl opacity-20" style={{ background: glow }} />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">{label}</p>
          <p className={`text-3xl font-bold ${color}`}>{value ?? 0}</p>
        </div>
        <div className={`p-2.5 rounded-xl ${color.replace('text-', 'bg-').replace('-600', '-100').replace('-400', '-500/10')}`}>
          <Icon className={`w-5 h-5 ${color}`} />
        </div>
      </div>
    </div>
  );
}

// ── Extension Card ────────────────────────────────────────────────────────────
function ExtCard({ ext, lang, onLink, onDelete }) {
  const pres = getPresence(ext.presence_status);
  const isActive = ext.status === 'active';
  return (
    <motion.div layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
      className={`${GLASS} p-4 shadow-sm hover:shadow-md transition-all group relative`}>
      <span className={`absolute top-3 right-3 w-2.5 h-2.5 rounded-full ${isActive ? 'bg-emerald-500' : 'bg-slate-400'}`} />
      <div className="flex items-center gap-3 mb-3">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${isActive ? 'bg-indigo-100 dark:bg-indigo-500/10' : 'bg-slate-100 dark:bg-slate-700/30'}`}>
          <Phone className={`w-5 h-5 ${isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'}`} />
        </div>
        <div className="min-w-0">
          <p className="font-mono text-xl font-bold text-slate-900 dark:text-white leading-tight">{ext.extension}</p>
          <p className="text-sm text-slate-600 dark:text-slate-300 truncate">{ext.caller_id_name || '—'}</p>
        </div>
      </div>
      {ext.presence_status && (
        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium mb-2 ${pres.cls}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${pres.dot}`} />
          {lang === 'ar' ? pres.label_ar : pres.label}
        </span>
      )}
      <div className="space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
        {ext.department && <div className="flex items-center gap-1.5"><Building2 className="w-3 h-3 shrink-0" /><span className="truncate">{ext.department}</span></div>}
        {ext.ip_address  && <div className="flex items-center gap-1.5"><Wifi className="w-3 h-3 shrink-0" /><span className="font-mono">{ext.ip_address}</span></div>}
        <div className="flex items-center gap-1.5"><Server className="w-3 h-3 shrink-0" /><span>{ext.account_type || 'SIP'}</span></div>
      </div>
      <div className={`mt-3 pt-3 border-t ${ext.employee_name ? 'border-emerald-100 dark:border-emerald-500/10' : 'border-slate-100 dark:border-white/5'}`}>
        {ext.employee_name ? (
          <div className="flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate font-medium">{ext.employee_name}</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Link2Off className="w-3.5 h-3.5" /><span>Not linked</span>
          </div>
        )}
      </div>
      <div className="absolute inset-x-0 bottom-0 p-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity bg-gradient-to-t from-white dark:from-slate-800/80 to-transparent rounded-b-2xl pt-6">
        <button onClick={() => onLink(ext)} className="flex-1 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium flex items-center justify-center gap-1 hover:bg-indigo-700 transition">
          <Link2 className="w-3.5 h-3.5" /> Link
        </button>
        <button onClick={() => onDelete(ext.id)} className="py-1.5 px-3 rounded-lg border border-red-200 dark:border-red-500/20 text-red-500 text-xs hover:bg-red-50 dark:hover:bg-red-500/10 transition">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </motion.div>
  );
}

// ── Tabs ──────────────────────────────────────────────────────────────────────
const TABS = [
  { id: 'overview',   icon: Activity, label: 'Overview',      label_ar: 'نظرة عامة'   },
  { id: 'extensions', icon: Phone,    label: 'Extensions',    label_ar: 'التحويلات'    },
  { id: 'logs',       icon: History,  label: 'Sync Logs',     label_ar: 'سجل المزامنة' },
];

// ── Main ──────────────────────────────────────────────────────────────────────
const VoIP = () => {
  const { t, lang } = useLang();
  const isRTL  = lang === 'ar';
  const locale = lang === 'ar' ? 'ar-EG' : 'en-US';

  const [activeTab,        setActiveTab]        = useState('overview');
  const [extensions,       setExtensions]       = useState([]);
  const [stats,            setStats]            = useState(null);
  const [employees,        setEmployees]        = useState([]);
  const [syncLogs,         setSyncLogs]         = useState([]);
  const [loading,          setLoading]          = useState(true);
  const [syncing,          setSyncing]          = useState(false);
  const [testingConn,      setTestingConn]      = useState(false);
  const [resettingLockout, setResettingLockout] = useState(false);
  const [viewMode,         setViewMode]         = useState('cards');
  const [search,           setSearch]           = useState('');
  const [filterStatus,     setFilterStatus]     = useState('all');
  const [filterDept,       setFilterDept]       = useState('');
  const [filterLinked,     setFilterLinked]     = useState('');

  const [showConfig,    setShowConfig]    = useState(false);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [showDelModal,  setShowDelModal]  = useState(false);
  const [selectedExt,   setSelectedExt]  = useState(null);
  const [deleteId,      setDeleteId]     = useState(null);
  const [linkMode,      setLinkMode]     = useState('single'); // 'single' | 'dept'
  const [deptsList,     setDeptsList]    = useState([]);
  const [selectedDept,  setSelectedDept] = useState('');
  const [deptEmployees, setDeptEmployees] = useState([]);
  const [linkDeptLoading, setLinkDeptLoading] = useState(false);

  const [config, setConfig] = useState({
    pbx_type: 'grandstream', server_url: '', port: 8089,
    username: 'itsys', password: '', use_ssl: true,
    auto_sync_enabled: false, sync_interval_minutes: 60,
  });

  // ── fetch ──
  const fetchExtensions = async () => {
    try { const r = await authFetch(`${API}/extensions`); if (r.ok) setExtensions(await r.json()); }
    catch {}
  };
  const fetchStats = async () => {
    try { const r = await authFetch(`${API}/stats`); if (r.ok) setStats(await r.json()); }
    catch {}
  };
  const fetchEmployees = async () => {
    try { const r = await authFetch(`${API_URL}/employees`); if (r.ok) { const d = await r.json(); setEmployees(Array.isArray(d) ? d : d.data ?? []); } }
    catch {}
  };
  const fetchDepts = async () => {
    try { const r = await authFetch(`${API_URL}/departments`); if (r.ok) { const d = await r.json(); setDeptsList(Array.isArray(d) ? d : []); } }
    catch {}
  };
  const fetchLogs = async () => {
    try { const r = await authFetch(`${API}/sync-logs`); if (r.ok) setSyncLogs(await r.json()); }
    catch {}
  };
  const fetchConfig = async () => {
    try { const r = await authFetch(`${API}/config`); if (r.ok) { const d = await r.json(); if (d?.id) setConfig(d); } }
    catch {}
  };

  const load = async () => {
    setLoading(true);
    await Promise.all([fetchExtensions(), fetchStats(), fetchEmployees(), fetchLogs(), fetchDepts()]);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  // ── actions ──
  const handleSaveConfig = async (e) => {
    e.preventDefault();
    try {
      const r = await authFetch(`${API}/config`, { method: 'POST', body: JSON.stringify(config) });
      const d = await r.json();
      if (r.ok) { toast.success(d.message || t('voip.configSaved')); setShowConfig(false); fetchStats(); }
      else toast.error(d.error || t('voip.saveFailed'));
    } catch { toast.error(t('voip.error')); }
  };

  const handleTestConnection = async () => {
    setTestingConn(true);
    try {
      const r = await authFetch(`${API}/test-connection`, { method: 'POST', body: JSON.stringify(config) });
      const d = await r.json();
      if (r.ok) toast.success(d.message);
      else toast.error(d.error || t('voip.connectionFailed'), { duration: 6000 });
    } catch { toast.error(t('voip.pbxConnectionFailed')); }
    finally { setTestingConn(false); }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      const r = await authFetch(`${API}/sync-extensions`, { method: 'POST' });
      const d = await r.json();
      if (r.ok) { toast.success(`${d.new} new · ${d.updated} updated`); load(); }
      else toast.error(d.error || t('voip.syncFailed'));
    } catch { toast.error(t('voip.syncFailed')); }
    finally { setSyncing(false); }
  };

  const handleLink = async (extId, employeeId) => {
    try {
      const r = await authFetch(`${API}/extensions/${extId}/link`, {
        method: 'PUT', body: JSON.stringify({ employee_id: employeeId || null }),
      });
      if (r.ok) { toast.success(employeeId ? t('voip.linkedSuccess') : t('voip.unlinkedSuccess')); setShowLinkModal(false); load(); }
    } catch { toast.error(t('voip.error')); }
  };

  const handleLinkByDept = async () => {
    if (!selectedDept || !selectedExt) return;
    setLinkDeptLoading(true);
    try {
      const r = await authFetch(`${API}/extensions/${selectedExt.id}/link-dept`, {
        method: 'PUT', body: JSON.stringify({ department_id: selectedDept }),
      });
      const d = await r.json();
      if (r.ok) {
        toast.success(d.message || `تم الربط بـ ${d.updatedCount} موظف`);
        setShowLinkModal(false);
        load();
      } else {
        toast.error(d.error || 'فشل الربط');
      }
    } catch { toast.error(t('voip.error')); }
    finally { setLinkDeptLoading(false); }
  };

  const handleDelete = async () => {
    try {
      await authFetch(`${API}/extensions/${deleteId}`, { method: 'DELETE' });
      toast.success(t('voip.deleted'));
      setShowDelModal(false); load();
    } catch { toast.error(t('voip.deleteFailed')); setShowDelModal(false); }
  };

  const handleResetLockout = async () => {
    setResettingLockout(true);
    try {
      const r = await authFetch(`${API}/reset-lockout`, { method: 'POST' });
      const d = await r.json();
      toast.success(d.message || t('voip.lockoutCleared'));
      fetchStats();
    } catch { toast.error(t('voip.error')); }
    finally { setResettingLockout(false); }
  };

  // ── derived data ──
  const departments = [...new Set(extensions.filter(e => e.department).map(e => e.department))];

  const filtered = extensions.filter(e => {
    if (filterStatus === 'active'   && e.status !== 'active')   return false;
    if (filterStatus === 'inactive' && e.status !== 'inactive') return false;
    if (filterLinked  === 'linked'   && !e.employee_id)         return false;
    if (filterLinked  === 'unlinked' && e.employee_id)          return false;
    if (filterDept && e.department !== filterDept)              return false;
    if (search) {
      const s = search.toLowerCase();
      return (e.extension?.includes(s) || e.caller_id_name?.toLowerCase().includes(s) ||
              e.department?.toLowerCase().includes(s) || e.employee_name?.toLowerCase().includes(s));
    }
    return true;
  });

  // Presence distribution from extensions
  const presenceData = Object.entries(PRESENCE)
    .map(([key, cfg]) => ({ name: key, label: lang === 'ar' ? cfg.label_ar : cfg.label, value: extensions.filter(e => e.presence_status === key).length, hex: cfg.hex }))
    .filter(d => d.value > 0);

  // Sync history chart (last 10 syncs, oldest first)
  const syncHistoryData = [...syncLogs].reverse().slice(-10).map((log, i) => ({
    name: `#${i + 1}`,
    synced: (log.new_count || 0) + (log.updated_count || 0),
    errors: log.error_count || 0,
  }));

  // Dept chart
  const deptChartData = departments
    .map(d => ({ name: d.length > 14 ? d.slice(0, 14) + '…' : d, count: extensions.filter(e => e.department === d).length }))
    .sort((a, b) => b.count - a.count).slice(0, 10);

  // Unlinked extensions
  const unlinkedExts = extensions.filter(e => !e.employee_id).slice(0, 10);

  const total  = Number(stats?.total  || 0);
  const active = Number(stats?.active || 0);
  const linked = Number(stats?.linked || 0);

  const syncOk  = stats?.last_sync_status === 'success';
  const syncErr = stats?.last_sync_status === 'error';
  const isLocked = syncErr && stats?.last_sync_message?.toLowerCase().includes('lock');

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-10 h-10 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="p-4 md:p-6 max-w-[1600px] mx-auto" dir={isRTL ? 'rtl' : 'ltr'}>
      <Toaster position="top-right" />
      <PageHeader title={t('voip.title')} subtitle={t('voip.subtitle')} />

      {/* Lockout banner */}
      {isLocked && (
        <div className="mb-4 p-4 rounded-2xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 flex flex-wrap items-center gap-3">
          <Shield className="w-5 h-5 text-red-500 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-red-700 dark:text-red-400 text-sm">{t('voip.lockoutTitle')}</p>
            <p className="text-red-600 dark:text-red-300 text-xs mt-0.5 truncate">{stats.last_sync_message}</p>
          </div>
          <button onClick={handleResetLockout} disabled={resettingLockout}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-xl text-sm font-medium hover:bg-red-700 transition disabled:opacity-50">
            <Unlock className="w-4 h-4" /> {t('voip.clearLockout')}
          </button>
        </div>
      )}

      {/* ── Tab bar ─────────────────────────────────────── */}
      <div className="flex items-center gap-1 mb-6 border-b border-slate-200 dark:border-white/10">
        {TABS.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors ${
                isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}>
              <Icon className="w-4 h-4" />
              <span>{lang === 'ar' ? tab.label_ar : tab.label}</span>
              {tab.id === 'extensions' && extensions.length > 0 && (
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${isActive ? 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400' : 'bg-slate-100 dark:bg-slate-700/50 text-slate-500'}`}>
                  {extensions.length}
                </span>
              )}
              {isActive && (
                <motion.span layoutId="voip-tab" className="absolute bottom-0 inset-x-0 h-0.5 bg-indigo-600 dark:bg-indigo-400 rounded-full" />
              )}
            </button>
          );
        })}

        <div className={`flex items-center gap-2 ${isRTL ? 'mr-auto' : 'ml-auto'} pb-1`}>
          <button onClick={handleSync} disabled={syncing}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition shadow-lg shadow-indigo-500/25 disabled:opacity-60">
            <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">{t('voip.syncExtensions')}</span>
          </button>
          <button onClick={async () => { await fetchConfig(); setShowConfig(true); }}
            className="p-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-800 transition">
            <Settings className="w-4 h-4 text-slate-500" />
          </button>
        </div>
      </div>

      {/* ══════════ OVERVIEW TAB ══════════ */}
      <AnimatePresence mode="wait">
        {activeTab === 'overview' && (
          <motion.div key="overview" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.15 }}>

            {/* KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-5">
              <KPICard label={t('voip.totalExtensions')} value={total}             icon={Phone}        color="text-indigo-600 dark:text-indigo-400"  glow="#6366f1" />
              <KPICard label={t('voip.active')}          value={active}            icon={CheckCircle2} color="text-emerald-600 dark:text-emerald-400" glow="#10b981" />
              <KPICard label={t('voip.inactive')}        value={stats?.inactive}   icon={PhoneOff}     color="text-slate-500 dark:text-slate-400"    glow="#94a3b8" />
              <KPICard label={t('voip.linkedToEmployee')}value={linked}            icon={Link2}        color="text-sky-600 dark:text-sky-400"        glow="#0ea5e9" />
              <KPICard label={t('voip.unlinkedStat')}    value={stats?.unlinked}   icon={Link2Off}     color="text-amber-600 dark:text-amber-400"    glow="#f59e0b" />
              <KPICard label={t('voip.departments')}     value={stats?.departments}icon={Building2}    color="text-violet-600 dark:text-violet-400"  glow="#7c3aed" />
            </div>

            {/* Sync status */}
            {stats?.last_sync_at && (
              <div className={`mb-5 px-4 py-2.5 rounded-xl text-xs flex items-center gap-2 ${
                syncOk  ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20' :
                syncErr ? 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-500/20' :
                          'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-500/20'
              }`}>
                {syncOk ? <CheckCircle2 className="w-3.5 h-3.5" /> : syncErr ? <AlertCircle className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                <span>{t('voip.lastSync')} {new Date(stats.last_sync_at).toLocaleString(locale)}</span>
                {stats.last_sync_message && !isLocked && <span className="opacity-70">— {stats.last_sync_message}</span>}
              </div>
            )}

            {/* ── Rate Circles ─── */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
              <CircleRate value={linked} max={total}  hex="#6366f1" label={lang === 'ar' ? 'نسبة الربط بالموظفين' : 'Employee Link Rate'}  sub={`${linked} linked of ${total}`} />
              <CircleRate value={active} max={total}  hex="#10b981" label={lang === 'ar' ? 'نسبة التحويلات النشطة' : 'Active Extension Rate'} sub={`${active} active of ${total}`} />
            </div>

            {/* ── Charts row ─── */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-5">

              {/* Presence distribution */}
              <div className={`${GLASS} p-5 shadow-sm`}>
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-emerald-500" />
                  {lang === 'ar' ? 'توزيع حالة الاتصال' : 'Presence Distribution'}
                </h3>
                {presenceData.length > 0 ? (
                  <>
                    <ResponsiveContainer width="100%" height={160}>
                      <PieChart>
                        <Pie data={presenceData} cx="50%" cy="50%" innerRadius={45} outerRadius={68} paddingAngle={3} dataKey="value">
                          {presenceData.map((d, i) => <Cell key={i} fill={d.hex} />)}
                        </Pie>
                        <Tooltip formatter={(v, n) => [v, n]} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {presenceData.map(d => (
                        <span key={d.name} className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300">
                          <span className="w-2.5 h-2.5 rounded-sm" style={{ background: d.hex }} />
                          {d.label} <span className="font-bold">{d.value}</span>
                        </span>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="h-[180px] flex items-center justify-center text-slate-400 text-sm">
                    {lang === 'ar' ? 'لا بيانات — قم بالمزامنة أولاً' : 'No data — sync first'}
                  </div>
                )}
              </div>

              {/* Sync history */}
              <div className={`${GLASS} p-5 shadow-sm`}>
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-indigo-500" />
                  {lang === 'ar' ? 'سجل المزامنات' : 'Sync History'}
                </h3>
                {syncHistoryData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={190}>
                    <BarChart data={syncHistoryData} margin={{ left: 0, right: 0, top: 4 }}>
                      <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Bar dataKey="synced" name={lang === 'ar' ? 'تمت المزامنة' : 'Synced'} fill="#6366f1" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="errors" name={lang === 'ar' ? 'أخطاء' : 'Errors'}        fill="#f43f5e" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[190px] flex items-center justify-center text-slate-400 text-sm">
                    {lang === 'ar' ? 'لا يوجد سجل بعد' : 'No sync history yet'}
                  </div>
                )}
              </div>

              {/* Departments */}
              <div className={`${GLASS} p-5 shadow-sm`}>
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-violet-500" />
                  {lang === 'ar' ? 'التوزيع بالأقسام' : 'By Department'}
                </h3>
                {deptChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={190}>
                    <BarChart data={deptChartData} layout="vertical" margin={{ left: 0, right: 24 }}>
                      <XAxis type="number" tick={{ fontSize: 10 }} />
                      <YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#7c3aed" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[190px] flex items-center justify-center text-slate-400 text-sm">
                    {lang === 'ar' ? 'لا أقسام مسجلة' : 'No department data'}
                  </div>
                )}
              </div>
            </div>

            {/* ── Bottom row: Unlinked list + PBX card ─── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

              {/* Unlinked extensions */}
              <div className={`${GLASS} p-5 shadow-sm lg:col-span-2`}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-2">
                    <UserX className="w-4 h-4 text-amber-500" />
                    {lang === 'ar' ? 'تحويلات غير مرتبطة بموظف' : 'Unlinked Extensions'}
                    {unlinkedExts.length > 0 && (
                      <span className="px-2 py-0.5 bg-amber-100 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 rounded-full text-xs font-bold">{Number(stats?.unlinked || 0)}</span>
                    )}
                  </h3>
                  {unlinkedExts.length > 0 && (
                    <button onClick={() => setActiveTab('extensions')}
                      className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline">
                      {lang === 'ar' ? 'عرض الكل' : 'View all'}
                    </button>
                  )}
                </div>
                {unlinkedExts.length === 0 ? (
                  <div className="flex flex-col items-center py-10 text-slate-400">
                    <UserCheck className="w-10 h-10 mb-2 text-emerald-400" />
                    <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
                      {lang === 'ar' ? 'جميع التحويلات مرتبطة!' : 'All extensions are linked!'}
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-slate-100 dark:border-white/5">
                          <th className="pb-2 text-left text-xs font-semibold text-slate-400 uppercase">Ext</th>
                          <th className="pb-2 text-left text-xs font-semibold text-slate-400 uppercase">{lang === 'ar' ? 'الاسم' : 'Name'}</th>
                          <th className="pb-2 text-left text-xs font-semibold text-slate-400 uppercase">{lang === 'ar' ? 'القسم' : 'Dept'}</th>
                          <th className="pb-2 text-left text-xs font-semibold text-slate-400 uppercase">{lang === 'ar' ? 'الحالة' : 'Status'}</th>
                          <th className="pb-2" />
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                        {unlinkedExts.map(ext => {
                          const pres = getPresence(ext.presence_status);
                          return (
                            <tr key={ext.id} className="hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                              <td className="py-2.5 font-mono font-bold text-indigo-600 dark:text-indigo-400">{ext.extension}</td>
                              <td className="py-2.5 text-slate-700 dark:text-slate-200">{ext.caller_id_name || '—'}</td>
                              <td className="py-2.5">
                                {ext.department
                                  ? <span className="px-2 py-0.5 bg-violet-100 dark:bg-violet-500/10 text-violet-700 dark:text-violet-400 rounded text-xs">{ext.department}</span>
                                  : <span className="text-slate-400 text-xs">—</span>}
                              </td>
                              <td className="py-2.5">
                                {ext.presence_status
                                  ? <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs ${pres.cls}`}><span className={`w-1.5 h-1.5 rounded-full ${pres.dot}`} />{lang==='ar'?pres.label_ar:pres.label}</span>
                                  : <span className="text-slate-400 text-xs">—</span>}
                              </td>
                              <td className="py-2.5">
                                <button onClick={() => { setSelectedExt(ext); setLinkMode('single'); setSelectedDept(''); setDeptEmployees([]); setShowLinkModal(true); }}
                                  className="flex items-center gap-1 px-3 py-1 rounded-lg bg-indigo-600 text-white text-xs hover:bg-indigo-700 transition">
                                  <Link2 className="w-3 h-3" /> Link
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    {Number(stats?.unlinked || 0) > 10 && (
                      <p className="text-xs text-slate-400 mt-3 text-center">
                        {lang === 'ar' ? `وأكثر من ذلك… اذهب لصفحة التحويلات لرؤية الكل` : `+${Number(stats.unlinked) - 10} more — go to Extensions tab`}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* PBX Connection */}
              <div className={`${GLASS} p-5 shadow-sm flex flex-col`}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-2">
                    <Server className="w-4 h-4 text-indigo-500" /> PBX
                  </h3>
                  <span className={`flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-full ${syncOk ? 'bg-emerald-100 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : 'bg-slate-100 dark:bg-slate-700/50 text-slate-500'}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${syncOk ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                    {syncOk ? (lang === 'ar' ? 'متصل' : 'Connected') : (lang === 'ar' ? 'غير معروف' : 'Unknown')}
                  </span>
                </div>
                <div className="space-y-3 text-xs flex-1">
                  {[
                    { label: lang === 'ar' ? 'آخر مزامنة'   : 'Last sync',     value: stats?.last_sync_at ? new Date(stats.last_sync_at).toLocaleString(locale) : '—' },
                    { label: lang === 'ar' ? 'إجمالي مزامن' : 'Total synced',  value: stats?.last_sync_count ? `${stats.last_sync_count} extensions` : '—' },
                    { label: lang === 'ar' ? 'إجمالي التحويلات' : 'Extensions', value: total || '—' },
                    { label: lang === 'ar' ? 'الأقسام'      : 'Departments',   value: stats?.departments || '—' },
                  ].map(row => (
                    <div key={row.label} className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-white/5 last:border-0">
                      <span className="text-slate-500">{row.label}</span>
                      <span className="text-slate-700 dark:text-slate-300 font-medium text-right">{row.value}</span>
                    </div>
                  ))}
                </div>
                <button onClick={async () => { await fetchConfig(); setShowConfig(true); }}
                  className="w-full mt-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/25">
                  <Settings className="w-4 h-4" /> {t('voip.pbxSettingsBtn')}
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* ══════════ EXTENSIONS TAB ══════════ */}
        {activeTab === 'extensions' && (
          <motion.div key="extensions" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.15 }}>
            <div className={`${GLASS} p-4 mb-4 shadow-sm`}>
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400`} />
                  <input value={search} onChange={e => setSearch(e.target.value)}
                    placeholder={t('voip.searchPlaceholder') || 'Search extension, name...'}
                    className={`w-full ${isRTL ? 'pr-10 pl-4' : 'pl-10 pr-4'} py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800/60 text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition`} />
                </div>
                <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800/60 text-sm">
                  <option value="all">{t('voip.all')} ({extensions.length})</option>
                  <option value="active">{t('voip.active')} ({extensions.filter(e=>e.status==='active').length})</option>
                  <option value="inactive">{t('voip.inactive')} ({extensions.filter(e=>e.status==='inactive').length})</option>
                </select>
                <select value={filterLinked} onChange={e => setFilterLinked(e.target.value)} className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800/60 text-sm">
                  <option value="">All Sources</option>
                  <option value="linked">{t('voip.linked')} ({extensions.filter(e=>e.employee_id).length})</option>
                  <option value="unlinked">{t('voip.unlinked')} ({extensions.filter(e=>!e.employee_id).length})</option>
                </select>
                <div className="flex rounded-xl border border-slate-200 dark:border-white/10 overflow-hidden">
                  <button onClick={() => setViewMode('cards')} className={`p-2.5 ${viewMode==='cards'?'bg-indigo-600 text-white':'bg-white dark:bg-slate-800/60 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'} transition`}><LayoutGrid className="w-4 h-4" /></button>
                  <button onClick={() => setViewMode('table')} className={`p-2.5 border-l border-slate-200 dark:border-white/10 ${viewMode==='table'?'bg-indigo-600 text-white':'bg-white dark:bg-slate-800/60 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'} transition`}><Table2 className="w-4 h-4" /></button>
                </div>
              </div>
              {departments.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-slate-100 dark:border-white/5">
                  <button onClick={() => setFilterDept('')} className={`px-3 py-1 rounded-lg text-xs font-medium transition ${!filterDept?'bg-indigo-600 text-white':'bg-slate-100 dark:bg-slate-700/50 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}>All</button>
                  {departments.map(d => (
                    <button key={d} onClick={() => setFilterDept(filterDept===d?'':d)}
                      className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition ${filterDept===d?'bg-indigo-600 text-white':'bg-slate-100 dark:bg-slate-700/50 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}>
                      <Building2 className="w-3 h-3" />{d}
                      <span className={`px-1.5 rounded text-[10px] ${filterDept===d?'bg-white/20':'bg-slate-200 dark:bg-slate-600'}`}>{extensions.filter(e=>e.department===d).length}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <p className="text-xs text-slate-400 mb-3 px-1">{filtered.length} extensions</p>

            {viewMode === 'cards' && (
              filtered.length === 0
                ? <div className={`${GLASS} py-20 text-center shadow-sm`}><Phone className="w-14 h-14 text-slate-300 dark:text-slate-600 mx-auto mb-3" /><p className="text-slate-500 font-medium">{t('voip.noExtensions')}</p></div>
                : <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                    {filtered.map(ext => (
                      <ExtCard key={ext.id} ext={ext} lang={lang}
                        onLink={(e) => { setSelectedExt(e); setLinkMode('single'); setSelectedDept(''); setDeptEmployees([]); setShowLinkModal(true); }}
                        onDelete={(id) => { setDeleteId(id); setShowDelModal(true); }} />
                    ))}
                  </div>
            )}

            {viewMode === 'table' && (
              <div className={`${GLASS} overflow-hidden shadow-sm`}>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-white/5 bg-slate-50/50 dark:bg-slate-800/30">
                        {['Ext', t('voip.name'), t('voip.department'), t('voip.linkedEmployee'), 'Presence', t('voip.type'), t('voip.actions')].map(h => (
                          <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                      {filtered.map(ext => {
                        const pres = getPresence(ext.presence_status);
                        return (
                          <tr key={ext.id} className="hover:bg-slate-50 dark:hover:bg-white/5 transition-colors group">
                            <td className="px-4 py-3"><div className="flex items-center gap-2"><span className={`w-2 h-2 rounded-full ${ext.status==='active'?'bg-emerald-500':'bg-slate-400'}`} /><span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">{ext.extension}</span></div></td>
                            <td className="px-4 py-3 font-medium text-slate-700 dark:text-slate-200">{ext.caller_id_name || '—'}</td>
                            <td className="px-4 py-3">{ext.department?<span className="px-2 py-0.5 bg-violet-100 dark:bg-violet-500/10 text-violet-700 dark:text-violet-400 rounded text-xs">{ext.department}</span>:<span className="text-slate-400 text-xs">—</span>}</td>
                            <td className="px-4 py-3">{ext.employee_name?<span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400 text-sm"><CheckCircle2 className="w-3.5 h-3.5" />{ext.employee_name}</span>:<span className="text-slate-400 text-xs">{t('voip.notLinked')}</span>}</td>
                            <td className="px-4 py-3">{ext.presence_status?<span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${pres.cls}`}><span className={`w-1.5 h-1.5 rounded-full ${pres.dot}`} />{lang==='ar'?pres.label_ar:pres.label}</span>:<span className="text-slate-400 text-xs">—</span>}</td>
                            <td className="px-4 py-3 text-xs text-slate-500">{ext.account_type}</td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button onClick={() => { setSelectedExt(ext); setLinkMode('single'); setSelectedDept(''); setDeptEmployees([]); setShowLinkModal(true); }} className="p-1.5 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 transition"><Link2 className="w-3.5 h-3.5" /></button>
                                <button onClick={() => { setDeleteId(ext.id); setShowDelModal(true); }} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 text-red-500 transition"><Trash2 className="w-3.5 h-3.5" /></button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {filtered.length === 0 && <div className="text-center py-16 text-slate-400"><Phone className="w-10 h-10 mx-auto mb-2 opacity-30" /><p>{t('voip.noExtensions')}</p></div>}
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* ══════════ SYNC LOGS TAB ══════════ */}
        {activeTab === 'logs' && (
          <motion.div key="logs" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.15 }}>
            <div className="space-y-2 max-w-3xl">
              {syncLogs.length === 0 ? (
                <div className={`${GLASS} py-20 text-center shadow-sm`}><History className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" /><p className="text-slate-500 font-medium">{t('voip.noSyncLogs')}</p></div>
              ) : syncLogs.map(log => (
                <div key={log.id} className={`p-4 rounded-2xl border text-sm ${log.status==='success'?'border-emerald-200 dark:border-emerald-500/20 bg-emerald-50 dark:bg-emerald-500/5':log.status==='error'?'border-red-200 dark:border-red-500/20 bg-red-50 dark:bg-red-500/5':'border-amber-200 dark:border-amber-500/20 bg-amber-50 dark:bg-amber-500/5'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      {log.status==='success'?<CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"/>:<AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5"/>}
                      <div>
                        <p className="font-medium text-slate-800 dark:text-slate-200">{log.message}</p>
                        {log.total_found > 0 && <p className="text-xs text-slate-500 mt-0.5">Total: {log.total_found} · New: {log.new_count} · Updated: {log.updated_count} · Errors: {log.error_count}</p>}
                      </div>
                    </div>
                    <span className="text-xs text-slate-400 whitespace-nowrap shrink-0">{new Date(log.created_at).toLocaleString(locale)}</span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ══════════ MODALS ══════════ */}

      {/* Config */}
      <AnimatePresence>
        {showConfig && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => setShowConfig(false)}>
            <motion.div initial={{ scale: 0.95, y: 10 }} animate={{ scale: 1, y: 0 }}
              className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
              <div className="sticky top-0 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-white/10 px-6 py-4 flex items-center justify-between z-10">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-indigo-100 dark:bg-indigo-500/10 rounded-xl flex items-center justify-center"><Phone className="w-4 h-4 text-indigo-600 dark:text-indigo-400" /></div>
                  <div><h2 className="font-bold text-slate-900 dark:text-white text-base">{t('voip.configTitle')}</h2><p className="text-xs text-slate-500">{t('voip.configSubtitle')}</p></div>
                </div>
                <button onClick={() => setShowConfig(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleSaveConfig} className="p-6 space-y-4" dir="ltr">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t('voip.pbxAddress')}</label>
                    <input required value={config.server_url} onChange={e => setConfig({...config,server_url:e.target.value})} placeholder="10.1.2.254" className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t('voip.port')}</label>
                    <input type="number" value={config.port} onChange={e => setConfig({...config,port:parseInt(e.target.value)||8089})} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
                  </div>
                  <div className="flex items-end">
                    <label className="flex items-center gap-2 cursor-pointer pb-1">
                      <input type="checkbox" checked={config.use_ssl} onChange={e => setConfig({...config,use_ssl:e.target.checked})} className="w-4 h-4 accent-indigo-600" />
                      <span className="text-sm text-slate-700 dark:text-slate-300">{t('voip.useSSL')}</span>
                    </label>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t('voip.username')}</label>
                    <input required value={config.username} onChange={e => setConfig({...config,username:e.target.value})} placeholder="itsys" className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t('voip.passwordLabel')}</label>
                    <input type="password" required value={config.password} onChange={e => setConfig({...config,password:e.target.value})} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm" />
                  </div>
                </div>
                <div className="bg-indigo-50 dark:bg-indigo-500/10 p-3 rounded-xl text-xs text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/20 space-y-1">
                  <p className="font-semibold">{t('voip.notesTitle')}</p>
                  <p>• {t('voip.note1')}</p><p>• {t('voip.note2')}</p><p>• {t('voip.note3')}</p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-white/10">
                  <button type="button" onClick={handleTestConnection} disabled={testingConn}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl border border-indigo-300 dark:border-indigo-500/30 text-indigo-600 dark:text-indigo-400 text-sm hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition disabled:opacity-50">
                    <PhoneCall className={`w-4 h-4 ${testingConn?'animate-pulse':''}`} /> {t('voip.testConnection')}
                  </button>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setShowConfig(false)} className="px-4 py-2 rounded-xl text-sm text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 transition">{t('voip.cancel')}</button>
                    <button type="submit" className="px-6 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition shadow-lg shadow-indigo-500/25">{t('voip.save')}</button>
                  </div>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Link Employee */}
      <AnimatePresence>
        {showLinkModal && selectedExt && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => setShowLinkModal(false)}>
            <motion.div initial={{ scale: 0.95, y: 10 }} animate={{ scale: 1, y: 0 }}
              className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 bg-indigo-100 dark:bg-indigo-500/10 rounded-xl flex items-center justify-center">
                    <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 text-sm">{selectedExt.extension}</span>
                  </div>
                  <div><h2 className="font-bold text-slate-900 dark:text-white">{t('voip.linkExtTitle')}</h2><p className="text-xs text-slate-500">{selectedExt.caller_id_name || '—'}</p></div>
                </div>
                <button onClick={() => setShowLinkModal(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"><X className="w-5 h-5" /></button>
              </div>

              {/* Tabs */}
              <div className="flex rounded-xl border border-slate-200 dark:border-slate-600 overflow-hidden mb-5">
                <button
                  onClick={() => setLinkMode('single')}
                  className={`flex-1 py-2 text-sm font-medium transition ${linkMode === 'single' ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700'}`}
                >
                  موظف واحد
                </button>
                <button
                  onClick={() => setLinkMode('dept')}
                  className={`flex-1 py-2 text-sm font-medium transition ${linkMode === 'dept' ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700'}`}
                >
                  ربط بالقسم كله
                </button>
              </div>

              {linkMode === 'single' ? (
                <>
                  <div className="mb-5">
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">{t('voip.selectEmployee')}</label>
                    <select id="linkSelect" defaultValue={selectedExt.employee_id || ''} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm">
                      <option value="">{t('voip.noLinkOption')}</option>
                      {employees.map(e => <option key={e.id} value={e.id}>{e.full_name || e.name}</option>)}
                    </select>
                  </div>
                  <div className="flex gap-3">
                    <button onClick={() => setShowLinkModal(false)} className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-500 text-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition">{t('voip.cancel')}</button>
                    <button onClick={() => handleLink(selectedExt.id, document.getElementById('linkSelect').value || null)}
                      className="flex-1 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition shadow-lg shadow-indigo-500/25">{t('voip.saveLink')}</button>
                  </div>
                </>
              ) : (
                <>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">اختر القسم</label>
                    <select
                      value={selectedDept}
                      onChange={async (e) => {
                        const dId = e.target.value;
                        setSelectedDept(dId);
                        if (dId) {
                          const r = await authFetch(`${API_URL}/employees?department_id=${dId}&pageSize=200`);
                          const d = await r.json();
                          setDeptEmployees(Array.isArray(d) ? d : d.data ?? []);
                        } else {
                          setDeptEmployees([]);
                        }
                      }}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm"
                    >
                      <option value="">-- اختر القسم --</option>
                      {deptsList.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  </div>
                  {deptEmployees.length > 0 && (
                    <div className="mb-4 bg-slate-50 dark:bg-slate-700/40 rounded-xl p-3 max-h-40 overflow-y-auto">
                      <p className="text-xs text-slate-500 mb-2">سيتم ربط التحويلة <span className="font-bold text-indigo-600">{selectedExt.extension}</span> بـ {deptEmployees.length} موظف:</p>
                      <div className="space-y-1">
                        {deptEmployees.map(emp => (
                          <div key={emp.id} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                            <div className="w-5 h-5 bg-indigo-100 dark:bg-indigo-500/10 rounded-full flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold shrink-0">{emp.full_name?.charAt(0)}</div>
                            {emp.full_name}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {selectedDept && deptEmployees.length === 0 && (
                    <p className="text-xs text-slate-400 mb-4 text-center">لا يوجد موظفون في هذا القسم</p>
                  )}
                  <div className="flex gap-3">
                    <button onClick={() => setShowLinkModal(false)} className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-500 text-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition">{t('voip.cancel')}</button>
                    <button
                      onClick={handleLinkByDept}
                      disabled={!selectedDept || deptEmployees.length === 0 || linkDeptLoading}
                      className="flex-1 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition shadow-lg shadow-indigo-500/25 disabled:opacity-50"
                    >
                      {linkDeptLoading ? 'جاري الربط...' : `ربط بـ ${deptEmployees.length} موظف`}
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete */}
      <AnimatePresence>
        {showDelModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setShowDelModal(false)}>
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }}
              className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center" onClick={e => e.stopPropagation()}>
              <div className="w-14 h-14 rounded-full bg-red-100 dark:bg-red-500/10 flex items-center justify-center mx-auto mb-4"><Trash2 className="w-7 h-7 text-red-500" /></div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">{t('voip.deleteTitle')}</h3>
              <p className="text-sm text-slate-500 mt-1 mb-5">{t('voip.confirmDelete')}</p>
              <div className="flex gap-3">
                <button onClick={() => setShowDelModal(false)} className="flex-1 py-2.5 border border-slate-200 dark:border-slate-600 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-medium transition">{t('voip.cancelDelete')}</button>
                <button onClick={handleDelete} className="flex-1 py-2.5 bg-red-600 text-white rounded-xl hover:bg-red-700 text-sm font-medium transition shadow-lg shadow-red-500/25">{t('voip.yesDelete')}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default VoIP;

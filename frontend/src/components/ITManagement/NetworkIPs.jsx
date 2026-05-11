import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast, Toaster } from 'react-hot-toast';
import { useLang } from '../../contexts/LanguageContext';
import { useApiQuery } from '../../hooks/useApi';
import PageHeader from '../PageHeader';
import {
  Search, Plus, RefreshCw, Download, Edit2, Trash2, X, CheckCircle2,
  AlertCircle, Clock, Shield, Wifi, Monitor, Server, Globe, Building2,
  User, FolderSync, ChevronDown, Filter, Check,
} from 'lucide-react';

const API_URL = `/api`;
const apiFetch = (path, opts = {}) =>
  fetch(`${API_URL}${path}`, { credentials: 'include', headers: { 'Content-Type': 'application/json' }, ...opts });

// ── helpers ─────────────────────────────────────────────────────────────────
const STATUS_CFG = {
  active:    { label_en: 'Active',    label_ar: 'نشط',       cls: 'bg-emerald-100 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' },
  available: { label_en: 'Available', label_ar: 'متاح',      cls: 'bg-sky-100 dark:bg-sky-500/10 text-sky-700 dark:text-sky-400' },
  reserved:  { label_en: 'Reserved',  label_ar: 'محجوز',     cls: 'bg-amber-100 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400' },
  inactive:  { label_en: 'Inactive',  label_ar: 'غير نشط',  cls: 'bg-slate-100 dark:bg-slate-500/10 text-slate-500' },
};

const DEVICE_ICONS = {
  Server: <Server className="w-3.5 h-3.5" />,
  Workstation: <Monitor className="w-3.5 h-3.5" />,
  'Domain Controller': <Shield className="w-3.5 h-3.5" />,
  Router: <Globe className="w-3.5 h-3.5" />,
  Switch: <Wifi className="w-3.5 h-3.5" />,
};

const GLASS = 'rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 backdrop-blur-xl';

// ── KPI Card ─────────────────────────────────────────────────────────────────
function KPICard({ label, value, icon: Icon, color, glow }) {
  return (
    <div className={`${GLASS} relative overflow-hidden p-5 hover:shadow-md transition-all shadow-sm`}>
      <div className="absolute -top-10 -right-10 w-28 h-28 rounded-full blur-3xl opacity-20" style={{ background: glow }} />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">{label}</p>
          <p className={`text-3xl font-bold ${color}`}>{value ?? 0}</p>
        </div>
        <div className={`p-2.5 rounded-xl ${color.replace('text-', 'bg-').replace('-600', '-100').replace('-400', '-500/10')}`}>
          <Icon className={`w-5 h-5 ${color}`} />
        </div>
      </div>
    </div>
  );
}

// ── Status Badge ─────────────────────────────────────────────────────────────
function StatusBadge({ status, lang }) {
  const cfg = STATUS_CFG[status] || STATUS_CFG.available;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${cfg.cls}`}>
      {lang === 'ar' ? cfg.label_ar : cfg.label_en}
    </span>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
const NetworkIPs = () => {
  const { t, lang } = useLang();
  const isRTL = lang === 'ar';

  // ─ state ─
  const [search,        setSearch]        = useState('');
  const [filterStatus,  setFilterStatus]  = useState('');
  const [filterSubnet,  setFilterSubnet]  = useState('');
  const [filterVlan,    setFilterVlan]    = useState('');
  const [filterAD,      setFilterAD]      = useState('');
  const [showModal,     setShowModal]     = useState(false);
  const [showADModal,   setShowADModal]   = useState(false);
  const [showDelModal,  setShowDelModal]  = useState(false);
  const [editing,       setEditing]       = useState(null);
  const [deleteId,      setDeleteId]      = useState(null);
  const [adSelectedIds, setAdSelectedIds] = useState([]);
  const [syncing,       setSyncing]       = useState(false);
  const [form,          setForm]          = useState(emptyForm());

  function emptyForm() {
    return { ip_address: '', subnet_mask: '255.255.255.0', gateway: '', vlan: '', mac_address: '',
             device_type: '', assigned_to: '', location: '', status: 'available', notes: '',
             hostname: '', ad_username: '', os: '', employee_id: '', department_id: '' };
  }

  // ─ data fetching ─
  const buildQuery = useCallback(() => {
    const p = new URLSearchParams();
    if (filterStatus) p.set('status',    filterStatus);
    if (filterSubnet) p.set('subnet',    filterSubnet);
    if (filterVlan)   p.set('vlan',      filterVlan);
    if (filterAD)     p.set('ad_synced', filterAD);
    if (search)       p.set('search',    search);
    return p.toString();
  }, [filterStatus, filterSubnet, filterVlan, filterAD, search]);

  const { data: ips = [],   isLoading, refetch: refetchIPs } = useApiQuery(
    ['networkIPs', filterStatus, filterSubnet, filterVlan, filterAD, search],
    `/network-ips?${buildQuery()}`
  );
  const { data: stats = {}, refetch: refetchStats } = useApiQuery('networkIPStats', '/network-ips/stats');
  const { data: adPreview = [], isLoading: adLoading, refetch: refetchAD } = useApiQuery(
    'networkADPreview', '/network-ips/ad-preview', { enabled: showADModal }
  );
  const { data: employees = [] } = useApiQuery('employees-list', '/employees?pageSize=200', { select: d => Array.isArray(d) ? d : d?.data ?? [] });
  const { data: departments = [] } = useApiQuery('departments-list', '/departments', { select: d => Array.isArray(d) ? d : d?.data ?? [] });

  const refresh = () => { refetchIPs(); refetchStats(); };

  // ─ save IP ─
  const handleSave = async () => {
    if (!form.ip_address?.trim()) { toast.error(t('networkIPs.ipRequired') || 'IP address is required'); return; }
    try {
      const payload = { ...form, employee_id: form.employee_id || null, department_id: form.department_id || null };
      if (editing) {
        await apiFetch(`/network-ips/${editing.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        toast.success(t('networkIPs.updated'));
      } else {
        await apiFetch('/network-ips', { method: 'POST', body: JSON.stringify(payload) });
        toast.success(t('networkIPs.added'));
      }
      setShowModal(false); refresh();
    } catch (e) { toast.error(t('networkIPs.error')); }
  };

  // ─ delete IP ─
  const confirmDelete = async () => {
    try {
      await apiFetch(`/network-ips/${deleteId}`, { method: 'DELETE' });
      toast.success(t('networkIPs.deleted'));
      setShowDelModal(false); refresh();
    } catch { toast.error(t('networkIPs.deleteFailed')); }
  };

  // ─ AD sync ─
  const handleADSync = async () => {
    setSyncing(true);
    try {
      const body = adSelectedIds.length ? { ids: adSelectedIds } : {};
      const res = await apiFetch('/network-ips/sync-from-ad', { method: 'POST', body: JSON.stringify(body) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success(`${t('networkIPs.adSyncDone') || 'Sync done'}: ${data.imported} ${t('networkIPs.new') || 'new'}, ${data.updated} ${t('networkIPs.updated2') || 'updated'}`);
      setShowADModal(false); setAdSelectedIds([]); refresh();
    } catch (e) { toast.error(e.message || t('networkIPs.error')); }
    finally { setSyncing(false); }
  };

  // ─ open add/edit ─
  const openAdd  = () => { setEditing(null); setForm(emptyForm()); setShowModal(true); };
  const openEdit = (ip) => {
    setEditing(ip);
    setForm({
      ip_address: ip.ip_address || '', subnet_mask: ip.subnet_mask || '255.255.255.0',
      gateway: ip.gateway || '', vlan: ip.vlan || '', mac_address: ip.mac_address || '',
      device_type: ip.device_type || '', assigned_to: ip.assigned_to || '',
      location: ip.location || '', status: ip.status || 'available', notes: ip.notes || '',
      hostname: ip.hostname || '', ad_username: ip.ad_username || '', os: ip.os || '',
      employee_id: ip.employee_id || '', department_id: ip.department_id || '',
    });
    setShowModal(true);
  };

  // ─ subnets ─
  const subnets = stats.subnets || [];

  // ─ AD toggle all ─
  const toggleAllAD = () => {
    const withIP = adPreview.filter(c => c.ip_address && !c.existing_network_ip_id).map(c => c.ad_computer_id);
    setAdSelectedIds(prev => prev.length === withIP.length ? [] : withIP);
  };

  return (
    <div className="p-4 md:p-6 max-w-[1600px] mx-auto" dir={isRTL ? 'rtl' : 'ltr'}>
      <Toaster position="top-right" />
      <PageHeader title={t('networkIPs.title')} subtitle={t('networkIPs.subtitle')} />

      {/* ── KPIs ─────────────────────────────────────────── */}
      {stats.total_ips != null && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
          <KPICard label={t('networkIPs.totalIPs')} value={stats.total_ips} icon={Globe}
            color="text-blue-600 dark:text-blue-400" glow="#3b82f6" />
          <KPICard label={t('networkIPs.activeLabel') || 'Active'} value={stats.active_ips} icon={CheckCircle2}
            color="text-emerald-600 dark:text-emerald-400" glow="#10b981" />
          <KPICard label={t('networkIPs.available')} value={stats.available_ips} icon={Plus}
            color="text-sky-600 dark:text-sky-400" glow="#0ea5e9" />
          <KPICard label={t('networkIPs.reserved')} value={stats.reserved_ips} icon={Clock}
            color="text-amber-600 dark:text-amber-400" glow="#f59e0b" />
          <KPICard label={t('networkIPs.inactiveLabel') || 'Inactive'} value={stats.inactive_ips} icon={AlertCircle}
            color="text-slate-500 dark:text-slate-400" glow="#94a3b8" />
          <KPICard label={t('networkIPs.adSynced') || 'AD Synced'} value={stats.ad_synced_ips} icon={Shield}
            color="text-violet-600 dark:text-violet-400" glow="#7c3aed" />
        </div>
      )}

      {/* ── Subnet Pills ─────────────────────────────────── */}
      {subnets.length > 0 && (
        <div className={`${GLASS} p-4 mb-4 shadow-sm`}>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3 uppercase tracking-wider flex items-center gap-1.5">
            <Wifi className="w-3.5 h-3.5" /> {t('networkIPs.subnets') || 'Subnets'}
          </p>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setFilterSubnet('')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${!filterSubnet ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25' : 'bg-slate-100 dark:bg-slate-700/50 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}>
              {t('networkIPs.all') || 'All'}
            </button>
            {subnets.map(s => (
              <button key={s.subnet} onClick={() => setFilterSubnet(filterSubnet === s.subnet ? '' : s.subnet)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${filterSubnet === s.subnet ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25' : 'bg-slate-100 dark:bg-slate-700/50 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}>
                <span className="font-mono">{s.subnet}.x</span>
                <span className={`px-1.5 py-0.5 rounded text-[10px] ${filterSubnet === s.subnet ? 'bg-white/20' : 'bg-slate-200 dark:bg-slate-600 text-slate-600 dark:text-slate-300'}`}>{s.count}</span>
                {s.active > 0 && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Toolbar ──────────────────────────────────────── */}
      <div className={`${GLASS} p-4 mb-4 shadow-sm`}>
        <div className="flex flex-wrap items-center gap-3">
          {/* Search */}
          <div className="relative flex-1 min-w-[220px]">
            <Search className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400`} />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder={t('networkIPs.searchPlaceholder') || 'Search IP, hostname, user...'}
              className={`w-full ${isRTL ? 'pr-10 pl-4' : 'pl-10 pr-4'} py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800/60 text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition`} />
          </div>

          {/* Status filter */}
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
            className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800/60 text-sm">
            <option value="">{t('networkIPs.allStatuses')}</option>
            <option value="active">{t('networkIPs.activeLabel') || 'Active'}</option>
            <option value="available">{t('networkIPs.available')}</option>
            <option value="reserved">{t('networkIPs.reserved')}</option>
            <option value="inactive">{t('networkIPs.inactiveLabel') || 'Inactive'}</option>
          </select>

          {/* VLAN filter */}
          {(stats.vlans || []).length > 0 && (
            <select value={filterVlan} onChange={e => setFilterVlan(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800/60 text-sm">
              <option value="">All VLANs</option>
              {(stats.vlans || []).map(v => <option key={v.vlan} value={v.vlan}>VLAN {v.vlan} ({v.count})</option>)}
            </select>
          )}

          {/* AD filter */}
          <select value={filterAD} onChange={e => setFilterAD(e.target.value)}
            className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800/60 text-sm">
            <option value="">{t('networkIPs.allSources') || 'All Sources'}</option>
            <option value="true">{t('networkIPs.adSynced') || 'AD Synced'}</option>
            <option value="false">{t('networkIPs.manual') || 'Manual'}</option>
          </select>

          <div className={`flex items-center gap-2 ${isRTL ? 'mr-auto' : 'ml-auto'}`}>
            {/* Sync from AD */}
            <button onClick={() => { setShowADModal(true); refetchAD(); }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-medium hover:bg-violet-700 transition shadow-lg shadow-violet-500/25">
              <FolderSync className="w-4 h-4" />
              <span className="hidden sm:inline">{t('networkIPs.syncFromAD') || 'Sync from AD'}</span>
            </button>
            {/* Refresh */}
            <button onClick={refresh}
              className={`p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-800 transition ${isLoading ? 'animate-pulse' : ''}`}>
              <RefreshCw className="w-4 h-4 text-slate-500" />
            </button>
            {/* Add */}
            <button onClick={openAdd}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition shadow-lg shadow-blue-500/25">
              <Plus className="w-4 h-4" />
              <span>{t('networkIPs.addIP')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── IP Cards ─────────────────────────────────────── */}
      <div className={`${GLASS} overflow-hidden shadow-sm`}>
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
          </div>
        ) : ips.length === 0 ? (
          <div className="text-center py-20">
            <Globe className="w-14 h-14 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <p className="text-slate-500 font-medium">{t('networkIPs.noIPs') || 'No IPs found'}</p>
            <p className="text-slate-400 text-sm mt-1">{t('networkIPs.addFirstIP') || 'Add your first IP or sync from AD'}</p>
          </div>
        ) : (
          <div className="p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {ips.map(ip => {
                const statusCfg = STATUS_CFG[ip.status] || STATUS_CFG.available;
                return (
                  <motion.div key={ip.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                    className="group relative bg-white dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-white/8 hover:border-blue-400/50 dark:hover:border-blue-500/40 hover:shadow-lg hover:shadow-blue-500/5 transition-all duration-200 overflow-hidden">

                    {/* Top accent bar */}
                    <div className={`h-0.5 w-full ${
                      ip.status === 'active' ? 'bg-emerald-400' :
                      ip.status === 'reserved' ? 'bg-amber-400' :
                      ip.status === 'inactive' ? 'bg-slate-300' : 'bg-sky-400'
                    }`} />

                    <div className="p-4">
                      {/* Header row */}
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className={`p-2 rounded-xl shrink-0 ${
                            ip.status === 'active' ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' :
                            ip.status === 'reserved' ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400' :
                            ip.status === 'inactive' ? 'bg-slate-100 dark:bg-slate-700/50 text-slate-400' :
                            'bg-sky-50 dark:bg-sky-500/10 text-sky-600 dark:text-sky-400'
                          }`}>
                            {DEVICE_ICONS[ip.device_type] || <Monitor className="w-4 h-4" />}
                          </div>
                          <div className="min-w-0">
                            <p className="font-mono text-sm font-bold text-slate-900 dark:text-white truncate">{ip.ip_address}</p>
                            {ip.mac_address && <p className="font-mono text-[9px] text-slate-400 truncate">{ip.mac_address}</p>}
                          </div>
                        </div>
                        <StatusBadge status={ip.status} lang={lang} />
                      </div>

                      {/* Hostname */}
                      {(ip.hostname || ip.computer_name) && (
                        <div className="flex items-center gap-1.5 mb-2">
                          <Server className="w-3 h-3 text-slate-400 shrink-0" />
                          <p className="text-xs text-slate-600 dark:text-slate-300 truncate font-medium">{ip.hostname || ip.computer_name}</p>
                        </div>
                      )}

                      {/* Device type + OS */}
                      {(ip.device_type || ip.os) && (
                        <div className="flex items-center gap-1.5 mb-2">
                          <Monitor className="w-3 h-3 text-slate-400 shrink-0" />
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{[ip.device_type, ip.os].filter(Boolean).join(' · ')}</p>
                        </div>
                      )}

                      {/* Assigned to */}
                      {(ip.employee_name || ip.assigned_to || ip.ad_username) && (
                        <div className="flex items-center gap-1.5 mb-2">
                          <User className="w-3 h-3 text-slate-400 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs text-slate-600 dark:text-slate-300 truncate">{ip.employee_name || ip.assigned_to}</p>
                            {ip.ad_username && <p className="text-[10px] text-slate-400 truncate">{ip.ad_username}</p>}
                          </div>
                        </div>
                      )}

                      {/* Department */}
                      {ip.department_name && (
                        <div className="flex items-center gap-1.5 mb-2">
                          <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{ip.department_name}</p>
                        </div>
                      )}

                      {/* Footer: VLAN + Source + Actions */}
                      <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100 dark:border-white/5">
                        <div className="flex items-center gap-1.5">
                          {ip.vlan && (
                            <span className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700/50 rounded text-[10px] font-mono font-semibold text-slate-600 dark:text-slate-300">
                              VLAN {ip.vlan}
                            </span>
                          )}
                          {ip.is_ad_synced
                            ? <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-violet-100 dark:bg-violet-500/10 text-violet-600 dark:text-violet-400 rounded-full text-[10px] font-semibold"><Shield className="w-2.5 h-2.5" /> AD</span>
                            : <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700/50 text-slate-500 rounded-full text-[10px] font-semibold"><Plus className="w-2.5 h-2.5" /> Manual</span>
                          }
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => openEdit(ip)}
                            className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-500/10 text-blue-600 dark:text-blue-400 transition">
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => { setDeleteId(ip.id); setShowDelModal(true); }}
                            className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 text-red-500 transition">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/5">
              <p className="text-xs text-slate-400">{ips.length} {t('networkIPs.records') || 'records'}</p>
            </div>
          </div>
        )}
      </div>

      {/* ── Add/Edit Modal ────────────────────────────────── */}
      <AnimatePresence>
        {showModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
            onClick={() => setShowModal(false)}>
            <motion.div initial={{ scale: 0.95, y: 10 }} animate={{ scale: 1, y: 0 }}
              className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
              onClick={e => e.stopPropagation()}>

              <div className="sticky top-0 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-white/10 px-6 py-4 flex items-center justify-between z-10">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {editing ? t('networkIPs.editIP') : t('networkIPs.addIPTitle')}
                </h2>
                <button onClick={() => setShowModal(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4" dir={isRTL ? 'rtl' : 'ltr'}>
                {/* Network Info */}
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{t('networkIPs.networkInfo') || 'Network'}</p>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    ['ip_address',  'IP Address *',   'text', ''],
                    ['hostname',    t('networkIPs.hostnameCol') || 'Hostname', 'text', ''],
                    ['subnet_mask', 'Subnet Mask',     'text', ''],
                    ['gateway',     'Gateway',         'text', ''],
                    ['vlan',        'VLAN',            'text', ''],
                    ['mac_address', 'MAC Address',     'text', ''],
                  ].map(([field, label, type]) => (
                    <FormField key={field} label={label} value={form[field]} type={type}
                      onChange={v => setForm(f => ({ ...f, [field]: v }))} />
                  ))}
                </div>

                {/* Assignment */}
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider pt-2">{t('networkIPs.assignmentInfo') || 'Assignment'}</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t('networkIPs.deviceType')}</label>
                    <select value={form.device_type} onChange={e => setForm(f => ({ ...f, device_type: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm">
                      <option value="">—</option>
                      {['Workstation','Server','Domain Controller','Router','Switch','Printer','Phone','Camera','Other'].map(d => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t('networkIPs.status')}</label>
                    <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm">
                      {Object.entries(STATUS_CFG).map(([k, v]) => (
                        <option key={k} value={k}>{lang === 'ar' ? v.label_ar : v.label_en}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t('networkIPs.employeeLabel') || 'Employee'}</label>
                    <select value={form.employee_id} onChange={e => setForm(f => ({ ...f, employee_id: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm">
                      <option value="">—</option>
                      {employees.map(e => <option key={e.id} value={e.id}>{e.full_name}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t('networkIPs.departmentCol') || 'Department'}</label>
                    <select value={form.department_id} onChange={e => setForm(f => ({ ...f, department_id: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm">
                      <option value="">—</option>
                      {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  </div>

                  <FormField label={t('networkIPs.assignedTo')} value={form.assigned_to}
                    onChange={v => setForm(f => ({ ...f, assigned_to: v }))} />
                  <FormField label={t('networkIPs.location')} value={form.location}
                    onChange={v => setForm(f => ({ ...f, location: v }))} />
                  <FormField label="OS" value={form.os} onChange={v => setForm(f => ({ ...f, os: v }))} />
                  <FormField label="AD Username" value={form.ad_username}
                    onChange={v => setForm(f => ({ ...f, ad_username: v }))} />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{t('networkIPs.notes')}</label>
                  <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm resize-none" />
                </div>
              </div>

              <div className="sticky bottom-0 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-white/10 px-6 py-4 flex justify-end gap-3">
                <button onClick={() => setShowModal(false)} className="px-4 py-2 rounded-xl text-sm font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 transition">
                  {t('networkIPs.cancel')}
                </button>
                <button onClick={handleSave} className="px-6 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition shadow-lg shadow-blue-500/25">
                  {editing ? t('networkIPs.update') : t('networkIPs.add')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── AD Sync Modal ─────────────────────────────────── */}
      <AnimatePresence>
        {showADModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
            onClick={() => setShowADModal(false)}>
            <motion.div initial={{ scale: 0.95, y: 10 }} animate={{ scale: 1, y: 0 }}
              className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[85vh] flex flex-col"
              onClick={e => e.stopPropagation()}>

              <div className="border-b border-slate-200 dark:border-white/10 px-6 py-4 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Shield className="w-5 h-5 text-violet-500" />
                    {t('networkIPs.syncFromAD') || 'Sync from Active Directory'}
                  </h2>
                  <p className="text-sm text-slate-500 mt-0.5">
                    {t('networkIPs.syncSubtitle') || 'Select computers to import. Already synced entries will be updated.'}
                  </p>
                </div>
                <button onClick={() => setShowADModal(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"><X className="w-5 h-5" /></button>
              </div>

              <div className="overflow-y-auto flex-1">
                {adLoading ? (
                  <div className="flex items-center justify-center py-16">
                    <div className="w-8 h-8 border-4 border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
                  </div>
                ) : adPreview.length === 0 ? (
                  <div className="text-center py-16">
                    <Shield className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <p className="text-slate-500">{t('networkIPs.noADComputers') || 'No AD computers with IP addresses found'}</p>
                    <p className="text-slate-400 text-sm mt-1">{t('networkIPs.runADSync') || 'Run an AD sync first from Active Directory settings'}</p>
                  </div>
                ) : (
                  <>
                    {/* select all bar */}
                    <div className="px-5 py-3 bg-slate-50 dark:bg-slate-700/30 border-b border-slate-200 dark:border-white/5 flex items-center gap-3">
                      <button onClick={toggleAllAD}
                        className={`w-5 h-5 rounded border-2 flex items-center justify-center transition ${adSelectedIds.length > 0 ? 'bg-violet-600 border-violet-600' : 'border-slate-300 dark:border-slate-500'}`}>
                        {adSelectedIds.length > 0 && <Check className="w-3 h-3 text-white" />}
                      </button>
                      <span className="text-xs text-slate-500">
                        {adSelectedIds.length > 0
                          ? `${adSelectedIds.length} ${t('networkIPs.selected') || 'selected'}`
                          : (t('networkIPs.selectAll') || 'Select all new')}
                      </span>
                      <span className={`${isRTL ? 'mr-auto' : 'ml-auto'} text-xs text-slate-400`}>
                        {adPreview.length} {t('networkIPs.computersFound') || 'computers found'}
                        {' · '}
                        {adPreview.filter(c => !c.existing_network_ip_id).length} {t('networkIPs.new') || 'new'}
                        {' · '}
                        {adPreview.filter(c => c.existing_network_ip_id).length} {t('networkIPs.existing') || 'existing'}
                      </span>
                    </div>

                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-white/5">
                          {['', 'Computer', 'IP', 'OS', 'User', 'Department', 'Status'].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                        {adPreview.map(comp => {
                          const isNew = !comp.existing_network_ip_id;
                          const isSelected = adSelectedIds.includes(comp.ad_computer_id);
                          return (
                            <tr key={comp.ad_computer_id}
                              className={`hover:bg-slate-50 dark:hover:bg-white/5 transition-colors cursor-pointer ${isSelected ? 'bg-violet-50 dark:bg-violet-500/5' : ''}`}
                              onClick={() => setAdSelectedIds(prev =>
                                isSelected ? prev.filter(id => id !== comp.ad_computer_id) : [...prev, comp.ad_computer_id]
                              )}>
                              <td className="px-4 py-3 w-10">
                                <div className={`w-4 h-4 rounded border-2 flex items-center justify-center transition ${isSelected ? 'bg-violet-600 border-violet-600' : 'border-slate-300 dark:border-slate-500'}`}>
                                  {isSelected && <Check className="w-2.5 h-2.5 text-white" />}
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <p className="text-sm font-medium text-slate-900 dark:text-white">{comp.computer_name}</p>
                                {comp.hostname && <p className="text-xs text-slate-400">{comp.hostname}</p>}
                              </td>
                              <td className="px-4 py-3 font-mono text-sm text-slate-700 dark:text-slate-200">{comp.ip_address}</td>
                              <td className="px-4 py-3 text-xs text-slate-500 max-w-[120px] truncate">{comp.os || '—'}</td>
                              <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-300">{comp.assigned_to || '—'}</td>
                              <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-300">{comp.department_name || '—'}</td>
                              <td className="px-4 py-3">
                                {isNew
                                  ? <span className="px-2 py-0.5 bg-emerald-100 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 rounded-full text-[10px] font-semibold">NEW</span>
                                  : <span className="px-2 py-0.5 bg-amber-100 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 rounded-full text-[10px] font-semibold">UPDATE</span>
                                }
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </>
                )}
              </div>

              <div className="border-t border-slate-200 dark:border-white/10 px-6 py-4 flex items-center justify-between">
                <p className="text-sm text-slate-500">
                  {adSelectedIds.length === 0
                    ? (t('networkIPs.syncAllHint') || 'Leave unchecked to sync all computers with IPs')
                    : `${adSelectedIds.length} ${t('networkIPs.selected') || 'selected'}`
                  }
                </p>
                <div className="flex gap-3">
                  <button onClick={() => setShowADModal(false)} className="px-4 py-2 rounded-xl text-sm font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 transition">
                    {t('networkIPs.cancel')}
                  </button>
                  <button onClick={handleADSync} disabled={syncing || adPreview.length === 0}
                    className="flex items-center gap-2 px-6 py-2 rounded-xl bg-violet-600 text-white text-sm font-medium hover:bg-violet-700 transition shadow-lg shadow-violet-500/25 disabled:opacity-50">
                    {syncing
                      ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> {t('networkIPs.syncing') || 'Syncing...'}</>
                      : <><FolderSync className="w-4 h-4" /> {adSelectedIds.length === 0 ? (t('networkIPs.syncAll') || 'Sync All') : (t('networkIPs.syncSelected') || 'Sync Selected')}</>
                    }
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Delete Modal ──────────────────────────────────── */}
      <AnimatePresence>
        {showDelModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            onClick={() => setShowDelModal(false)}>
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }}
              className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center"
              onClick={e => e.stopPropagation()}>
              <div className="w-14 h-14 rounded-full bg-red-100 dark:bg-red-500/10 flex items-center justify-center mx-auto mb-4">
                <Trash2 className="w-7 h-7 text-red-500" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">{t('networkIPs.deleteTitle')}</h3>
              <p className="text-sm text-slate-500 mt-1 mb-5">{t('networkIPs.confirmDelete')}</p>
              <div className="flex gap-3">
                <button onClick={() => setShowDelModal(false)}
                  className="flex-1 px-4 py-2.5 border border-slate-200 dark:border-slate-600 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-medium transition">
                  {t('networkIPs.cancelDelete')}
                </button>
                <button onClick={confirmDelete}
                  className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-xl hover:bg-red-700 text-sm font-medium transition shadow-lg shadow-red-500/25">
                  {t('networkIPs.yesDelete')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// ── Helper: FormField ─────────────────────────────────────────────────────────
function FormField({ label, value, onChange, type = 'text', placeholder = '' }) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{label}</label>
      <input type={type} value={value || ''} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition" />
    </div>
  );
}

export default NetworkIPs;

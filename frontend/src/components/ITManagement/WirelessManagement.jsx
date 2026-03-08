import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { toast, Toaster } from 'react-hot-toast';
import { useLang } from '../../contexts/LanguageContext';
import PageHeader from '../PageHeader';
import { FiWifi, FiActivity, FiClock, FiSettings, FiRadio, FiRefreshCw, FiSearch, FiSmartphone, FiMonitor, FiAlertTriangle, FiDownload, FiUpload, FiCpu, FiDatabase, FiTrendingUp, FiX } from 'react-icons/fi';

const API_URL = `${window.location.protocol}//${window.location.hostname}:3000/api`;
const authHeaders = () => ({ 'Content-Type': 'application/json' });

function formatUptime(seconds) {
  if (!seconds) return '—';
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(i > 1 ? 1 : 0)} ${sizes[i]}`;
}

function SignalIndicator({ level }) {
  if (level == null || level === 0) return <span className="text-gray-400 text-xs">—</span>;
  const strength = level >= 60 ? 4 : level >= 40 ? 3 : level >= 20 ? 2 : 1;
  const color = strength === 4 ? 'emerald' : strength === 3 ? 'teal' : strength === 2 ? 'amber' : 'red';
  const bars = Array.from({ length: 4 }).map((_, i) => (
    <div key={i} className={`w-1 rounded-sm ${i < strength ? `bg-${color}-500` : 'bg-gray-200'}`} style={{ height: `${(i + 1) * 25}%` }} />
  ));
  return (
    <div className="flex items-end gap-[2px] h-3.5" title={`Signal: ${level}`}>
      {bars}
      <span className={`font-mono text-[10px] font-bold text-${color}-500 ms-1.5`}>{level}%</span>
    </div>
  );
}

function StatusBadge({ status }) {
  const isOnline = status === 'connected' || status === 'online' || status === 1 || status === '1';
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${isOnline ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60' : 'bg-red-50 text-red-600 border border-red-200/60'}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
      {isOnline ? 'Online' : 'Offline'}
    </span>
  );
}

function UsageBar({ value, max = 100, color = 'teal' }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  const barColor = pct > 80 ? 'bg-red-500' : pct > 60 ? 'bg-amber-500' : `bg-${color}-500`;
  return (
    <div className="flex items-center gap-2 min-w-[80px]">
      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full ${barColor} rounded-full transition-all`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-[10px] font-mono font-bold text-gray-500 w-8 text-end">{pct}%</span>
    </div>
  );
}

function MiniCard({ icon, label, value, sub, color = 'teal' }) {
  return (
    <div className={`bg-${color}-50 border border-${color}-100 rounded-xl p-4`}>
      <div className="flex items-center gap-2 mb-1.5">
        <div className={`text-${color}-500`}>{icon}</div>
        <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">{label}</span>
      </div>
      <div className="text-xl font-extrabold text-gray-800">{value}</div>
      {sub && <div className="text-[11px] text-gray-400 mt-0.5">{sub}</div>}
    </div>
  );
}

// ── MAC Lookup Modal ──
function MacLookupModal({ mac, onClose, apiFetch, t }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiFetch(`/omada/client-history/${encodeURIComponent(mac)}`);
        setData(res);
      } catch (e) { toast.error(e.message); }
      finally { setLoading(false); }
    })();
  }, [mac, apiFetch]);

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[80vh] overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
          <div>
            <h3 className="text-sm font-bold text-gray-900">{t('wireless.mac_history')}</h3>
            <p className="text-xs font-mono text-gray-400 mt-0.5">{mac}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors"><FiX size={18} /></button>
        </div>
        <div className="p-6 overflow-y-auto max-h-[calc(80vh-80px)]">
          {loading ? (
            <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" /></div>
          ) : !data ? (
            <p className="text-gray-400 text-sm text-center py-8">{t('wireless.no_history')}</p>
          ) : (
            <div className="space-y-4">
              {data.current && (
                <div className="bg-teal-50 border border-teal-100 rounded-xl p-4">
                  <h4 className="text-xs font-bold text-teal-700 uppercase mb-2">{t('wireless.current_state')}</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                    <div><span className="text-gray-500">{t('wireless.client_name')}:</span> <span className="font-semibold ms-1">{data.current.hostname || '—'}</span></div>
                    <div><span className="text-gray-500">IP:</span> <span className="font-mono ms-1">{data.current.ip_address || '—'}</span></div>
                    <div><span className="text-gray-500">SSID:</span> <span className="font-semibold ms-1">{data.current.ssid || '—'}</span></div>
                    <div><span className="text-gray-500">AP:</span> <span className="ms-1">{data.current.ap_name || '—'}</span></div>
                    <div><span className="text-gray-500">{t('wireless.download')}:</span> <span className="font-bold text-blue-600 ms-1">{formatBytes(data.current.traffic_down)}</span></div>
                    <div><span className="text-gray-500">{t('wireless.upload')}:</span> <span className="font-bold text-purple-600 ms-1">{formatBytes(data.current.traffic_up)}</span></div>
                  </div>
                </div>
              )}
              {data.history?.length > 0 ? (
                <div>
                  <h4 className="text-xs font-bold text-gray-500 uppercase mb-2">{t('wireless.connection_log')} ({data.history.length})</h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-gray-100">
                          <th className="text-start py-2 px-2 text-gray-400 font-bold">{t('wireless.time')}</th>
                          <th className="text-start py-2 px-2 text-gray-400 font-bold">AP</th>
                          <th className="text-start py-2 px-2 text-gray-400 font-bold">SSID</th>
                          <th className="text-start py-2 px-2 text-gray-400 font-bold">IP</th>
                          <th className="text-start py-2 px-2 text-gray-400 font-bold">{t('wireless.signal')}</th>
                          <th className="text-start py-2 px-2 text-gray-400 font-bold">{t('wireless.download')}</th>
                          <th className="text-start py-2 px-2 text-gray-400 font-bold">{t('wireless.upload')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {data.history.map((h, i) => (
                          <tr key={i} className="hover:bg-gray-50/50">
                            <td className="py-2 px-2 font-mono text-gray-500">{new Date(h.seen_at).toLocaleString()}</td>
                            <td className="py-2 px-2 text-gray-700">{h.ap_name || '—'}</td>
                            <td className="py-2 px-2 text-gray-600">{h.ssid || '—'}</td>
                            <td className="py-2 px-2 font-mono text-gray-500">{h.ip_address || '—'}</td>
                            <td className="py-2 px-2">{h.signal_level || 0}%</td>
                            <td className="py-2 px-2 font-mono text-blue-600">{formatBytes(h.traffic_down)}</td>
                            <td className="py-2 px-2 font-mono text-purple-600">{formatBytes(h.traffic_up)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <p className="text-gray-400 text-sm text-center py-4">{t('wireless.no_history')}</p>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

export default function WirelessManagement() {
  const { t, lang } = useLang();
  const navigate = useNavigate();
  const isRTL = lang === 'ar';

  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [aps, setAps] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterActive, setFilterActive] = useState('all');
  const [macLookup, setMacLookup] = useState('');
  const [selectedMac, setSelectedMac] = useState(null);

  const apiFetch = useCallback(async (path, opts = {}) => {
    const res = await fetch(`${API_URL}${path}`, { credentials: 'include', headers: authHeaders(), ...opts });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || err.message || `HTTP ${res.status}`);
    }
    return res.json();
  }, []);

  const fetchStats = useCallback(async () => {
    try { setStats(await apiFetch('/omada/stats')); } catch (e) { console.error(e); }
  }, [apiFetch]);

  const fetchDashboard = useCallback(async () => {
    try { setDashboard(await apiFetch('/omada/dashboard')); } catch (e) { console.error(e); }
  }, [apiFetch]);

  const fetchAPs = useCallback(async () => {
    setLoading(true);
    try { setAps((await apiFetch('/omada/aps')).aps || []); } catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  }, [apiFetch]);

  const fetchClients = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterActive !== 'all') params.set('active', filterActive === 'active' ? 'true' : 'false');
      if (searchQuery) params.set('search', searchQuery);
      setClients((await apiFetch(`/omada/clients?${params}`)).clients || []);
    } catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  }, [apiFetch, filterActive, searchQuery]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      await apiFetch('/omada/sync', { method: 'POST' });
      toast.success(t('wireless.sync_success'));
      await Promise.all([fetchStats(), fetchDashboard(), fetchAPs(), fetchClients()]);
    } catch (e) { toast.error(e.message || t('wireless.sync_failed')); }
    finally { setSyncing(false); }
  };

  const handleMacSearch = () => {
    const mac = macLookup.trim();
    if (mac.length >= 6) setSelectedMac(mac);
  };

  useEffect(() => { fetchStats(); fetchDashboard(); }, [fetchStats, fetchDashboard]);

  useEffect(() => {
    if (activeTab === 'aps') fetchAPs();
    else if (activeTab === 'clients') fetchClients();
    else if (activeTab === 'dashboard') fetchDashboard();
  }, [activeTab, fetchAPs, fetchClients, fetchDashboard]);

  useEffect(() => {
    if (activeTab === 'clients') fetchClients();
  }, [filterActive, searchQuery, fetchClients, activeTab]);

  // Auto-refresh stats every 30s
  useEffect(() => {
    const iv = setInterval(fetchStats, 30000);
    return () => clearInterval(iv);
  }, [fetchStats]);

  const tabs = [
    { id: 'dashboard', label: t('wireless.tab_dashboard'), icon: <FiTrendingUp size={14} /> },
    { id: 'aps', label: t('wireless.tab_aps'), icon: <FiRadio size={14} /> },
    { id: 'clients', label: t('wireless.tab_clients'), icon: <FiSmartphone size={14} /> },
    { id: 'lookup', label: t('wireless.tab_lookup'), icon: <FiSearch size={14} /> },
  ];

  const statCards = stats ? [
    { label: t('wireless.total_aps'), value: stats.total_aps ?? 0, sub: `${stats.online_aps ?? 0} ${t('wireless.online')}`, color: 'from-teal-500 to-emerald-600', icon: <FiRadio size={24} strokeWidth={1.5} /> },
    { label: t('wireless.total_clients'), value: stats.total_clients ?? 0, sub: `${stats.active_clients ?? 0} ${t('wireless.active')}`, color: 'from-cyan-500 to-teal-500', icon: <FiActivity size={24} strokeWidth={1.5} /> },
    { label: t('wireless.total_bandwidth'), value: formatBytes(stats.total_bandwidth ?? 0), sub: `↓${formatBytes(stats.total_download ?? 0)} ↑${formatBytes(stats.total_upload ?? 0)}`, color: 'from-violet-500 to-purple-600', icon: <FiTrendingUp size={24} strokeWidth={1.5} /> },
    { label: t('wireless.last_sync'), value: stats.last_sync_at ? new Date(stats.last_sync_at).toLocaleTimeString() : '—', sub: stats.last_sync_at ? new Date(stats.last_sync_at).toLocaleDateString() : t('wireless.never_synced'), color: 'from-indigo-500 to-purple-600', icon: <FiClock size={24} strokeWidth={1.5} /> },
  ] : [];

  return (
    <div className="p-6 space-y-6 max-w-[1400px] mx-auto" dir={isRTL ? 'rtl' : 'ltr'}>
      <Toaster position="top-center" />

      <PageHeader title={t('wireless.title')} subtitle={t('wireless.subtitle')} icon={<FiWifi className="w-7 h-7" />}>
        <div className="flex items-center gap-2">
          {stats?.last_sync_status === 'success' && (
            <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200/60">Auto-Sync ON</span>
          )}
          <button onClick={handleSync} disabled={syncing}
            className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-teal-500 to-emerald-600 text-white rounded-xl font-bold text-sm hover:opacity-90 hover:shadow-lg hover:shadow-teal-500/25 disabled:opacity-60 transition-all border border-teal-400/20">
            <FiRefreshCw className={syncing ? 'animate-spin' : ''} />
            {syncing ? t('wireless.syncing') : t('wireless.sync_btn')}
          </button>
        </div>
      </PageHeader>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {statCards.map((card, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
              className={`relative overflow-hidden bg-gradient-to-br ${card.color} rounded-2xl p-6 text-white shadow-lg border border-white/10`}>
              <div className="absolute -right-4 -top-4 opacity-10 pointer-events-none transform rotate-12 scale-150">{card.icon}</div>
              <div className="flex items-start justify-between">
                <div className="min-w-0">
                  <div className="text-3xl font-extrabold tracking-tight">{card.value}</div>
                  <div className="text-sm font-semibold opacity-90 mt-1">{card.label}</div>
                  <div className="text-[11px] font-medium opacity-80 mt-1.5 bg-black/10 inline-block px-2.5 py-0.5 rounded-full backdrop-blur-sm truncate max-w-full">{card.sub}</div>
                </div>
                <div className="w-12 h-12 shrink-0 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm border border-white/20 shadow-inner">{card.icon}</div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="flex border-b border-gray-100 bg-gray-50/50 overflow-x-auto">
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`relative px-5 py-4 text-sm font-bold transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === tab.id ? 'text-teal-700 bg-white' : 'text-gray-500 hover:text-gray-800 hover:bg-gray-100/50'}`}>
              {tab.icon} {tab.label}
              {activeTab === tab.id && <motion.div layoutId="wirelessTabIndicator" className="absolute bottom-0 left-0 right-0 h-0.5 bg-teal-500" />}
            </button>
          ))}
        </div>

        <div className="p-6">
          <AnimatePresence mode="wait">
            {/* ── DASHBOARD ── */}
            {activeTab === 'dashboard' && (
              <motion.div key="dashboard" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {!dashboard ? (
                  <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" /></div>
                ) : (
                  <div className="space-y-6">
                    {/* Controller Info */}
                    {stats && (
                      <div className="bg-teal-50 border border-teal-100 rounded-xl p-5">
                        <h3 className="text-sm font-bold text-teal-700 mb-3">{t('wireless.controller_info')}</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
                          <div><span className="text-gray-500">{t('wireless.controller_url')}:</span> <span className="font-mono text-gray-800 ms-1 text-xs">{stats.controller_url || '—'}</span></div>
                          <div><span className="text-gray-500">{t('wireless.site_name')}:</span> <span className="font-semibold text-gray-800 ms-1">{stats.site_name || stats.sites?.[0]?.site_name || '—'}</span></div>
                          <div><span className="text-gray-500">{t('wireless.aps_online')}:</span> <span className="font-bold text-emerald-600 ms-1">{stats.online_aps ?? 0} / {stats.total_aps ?? 0}</span></div>
                          <div><span className="text-gray-500">{t('wireless.clients_active')}:</span> <span className="font-bold text-teal-600 ms-1">{stats.active_clients ?? 0} / {stats.total_clients ?? 0}</span></div>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Top Bandwidth Clients */}
                      <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm">
                        <div className="px-5 py-3 border-b border-gray-100 bg-gradient-to-r from-violet-50 to-purple-50">
                          <h3 className="text-sm font-bold text-violet-700 flex items-center gap-2">
                            <FiTrendingUp size={16} /> {t('wireless.top_bandwidth')}
                          </h3>
                        </div>
                        <div className="p-4">
                          {dashboard.top_bandwidth?.length > 0 ? (
                            <div className="space-y-2">
                              {dashboard.top_bandwidth.slice(0, 8).map((c, i) => {
                                const total = +(c.total_traffic || 0);
                                const maxTraffic = +(dashboard.top_bandwidth[0]?.total_traffic || 1);
                                return (
                                  <div key={i} className="flex items-center gap-3 group cursor-pointer hover:bg-gray-50 rounded-lg p-2 -mx-2 transition-colors"
                                    onClick={() => setSelectedMac(c.mac)}>
                                    <span className="text-[10px] font-extrabold text-gray-300 w-5 text-center">{i + 1}</span>
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center justify-between">
                                        <span className="text-xs font-semibold text-gray-700 truncate">{c.hostname || c.mac}</span>
                                        <span className="text-xs font-bold text-violet-600">{formatBytes(total)}</span>
                                      </div>
                                      <div className="h-1 bg-gray-100 rounded-full mt-1 overflow-hidden">
                                        <div className="h-full bg-gradient-to-r from-violet-500 to-purple-500 rounded-full" style={{ width: `${(total / maxTraffic * 100)}%` }} />
                                      </div>
                                      <div className="flex justify-between mt-0.5">
                                        <span className="text-[10px] text-blue-500">↓{formatBytes(c.traffic_down)}</span>
                                        <span className="text-[10px] text-purple-500">↑{formatBytes(c.traffic_up)}</span>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <p className="text-gray-400 text-xs text-center py-6">{t('wireless.no_data')}</p>
                          )}
                        </div>
                      </div>

                      {/* AP Load Distribution */}
                      <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm">
                        <div className="px-5 py-3 border-b border-gray-100 bg-gradient-to-r from-teal-50 to-emerald-50">
                          <h3 className="text-sm font-bold text-teal-700 flex items-center gap-2">
                            <FiRadio size={16} /> {t('wireless.ap_load')}
                          </h3>
                        </div>
                        <div className="p-4">
                          {dashboard.ap_load?.length > 0 ? (
                            <div className="space-y-3">
                              {dashboard.ap_load.map((ap, i) => {
                                const isOnline = ap.status === 1;
                                return (
                                  <div key={i} className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 transition-colors">
                                    <div className={`w-2 h-2 rounded-full flex-shrink-0 ${isOnline ? 'bg-emerald-500' : 'bg-red-400'}`} />
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center justify-between">
                                        <span className="text-xs font-semibold text-gray-700 truncate">{ap.name || ap.mac}</span>
                                        <span className="text-xs font-bold text-teal-600">{ap.clients_count} {t('wireless.clients_count')}</span>
                                      </div>
                                      <div className="flex gap-4 mt-1.5">
                                        <div className="flex-1">
                                          <span className="text-[10px] text-gray-400">CPU</span>
                                          <UsageBar value={ap.cpu_used} />
                                        </div>
                                        <div className="flex-1">
                                          <span className="text-[10px] text-gray-400">MEM</span>
                                          <UsageBar value={ap.mem_used} color="cyan" />
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <p className="text-gray-400 text-xs text-center py-6">{t('wireless.no_data')}</p>
                          )}
                        </div>
                      </div>

                      {/* Traffic per AP */}
                      <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm">
                        <div className="px-5 py-3 border-b border-gray-100 bg-gradient-to-r from-blue-50 to-indigo-50">
                          <h3 className="text-sm font-bold text-blue-700 flex items-center gap-2">
                            <FiActivity size={16} /> {t('wireless.traffic_by_ap')}
                          </h3>
                        </div>
                        <div className="p-4">
                          {dashboard.traffic_by_ap?.length > 0 ? (
                            <div className="space-y-2">
                              {dashboard.traffic_by_ap.map((ap, i) => (
                                <div key={i} className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50 transition-colors">
                                  <div className="flex items-center gap-2">
                                    <FiRadio size={12} className="text-blue-400" />
                                    <span className="text-xs font-semibold text-gray-700">{ap.ap_name || ap.ap_mac}</span>
                                    <span className="text-[10px] text-gray-400">({ap.clients} {t('wireless.clients_count')})</span>
                                  </div>
                                  <div className="flex gap-3">
                                    <span className="text-[10px] font-mono text-blue-600 flex items-center gap-1"><FiDownload size={10} />{formatBytes(ap.total_down)}</span>
                                    <span className="text-[10px] font-mono text-purple-600 flex items-center gap-1"><FiUpload size={10} />{formatBytes(ap.total_up)}</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-gray-400 text-xs text-center py-6">{t('wireless.no_data')}</p>
                          )}
                        </div>
                      </div>

                      {/* Weak Signal Clients */}
                      <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm">
                        <div className="px-5 py-3 border-b border-gray-100 bg-gradient-to-r from-amber-50 to-orange-50">
                          <h3 className="text-sm font-bold text-amber-700 flex items-center gap-2">
                            <FiAlertTriangle size={16} /> {t('wireless.weak_signal')}
                          </h3>
                        </div>
                        <div className="p-4">
                          {dashboard.weak_signal?.length > 0 ? (
                            <div className="space-y-2">
                              {dashboard.weak_signal.map((c, i) => (
                                <div key={i} className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                                  onClick={() => setSelectedMac(c.mac)}>
                                  <div className="min-w-0 flex-1">
                                    <span className="text-xs font-semibold text-gray-700">{c.hostname || c.mac}</span>
                                    <span className="text-[10px] text-gray-400 ms-2">→ {c.ap_name || '—'}</span>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <div className={`w-2 h-2 rounded-full ${c.signal_level < 10 ? 'bg-red-500' : 'bg-amber-500'}`} />
                                    <span className={`text-xs font-bold ${c.signal_level < 10 ? 'text-red-600' : 'text-amber-600'}`}>{c.signal_level}%</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="text-center py-6">
                              <span className="text-2xl">✅</span>
                              <p className="text-gray-400 text-xs mt-2">{t('wireless.no_weak_signal')}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-gray-400 text-center">{t('wireless.auto_sync_hint')}</p>
                  </div>
                )}
              </motion.div>
            )}

            {/* ── APs ── */}
            {activeTab === 'aps' && (
              <motion.div key="aps" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {loading ? (
                  <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" /></div>
                ) : aps.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-4xl mb-3">📡</p>
                    <p className="text-gray-500 text-sm">{t('wireless.no_aps')}</p>
                    <button onClick={handleSync} className="mt-3 text-teal-600 text-sm font-semibold hover:underline">{t('wireless.sync_btn')}</button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-100">
                          <th className="text-start py-3 px-3 text-xs font-bold text-gray-400 uppercase tracking-wider">{t('wireless.ap_name')}</th>
                          <th className="text-start py-3 px-3 text-xs font-bold text-gray-400 uppercase tracking-wider">{t('wireless.ap_ip')}</th>
                          <th className="text-start py-3 px-3 text-xs font-bold text-gray-400 uppercase tracking-wider">{t('wireless.ap_model')}</th>
                          <th className="text-start py-3 px-3 text-xs font-bold text-gray-400 uppercase tracking-wider">{t('wireless.ap_status')}</th>
                          <th className="text-start py-3 px-3 text-xs font-bold text-gray-400 uppercase tracking-wider">{t('wireless.ap_clients')}</th>
                          <th className="text-start py-3 px-3 text-xs font-bold text-gray-400 uppercase tracking-wider">CPU</th>
                          <th className="text-start py-3 px-3 text-xs font-bold text-gray-400 uppercase tracking-wider">MEM</th>
                          <th className="text-start py-3 px-3 text-xs font-bold text-gray-400 uppercase tracking-wider">{t('wireless.ap_site')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {aps.map((ap, i) => (
                          <tr key={ap.id || i} className="hover:bg-gray-50/50 transition-colors">
                            <td className="py-3 px-3">
                              <div className="font-semibold text-gray-800">{ap.name || '—'}</div>
                              <div className="text-xs text-gray-400 font-mono">{ap.mac || ''}</div>
                            </td>
                            <td className="py-3 px-3 font-mono text-gray-600 text-xs">{ap.ip_address || '—'}</td>
                            <td className="py-3 px-3 text-gray-600 text-xs">{ap.model || '—'}</td>
                            <td className="py-3 px-3"><StatusBadge status={ap.status} /></td>
                            <td className="py-3 px-3 font-bold text-teal-600">{ap.clients_count ?? 0}</td>
                            <td className="py-3 px-3"><UsageBar value={ap.cpu_used} /></td>
                            <td className="py-3 px-3"><UsageBar value={ap.mem_used} color="cyan" /></td>
                            <td className="py-3 px-3 text-xs text-gray-500">{ap.site_name || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </motion.div>
            )}

            {/* ── Clients ── */}
            {activeTab === 'clients' && (
              <motion.div key="clients" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <div className="flex flex-wrap items-center gap-3 mb-4">
                  <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                    placeholder={t('wireless.search_clients')} dir="ltr"
                    className="border border-gray-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 w-64" />
                  <div className="flex rounded-xl overflow-hidden border border-gray-200">
                    {['all', 'active', 'inactive'].map(f => (
                      <button key={f} onClick={() => setFilterActive(f)}
                        className={`px-4 py-2 text-xs font-semibold transition-colors ${filterActive === f ? 'bg-teal-500 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}>
                        {t(`wireless.filter_${f}`)}
                      </button>
                    ))}
                  </div>
                  <span className="text-xs text-gray-400 ms-auto">{clients.length} {t('wireless.clients_count')}</span>
                </div>

                {loading ? (
                  <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" /></div>
                ) : clients.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-4xl mb-3">💻</p>
                    <p className="text-gray-500 text-sm">{t('wireless.no_clients')}</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-100">
                          <th className="text-start py-3 px-2 text-xs font-bold text-gray-400 uppercase tracking-wider">{t('wireless.client_name')}</th>
                          <th className="text-start py-3 px-2 text-xs font-bold text-gray-400 uppercase tracking-wider">{t('wireless.client_ip')}</th>
                          <th className="text-start py-3 px-2 text-xs font-bold text-gray-400 uppercase tracking-wider">{t('wireless.client_ssid')}</th>
                          <th className="text-start py-3 px-2 text-xs font-bold text-gray-400 uppercase tracking-wider">{t('wireless.client_ap')}</th>
                          <th className="text-start py-3 px-2 text-xs font-bold text-gray-400 uppercase tracking-wider">{t('wireless.signal')}</th>
                          <th className="text-start py-3 px-2 text-xs font-bold text-gray-400 uppercase tracking-wider">{t('wireless.download')}</th>
                          <th className="text-start py-3 px-2 text-xs font-bold text-gray-400 uppercase tracking-wider">{t('wireless.upload')}</th>
                          <th className="text-start py-3 px-2 text-xs font-bold text-gray-400 uppercase tracking-wider">{t('wireless.client_status')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {clients.map((c, i) => (
                          <tr key={c.id || i} className="hover:bg-gray-50/50 transition-colors cursor-pointer" onClick={() => setSelectedMac(c.mac)}>
                            <td className="py-3 px-2">
                              <div className="font-semibold text-gray-800">{c.hostname || c.name || '—'}</div>
                              <div className="text-xs text-gray-400 font-mono">{c.mac || ''}</div>
                            </td>
                            <td className="py-3 px-2 font-mono text-gray-600 text-xs">{c.ip_address || '—'}</td>
                            <td className="py-3 px-2 text-gray-600 text-xs">{c.ssid || '—'}</td>
                            <td className="py-3 px-2 text-gray-600 text-xs">{c.ap_name || '—'}</td>
                            <td className="py-3 px-2"><SignalIndicator level={c.signal_level} /></td>
                            <td className="py-3 px-2 font-mono text-xs text-blue-600">{formatBytes(c.traffic_down)}</td>
                            <td className="py-3 px-2 font-mono text-xs text-purple-600">{formatBytes(c.traffic_up)}</td>
                            <td className="py-3 px-2">
                              <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${c.active ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
                                {c.active ? t('wireless.connected') : t('wireless.disconnected')}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </motion.div>
            )}

            {/* ── MAC Lookup ── */}
            {activeTab === 'lookup' && (
              <motion.div key="lookup" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <div className="max-w-lg mx-auto py-8">
                  <div className="text-center mb-6">
                    <FiSearch size={40} className="text-teal-400 mx-auto mb-3" />
                    <h3 className="text-lg font-bold text-gray-800">{t('wireless.mac_lookup_title')}</h3>
                    <p className="text-sm text-gray-400 mt-1">{t('wireless.mac_lookup_desc')}</p>
                  </div>
                  <div className="flex gap-2">
                    <input type="text" value={macLookup}
                      onChange={e => setMacLookup(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleMacSearch()}
                      placeholder="AA-BB-CC-DD-EE-FF" dir="ltr"
                      className="flex-1 border border-gray-200 rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-400 text-center" />
                    <button onClick={handleMacSearch}
                      className="px-6 py-3 bg-gradient-to-r from-teal-500 to-emerald-600 text-white rounded-xl font-bold text-sm hover:opacity-90 transition-all">
                      {t('wireless.search')}
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* MAC History Modal */}
      {selectedMac && (
        <MacLookupModal mac={selectedMac} onClose={() => setSelectedMac(null)} apiFetch={apiFetch} t={t} />
      )}
    </div>
  );
}

import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { toast, Toaster } from 'react-hot-toast';
import { useLang } from '../../contexts/LanguageContext';
import PageHeader from '../PageHeader';
import { FiWifi, FiActivity, FiClock, FiSettings, FiRadio, FiRefreshCw, FiSearch, FiSmartphone, FiMonitor } from 'react-icons/fi';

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

function SignalBar({ rssi }) {
  if (rssi == null) return <span className="text-gray-400 text-xs">—</span>;
  const level = rssi >= -50 ? 4 : rssi >= -65 ? 3 : rssi >= -75 ? 2 : 1;
  const color = level === 4 ? 'text-emerald-500' : level === 3 ? 'text-teal-500' : level === 2 ? 'text-amber-500' : 'text-red-400';
  const bars = Array.from({ length: 4 }).map((_, i) => (
    <div key={i} className={`w-1 rounded-sm ${i < level ? (level === 4 ? 'bg-emerald-500' : level === 3 ? 'bg-teal-500' : level === 2 ? 'bg-amber-500' : 'bg-red-400') : 'bg-gray-200'}`} style={{ height: `${(i + 1) * 25}%` }} />
  ));
  return (
    <div className="flex items-end gap-[2px] h-3.5" title={`${rssi} dBm`}>
      {bars}
      <span className={`font-mono text-[10px] font-bold ${color} ms-1.5`}>{rssi} dBm</span>
    </div>
  );
}

function StatusBadge({ status }) {
  const isOnline = status === 'connected' || status === 'online';
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${isOnline ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60' : 'bg-red-50 text-red-600 border border-red-200/60'}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
      {isOnline ? 'Online' : 'Offline'}
    </span>
  );
}

export default function WirelessManagement() {
  const { t, lang } = useLang();
  const navigate = useNavigate();
  const isRTL = lang === 'ar';

  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [aps, setAps] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterActive, setFilterActive] = useState('all');

  const apiFetch = useCallback(async (path, opts = {}) => {
    const res = await fetch(`${API_URL}${path}`, { credentials: 'include', headers: authHeaders(), ...opts });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || err.message || `HTTP ${res.status}`);
    }
    return res.json();
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const data = await apiFetch('/omada/stats');
      setStats(data);
    } catch (e) { console.error(e); }
  }, [apiFetch]);

  const fetchAPs = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/omada/aps');
      setAps(data.aps || []);
    } catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  }, [apiFetch]);

  const fetchClients = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterActive !== 'all') params.set('active', filterActive === 'active' ? 'true' : 'false');
      if (searchQuery) params.set('search', searchQuery);
      const data = await apiFetch(`/omada/clients?${params}`);
      setClients(data.clients || []);
    } catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  }, [apiFetch, filterActive, searchQuery]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      await apiFetch('/omada/sync', { method: 'POST' });
      toast.success(t('wireless.sync_success'));
      await Promise.all([fetchStats(), fetchAPs(), fetchClients()]);
    } catch (e) { toast.error(e.message || t('wireless.sync_failed')); }
    finally { setSyncing(false); }
  };

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    if (activeTab === 'aps') fetchAPs();
    else if (activeTab === 'clients') fetchClients();
  }, [activeTab, fetchAPs, fetchClients]);

  useEffect(() => {
    if (activeTab === 'clients') fetchClients();
  }, [filterActive, searchQuery, fetchClients, activeTab]);

  const tabs = [
    { id: 'overview', label: t('wireless.tab_overview') },
    { id: 'aps', label: t('wireless.tab_aps') },
    { id: 'clients', label: t('wireless.tab_clients') },
  ];

  const statCards = stats ? [
    { label: t('wireless.total_aps'), value: stats.total_aps ?? 0, sub: `${stats.online_aps ?? 0} ${t('wireless.online')}`, color: 'from-teal-500 to-emerald-600', icon: <FiRadio size={24} strokeWidth={1.5} /> },
    { label: t('wireless.total_clients'), value: stats.total_clients ?? 0, sub: `${stats.active_clients ?? 0} ${t('wireless.active')}`, color: 'from-cyan-500 to-teal-500', icon: <FiActivity size={24} strokeWidth={1.5} /> },
    { label: t('wireless.last_sync'), value: stats.last_sync_at ? new Date(stats.last_sync_at).toLocaleTimeString() : '—', sub: stats.last_sync_at ? new Date(stats.last_sync_at).toLocaleDateString() : t('wireless.never_synced'), color: 'from-indigo-500 to-purple-600', icon: <FiClock size={24} strokeWidth={1.5} /> },
    { label: t('wireless.controller'), value: stats.controller_url ? t('wireless.configured') : t('wireless.not_configured'), sub: stats.controller_url || '—', color: stats.controller_url ? 'from-emerald-500 to-teal-600' : 'from-slate-400 to-slate-500', icon: <FiSettings size={24} strokeWidth={1.5} /> },
  ] : [];

  return (
    <div className="p-6 space-y-6 max-w-[1400px] mx-auto" dir={isRTL ? 'rtl' : 'ltr'}>
      <Toaster position="top-center" />

      <PageHeader
        title={t('wireless.title')}
        subtitle={t('wireless.subtitle')}
        icon={<FiWifi className="w-7 h-7" />}
      >
        <button
          onClick={handleSync}
          disabled={syncing}
          className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-teal-500 to-emerald-600 text-white rounded-xl font-bold text-sm hover:opacity-90 hover:shadow-lg hover:shadow-teal-500/25 disabled:opacity-60 transition-all border border-teal-400/20"
        >
          <FiRefreshCw className={syncing ? 'animate-spin' : ''} />
          {syncing ? t('wireless.syncing') : t('wireless.sync_btn')}
        </button>
      </PageHeader>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {statCards.map((card, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.07 }}
              className={`relative overflow-hidden bg-gradient-to-br ${card.color} rounded-2xl p-6 text-white shadow-lg border border-white/10`}
            >
              <div className="absolute -right-4 -top-4 opacity-10 pointer-events-none transform rotate-12 scale-150">
                {card.icon}
              </div>
              <div className="flex items-start justify-between">
                <div className="min-w-0">
                  <div className="text-3xl font-extrabold tracking-tight">{card.value}</div>
                  <div className="text-sm font-semibold opacity-90 mt-1">{card.label}</div>
                  <div className="text-[11px] font-medium opacity-80 mt-1.5 bg-black/10 inline-block px-2.5 py-0.5 rounded-full backdrop-blur-sm truncate max-w-full">{card.sub}</div>
                </div>
                <div className="w-12 h-12 shrink-0 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm border border-white/20 shadow-inner">
                  {card.icon}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="flex border-b border-gray-100 bg-gray-50/50">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative px-6 py-4 text-sm font-bold transition-all ${activeTab === tab.id ? 'text-teal-700 bg-white' : 'text-gray-500 hover:text-gray-800 hover:bg-gray-100/50'}`}
            >
              {tab.label}
              {activeTab === tab.id && (
                <motion.div layoutId="wirelessTabIndicator" className="absolute bottom-0 left-0 right-0 h-0.5 bg-teal-500" />
              )}
            </button>
          ))}
        </div>

        <div className="p-6">
          <AnimatePresence mode="wait">
            {/* ── OVERVIEW ── */}
            {activeTab === 'overview' && (
              <motion.div key="overview" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {!stats ? (
                  <p className="text-gray-400 text-sm text-center py-8">{t('wireless.no_data')}</p>
                ) : (
                  <div className="space-y-4">
                    <div className="bg-teal-50 border border-teal-100 rounded-xl p-5">
                      <h3 className="text-sm font-bold text-teal-700 mb-3">{t('wireless.controller_info')}</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                        <div><span className="text-gray-500">{t('wireless.controller_url')}:</span> <span className="font-mono text-gray-800 ms-1">{stats.controller_url || '—'}</span></div>
                        <div><span className="text-gray-500">{t('wireless.site_name')}:</span> <span className="font-semibold text-gray-800 ms-1">{stats.site_name || '—'}</span></div>
                        <div><span className="text-gray-500">{t('wireless.aps_online')}:</span> <span className="font-bold text-emerald-600 ms-1">{stats.online_aps ?? 0} / {stats.total_aps ?? 0}</span></div>
                        <div><span className="text-gray-500">{t('wireless.clients_active')}:</span> <span className="font-bold text-teal-600 ms-1">{stats.active_clients ?? 0} / {stats.total_clients ?? 0}</span></div>
                      </div>
                    </div>
                    <p className="text-xs text-gray-400 text-center">
                      {t('wireless.sync_hint')}
                    </p>
                  </div>
                )}
              </motion.div>
            )}

            {/* ── APs ── */}
            {activeTab === 'aps' && (
              <motion.div key="aps" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {loading ? (
                  <div className="flex justify-center py-12">
                    <div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
                  </div>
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
                          <th className="text-start py-3 px-3 text-xs font-bold text-gray-400 uppercase tracking-wider">{t('wireless.ap_uptime')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {aps.map((ap, i) => (
                          <tr key={ap.id || i} className="hover:bg-gray-50/50 transition-colors">
                            <td className="py-3 px-3">
                              <div className="font-semibold text-gray-800">{ap.name || '—'}</div>
                              <div className="text-xs text-gray-400 font-mono">{ap.mac || ''}</div>
                            </td>
                            <td className="py-3 px-3 font-mono text-gray-600 text-xs">{ap.ip || '—'}</td>
                            <td className="py-3 px-3 text-gray-600">{ap.model || '—'}</td>
                            <td className="py-3 px-3"><StatusBadge status={ap.status} /></td>
                            <td className="py-3 px-3 font-bold text-teal-600">{ap.clients_count ?? 0}</td>
                            <td className="py-3 px-3 text-gray-500 text-xs">{formatUptime(ap.uptime)}</td>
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
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder={t('wireless.search_clients')}
                    dir="ltr"
                    className="border border-gray-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 w-64"
                  />
                  <div className="flex rounded-xl overflow-hidden border border-gray-200">
                    {['all', 'active', 'inactive'].map(f => (
                      <button
                        key={f}
                        onClick={() => setFilterActive(f)}
                        className={`px-4 py-2 text-xs font-semibold transition-colors ${filterActive === f ? 'bg-teal-500 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
                      >
                        {t(`wireless.filter_${f}`)}
                      </button>
                    ))}
                  </div>
                  <span className="text-xs text-gray-400 ms-auto">{clients.length} {t('wireless.clients_count')}</span>
                </div>

                {loading ? (
                  <div className="flex justify-center py-12">
                    <div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
                  </div>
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
                          <th className="text-start py-3 px-3 text-xs font-bold text-gray-400 uppercase tracking-wider">{t('wireless.client_name')}</th>
                          <th className="text-start py-3 px-3 text-xs font-bold text-gray-400 uppercase tracking-wider">{t('wireless.client_ip')}</th>
                          <th className="text-start py-3 px-3 text-xs font-bold text-gray-400 uppercase tracking-wider">{t('wireless.client_ssid')}</th>
                          <th className="text-start py-3 px-3 text-xs font-bold text-gray-400 uppercase tracking-wider">{t('wireless.client_ap')}</th>
                          <th className="text-start py-3 px-3 text-xs font-bold text-gray-400 uppercase tracking-wider">{t('wireless.client_signal')}</th>
                          <th className="text-start py-3 px-3 text-xs font-bold text-gray-400 uppercase tracking-wider">{t('wireless.client_status')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {clients.map((c, i) => (
                          <tr key={c.id || i} className="hover:bg-gray-50/50 transition-colors">
                            <td className="py-3 px-3">
                              <div className="font-semibold text-gray-800">{c.hostname || c.name || '—'}</div>
                              <div className="text-xs text-gray-400 font-mono">{c.mac || ''}</div>
                            </td>
                            <td className="py-3 px-3 font-mono text-gray-600 text-xs">{c.ip || '—'}</td>
                            <td className="py-3 px-3 text-gray-600">{c.ssid || '—'}</td>
                            <td className="py-3 px-3 text-gray-600 text-xs">{c.ap_name || '—'}</td>
                            <td className="py-3 px-3"><SignalBar rssi={c.rssi} /></td>
                            <td className="py-3 px-3">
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
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

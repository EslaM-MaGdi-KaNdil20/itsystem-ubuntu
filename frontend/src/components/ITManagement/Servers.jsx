import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast, Toaster } from 'react-hot-toast';
import { useLang } from '../../contexts/LanguageContext';

const API_URL = `${window.location.protocol}//${window.location.hostname}:3000/api`;
const authHeaders = () => ({ 'Content-Type': 'application/json' });

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function ProxmoxImportModal({ show, onClose, onImported, t }) {
  const [loading, setLoading] = useState(true);
  const [guests, setGuests] = useState([]);
  const [selected, setSelected] = useState([]);
  const [importing, setImporting] = useState(false);
  const [availableNodes, setAvailableNodes] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!show) return;
    setLoading(true);
    setError('');
    setSelected([]);
    fetch(`${API_URL}/proxmox/dashboard`, { credentials: 'include', headers: authHeaders() })
      .then(r => {
        if (!r.ok) throw new Error('Failed to fetch Proxmox data');
        return r.json();
      })
      .then(data => {
        const allGuests = (data.guests || []).map(g => ({ ...g, node: data.node?.name || 'unknown' }));
        setGuests(allGuests);
        setAvailableNodes(data.availableNodes || []);
        setLoading(false);
      })
      .catch(e => {
        setError(e.message);
        setLoading(false);
      });
  }, [show]);

  const toggleSelect = (vmid) => {
    setSelected(prev => prev.includes(vmid) ? prev.filter(v => v !== vmid) : [...prev, vmid]);
  };

  const toggleAll = () => {
    if (selected.length === guests.length) setSelected([]);
    else setSelected(guests.map(g => g.vmid));
  };

  const handleImport = async () => {
    if (selected.length === 0) return;
    setImporting(true);
    try {
      const selectedGuests = guests.filter(g => selected.includes(g.vmid));
      const res = await fetch(`${API_URL}/servers/import-from-proxmox`, {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify({ guests: selectedGuests })
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(`${t('servers.importedCount').replace('{count}', data.imported)}`);
        if (data.skipped > 0) toast(t('servers.skippedCount').replace('{count}', data.skipped), { icon: '\u26A0\uFE0F' });
        onImported();
        onClose();
      } else {
        toast.error(data.error);
      }
    } catch (e) {
      toast.error(e.message);
    } finally {
      setImporting(false);
    }
  };

  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col">
        <div className="p-6 border-b">
          <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            {'\uD83D\uDDA5\uFE0F'} {t('servers.importFromProxmox')}
          </h3>
          <p className="text-sm text-gray-500 mt-1">{t('servers.importDesc')}</p>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-500" />
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <p className="text-4xl mb-2">{'\u274C'}</p>
              <p className="text-red-600 font-medium">{error}</p>
              <p className="text-gray-400 text-sm mt-1">{t('servers.proxmoxNotConfigured')}</p>
            </div>
          ) : guests.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-4xl mb-2">{'\uD83D\uDCE6'}</p>
              <p className="text-gray-500">{t('servers.noGuestsFound')}</p>
            </div>
          ) : (
            <>
              <div className="flex justify-between items-center mb-4">
                <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                  <input type="checkbox" className="rounded" checked={selected.length === guests.length && guests.length > 0}
                    onChange={toggleAll} />
                  {t('servers.selectAll')} ({guests.length})
                </label>
                <span className="text-sm text-blue-600 font-medium">
                  {selected.length} {t('servers.selected')}
                </span>
              </div>
              <div className="space-y-2">
                {guests.map(g => {
                  const isSelected = selected.includes(g.vmid);
                  return (
                    <div key={g.vmid} onClick={() => toggleSelect(g.vmid)}
                      className={`border-2 rounded-xl p-4 cursor-pointer transition-all ${
                        isSelected ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-blue-300'
                      }`}>
                      <div className="flex items-center gap-4">
                        <input type="checkbox" className="rounded" checked={isSelected} readOnly />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-lg">{g.type === 'qemu' ? '\uD83D\uDDA5\uFE0F' : '\uD83D\uDCE6'}</span>
                            <span className="font-bold text-gray-800 truncate">{g.name || `VM-${g.vmid}`}</span>
                            <span className="text-xs text-gray-400 font-mono">VMID: {g.vmid}</span>
                          </div>
                          <div className="flex gap-4 mt-1 text-xs text-gray-500">
                            <span>{g.type === 'qemu' ? t('servers.typeVM') : t('servers.typeLXC')}</span>
                            <span>{'\u26A1'} {((g.cpu || 0) * 100).toFixed(0)}% CPU</span>
                            <span>{'\uD83E\uDDE0'} {formatBytes(g.maxmem)}</span>
                            <span>{'\uD83D\uDCBE'} {formatBytes(g.maxdisk)}</span>
                            <span>{'\uD83D\uDCCD'} {g.node}</span>
                          </div>
                        </div>
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          g.status === 'running' ? 'bg-emerald-100 text-emerald-700' :
                          g.status === 'stopped' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-600'
                        }`}>
                          {t('servers.' + g.status) || g.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        <div className="p-6 border-t flex gap-3 justify-end">
          <button onClick={onClose} className="px-5 py-2.5 border border-gray-300 rounded-xl text-gray-600 hover:bg-gray-50">
            {t('servers.cancel')}
          </button>
          <button onClick={handleImport} disabled={selected.length === 0 || importing}
            className="px-5 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 font-medium">
            {importing ? '...' : `${'\u2B07\uFE0F'} ${t('servers.importSelected')} (${selected.length})`}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function BackupHistoryModal({ show, onClose, server, t }) {
  const [backups, setBackups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!show || !server?.proxmox_vmid) return;
    setLoading(true);
    setError('');
    fetch(`${API_URL}/proxmox/backups?vmid=${server.proxmox_vmid}`, { credentials: 'include', headers: authHeaders() })
      .then(r => { if (!r.ok) throw new Error('Failed to fetch backups'); return r.json(); })
      .then(data => { setBackups(data); setLoading(false); })
      .catch(e => { setError(e.message); setLoading(false); });
  }, [show, server]);

  if (!show) return null;

  const formatDate = (ts) => {
    if (!ts) return '-';
    return new Date(ts * 1000).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const getAge = (ts) => {
    if (!ts) return '';
    const diff = Math.floor((Date.now() / 1000 - ts) / 86400);
    if (diff === 0) return 'Today';
    if (diff === 1) return '1 day ago';
    return `${diff} days ago`;
  };

  // Extract format/type from volid e.g. vzdump-qemu-100-...tar.zst => QEMU / tar.zst
  const parseVolid = (volid = '') => {
    const parts = volid.split('/').pop() || volid;
    const type = parts.includes('-qemu-') ? 'VM' : parts.includes('-lxc-') ? 'CT' : '?';
    const fmt = parts.split('.').slice(1).join('.') || '-';
    return { type, fmt };
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={e => e.stopPropagation()}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col">

        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-5 rounded-t-2xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center text-xl">📦</div>
            <div>
              <h2 className="text-xl font-bold text-white">{t('servers.backupHistoryTitle')}</h2>
              <p className="text-purple-100 text-sm">{server?.name} — VMID: {server?.proxmox_vmid}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 bg-white/20 hover:bg-white/30 rounded-lg flex items-center justify-center text-white">✕</button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-500" /></div>
          ) : error ? (
            <div className="text-center py-12">
              <p className="text-4xl mb-2">❌</p>
              <p className="text-red-600 font-medium">{error}</p>
              <p className="text-gray-400 text-sm mt-1">Make sure Proxmox is configured and backup storage is available.</p>
            </div>
          ) : backups.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-5xl mb-3">🗃️</p>
              <p className="text-gray-600 font-semibold">No backups found</p>
              <p className="text-gray-400 text-sm mt-1">VMID {server?.proxmox_vmid} has no backup files in Proxmox storage.</p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm text-gray-500">{backups.length} backup{backups.length !== 1 ? 's' : ''} found</p>
                <div className="flex items-center gap-2 text-xs text-purple-600 bg-purple-50 px-3 py-1.5 rounded-full">
                  <span>🔄</span><span>Live from Proxmox</span>
                </div>
              </div>
              <div className="space-y-3">
                {backups.map((bk, idx) => {
                  const { type, fmt } = parseVolid(bk.volid);
                  return (
                    <div key={idx} className="border border-gray-100 rounded-xl p-4 hover:border-purple-200 hover:bg-purple-50/30 transition-all">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center text-lg flex-shrink-0">
                            {type === 'VM' ? '🖥️' : '📦'}
                          </div>
                          <div>
                            <p className="font-semibold text-gray-800 text-sm font-mono truncate max-w-sm" title={bk.volid}>
                              {(bk.volid || '').split('/').pop()}
                            </p>
                            <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                              <span>📅 {formatDate(bk.ctime)}</span>
                              <span className="text-gray-300">•</span>
                              <span className="text-blue-500">{getAge(bk.ctime)}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                          <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full text-xs font-mono">{fmt}</span>
                          <span className="text-sm font-semibold text-gray-700">{formatBytes(bk.size)}</span>
                        </div>
                      </div>
                      {(bk.notes || bk.storage_name) && (
                        <div className="mt-3 pt-3 border-t border-gray-100 flex items-center gap-4 text-xs text-gray-500">
                          {bk.storage_name && <span>🗄️ {bk.storage_name}</span>}
                          {bk.notes && <span>📝 {bk.notes}</span>}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        <div className="px-6 py-4 border-t flex justify-end">
          <button onClick={onClose} className="px-5 py-2.5 border border-gray-300 rounded-xl text-gray-600 hover:bg-gray-50 font-medium">{t('servers.backupClose')}</button>
        </div>
      </motion.div>
    </div>
  );
}

// ── Hardware Health Monitor Modal ──
function GaugeCircle({ value, max = 100, label, color }) {
  const pct = Math.min(100, Math.max(0, isNaN(value) ? 0 : value));
  const r = 38, cx = 45, cy = 45, circ = 2 * Math.PI * r;
  const arc = circ * (pct / 100);
  const remaining = circ - arc;
  const trackColor = color === 'red' ? '#fee2e2' : color === 'yellow' ? '#fef9c3' : '#dcfce7';
  const fillColor = pct >= 85 ? '#ef4444' : pct >= 65 ? '#f59e0b' : '#22c55e';
  return (
    <div className="flex flex-col items-center gap-1">
      <svg width="90" height="90" viewBox="0 0 90 90">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={trackColor} strokeWidth="10" />
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={fillColor} strokeWidth="10"
          strokeDasharray={`${arc} ${remaining}`}
          strokeLinecap="round"
          transform={`rotate(-90 ${cx} ${cy})`}
          style={{ transition: 'stroke-dasharray 0.6s ease' }}
        />
        <text x={cx} y={cy + 5} textAnchor="middle" fontSize="14" fontWeight="bold" fill={fillColor}>
          {isNaN(value) ? '--' : `${Math.round(pct)}%`}
        </text>
      </svg>
      <span className="text-xs font-medium text-gray-600">{label}</span>
    </div>
  );
}

function formatUptime(seconds) {
  if (!seconds) return '--';
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function HealthModal({ show, onClose, server, t }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastFetch, setLastFetch] = useState(null);
  const [scriptType, setScriptType] = useState('bash');
  const [activeTab, setActiveTab] = useState('stats');
  const [alerts, setAlerts] = useState([]);
  const [alertsLoading, setAlertsLoading] = useState(false);

  const fetchHealth = async () => {
    try {
      const res = await fetch(`${API_URL}/servers/${server.id}/health`, { credentials: 'include', headers: authHeaders() });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed');
      setData(json);
      setLastFetch(new Date());
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchAlerts = async () => {
    setAlertsLoading(true);
    try {
      const res = await fetch(`${API_URL}/servers/${server.id}/alerts`, { credentials: 'include', headers: authHeaders() });
      const json = await res.json();
      setAlerts(Array.isArray(json) ? json : []);
    } catch (e) { console.error(e); }
    finally { setAlertsLoading(false); }
  };

  const resolveAlert = async (alertId) => {
    await fetch(`${API_URL}/servers/alerts/${alertId}/resolve`, { method: 'PUT', credentials: 'include', headers: authHeaders() });
    fetchAlerts();
  };

  useEffect(() => {
    if (!show) return;
    setLoading(true);
    setData(null);
    setError('');
    setActiveTab('stats');
    fetchHealth();
    fetchAlerts();
  }, [show, server?.id]);

  // Auto-refresh every 10s for Proxmox servers
  useEffect(() => {
    if (!show) return;
    if (!server?.proxmox_vmid) return;
    const interval = setInterval(fetchHealth, 10000);
    return () => clearInterval(interval);
  }, [show, server?.id]);

  const downloadScript = () => {
    const url = `${API_URL}/servers/health/agent-script?server_id=${server.id}&type=${scriptType}`;
    const a = document.createElement('a');
    a.href = url;
    a.download = scriptType === 'powershell' ? 'health-agent.ps1' : 'health-agent.sh';
    fetch(url, { credentials: 'include', headers: authHeaders() })
      .then(r => r.text())
      .then(text => {
        const blob = new Blob([text], { type: 'text/plain' });
        a.href = URL.createObjectURL(blob);
        a.click();
      });
  };

  const alertTypeLabel = (type) => {
    const labels = { disk_high: 'مساحة الديسك', ram_high: 'الذاكرة', cpu_high: 'المعالج', smart_failed: 'SMART فشل', disk_smart_warning: 'SMART تحذير' };
    return labels[type] || type;
  };

  if (!show) return null;
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">

        {/* Header */}
        <div className={`px-6 py-4 flex items-center justify-between bg-gradient-to-r ${alerts.length > 0 ? 'from-red-600 to-orange-600' : 'from-green-600 to-emerald-600'}`}>
          <div>
            <h2 className="text-white font-bold text-lg">
              {alerts.length > 0 ? '🔴' : '📊'} {t('servers.healthTitle')}
            </h2>
            <p className="text-white/80 text-sm">{server.name}</p>
          </div>
          <div className="flex items-center gap-3">
            {server.proxmox_vmid && activeTab === 'stats' && (
              <span className="text-xs text-white/70 animate-pulse">⟳ {t('servers.healthAutoRefresh')}</span>
            )}
            <button onClick={onClose} className="text-white/70 hover:text-white">✕</button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b">
          <button onClick={() => setActiveTab('stats')}
            className={`flex-1 py-3 text-sm font-medium transition-colors ${activeTab === 'stats' ? 'text-green-700 border-b-2 border-green-600 bg-green-50' : 'text-gray-500 hover:bg-gray-50'}`}>
            📊 {t('servers.healthTabStats')}
          </button>
          <button onClick={() => { setActiveTab('alerts'); fetchAlerts(); }}
            className={`flex-1 py-3 text-sm font-medium transition-colors relative ${activeTab === 'alerts' ? 'text-red-700 border-b-2 border-red-600 bg-red-50' : 'text-gray-500 hover:bg-gray-50'}`}>
            🔔 {t('servers.healthTabAlerts')}
            {alerts.length > 0 && (
              <span className="absolute top-2 right-8 bg-red-600 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold">
                {alerts.length > 9 ? '!' : alerts.length}
              </span>
            )}
          </button>
        </div>

        {/* Stats Tab */}
        {activeTab === 'stats' && (
        <div className="p-6">
          {loading && (
            <div className="flex flex-col items-center gap-3 py-10">
              <div className="w-10 h-10 border-4 border-green-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-gray-500">{t('servers.healthLoading')}</p>
            </div>
          )}

          {!loading && error && (
            <div className="text-center py-6">
              <p className="text-red-500 mb-2">⚠️ {error}</p>
              <button onClick={() => { setLoading(true); fetchHealth(); }}
                className="text-sm text-blue-600 hover:underline">{t('servers.healthRetry')}</button>
            </div>
          )}

          {!loading && !error && data?.no_data && (
            <div className="text-center py-6">
              <div className="text-5xl mb-3">📡</div>
              <h3 className="font-bold text-gray-700 mb-1">{t('servers.healthNoData')}</h3>
              <p className="text-sm text-gray-500 mb-4">{t('servers.healthNoDataDesc')}</p>
              <div className="bg-gray-50 rounded-xl p-4 text-left border">
                <p className="text-xs font-semibold text-gray-600 mb-2">{t('servers.healthGetScript')}</p>
                <div className="flex gap-2 mb-2">
                  {['bash', 'powershell'].map(s => (
                    <button key={s} onClick={() => setScriptType(s)}
                      className={`px-3 py-1 rounded-lg text-xs font-medium border transition-all
                        ${scriptType === s ? 'bg-green-600 text-white border-green-600' : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'}`}>
                      {s === 'bash' ? '🐧 Bash (Linux)' : '🪟 PowerShell (Win)'}
                    </button>
                  ))}
                </div>
                <button onClick={downloadScript}
                  className="w-full bg-green-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-green-700">
                  ⬇️ {t('servers.healthDownloadScript')}
                </button>
              </div>
            </div>
          )}

          {!loading && !error && data && !data.no_data && (
            <>
              {/* Source badge */}
              <div className="flex items-center justify-between mb-5">
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                  data.source === 'proxmox' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                }`}>
                  {data.source === 'proxmox' ? '⚡ ' + t('servers.healthLiveProxmox') : '🤖 ' + t('servers.healthAgent')}
                </span>
                {lastFetch && <span className="text-xs text-gray-400">{t('servers.healthLastSeen')}: {lastFetch.toLocaleTimeString()}</span>}
              </div>

              {/* Gauges */}
              <div className="flex justify-around mb-5">
                <GaugeCircle value={data.cpu_percent} label={t('servers.healthCPU')} />
                <GaugeCircle value={data.ram_percent} label={t('servers.healthRAM')} />
                <GaugeCircle value={data.disk_percent} label={t('servers.healthDisk')} />
              </div>

              {/* Resource details */}
              <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="bg-gray-50 rounded-xl p-3 text-center">
                  <p className="text-xs text-gray-500 mb-0.5">{t('servers.healthCPU')}</p>
                  <p className="font-bold text-gray-800">{data.cpu_percent != null ? `${Math.round(data.cpu_percent)}%` : '--'}</p>
                </div>
                <div className="bg-gray-50 rounded-xl p-3 text-center">
                  <p className="text-xs text-gray-500 mb-0.5">{t('servers.healthRAM')}</p>
                  <p className="font-bold text-gray-800">{data.ram_used_gb != null ? `${parseFloat(data.ram_used_gb).toFixed(1)}/${parseFloat(data.ram_total_gb).toFixed(1)} GB` : '--'}</p>
                </div>
                <div className="bg-gray-50 rounded-xl p-3 text-center">
                  <p className="text-xs text-gray-500 mb-0.5">{t('servers.healthDisk')}</p>
                  <p className="font-bold text-gray-800">{data.disk_used_gb != null ? `${parseFloat(data.disk_used_gb).toFixed(0)}/${parseFloat(data.disk_total_gb).toFixed(0)} GB` : '--'}</p>
                </div>
              </div>

              {/* Uptime + Load */}
              <div className="flex gap-3">
                <div className="flex-1 bg-green-50 rounded-xl p-3 text-center">
                  <p className="text-xs text-gray-500 mb-0.5">{t('servers.healthUptime')}</p>
                  <p className="font-bold text-green-700">{formatUptime(data.uptime_seconds)}</p>
                </div>
                {data.load_avg && (
                  <div className="flex-1 bg-blue-50 rounded-xl p-3 text-center">
                    <p className="text-xs text-gray-500 mb-0.5">Load Avg</p>
                    <p className="font-bold text-blue-700 text-xs font-mono">{data.load_avg}</p>
                  </div>
                )}
              </div>

              {/* Agent script section for non-Proxmox */}
              {!server.proxmox_vmid && (
                <div className="mt-4 bg-gray-50 rounded-xl p-3 border">
                  <p className="text-xs font-semibold text-gray-600 mb-2">{t('servers.healthGetScript')}</p>
                  <div className="flex gap-2">
                    {['bash', 'powershell'].map(s => (
                      <button key={s} onClick={() => setScriptType(s)}
                        className={`px-2 py-1 rounded-lg text-xs font-medium border transition-all flex-1
                          ${scriptType === s ? 'bg-green-600 text-white border-green-600' : 'bg-white text-gray-600 border-gray-300'}`}>
                        {s === 'bash' ? '🐧 Linux' : '🪟 Windows'}
                      </button>
                    ))}
                    <button onClick={downloadScript}
                      className="px-3 py-1 bg-green-600 text-white rounded-lg text-xs font-medium hover:bg-green-700 flex-1">
                      ⬇️ {t('servers.healthDownloadScript')}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
        )} {/* end Stats tab */}

        {/* Alerts Tab */}
        {activeTab === 'alerts' && (
        <div className="p-5 max-h-96 overflow-y-auto">
          {alertsLoading && (
            <div className="flex justify-center py-8">
              <div className="w-8 h-8 border-4 border-red-500 border-t-transparent rounded-full animate-spin" />
            </div>
          )}
          {!alertsLoading && alerts.length === 0 && (
            <div className="text-center py-10">
              <div className="text-4xl mb-2">✅</div>
              <p className="text-gray-600 font-medium">{t('servers.alertsNone')}</p>
              <p className="text-sm text-gray-400 mt-1">{t('servers.alertsNoneDesc')}</p>
            </div>
          )}
          {!alertsLoading && alerts.map(alert => (
            <div key={alert.id}
              className={`border rounded-xl p-3 mb-2 flex items-start justify-between gap-2
                ${alert.severity === 'critical' ? 'bg-red-50 border-red-200' : 'bg-orange-50 border-orange-200'}`}>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${alert.severity === 'critical' ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'}`}>
                    {alert.severity === 'critical' ? '🔴 حرج' : '🟠 تحذير'}
                  </span>
                  <span className="text-xs text-gray-500">{alertTypeLabel(alert.alert_type)}</span>
                </div>
                <p className="text-sm text-gray-800 font-medium leading-snug">{alert.message}</p>
                {alert.metric_value != null && (
                  <p className="text-xs text-gray-500 mt-0.5">
                    القيمة: <strong>{alert.metric_value}%</strong> | الحد: {alert.threshold}%
                  </p>
                )}
                <p className="text-xs text-gray-400 mt-1">
                  {new Date(alert.created_at).toLocaleString('ar-EG')}
                </p>
              </div>
              <button onClick={() => resolveAlert(alert.id)}
                className="text-xs px-2 py-1 bg-white border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50 whitespace-nowrap">
                {t('servers.alertsResolve')}
              </button>
            </div>
          ))}
        </div>
        )} {/* end Alerts tab */}

        <div className="px-6 py-4 border-t flex justify-between items-center">
          {activeTab === 'stats' ? (
            <button onClick={() => { setLoading(true); fetchHealth(); }}
              className="px-4 py-2 text-sm border border-green-200 text-green-700 rounded-xl hover:bg-green-50">
              ⟳ {t('servers.healthRefresh')}
            </button>
          ) : (
            <button onClick={fetchAlerts}
              className="px-4 py-2 text-sm border border-orange-200 text-orange-700 rounded-xl hover:bg-orange-50">
              ⟳ {t('servers.healthRefresh')}
            </button>
          )}
          <button onClick={onClose} className="px-5 py-2 border border-gray-300 rounded-xl text-gray-600 hover:bg-gray-50 text-sm font-medium">
            {t('servers.healthClose')}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// ── Remote Access Log Modal ──
function AccessLogModal({ show, onClose, server, t }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [form, setForm] = useState({
    access_type: 'SSH', access_start: '', access_end: '',
    purpose: '', status: 'success', notes: ''
  });

  const fetchLogs = () => {
    if (!server?.id) return;
    setLoading(true);
    fetch(`${API_URL}/servers/${server.id}/access-logs`, { credentials: 'include', headers: authHeaders() })
      .then(r => r.json())
      .then(data => { setLogs(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    if (!show) return;
    setShowForm(false);
    setDeleteConfirmId(null);
    // default start = now
    const now = new Date();
    now.setSeconds(0, 0);
    setForm({ access_type: 'SSH', access_start: now.toISOString().slice(0, 16), access_end: '', purpose: '', status: 'success', notes: '' });
    fetchLogs();
  }, [show, server]);

  const handleSave = async () => {
    if (!form.access_start) return;
    setSaving(true);
    try {
      const res = await fetch(`${API_URL}/servers/${server.id}/access-logs`, {
        method: 'POST', credentials: 'include', headers: authHeaders(),
        body: JSON.stringify({ ...form, access_start: form.access_start ? new Date(form.access_start).toISOString() : null, access_end: form.access_end ? new Date(form.access_end).toISOString() : null })
      });
      if (res.ok) { setShowForm(false); fetchLogs(); }
    } finally { setSaving(false); }
  };

  const handleDelete = async (logId) => {
    await fetch(`${API_URL}/servers/${server.id}/access-logs/${logId}`, { method: 'DELETE', credentials: 'include', headers: authHeaders() });
    setDeleteConfirmId(null);
    fetchLogs();
  };

  const formatDuration = (min) => {
    if (!min && min !== 0) return '-';
    if (min < 60) return t('servers.accessDurationMin').replace('{n}', min);
    return t('servers.accessDurationHr').replace('{h}', Math.floor(min / 60)).replace('{m}', min % 60);
  };

  const formatDt = (dt) => {
    if (!dt) return '-';
    return new Date(dt).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const statusBadge = (s) => {
    const map = {
      success: 'bg-green-100 text-green-700',
      failed: 'bg-red-100 text-red-700',
      partial: 'bg-yellow-100 text-yellow-700'
    };
    const labels = { success: t('servers.accessSuccess'), failed: t('servers.accessFailed'), partial: t('servers.accessPartial') };
    return <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${map[s] || 'bg-gray-100 text-gray-600'}`}>{labels[s] || s}</span>;
  };

  const typeIcon = { SSH: '🖥️', RDP: '🖱️', VNC: '📺', IPMI: '⚡', Console: '🔌', Other: '🔗' };

  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
        onClick={e => e.stopPropagation()}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col">

        {/* Header */}
        <div className="bg-gradient-to-r from-teal-600 to-cyan-600 px-6 py-5 rounded-t-2xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center text-xl">🔐</div>
            <div>
              <h2 className="text-xl font-bold text-white">{t('servers.accessLogTitle')}</h2>
              <p className="text-teal-100 text-sm">{server?.name} — {t('servers.accessLogSubtitle')}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 bg-white/20 hover:bg-white/30 rounded-lg flex items-center justify-center text-white">✕</button>
        </div>

        {/* Add form toggle */}
        <div className="px-6 pt-4 pb-2 flex justify-between items-center">
          {!showForm ? (
            <button onClick={() => setShowForm(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-xl text-sm font-medium hover:bg-teal-700 transition-colors">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
              {t('servers.accessLogAdd')}
            </button>
          ) : (
            <div className="w-full bg-teal-50 border border-teal-200 rounded-xl p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">{t('servers.accessType')}</label>
                  <select value={form.access_type} onChange={e => setForm({...form, access_type: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-teal-500">
                    {['SSH','RDP','VNC','IPMI','Console','Other'].map(v => <option key={v}>{v}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">{t('servers.accessStatus')}</label>
                  <select value={form.status} onChange={e => setForm({...form, status: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-teal-500">
                    <option value="success">{t('servers.accessSuccess')}</option>
                    <option value="failed">{t('servers.accessFailed')}</option>
                    <option value="partial">{t('servers.accessPartial')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">{t('servers.accessStart')}</label>
                  <input type="datetime-local" value={form.access_start} onChange={e => setForm({...form, access_start: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-teal-500" required />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">{t('servers.accessEnd')}</label>
                  <input type="datetime-local" value={form.access_end} onChange={e => setForm({...form, access_end: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-teal-500" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-gray-600 mb-1">{t('servers.accessPurpose')}</label>
                  <input type="text" value={form.purpose} onChange={e => setForm({...form, purpose: e.target.value})}
                    placeholder={t('servers.accessPurposePh')}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-teal-500" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-gray-600 mb-1">{t('servers.accessNotes')}</label>
                  <textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})}
                    placeholder={t('servers.accessNotesPh')} rows={2}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-teal-500 resize-none" />
                </div>
              </div>
              <div className="flex gap-2 mt-3 justify-end">
                <button onClick={() => setShowForm(false)} className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">{t('servers.accessCancel')}</button>
                <button onClick={handleSave} disabled={saving || !form.access_start}
                  className="px-4 py-2 bg-teal-600 text-white rounded-lg text-sm font-medium hover:bg-teal-700 disabled:opacity-50">
                  {saving ? '...' : t('servers.accessSave')}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Log list */}
        <div className="flex-1 overflow-y-auto px-6 pb-4">
          {loading ? (
            <div className="flex justify-center py-10"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-500" /></div>
          ) : logs.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-5xl mb-3">📋</p>
              <p className="text-gray-600 font-semibold">{t('servers.accessLogEmpty')}</p>
              <p className="text-gray-400 text-sm mt-1">{t('servers.accessLogEmptyDesc')}</p>
            </div>
          ) : (
            <div className="space-y-3 mt-2">
              {logs.map(log => (
                <div key={log.id} className="border border-gray-100 rounded-xl p-4 hover:border-teal-200 hover:bg-teal-50/20 transition-all">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-teal-100 rounded-xl flex items-center justify-center text-lg flex-shrink-0">
                        {typeIcon[log.access_type] || '🔗'}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-gray-800 text-sm">{log.access_type}</span>
                          {statusBadge(log.status)}
                          <span className="text-xs text-gray-500">{t('servers.accessBy')}: <span className="font-medium text-gray-700">{log.accessed_by}</span></span>
                        </div>
                        <div className="flex items-center gap-3 mt-1 text-xs text-gray-500 flex-wrap">
                          <span>📅 {formatDt(log.access_start)}</span>
                          {log.access_end && <><span className="text-gray-300">→</span><span>🕐 {formatDt(log.access_end)}</span></>}
                          {log.duration_minutes != null && <span className="text-teal-600 font-medium">⏱ {formatDuration(log.duration_minutes)}</span>}
                        </div>
                        {log.purpose && <p className="text-sm text-gray-700 mt-1.5">📌 {log.purpose}</p>}
                        {log.notes && <p className="text-xs text-gray-400 mt-0.5 italic">{log.notes}</p>}
                      </div>
                    </div>
                    <div className="flex-shrink-0">
                      {deleteConfirmId === log.id ? (
                        <div className="flex gap-1">
                          <button onClick={() => handleDelete(log.id)} className="px-2 py-1 bg-red-600 text-white rounded-lg text-xs">✓</button>
                          <button onClick={() => setDeleteConfirmId(null)} className="px-2 py-1 bg-gray-200 rounded-lg text-xs">✕</button>
                        </div>
                      ) : (
                        <button onClick={() => setDeleteConfirmId(log.id)} className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors">
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t flex justify-between items-center">
          <span className="text-sm text-gray-500">{logs.length} {logs.length === 1 ? 'record' : 'records'}</span>
          <button onClick={onClose} className="px-5 py-2.5 border border-gray-300 rounded-xl text-gray-600 hover:bg-gray-50 font-medium">{t('servers.accessClose')}</button>
        </div>
      </motion.div>
    </div>
  );
}

const Servers = () => {
  const { t, lang } = useLang();
  const [servers, setServers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [editingServer, setEditingServer] = useState(null);
  const [filterStatus, setFilterStatus] = useState('');
  const [serverTab, setServerTab] = useState('ad'); // ad | manual
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [backupServer, setBackupServer] = useState(null);
  const [accessLogServer, setAccessLogServer] = useState(null);
  const [healthServer, setHealthServer] = useState(null);
  const [serverAlerts, setServerAlerts] = useState({}); // { server_id: [{...}] }

  const [formData, setFormData] = useState({
    name: '', hostname: '', public_ip: '', private_ip: '', ssh_port: '22',
    server_type: 'vps', provider: '', location: '', os: '', cpu: '', ram: '', storage: '',
    username: '', password: '', status: 'active', notes: ''
  });

  const isSuperAdmin = () => {
    try { const u = JSON.parse(localStorage.getItem('user')); return u?.role === 'super_admin'; } catch { return false; }
  };

  const fetchServers = async () => {
    try {
      const response = await fetch(`${API_URL}/servers`, { credentials: 'include', headers: authHeaders() });
      const data = await response.json();
      setServers(data);
    } catch (error) {
      toast.error(t('servers.loadError'));
    } finally { setLoading(false); }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch(`${API_URL}/servers/stats`, { credentials: 'include', headers: authHeaders() });
      setStats(await response.json());
    } catch (error) { console.error(error); }
  };

  const fetchAlerts = async () => {
    try {
      const res = await fetch(`${API_URL}/servers/alerts/all`, { credentials: 'include', headers: authHeaders() });
      if (!res.ok) return;
      const data = await res.json();
      // Build map: server_id → array of alerts
      const map = {};
      data.forEach(a => {
        if (!map[a.server_id]) map[a.server_id] = [];
        map[a.server_id].push(a);
      });
      setServerAlerts(map);
    } catch (e) { console.error('fetchAlerts:', e.message); }
  };

  useEffect(() => { fetchServers(); fetchStats(); fetchAlerts(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const url = editingServer ? `${API_URL}/servers/${editingServer.id}` : `${API_URL}/servers`;
      const response = await fetch(url, {
        method: editingServer ? 'PUT' : 'POST',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify(formData)
      });
      if (response.ok) {
        toast.success(editingServer ? t('servers.updateSuccess') : t('servers.addSuccess'));
        setShowModal(false); resetForm(); fetchServers(); fetchStats();
      }
    } catch (error) { toast.error(t('servers.error')); }
  };

  const handleDelete = (id) => {
    setDeleteTargetId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    try {
      await fetch(`${API_URL}/servers/${deleteTargetId}`, { method: 'DELETE', credentials: 'include', headers: authHeaders() });
      toast.success(t('servers.deleteSuccess')); fetchServers(); fetchStats();
    } catch (error) { toast.error(t('servers.deleteError')); }
    finally {
      setShowDeleteModal(false);
      setDeleteTargetId(null);
    }
  };

  const resetForm = () => {
    setFormData({ name: '', hostname: '', public_ip: '', private_ip: '', ssh_port: '22', server_type: 'vps', provider: '', location: '', os: '', cpu: '', ram: '', storage: '', username: '', password: '', status: 'active', notes: '' });
    setEditingServer(null);
  };

  const openEdit = (server) => {
    setEditingServer(server);
    setFormData({ ...server, password: '' });
    setShowModal(true);
  };

  const statusColors = { active: 'bg-green-100 text-green-700', maintenance: 'bg-yellow-100 text-yellow-700', inactive: 'bg-red-100 text-red-700' };
  const typeIcons = { virtual: '🖥️', container: '📦', vps: '☁️', dedicated: '🏢', cloud: '☁️', active_directory: '🏛️' };

  const filteredByStatus = filterStatus ? servers.filter(s => s.status === filterStatus) : servers;
  const adServers     = filteredByStatus.filter(s => s.server_type === 'active_directory' || s.proxmox_vmid);
  const manualServers = filteredByStatus.filter(s => s.server_type !== 'active_directory' && !s.proxmox_vmid);
  const displayedServers = serverTab === 'ad' ? adServers : manualServers;

  if (loading) return <div className="flex justify-center items-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div></div>;

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <Toaster position="top-center" />
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">{'\uD83D\uDDA5\uFE0F'} {t('servers.title')}</h1>
        <p className="text-gray-600">{t('servers.subtitle')}</p>
      </div>

      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg p-6 text-white">
            <div className="text-sm opacity-90">{t('servers.totalServers')}</div>
            <div className="text-3xl font-bold mt-2">{stats.total_servers}</div>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-gradient-to-r from-green-500 to-green-600 rounded-lg p-6 text-white">
            <div className="text-sm opacity-90">{t('servers.active')}</div>
            <div className="text-3xl font-bold mt-2">{stats.active_servers}</div>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-gradient-to-r from-yellow-500 to-yellow-600 rounded-lg p-6 text-white">
            <div className="text-sm opacity-90">{t('servers.maintenance')}</div>
            <div className="text-3xl font-bold mt-2">{stats.maintenance_servers}</div>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg p-6 text-white">
            <div className="text-sm opacity-90">{t('servers.providers')}</div>
            <div className="text-3xl font-bold mt-2">{stats.total_providers}</div>
          </motion.div>
        </div>
      )}

      {/* ── Tabs ── */}
      <div className="flex gap-3 mb-4">
        <button
          onClick={() => setServerTab('ad')}
          className={`relative flex items-center gap-3 px-5 py-3.5 rounded-2xl font-bold text-sm transition-all duration-200 shadow-sm border ${
            serverTab === 'ad'
              ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white border-transparent shadow-purple-200 shadow-md scale-[1.02]'
              : 'bg-white text-gray-500 border-gray-200 hover:border-purple-300 hover:text-purple-600'
          }`}
        >
          <span className={`flex items-center justify-center w-9 h-9 rounded-xl ${
            serverTab === 'ad' ? 'bg-white/20' : 'bg-purple-50'
          }`}>
            <svg className={`w-5 h-5 ${serverTab === 'ad' ? 'text-white' : 'text-purple-500'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="2" y="3" width="20" height="14" rx="2"/>
              <path d="M8 21h8M12 17v4"/>
              <circle cx="12" cy="10" r="3"/>
            </svg>
          </span>
          <div className="text-start">
            <div className={`text-[11px] font-medium leading-none mb-0.5 ${serverTab === 'ad' ? 'text-white/70' : 'text-gray-400'}`}>{t('servers.tabADSub')}</div>
            <div>{t('servers.tabADLabel')}</div>
          </div>
          <span className={`mr-1 min-w-[26px] text-center px-2 py-0.5 rounded-full text-xs font-black ${
            serverTab === 'ad' ? 'bg-white/25 text-white' : 'bg-purple-100 text-purple-700'
          }`}>{adServers.length}</span>
        </button>

        <button
          onClick={() => setServerTab('manual')}
          className={`relative flex items-center gap-3 px-5 py-3.5 rounded-2xl font-bold text-sm transition-all duration-200 shadow-sm border ${
            serverTab === 'manual'
              ? 'bg-gradient-to-r from-blue-500 to-sky-600 text-white border-transparent shadow-blue-200 shadow-md scale-[1.02]'
              : 'bg-white text-gray-500 border-gray-200 hover:border-blue-300 hover:text-blue-600'
          }`}
        >
          <span className={`flex items-center justify-center w-9 h-9 rounded-xl ${
            serverTab === 'manual' ? 'bg-white/20' : 'bg-blue-50'
          }`}>
            <svg className={`w-5 h-5 ${serverTab === 'manual' ? 'text-white' : 'text-blue-500'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="2" y="2" width="20" height="8" rx="2"/>
              <rect x="2" y="14" width="20" height="8" rx="2"/>
              <line x1="6" y1="6" x2="6.01" y2="6"/>
              <line x1="6" y1="18" x2="6.01" y2="18"/>
            </svg>
          </span>
          <div className="text-start">
            <div className={`text-[11px] font-medium leading-none mb-0.5 ${serverTab === 'manual' ? 'text-white/70' : 'text-gray-400'}`}>{t('servers.tabManualSub')}</div>
            <div>{t('servers.tabManualLabel')}</div>
          </div>
          <span className={`mr-1 min-w-[26px] text-center px-2 py-0.5 rounded-full text-xs font-black ${
            serverTab === 'manual' ? 'bg-white/25 text-white' : 'bg-blue-100 text-blue-700'
          }`}>{manualServers.length}</span>
        </button>
      </div>

      <div className="bg-white rounded-lg shadow-md p-4 mb-6 flex flex-wrap justify-between items-center gap-3">
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="px-4 py-2 border rounded-lg text-sm bg-gray-50">
          <option value="">{t('servers.allStatuses')}</option>
          <option value="active">{t('servers.active')}</option>
          <option value="maintenance">{t('servers.maintenance')}</option>
          <option value="inactive">{t('servers.inactive')}</option>
        </select>
        <div className="flex gap-2">
          {serverTab === 'ad' && isSuperAdmin() && (
            <button onClick={() => setShowImportModal(true)}
              className="bg-emerald-600 text-white px-5 py-2 rounded-lg hover:bg-emerald-700 flex items-center gap-2 text-sm font-medium">
              🖥️ {t('servers.importFromProxmox')}
            </button>
          )}
          {serverTab === 'manual' && (
            <button onClick={() => { setFormData(f => ({ ...f, server_type: 'vps' })); setShowModal(true); }}
              className="bg-blue-600 text-white px-5 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2 text-sm font-medium">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M12 5v14M5 12h14"/></svg>
              إضافة سيرفر
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {displayedServers.map((server) => (
          <motion.div key={server.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className={`bg-white rounded-lg shadow-md p-4 border-r-4 ${
              server.server_type === 'active_directory' || server.proxmox_vmid
                ? 'border-r-purple-500'
                : 'border-r-blue-500'
            }`}>
            <div className="flex justify-between items-start mb-3">
              <div>
                <h3 className="font-bold text-lg flex items-center gap-1.5">
                  {typeIcons[server.server_type] || '\uD83D\uDDA5\uFE0F'} {server.name}
                </h3>
                <p className="text-sm text-gray-500">{server.provider} {server.location ? `- ${server.location}` : ''}</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span className={`px-2 py-1 rounded-full text-xs ${statusColors[server.status] || 'bg-gray-100 text-gray-600'}`}>{t('servers.' + server.status) || server.status}</span>
                {server.proxmox_vmid && (
                  <span className="px-2 py-0.5 rounded-full text-xs bg-purple-100 text-purple-700 font-mono">
                    VMID: {server.proxmox_vmid}
                  </span>
                )}
              </div>
            </div>
            <div className="space-y-2 text-sm">
              {server.public_ip && <div className="flex justify-between"><span className="text-gray-500">IP:</span><span className="font-mono">{server.public_ip}</span></div>}
              {server.os && <div className="flex justify-between"><span className="text-gray-500">OS:</span><span>{server.os}</span></div>}
              <div className="flex justify-between"><span className="text-gray-500">{t('servers.specs')}</span><span>{server.cpu} / {server.ram} / {server.storage}</span></div>
            </div>
            <div className="flex justify-end gap-2 mt-4 pt-2 border-t flex-wrap">
              <button onClick={() => setHealthServer(server)}
                title={t('servers.healthTitle')}
                className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all
                  ${serverAlerts[server.id]?.length ? 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-300' : 'bg-green-50 text-green-700 hover:bg-green-100 border border-green-200'}`}>
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                {t('servers.health')}
                {serverAlerts[server.id]?.length > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-red-600 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold">
                    {serverAlerts[server.id].length > 9 ? '!' : serverAlerts[server.id].length}
                  </span>
                )}
              </button>
              <button onClick={() => setAccessLogServer(server)}
                title={t('servers.accessLog')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-teal-50 text-teal-700 hover:bg-teal-100 border border-teal-200 transition-all">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" /></svg>
                {t('servers.accessLog')}
              </button>
              {server.proxmox_vmid && (
                <button onClick={() => setBackupServer(server)}
                  title={t('servers.backupHistory')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200 transition-all">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2 1 3 3 3h10c2 0 3-1 3-3V7M4 7c0-2 1-3 3-3h10c2 0 3 1 3 3M4 7h16M8 11h8M8 15h5" /></svg>
                  {t('servers.backupHistory')}
                </button>
              )}
              <button onClick={() => openEdit(server)}
                title={t('servers.edit')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 transition-all">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                {t('servers.edit')}
              </button>
              <button onClick={() => handleDelete(server.id)}
                title={t('servers.delete')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 transition-all">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                {t('servers.delete')}
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      <AnimatePresence>
        {showModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => { setShowModal(false); resetForm(); }}>
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">

              {/* Header */}
              <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center text-xl">
                    {editingServer ? '\u270F\uFE0F' : '\u2795'}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white">{editingServer ? t('servers.editTitle') : t('servers.addTitle')}</h2>
                    <p className="text-blue-100 text-sm">{editingServer ? t('servers.editDesc') : t('servers.addDesc')}</p>
                  </div>
                </div>
                <button onClick={() => { setShowModal(false); resetForm(); }}
                  className="w-8 h-8 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-colors">
                  ✕
                </button>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
                <div className="p-6 space-y-6">

                  {/* Basic Info Section */}
                  <div>
                    <div className="flex items-center gap-2 mb-4">
                      <span className="text-lg">📋</span>
                      <h3 className="font-semibold text-gray-700">{t('servers.sectionBasic')}</h3>
                      <div className="flex-1 h-px bg-gray-200"></div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('servers.nameLabel')} <span className="text-red-400">*</span></label>
                        <input type="text" required value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})}
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-gray-50 hover:bg-white" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('servers.hostnameLabel')}</label>
                        <input type="text" value={formData.hostname} onChange={(e) => setFormData({...formData, hostname: e.target.value})}
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-gray-50 hover:bg-white" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('servers.typeLabel')}</label>
                        <select value={formData.server_type} onChange={(e) => setFormData({...formData, server_type: e.target.value})}
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-gray-50 hover:bg-white">
                          <option value="vps">{t('servers.typeVps')}</option>
                          <option value="dedicated">{t('servers.typeDedicated')}</option>
                          <option value="cloud">{t('servers.typeCloud')}</option>
                          <option value="virtual">{t('servers.typeVirtual')}</option>
                          <option value="container">{t('servers.typeContainer')}</option>
                          <option value="active_directory">🏛️ Active Directory</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('servers.statusLabel')}</label>
                        <select value={formData.status} onChange={(e) => setFormData({...formData, status: e.target.value})}
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-gray-50 hover:bg-white">
                          <option value="active">{t('servers.active')}</option>
                          <option value="maintenance">{t('servers.maintenance')}</option>
                          <option value="inactive">{t('servers.inactive')}</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Network Section */}
                  <div>
                    <div className="flex items-center gap-2 mb-4">
                      <span className="text-lg">🌐</span>
                      <h3 className="font-semibold text-gray-700">{t('servers.sectionNetwork')}</h3>
                      <div className="flex-1 h-px bg-gray-200"></div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('servers.publicIpLabel')} <span className="text-red-400">*</span></label>
                        <input type="text" required value={formData.public_ip} onChange={(e) => setFormData({...formData, public_ip: e.target.value})}
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-gray-50 hover:bg-white font-mono text-sm" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('servers.privateIpLabel')}</label>
                        <input type="text" value={formData.private_ip} onChange={(e) => setFormData({...formData, private_ip: e.target.value})}
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-gray-50 hover:bg-white font-mono text-sm" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('servers.sshPortLabel')}</label>
                        <input type="text" value={formData.ssh_port} onChange={(e) => setFormData({...formData, ssh_port: e.target.value})}
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-gray-50 hover:bg-white font-mono text-sm" />
                      </div>
                    </div>
                  </div>

                  {/* Infrastructure Section */}
                  <div>
                    <div className="flex items-center gap-2 mb-4">
                      <span className="text-lg">⚙️</span>
                      <h3 className="font-semibold text-gray-700">{t('servers.sectionInfra')}</h3>
                      <div className="flex-1 h-px bg-gray-200"></div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('servers.providerLabel')}</label>
                        <input type="text" value={formData.provider} onChange={(e) => setFormData({...formData, provider: e.target.value})}
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-gray-50 hover:bg-white" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('servers.locationLabel')}</label>
                        <input type="text" value={formData.location} onChange={(e) => setFormData({...formData, location: e.target.value})}
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-gray-50 hover:bg-white" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('servers.osLabel')}</label>
                        <input type="text" value={formData.os} onChange={(e) => setFormData({...formData, os: e.target.value})}
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-gray-50 hover:bg-white" placeholder="e.g. Ubuntu 22.04" />
                      </div>
                    </div>
                  </div>

                  {/* Hardware Section */}
                  <div>
                    <div className="flex items-center gap-2 mb-4">
                      <span className="text-lg">💻</span>
                      <h3 className="font-semibold text-gray-700">{t('servers.sectionHardware')}</h3>
                      <div className="flex-1 h-px bg-gray-200"></div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('servers.cpuLabel')}</label>
                        <input type="text" value={formData.cpu} onChange={(e) => setFormData({...formData, cpu: e.target.value})}
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-gray-50 hover:bg-white" placeholder="e.g. 4 vCPU" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('servers.ramLabel')}</label>
                        <input type="text" value={formData.ram} onChange={(e) => setFormData({...formData, ram: e.target.value})}
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-gray-50 hover:bg-white" placeholder="e.g. 8 GB" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('servers.storageLabel')}</label>
                        <input type="text" value={formData.storage} onChange={(e) => setFormData({...formData, storage: e.target.value})}
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-gray-50 hover:bg-white" placeholder="e.g. 100 GB SSD" />
                      </div>
                    </div>
                  </div>

                  {/* Access Section */}
                  <div>
                    <div className="flex items-center gap-2 mb-4">
                      <span className="text-lg">🔐</span>
                      <h3 className="font-semibold text-gray-700">{t('servers.sectionAccess')}</h3>
                      <div className="flex-1 h-px bg-gray-200"></div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('servers.usernameLabel')}</label>
                        <input type="text" value={formData.username} onChange={(e) => setFormData({...formData, username: e.target.value})}
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-gray-50 hover:bg-white" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('servers.passwordLabel')}</label>
                        <input type="password" value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})}
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-gray-50 hover:bg-white"
                          placeholder={editingServer ? t('servers.passwordPlaceholder') : ''} />
                      </div>
                    </div>
                  </div>

                  {/* Notes */}
                  <div>
                    <div className="flex items-center gap-2 mb-4">
                      <span className="text-lg">📝</span>
                      <h3 className="font-semibold text-gray-700">{t('servers.notesLabel')}</h3>
                      <div className="flex-1 h-px bg-gray-200"></div>
                    </div>
                    <textarea value={formData.notes} onChange={(e) => setFormData({...formData, notes: e.target.value})}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-gray-50 hover:bg-white resize-none" rows="3"
                      placeholder={t('servers.notesPlaceholder')} />
                  </div>
                </div>

                {/* Footer */}
                <div className="px-6 py-4 bg-gray-50 border-t flex justify-end gap-3 sticky bottom-0">
                  <button type="button" onClick={() => { setShowModal(false); resetForm(); }}
                    className="px-6 py-2.5 border border-gray-300 rounded-xl text-gray-600 hover:bg-gray-100 font-medium transition-colors">
                    {t('servers.cancel')}
                  </button>
                  <button type="submit"
                    className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:from-blue-700 hover:to-indigo-700 font-medium shadow-lg shadow-blue-500/25 transition-all hover:shadow-blue-500/40">
                    {editingServer ? t('servers.update') : t('servers.add')}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ProxmoxImportModal
        show={showImportModal}
        onClose={() => setShowImportModal(false)}
        onImported={() => { fetchServers(); fetchStats(); }}
        t={t}
      />

      <AnimatePresence>
        {healthServer && (
          <HealthModal
            show={!!healthServer}
            server={healthServer}
            onClose={() => setHealthServer(null)}
            t={t}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {backupServer && (
          <BackupHistoryModal
            show={!!backupServer}
            server={backupServer}
            onClose={() => setBackupServer(null)}
            t={t}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {accessLogServer && (
          <AccessLogModal
            show={!!accessLogServer}
            server={accessLogServer}
            onClose={() => setAccessLogServer(null)}
            t={t}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showDeleteModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => { setShowDeleteModal(false); setDeleteTargetId(null); }}>
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
              <div className="flex flex-col items-center text-center gap-4">
                <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center">
                  <svg className="w-7 h-7 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">{t('servers.deleteTitle')}</h3>
                  <p className="text-sm text-gray-500 mt-1">{t('servers.deleteConfirm')}</p>
                </div>
                <div className="flex gap-3 w-full">
                  <button onClick={() => { setShowDeleteModal(false); setDeleteTargetId(null); }}
                    className="flex-1 px-4 py-2.5 border border-gray-300 rounded-xl text-gray-600 hover:bg-gray-50 font-medium">
                    {t('servers.cancelDelete')}
                  </button>
                  <button onClick={confirmDelete}
                    className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-xl hover:bg-red-700 font-medium">
                    {t('servers.yesDelete')}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Servers;

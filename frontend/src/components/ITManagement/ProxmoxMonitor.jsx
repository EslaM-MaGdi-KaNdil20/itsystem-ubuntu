import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { toast, Toaster } from 'react-hot-toast';
import { useLang } from '../../contexts/LanguageContext';
import PageHeader from '../PageHeader';

const API_URL = `/api`;
const authHeaders = () => ({ 'Content-Type': 'application/json' });

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function formatUptime(seconds) {
  if (!seconds) return '\u2014';
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function StatusBadge({ status }) {
  const { t } = useLang();
  const colors = {
    running: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    stopped: 'bg-red-100 text-red-700 border-red-200',
    paused: 'bg-amber-100 text-amber-700 border-amber-200',
    online: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    offline: 'bg-red-100 text-red-700 border-red-200',
  };
  const label = ['running','stopped','paused','online','offline'].includes(status)
    ? t('proxmox.' + status) : status;
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${colors[status] || 'bg-gray-100 text-gray-600 border-gray-200'}`}>
      {label}
    </span>
  );
}

function UsageBar({ label, value, total, percentage, color = 'blue', icon }) {
  const pct = percentage || (total ? ((value / total) * 100).toFixed(1) : 0);
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between items-center">
        <span className="text-sm font-medium text-gray-600 flex items-center gap-1.5">{icon} {label}</span>
        <span className="text-sm font-bold text-gray-800">{pct}%</span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-2.5">
        <div className={`h-2.5 rounded-full transition-all duration-500 ${pct > 90 ? 'bg-red-500' : pct > 75 ? 'bg-amber-500' : 'bg-blue-500'}`} style={{ width: `${Math.min(pct, 100)}%` }} />
      </div>
      {total && <p className="text-xs text-gray-400">{formatBytes(value)} / {formatBytes(total)}</p>}
    </div>
  );
}

function ThresholdSettings({ thresholds, onSave, t }) {
  const defaultMetrics = [
    { metric: 'cpu', label: t('proxmox.nodeCpu'), warning: 80, critical: 95, enabled: true },
    { metric: 'memory', label: t('proxmox.nodeMemory'), warning: 80, critical: 95, enabled: true },
    { metric: 'disk', label: t('proxmox.nodeDisk'), warning: 85, critical: 95, enabled: true },
    { metric: 'guest_cpu', label: t('proxmox.guestCpu'), warning: 85, critical: 95, enabled: false },
    { metric: 'guest_memory', label: t('proxmox.guestMemory'), warning: 85, critical: 95, enabled: false },
  ];

  const [metrics, setMetrics] = useState(
    defaultMetrics.map(d => {
      const existing = thresholds.find(th => th.metric === d.metric);
      return existing ? { ...d, warning: parseFloat(existing.warning_threshold), critical: parseFloat(existing.critical_threshold), enabled: existing.enabled } : d;
    })
  );

  const updateMetric = (idx, field, val) => {
    const updated = [...metrics];
    updated[idx] = { ...updated[idx], [field]: field === 'enabled' ? val : parseFloat(val) || 0 };
    setMetrics(updated);
  };

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b">
              <th className="text-start py-2 text-sm font-medium text-gray-600">{t('proxmox.metric')}</th>
              <th className="text-start py-2 text-sm font-medium text-gray-600 px-4">{t('proxmox.enabled')}</th>
              <th className="text-start py-2 text-sm font-medium text-gray-600 px-4">{t('proxmox.warningAt')}</th>
              <th className="text-start py-2 text-sm font-medium text-gray-600 px-4">{t('proxmox.criticalAt')}</th>
            </tr>
          </thead>
          <tbody>
            {metrics.map((m, idx) => (
              <tr key={m.metric} className="border-b last:border-0">
                <td className="py-3 text-sm font-medium text-gray-800">{m.label}</td>
                <td className="py-3 px-4">
                  <input type="checkbox" className="rounded" checked={m.enabled} onChange={e => updateMetric(idx, 'enabled', e.target.checked)} />
                </td>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    <input type="number" min="0" max="100" className="w-20 border rounded-lg px-3 py-1.5 text-sm" value={m.warning} onChange={e => updateMetric(idx, 'warning', e.target.value)} disabled={!m.enabled} />
                    <span className="text-sm text-gray-400">%</span>
                  </div>
                </td>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    <input type="number" min="0" max="100" className="w-20 border rounded-lg px-3 py-1.5 text-sm" value={m.critical} onChange={e => updateMetric(idx, 'critical', e.target.value)} disabled={!m.enabled} />
                    <span className="text-sm text-gray-400">%</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex justify-end">
        <button onClick={() => onSave(metrics)} className="px-6 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 font-medium text-sm">
          {t('proxmox.saveThresholds')}
        </button>
      </div>
    </div>
  );
}

function ConfigModal({ show, onClose, onSave, config, t }) {
  const [form, setForm] = useState({ host: '', port: 8006, token_id: '', token_secret: '', node_name: '', verify_ssl: false, label: 'Proxmox Server' });
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  useEffect(() => {
    if (config) setForm({ ...config, token_secret: '' });
    else setForm({ host: '', port: 8006, token_id: '', token_secret: '', node_name: '', verify_ssl: false, label: 'Proxmox Server' });
  }, [config, show]);

  const handleTest = async () => {
    setTesting(true); setTestResult(null);
    try {
      const res = await fetch(`${API_URL}/proxmox/test-connection`, { method: 'POST', credentials: 'include', headers: authHeaders(), body: JSON.stringify(form) });
      setTestResult(await res.json());
    } catch (e) { setTestResult({ success: false, error: e.message }); }
    finally { setTesting(false); }
  };

  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6">
        <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">{'\u2699\uFE0F'} {t('proxmox.configTitle')}</h3>
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">{t('proxmox.label')}</label>
            <input className="w-full border rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none" value={form.label} onChange={e => setForm({ ...form, label: e.target.value })} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-600 mb-1">{t('proxmox.host')}</label>
              <input className="w-full border rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none" placeholder="10.1.0.X" value={form.host} onChange={e => setForm({ ...form, host: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">{t('proxmox.port')}</label>
              <input type="number" className="w-full border rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none" value={form.port} onChange={e => setForm({ ...form, port: parseInt(e.target.value) })} />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">{t('proxmox.tokenId')}</label>
            <input className="w-full border rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none font-mono text-sm" placeholder="user@pam!token-name" value={form.token_id} onChange={e => setForm({ ...form, token_id: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">{t('proxmox.tokenSecret')}</label>
            <input type="password" className="w-full border rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none font-mono text-sm" placeholder={config ? t('proxmox.leaveBlank') : 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx'} value={form.token_secret} onChange={e => setForm({ ...form, token_secret: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">{t('proxmox.nodeName')}</label>
            <input className="w-full border rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none" placeholder={t('proxmox.nodeNamePlaceholder')} value={form.node_name} onChange={e => setForm({ ...form, node_name: e.target.value })} />
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-600">
            <input type="checkbox" className="rounded" checked={form.verify_ssl} onChange={e => setForm({ ...form, verify_ssl: e.target.checked })} />
            {t('proxmox.verifySsl')}
          </label>
          {testResult && (
            <div className={`p-3 rounded-xl text-sm ${testResult.success ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
              {testResult.success ? `\u2705 ${t('proxmox.connected')} \u2014 Proxmox VE ${testResult.version}` : `\u274C ${testResult.error}`}
            </div>
          )}
        </div>
        <div className="flex gap-3 mt-5">
          <button onClick={handleTest} disabled={testing || !form.host || !form.token_id} className="px-4 py-2.5 bg-amber-500 text-white rounded-xl hover:bg-amber-600 disabled:opacity-50 font-medium">
            {testing ? '...' : `\uD83D\uDD0C ${t('proxmox.testBtn')}`}
          </button>
          <div className="flex-1" />
          <button onClick={onClose} className="px-4 py-2.5 border border-gray-300 rounded-xl text-gray-600 hover:bg-gray-50">{t('proxmox.cancel')}</button>
          <button onClick={() => onSave(form)} disabled={!form.host || !form.token_id || (!config && !form.token_secret)} className="px-4 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 font-medium">{t('proxmox.save')}</button>
        </div>
      </motion.div>
    </div>
  );
}

function VMDetailModal({ guest, node, onClose, onAction, t, isSuperAdmin }) {
  if (!guest) return null;
  const isVM = guest.type === 'qemu';
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl p-6">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              {isVM ? '\uD83D\uDDA5\uFE0F' : '\uD83D\uDCE6'} {guest.name || `VM ${guest.vmid}`}
            </h3>
            <p className="text-sm text-gray-500">VMID: {guest.vmid} {'\u2022'} {isVM ? t('proxmox.virtualMachine') : t('proxmox.lxcContainer')}</p>
          </div>
          <StatusBadge status={guest.status} />
        </div>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="bg-gray-50 rounded-xl p-4">
            <UsageBar label={t('proxmox.cpu')} percentage={((guest.cpu || 0) * 100).toFixed(1)} color="blue" icon={'\u26A1'} />
          </div>
          <div className="bg-gray-50 rounded-xl p-4">
            <UsageBar label={t('proxmox.ram')} value={guest.mem} total={guest.maxmem} color="purple" icon={'\uD83E\uDDE0'} />
          </div>
          <div className="bg-gray-50 rounded-xl p-4">
            <UsageBar label={t('proxmox.disk')} value={guest.disk} total={guest.maxdisk} color="amber" icon={'\uD83D\uDCBE'} />
          </div>
          <div className="bg-gray-50 rounded-xl p-4 space-y-2">
            <p className="text-sm text-gray-500">{t('proxmox.uptime')}</p>
            <p className="text-lg font-bold text-gray-800">{formatUptime(guest.uptime)}</p>
            {guest.netin !== undefined && <p className="text-xs text-gray-400">{'\u2B07'} {formatBytes(guest.netin)} / {'\u2B06'} {formatBytes(guest.netout)}</p>}
          </div>
        </div>
        {isSuperAdmin && (
          <div className="flex gap-2 mb-4">
            {guest.status === 'stopped' ? (
              <button onClick={() => onAction(guest.vmid, 'start', guest.type)} className="px-4 py-2 bg-emerald-500 text-white rounded-xl hover:bg-emerald-600 text-sm font-medium">{'\u25B6'} {t('proxmox.start')}</button>
            ) : (
              <>
                <button onClick={() => onAction(guest.vmid, 'shutdown', guest.type)} className="px-4 py-2 bg-amber-500 text-white rounded-xl hover:bg-amber-600 text-sm font-medium">{'\u23F9'} {t('proxmox.shutdown')}</button>
                {isVM && <button onClick={() => onAction(guest.vmid, 'reboot', guest.type)} className="px-4 py-2 bg-blue-500 text-white rounded-xl hover:bg-blue-600 text-sm font-medium">{'\uD83D\uDD04'} {t('proxmox.reboot')}</button>}
                <button onClick={() => onAction(guest.vmid, 'stop', guest.type)} className="px-4 py-2 bg-red-500 text-white rounded-xl hover:bg-red-600 text-sm font-medium">{'\u26D4'} {t('proxmox.forceStop')}</button>
              </>
            )}
          </div>
        )}
        <div className="flex justify-end">
          <button onClick={onClose} className="px-4 py-2.5 border border-gray-300 rounded-xl text-gray-600 hover:bg-gray-50">{t('proxmox.close')}</button>
        </div>
      </motion.div>
    </div>
  );
}

export default function ProxmoxMonitor() {
  const { t, lang } = useLang();
  const navigate = useNavigate();
  const [tab, setTab] = useState('dashboard');
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedGuest, setSelectedGuest] = useState(null);
  const [selectedNode, setSelectedNode] = useState('');
  const [backups, setBackups] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(null);
  const [noConfig, setNoConfig] = useState(false);
  const [alerts, setAlerts] = useState([]);
  const [alertStats, setAlertStats] = useState({ total: 0, unread: 0, critical: 0, warning: 0 });
  const [thresholds, setThresholds] = useState([]);
  const [showThresholdSettings, setShowThresholdSettings] = useState(false);
  const [disks, setDisks] = useState([]);
  const [disksLoading, setDisksLoading] = useState(false);
  const [smartModal, setSmartModal] = useState(null); // { node, devpath, data }

  const isSuperAdmin = () => {
    try { const u = JSON.parse(localStorage.getItem('user')); return u?.role === 'super_admin'; } catch { return false; }
  };

  const fetchDashboard = useCallback(async (node) => {
    try {
      const q = node ? `?node=${node}` : '';
      const res = await fetch(`${API_URL}/proxmox/dashboard${q}`, { credentials: 'include', headers: authHeaders() });
      if (!res.ok) {
        const err = await res.json();
        if (err.error?.includes('No active Proxmox')) { setNoConfig(true); return; }
        throw new Error(err.error);
      }
      const data = await res.json();
      setDashboard(data);
      setNoConfig(false);
      setLastRefresh(new Date());
      if (data.availableNodes?.length && !selectedNode) setSelectedNode(data.node?.name || data.availableNodes[0]);
    } catch (error) {
      console.error('Dashboard error:', error);
    } finally { setLoading(false); }
  }, [selectedNode]);

  const fetchBackups = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/proxmox/backups${selectedNode ? `?node=${selectedNode}` : ''}`, { credentials: 'include', headers: authHeaders() });
      if (res.ok) setBackups(await res.json());
    } catch (e) { console.error(e); }
  }, [selectedNode]);

  const fetchTasks = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/proxmox/tasks${selectedNode ? `?node=${selectedNode}` : ''}`, { credentials: 'include', headers: authHeaders() });
      if (res.ok) { const data = await res.json(); setTasks(Array.isArray(data) ? data : []); }
    } catch (e) { console.error(e); }
  }, [selectedNode]);

  const fetchAlerts = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/proxmox/alerts`, { credentials: 'include', headers: authHeaders() });
      if (res.ok) setAlerts(await res.json());
    } catch (e) { console.error(e); }
  }, []);

  const fetchAlertStats = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/proxmox/alerts/stats`, { credentials: 'include', headers: authHeaders() });
      if (res.ok) setAlertStats(await res.json());
    } catch (e) { console.error(e); }
  }, []);

  const fetchThresholds = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/proxmox/thresholds`, { credentials: 'include', headers: authHeaders() });
      if (res.ok) setThresholds(await res.json());
    } catch (e) { console.error(e); }
  }, []);

  const fetchDisks = useCallback(async () => {
    setDisksLoading(true);
    try {
      const res = await fetch(`${API_URL}/proxmox/disks`, { credentials: 'include', headers: authHeaders() });
      if (res.ok) setDisks(await res.json());
    } catch (e) { console.error(e); }
    finally { setDisksLoading(false); }
  }, []);

  const fetchSmart = async (node, devpath) => {
    try {
      const res = await fetch(`${API_URL}/proxmox/disks/smart?node=${encodeURIComponent(node)}&disk=${encodeURIComponent(devpath)}`, { credentials: 'include', headers: authHeaders() });
      if (res.ok) {
        const data = await res.json();
        setSmartModal({ node, devpath, data });
      } else { toast.error('SMART data not available'); }
    } catch (e) { toast.error(e.message); }
  };

  const handleResolveAlert = async (id) => {
    try {
      const res = await fetch(`${API_URL}/proxmox/alerts/${id}/resolve`, { method: 'PUT', credentials: 'include', headers: authHeaders() });
      if (res.ok) { toast.success(t('proxmox.alertResolved')); fetchAlerts(); fetchAlertStats(); }
    } catch (e) { toast.error(e.message); }
  };

  const handleResolveAll = async () => {
    try {
      const res = await fetch(`${API_URL}/proxmox/alerts/resolve-all`, { method: 'POST', credentials: 'include', headers: authHeaders() });
      if (res.ok) { toast.success(t('proxmox.allAlertsResolved')); fetchAlerts(); fetchAlertStats(); }
    } catch (e) { toast.error(e.message); }
  };

  const handleSaveThresholds = async (metrics) => {
    try {
      const res = await fetch(`${API_URL}/proxmox/thresholds`, {
        method: 'POST', credentials: 'include', headers: authHeaders(),
        body: JSON.stringify({ metrics })
      });
      if (res.ok) { toast.success(t('proxmox.thresholdsSaved')); setShowThresholdSettings(false); fetchThresholds(); }
      else { toast.error((await res.json()).error); }
    } catch (e) { toast.error(e.message); }
  };

  useEffect(() => { fetchDashboard(); fetchAlertStats(); }, []);
  useEffect(() => { if (tab === 'backups') fetchBackups(); if (tab === 'tasks') fetchTasks(); if (tab === 'alerts') { fetchAlerts(); fetchThresholds(); } if (tab === 'disks') fetchDisks(); }, [tab, selectedNode]);
  useEffect(() => {
    if (!autoRefresh || noConfig) return;
    const interval = setInterval(() => fetchDashboard(selectedNode), 30000);
    return () => clearInterval(interval);
  }, [autoRefresh, selectedNode, noConfig, fetchDashboard]);

  const handleVMAction = async (vmid, action, type) => {
    try {
      const endpoint = type === 'lxc' ? 'containers' : 'vms';
      const res = await fetch(`${API_URL}/proxmox/${endpoint}/${vmid}/${action}`, {
        method: 'POST', credentials: 'include', headers: authHeaders(), body: JSON.stringify({ node: selectedNode })
      });
      if (res.ok) { toast.success(t('proxmox.actionSent')); setSelectedGuest(null); setTimeout(() => fetchDashboard(selectedNode), 3000); }
      else { toast.error((await res.json()).error); }
    } catch (e) { toast.error(e.message); }
  };

  const tabs = [
    { id: 'dashboard', label: t('proxmox.tabDashboard'), icon: '\uD83D\uDCCA' },
    { id: 'guests', label: t('proxmox.tabGuests'), icon: '\uD83D\uDDA5\uFE0F' },
    { id: 'storage', label: t('proxmox.tabStorage'), icon: '\uD83D\uDCBE' },
    { id: 'backups', label: t('proxmox.tabBackups'), icon: '\uD83D\uDCCB' },
    { id: 'tasks', label: t('proxmox.tabTasks'), icon: '\uD83D\uDCDD' },
    { id: 'disks', label: lang === 'ar' ? 'صحة الأقراص' : 'Disk Health', icon: '\uD83D\uDCBF' },
    { id: 'alerts', label: t('proxmox.tabAlerts'), icon: '\uD83D\uDD14', badge: alertStats.unread || 0 },
  ];

  if (noConfig && !loading) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <Toaster position="top-center" />
        <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
          <div className="text-6xl mb-4">{'\uD83D\uDD0C'}</div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">{t('proxmox.noConfig')}</h2>
          <p className="text-gray-500 mb-6">{t('proxmox.noConfigDesc')}</p>
          {isSuperAdmin() && (
            <button onClick={() => navigate('/settings')} className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 font-medium">
              {'\u2699\uFE0F'} {t('proxmox.setupInSettings')}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <Toaster position="top-center" />
      <PageHeader title={t('proxmox.title')} subtitle={lastRefresh ? `${t('proxmox.lastRefresh')}: ${lastRefresh.toLocaleTimeString(lang === 'ar' ? 'ar-EG' : 'en-US')}` : ''}>
          {dashboard?.availableNodes?.length > 1 && (
            <select className="border rounded-xl px-3 py-2 text-sm" value={selectedNode} onChange={e => { setSelectedNode(e.target.value); fetchDashboard(e.target.value); }}>
              {dashboard.availableNodes.map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          )}
          <label className="flex items-center gap-2 text-sm text-gray-600">
            <input type="checkbox" className="rounded" checked={autoRefresh} onChange={e => setAutoRefresh(e.target.checked)} />
            {t('proxmox.autoRefresh')}
          </label>
          <button onClick={() => fetchDashboard(selectedNode)} className="p-2.5 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100">{'\uD83D\uDD04'}</button>
      </PageHeader>

      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 overflow-x-auto">
        {tabs.map(tb => (
          <button key={tb.id} onClick={() => setTab(tb.id)} className={`flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${tab === tb.id ? 'bg-white shadow-sm text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}>
            {tb.icon} {tb.label}
            {tb.badge > 0 && <span className="ms-1 px-1.5 py-0.5 bg-red-500 text-white text-xs rounded-full min-w-[20px] text-center">{tb.badge}</span>}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500" />
        </div>
      ) : (
        <>
          {tab === 'dashboard' && dashboard && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-5 text-white shadow-lg">
                  <p className="text-emerald-100 text-sm">{t('proxmox.nodeStatus')}</p>
                  <p className="text-3xl font-bold mt-1">{dashboard.node?.status === 'online' ? '\uD83D\uDFE2' : '\uD83D\uDD34'} {dashboard.node?.status}</p>
                  <p className="text-emerald-200 text-xs mt-2">{'\u23F1'} {t('proxmox.uptime')}: {formatUptime(dashboard.node?.uptime)}</p>
                </motion.div>
                <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.05 }} className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl p-5 text-white shadow-lg">
                  <p className="text-blue-100 text-sm">{t('proxmox.totalGuests')}</p>
                  <p className="text-3xl font-bold mt-1">{dashboard.summary?.total || 0}</p>
                  <p className="text-blue-200 text-xs mt-2">{'\uD83D\uDDA5\uFE0F'} {dashboard.summary?.vms} VMs {'\u2022'} {'\uD83D\uDCE6'} {dashboard.summary?.containers} CTs</p>
                </motion.div>
                <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 }} className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl p-5 text-white shadow-lg">
                  <p className="text-purple-100 text-sm">{t('proxmox.running')}</p>
                  <p className="text-3xl font-bold mt-1 text-emerald-300">{dashboard.summary?.running || 0}</p>
                  <p className="text-purple-200 text-xs mt-2">{'\uD83D\uDD34'} {t('proxmox.stopped')}: {dashboard.summary?.stopped || 0}</p>
                </motion.div>
                <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.15 }} className="bg-gradient-to-br from-amber-500 to-amber-600 rounded-2xl p-5 text-white shadow-lg">
                  <p className="text-amber-100 text-sm">{t('proxmox.cpu')}</p>
                  <p className="text-3xl font-bold mt-1">{((dashboard.node?.cpu?.usage || 0) * 100).toFixed(1)}%</p>
                  <p className="text-amber-200 text-xs mt-2">{'\uD83D\uDD22'} {dashboard.node?.cpu?.cores} {t('proxmox.cores')}</p>
                </motion.div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="bg-white rounded-2xl shadow-lg p-6">
                  <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">{'\u26A1'} {t('proxmox.cpuUsage')}</h3>
                  <div className="flex items-center justify-center h-32">
                    <div className="relative w-32 h-32">
                      <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 120 120">
                        <circle cx="60" cy="60" r="50" stroke="#e5e7eb" strokeWidth="10" fill="none" />
                        <circle cx="60" cy="60" r="50" stroke={((dashboard.node?.cpu?.usage || 0) * 100) > 80 ? '#ef4444' : '#3b82f6'} strokeWidth="10" fill="none"
                          strokeDasharray={`${((dashboard.node?.cpu?.usage || 0) * 100) * 3.14} 314`} strokeLinecap="round" />
                      </svg>
                      <span className="absolute inset-0 flex items-center justify-center text-2xl font-bold text-gray-800">
                        {((dashboard.node?.cpu?.usage || 0) * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                  <p className="text-center text-sm text-gray-500 mt-2">{dashboard.node?.cpu?.cores} {t('proxmox.cores')}</p>
                </div>
                <div className="bg-white rounded-2xl shadow-lg p-6">
                  <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">{'\uD83E\uDDE0'} {t('proxmox.memUsage')}</h3>
                  <UsageBar label={t('proxmox.ram')} value={dashboard.node?.memory?.used} total={dashboard.node?.memory?.total} percentage={dashboard.node?.memory?.percentage} color="purple" icon="" />
                  <div className="mt-4 text-xs text-gray-400">
                    <p>{t('proxmox.used')}: {formatBytes(dashboard.node?.memory?.used)}</p>
                    <p>{t('proxmox.total')}: {formatBytes(dashboard.node?.memory?.total)}</p>
                  </div>
                </div>
                <div className="bg-white rounded-2xl shadow-lg p-6">
                  <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">{'\uD83D\uDCBE'} {t('proxmox.diskUsage')}</h3>
                  <UsageBar label={t('proxmox.rootfs')} value={dashboard.node?.disk?.used} total={dashboard.node?.disk?.total} percentage={dashboard.node?.disk?.percentage} color="amber" icon="" />
                  <div className="mt-4 text-xs text-gray-400">
                    <p>{t('proxmox.used')}: {formatBytes(dashboard.node?.disk?.used)}</p>
                    <p>{t('proxmox.total')}: {formatBytes(dashboard.node?.disk?.total)}</p>
                  </div>
                </div>
              </div>

              {dashboard.storage?.length > 0 && (
                <div className="bg-white rounded-2xl shadow-lg p-6">
                  <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">{'\uD83D\uDCC1'} {t('proxmox.storageOverview')}</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {dashboard.storage.map((s, i) => (
                      <div key={i} className="border rounded-xl p-4 hover:shadow-md transition-shadow">
                        <div className="flex justify-between items-center mb-2">
                          <span className="font-semibold text-gray-700">{s.storage}</span>
                          {s.active ? <StatusBadge status="online" /> : s.enabled === 0 ? <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500">{lang === 'ar' ? 'معطل' : 'Disabled'}</span> : <StatusBadge status="offline" />}
                          {s.shared === 1 && <span className="text-xs text-blue-400" title="Shared">🔗</span>}
                        </div>
                        <UsageBar label={s.type} value={s.used} total={s.total} percentage={s.percentage} color="blue" icon="" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-white rounded-2xl shadow-lg p-6">
                <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">{'\uD83D\uDDA5\uFE0F'} {t('proxmox.guestsOverview')}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {(dashboard.guests || []).map(g => (
                    <div key={g.vmid} onClick={() => setSelectedGuest(g)} className="border rounded-xl p-4 cursor-pointer hover:shadow-md hover:border-blue-300 transition-all">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-semibold text-gray-700 flex items-center gap-1.5">
                          {g.type === 'qemu' ? '\uD83D\uDDA5\uFE0F' : '\uD83D\uDCE6'} {g.name || `ID ${g.vmid}`}
                        </span>
                        <StatusBadge status={g.status} />
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-xs text-gray-500">
                        <span>{'\u26A1'} {((g.cpu || 0) * 100).toFixed(0)}%</span>
                        <span>{'\uD83E\uDDE0'} {g.maxmem ? ((g.mem / g.maxmem) * 100).toFixed(0) : 0}%</span>
                        <span>{'\uD83D\uDCBE'} {formatBytes(g.maxdisk)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'guests' && dashboard && (
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-start text-xs font-medium text-gray-500 uppercase">{t('proxmox.type')}</th>
                      <th className="px-4 py-3 text-start text-xs font-medium text-gray-500 uppercase">VMID</th>
                      <th className="px-4 py-3 text-start text-xs font-medium text-gray-500 uppercase">{t('proxmox.name')}</th>
                      <th className="px-4 py-3 text-start text-xs font-medium text-gray-500 uppercase">{t('proxmox.status')}</th>
                      <th className="px-4 py-3 text-start text-xs font-medium text-gray-500 uppercase">{t('proxmox.cpu')}</th>
                      <th className="px-4 py-3 text-start text-xs font-medium text-gray-500 uppercase">{t('proxmox.ram')}</th>
                      <th className="px-4 py-3 text-start text-xs font-medium text-gray-500 uppercase">{t('proxmox.disk')}</th>
                      <th className="px-4 py-3 text-start text-xs font-medium text-gray-500 uppercase">{t('proxmox.uptime')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {(dashboard.guests || []).map(g => (
                      <tr key={g.vmid} onClick={() => setSelectedGuest(g)} className="hover:bg-blue-50 cursor-pointer transition-colors">
                        <td className="px-4 py-3 text-sm">{g.type === 'qemu' ? `\uD83D\uDDA5\uFE0F ${t('proxmox.vm')}` : `\uD83D\uDCE6 ${t('proxmox.ct')}`}</td>
                        <td className="px-4 py-3 text-sm font-mono">{g.vmid}</td>
                        <td className="px-4 py-3 text-sm font-medium text-gray-800">{g.name || '\u2014'}</td>
                        <td className="px-4 py-3"><StatusBadge status={g.status} /></td>
                        <td className="px-4 py-3 text-sm">{((g.cpu || 0) * 100).toFixed(1)}%</td>
                        <td className="px-4 py-3 text-sm">{formatBytes(g.mem)} / {formatBytes(g.maxmem)}</td>
                        <td className="px-4 py-3 text-sm">{formatBytes(g.disk || g.maxdisk)}</td>
                        <td className="px-4 py-3 text-sm">{formatUptime(g.uptime)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'storage' && dashboard && (
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-start text-xs font-medium text-gray-500 uppercase">{t('proxmox.storageName')}</th>
                      <th className="px-4 py-3 text-start text-xs font-medium text-gray-500 uppercase">{t('proxmox.type')}</th>
                      <th className="px-4 py-3 text-start text-xs font-medium text-gray-500 uppercase">{t('proxmox.used')}</th>
                      <th className="px-4 py-3 text-start text-xs font-medium text-gray-500 uppercase">{t('proxmox.total')}</th>
                      <th className="px-4 py-3 text-start text-xs font-medium text-gray-500 uppercase">{t('proxmox.usage')}</th>
                      <th className="px-4 py-3 text-start text-xs font-medium text-gray-500 uppercase">{t('proxmox.status')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {(dashboard.storage || []).map((s, i) => (
                      <tr key={i} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm font-medium text-gray-800">{s.storage}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{s.type}</td>
                        <td className="px-4 py-3 text-sm">{formatBytes(s.used)}</td>
                        <td className="px-4 py-3 text-sm">{formatBytes(s.total)}</td>
                        <td className="px-4 py-3 w-48"><UsageBar label="" value={s.used} total={s.total} percentage={s.percentage} /></td>
                        <td className="px-4 py-3">{s.active ? <StatusBadge status="online" /> : s.enabled === 0 ? <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500">{lang === 'ar' ? 'معطل على هذه النود' : 'Disabled on node'}</span> : <StatusBadge status="offline" />}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'backups' && (
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
              <div className="p-4 border-b flex items-center justify-between">
                <h3 className="font-bold text-gray-800">{'\uD83D\uDCCB'} {t('proxmox.backupList')}</h3>
                <span className="text-sm text-gray-500">{backups.length} {t('proxmox.backupsFound')}</span>
              </div>
              {backups.length === 0 ? (
                <div className="p-8 text-center text-gray-400">
                  <p className="text-4xl mb-2">{'\uD83D\uDCCB'}</p>
                  <p>{t('proxmox.noBackups')}</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-start text-xs font-medium text-gray-500 uppercase">VMID</th>
                        <th className="px-4 py-3 text-start text-xs font-medium text-gray-500 uppercase">{t('proxmox.filename')}</th>
                        <th className="px-4 py-3 text-start text-xs font-medium text-gray-500 uppercase">{t('proxmox.size')}</th>
                        <th className="px-4 py-3 text-start text-xs font-medium text-gray-500 uppercase">{t('proxmox.date')}</th>
                        <th className="px-4 py-3 text-start text-xs font-medium text-gray-500 uppercase">{t('proxmox.format')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {backups.map((b, i) => (
                        <tr key={i} className="hover:bg-gray-50">
                          <td className="px-4 py-3 text-sm font-mono">{b.vmid || '\u2014'}</td>
                          <td className="px-4 py-3 text-sm text-gray-800 font-mono text-xs">{b.volid?.split('/').pop() || b.volid}</td>
                          <td className="px-4 py-3 text-sm">{formatBytes(b.size)}</td>
                          <td className="px-4 py-3 text-sm">{b.ctime ? new Date(b.ctime * 1000).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US') : '\u2014'}</td>
                          <td className="px-4 py-3 text-sm">{b.format || '\u2014'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === 'tasks' && (
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
              <div className="p-4 border-b">
                <h3 className="font-bold text-gray-800">{'\uD83D\uDCDD'} {t('proxmox.recentTasks')}</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-start text-xs font-medium text-gray-500 uppercase">{t('proxmox.taskType')}</th>
                      <th className="px-4 py-3 text-start text-xs font-medium text-gray-500 uppercase">{t('proxmox.status')}</th>
                      <th className="px-4 py-3 text-start text-xs font-medium text-gray-500 uppercase">{t('proxmox.user')}</th>
                      <th className="px-4 py-3 text-start text-xs font-medium text-gray-500 uppercase">{t('proxmox.startTime')}</th>
                      <th className="px-4 py-3 text-start text-xs font-medium text-gray-500 uppercase">{t('proxmox.duration')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {tasks.map((tk, i) => (
                      <tr key={i} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm font-medium text-gray-800">{tk.type}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${tk.status === 'OK' ? 'bg-emerald-100 text-emerald-700' : tk.status?.includes('ERROR') ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                            {tk.status || 'running'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">{tk.user}</td>
                        <td className="px-4 py-3 text-sm">{tk.starttime ? new Date(tk.starttime * 1000).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US') : '\u2014'}</td>
                        <td className="px-4 py-3 text-sm">{tk.endtime && tk.starttime ? formatUptime(tk.endtime - tk.starttime) : '\u2014'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'disks' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">{disks.length} {lang === 'ar' ? 'قرص مادي عبر كل النودات' : 'physical disks across all nodes'}</p>
                <button onClick={fetchDisks} className={`px-3 py-2 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 text-sm font-medium ${disksLoading ? 'animate-pulse' : ''}`}>
                  🔄 {lang === 'ar' ? 'تحديث' : 'Refresh'}
                </button>
              </div>
              {disksLoading ? (
                <div className="flex items-center justify-center h-48">
                  <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-500" />
                </div>
              ) : disks.length === 0 ? (
                <div className="bg-white rounded-2xl shadow-lg p-10 text-center text-gray-400">
                  <p className="text-4xl mb-2">💿</p>
                  <p>{lang === 'ar' ? 'لا توجد أقراص' : 'No disks found'}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                  {disks.map((d, i) => {
                    const health = d.health || 'UNKNOWN';
                    const passed = health === 'PASSED' || health === 'OK';
                    const sizeGB = d.size ? Math.round(d.size / 1073741824) : null;
                    const wearout = d.wearout != null && d.wearout !== 'N/A' ? Number(d.wearout) : null;
                    const diskType = (() => {
                      if (d.type && d.type !== 'unknown') return d.type.toUpperCase();
                      if (d.rpm > 0) return 'HDD';
                      if (d.rpm === 0) return 'SSD';
                      if (wearout !== null) return 'SSD';
                      const m = (d.model || '').toLowerCase();
                      if (m.includes('ssd') || m.includes('flash') || m.includes('nvme')) return 'SSD';
                      if (m.includes('hdd') || m.includes('hus') || m.includes('st') || m.includes('seag') || m.includes('wdc') || m.includes('toshiba')) return 'HDD';
                      return 'HDD';
                    })();
                    return (
                      <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                        className="bg-white rounded-2xl shadow-lg p-5 border border-gray-100 hover:shadow-xl transition-shadow">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <p className="font-mono text-sm font-bold text-gray-800">{d.devpath}</p>
                            <p className="text-xs text-gray-400 mt-0.5">{lang === 'ar' ? 'النود' : 'Node'}: <span className="font-medium text-gray-600">{d.node}</span></p>
                          </div>
                          <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${passed ? 'bg-emerald-100 text-emerald-700' : health === 'UNKNOWN' ? 'bg-gray-100 text-gray-500' : 'bg-red-100 text-red-700'}`}>
                            {passed ? '✅' : health === 'UNKNOWN' ? '❓' : '❌'} {health}
                          </span>
                        </div>
                        {d.model && <p className="text-sm text-gray-700 font-medium mb-1">{d.model}</p>}
                        {d.vendor && d.vendor !== d.model && <p className="text-xs text-gray-400 mb-2">{d.vendor}</p>}
                        <div className="grid grid-cols-2 gap-2 text-xs mt-3">
                          {sizeGB && (
                            <div className="bg-gray-50 rounded-lg p-2">
                              <p className="text-gray-400">{lang === 'ar' ? 'الحجم' : 'Size'}</p>
                              <p className="font-bold text-gray-700 mt-0.5">{sizeGB >= 1000 ? (sizeGB/1000).toFixed(1)+' TB' : sizeGB+' GB'}</p>
                            </div>
                          )}
                          <div className="bg-gray-50 rounded-lg p-2">
                            <p className="text-gray-400">{lang === 'ar' ? 'النوع' : 'Type'}</p>
                            <p className="font-bold text-gray-700 mt-0.5">{diskType}</p>
                          </div>
                          {d.rpm > 0 && (
                            <div className="bg-gray-50 rounded-lg p-2">
                              <p className="text-gray-400">RPM</p>
                              <p className="font-bold text-gray-700 mt-0.5">{d.rpm?.toLocaleString()}</p>
                            </div>
                          )}
                          {wearout !== null && (
                            <div className={`rounded-lg p-2 ${wearout < 20 ? 'bg-red-50' : wearout < 50 ? 'bg-amber-50' : 'bg-emerald-50'}`}>
                              <p className="text-gray-400">{lang === 'ar' ? 'البلى' : 'Wearout'}</p>
                              <p className={`font-bold mt-0.5 ${wearout < 20 ? 'text-red-600' : wearout < 50 ? 'text-amber-600' : 'text-emerald-600'}`}>{wearout}%</p>
                            </div>
                          )}
                        </div>
                        {d.serial && <p className="text-[10px] text-gray-300 font-mono mt-3">{lang === 'ar' ? 'السيريال' : 'S/N'}: {d.serial}</p>}
                        <button onClick={() => fetchSmart(d.node, d.devpath)}
                          className="mt-3 w-full py-2 rounded-xl border border-blue-200 text-blue-600 text-xs font-semibold hover:bg-blue-50 transition">
                          🔍 {lang === 'ar' ? 'عرض بيانات SMART' : 'View SMART Data'}
                        </button>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'alerts' && (
            <div className="space-y-6">
              {/* Alert Stats Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl shadow-lg p-5 border-s-4 border-red-500">
                  <p className="text-sm text-gray-500">{t('proxmox.criticalAlerts')}</p>
                  <p className="text-3xl font-bold text-red-600 mt-1">{alertStats.critical || 0}</p>
                </div>
                <div className="bg-white rounded-2xl shadow-lg p-5 border-s-4 border-amber-500">
                  <p className="text-sm text-gray-500">{t('proxmox.warningAlerts')}</p>
                  <p className="text-3xl font-bold text-amber-600 mt-1">{alertStats.warning || 0}</p>
                </div>
                <div className="bg-white rounded-2xl shadow-lg p-5 border-s-4 border-blue-500">
                  <p className="text-sm text-gray-500">{t('proxmox.unreadAlerts')}</p>
                  <p className="text-3xl font-bold text-blue-600 mt-1">{alertStats.unread || 0}</p>
                </div>
                <div className="bg-white rounded-2xl shadow-lg p-5 border-s-4 border-emerald-500">
                  <p className="text-sm text-gray-500">{t('proxmox.totalAlerts')}</p>
                  <p className="text-3xl font-bold text-emerald-600 mt-1">{alertStats.total || 0}</p>
                </div>
              </div>

              {/* Threshold Settings */}
              {isSuperAdmin() && (
                <div className="bg-white rounded-2xl shadow-lg p-6">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="font-bold text-gray-800 flex items-center gap-2">{'\u2699\uFE0F'} {t('proxmox.alertThresholds')}</h3>
                    <button onClick={() => setShowThresholdSettings(!showThresholdSettings)} className="px-4 py-2 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 text-sm font-medium">
                      {showThresholdSettings ? t('proxmox.hideSettings') : t('proxmox.showSettings')}
                    </button>
                  </div>
                  {showThresholdSettings && <ThresholdSettings thresholds={thresholds} onSave={handleSaveThresholds} t={t} />}
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3">
                {isSuperAdmin() && alerts.filter(a => !a.resolved_at).length > 0 && (
                  <button onClick={handleResolveAll} className="px-4 py-2.5 bg-emerald-500 text-white rounded-xl hover:bg-emerald-600 text-sm font-medium">
                    {'\u2705'} {t('proxmox.resolveAll')}
                  </button>
                )}
                <button onClick={() => { fetchAlerts(); fetchAlertStats(); }} className="px-4 py-2.5 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 text-sm font-medium">
                  {'\uD83D\uDD04'} {t('proxmox.refreshAlerts')}
                </button>
              </div>

              {/* Alerts List */}
              {alerts.length === 0 ? (
                <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
                  <p className="text-4xl mb-2">{'\u2705'}</p>
                  <p className="text-gray-500 font-medium">{t('proxmox.noAlerts')}</p>
                  <p className="text-gray-400 text-sm mt-1">{t('proxmox.noAlertsDesc')}</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {alerts.map(alert => (
                    <motion.div key={alert.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                      className={`bg-white rounded-2xl shadow-lg p-5 border-s-4 transition-all ${
                        alert.resolved_at ? 'border-gray-300 opacity-60' :
                        alert.severity === 'critical' ? 'border-red-500' : 'border-amber-500'
                      }`}>
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                              alert.severity === 'critical' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                            }`}>
                              {alert.severity === 'critical' ? t('proxmox.critical') : t('proxmox.warning')}
                            </span>
                            <span className="text-xs text-gray-400">
                              {new Date(alert.created_at).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')}
                            </span>
                            {alert.resolved_at && <span className="text-xs text-emerald-600 font-medium">{'\u2705'} {t('proxmox.resolved')}</span>}
                          </div>
                          <p className="text-gray-800 font-medium">{alert.message}</p>
                          <div className="flex gap-4 mt-2 text-xs text-gray-400 flex-wrap">
                            <span>{t('proxmox.resource')}: {alert.resource_name}</span>
                            <span>{t('proxmox.threshold')}: {alert.threshold_value}%</span>
                            <span>{t('proxmox.currentValue')}: {alert.current_value}%</span>
                          </div>
                        </div>
                        {!alert.resolved_at && isSuperAdmin() && (
                          <button onClick={() => handleResolveAlert(alert.id)} className="px-3 py-1.5 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-100 text-sm font-medium whitespace-nowrap ms-4">
                            {t('proxmox.resolve')}
                          </button>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          )}

        </>
      )}

      <VMDetailModal guest={selectedGuest} node={selectedNode} onClose={() => setSelectedGuest(null)} onAction={handleVMAction} t={t} isSuperAdmin={isSuperAdmin()} />

      {/* ── SMART Modal ─────────────────────────────────── */}
      {smartModal && (() => {
        const SMART_DESC = {
          1:   { ar: 'معدل أخطاء القراءة', en: 'Raw Read Error Rate' },
          3:   { ar: 'وقت دوران المحرك عند التشغيل', en: 'Spin-Up Time' },
          4:   { ar: 'عدد مرات التشغيل والإيقاف', en: 'Start/Stop Count' },
          5:   { ar: '⚠️ قطاعات معاد تخصيصها (إذا ارتفع = خطر)', en: 'Reallocated Sectors Count' },
          7:   { ar: 'معدل أخطاء رأس القراءة', en: 'Seek Error Rate' },
          9:   { ar: 'إجمالي ساعات تشغيل القرص', en: 'Power-On Hours' },
          10:  { ar: 'عدد محاولات إعادة تشغيل المحرك', en: 'Spin Retry Count' },
          12:  { ar: 'عدد مرات قطع/وصل الكهرباء', en: 'Power Cycle Count' },
          177: { ar: 'توزيع البلى على الـ SSD', en: 'Wear Leveling Count' },
          179: { ar: 'الكتل المحجوزة المستخدمة', en: 'Used Reserved Block Count' },
          181: { ar: 'فشل عمليات الكتابة', en: 'Program Fail Count' },
          182: { ar: 'فشل عمليات المسح', en: 'Erase Fail Count' },
          183: { ar: 'الكتل السيئة في وقت التشغيل', en: 'Runtime Bad Block' },
          187: { ar: '⚠️ أخطاء غير قابلة للتصحيح (مهم)', en: 'Reported Uncorrectable Errors' },
          188: { ar: 'الأوامر التي انتهت مهلتها', en: 'Command Timeout' },
          190: { ar: 'درجة حرارة تدفق الهواء (°C)', en: 'Airflow Temperature' },
          192: { ar: 'إيقاف مفاجئ للقرص', en: 'Emergency Retract Cycle Count' },
          193: { ar: 'عدد مرات تحريك رأس القراءة', en: 'Load Cycle Count' },
          194: { ar: 'درجة حرارة القرص (°C)', en: 'Temperature' },
          195: { ar: 'أخطاء ECC التي تم تصحيحها', en: 'Hardware ECC Recovered' },
          196: { ar: 'أحداث إعادة تخصيص القطاعات', en: 'Reallocation Event Count' },
          197: { ar: '⚠️ قطاعات معلقة بانتظار إعادة الكتابة', en: 'Current Pending Sector' },
          198: { ar: '⚠️ أخطاء لا يمكن إصلاحها (خطير)', en: 'Offline Uncorrectable' },
          199: { ar: 'أخطاء نقل البيانات عبر الكابل', en: 'UDMA CRC Error Count' },
          200: { ar: 'معدل أخطاء الكتابة المتعددة', en: 'Multi-Zone Error Rate' },
          231: { ar: 'عمر SSD المتبقي', en: 'SSD Life Left' },
          232: { ar: 'إجمالي البيانات المكتوبة على SSD', en: 'Endurance Remaining' },
          233: { ar: 'دورات الكتابة على SSD', en: 'Media Wearout Indicator' },
          241: { ar: 'إجمالي البيانات المكتوبة على القرص', en: 'Total LBAs Written' },
          242: { ar: 'إجمالي البيانات المقروءة من القرص', en: 'Total LBAs Read' },
        };
        return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setSmartModal(null)}>
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col"
            onClick={e => e.stopPropagation()}>
            <div className="p-5 border-b flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">🔍 SMART — <span className="font-mono text-blue-600">{smartModal.devpath}</span></h3>
                <p className="text-sm text-gray-400">{lang === 'ar' ? 'النود' : 'Node'}: {smartModal.node}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`px-3 py-1 rounded-full text-sm font-bold ${['PASSED','OK'].includes(smartModal.data.health) ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                  {['PASSED','OK'].includes(smartModal.data.health) ? '✅' : '❌'} {smartModal.data.health || 'N/A'}
                </span>
                <button onClick={() => setSmartModal(null)} className="p-2 hover:bg-gray-100 rounded-xl text-gray-500">✕</button>
              </div>
            </div>
            <div className="overflow-y-auto flex-1 p-5">
              {smartModal.data.attributes?.length > 0 ? (
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 sticky top-0">
                    <tr>
                      <th className="px-3 py-2 text-start text-xs font-semibold text-gray-500 uppercase">ID</th>
                      <th className="px-3 py-2 text-start text-xs font-semibold text-gray-500 uppercase">{lang === 'ar' ? 'الاسم' : 'Attribute'}</th>
                      <th className="px-3 py-2 text-center text-xs font-semibold text-gray-500 uppercase">{lang === 'ar' ? 'القيمة' : 'Value'}</th>
                      <th className="px-3 py-2 text-center text-xs font-semibold text-gray-500 uppercase">{lang === 'ar' ? 'الأسوأ' : 'Worst'}</th>
                      <th className="px-3 py-2 text-center text-xs font-semibold text-gray-500 uppercase">{lang === 'ar' ? 'الحد' : 'Thresh'}</th>
                      <th className="px-3 py-2 text-start text-xs font-semibold text-gray-500 uppercase">{lang === 'ar' ? 'الخام' : 'Raw'}</th>
                      <th className="px-3 py-2 text-center text-xs font-semibold text-gray-500 uppercase">{lang === 'ar' ? 'فشل' : 'Fail'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {smartModal.data.attributes.map((a, i) => {
                      const isTemp = a.name?.toLowerCase().includes('temperature');
                      const isFailing = a.fail && a.fail !== '' && a.fail !== '-';
                      const isWarn = a.value <= a.threshold && a.threshold > 0;
                      return (
                        <tr key={i} className={`${isFailing ? 'bg-red-50' : isWarn ? 'bg-amber-50' : isTemp ? 'bg-blue-50/30' : 'hover:bg-gray-50'}`}>
                          <td className="px-3 py-2 font-mono text-gray-400 text-xs">{a.id}</td>
                          <td className="px-3 py-2">
                            <p className="font-medium text-gray-700">{a.name?.replace(/_/g, ' ')}</p>
                            {SMART_DESC[a.id] && (
                              <p className="text-xs text-gray-400 mt-0.5">{lang === 'ar' ? SMART_DESC[a.id].ar : SMART_DESC[a.id].en}</p>
                            )}
                          </td>
                          <td className="px-3 py-2 text-center font-mono">{a.value}</td>
                          <td className="px-3 py-2 text-center font-mono text-gray-500">{a.worst}</td>
                          <td className="px-3 py-2 text-center font-mono text-gray-500">{a.threshold}</td>
                          <td className="px-3 py-2 font-mono text-xs text-gray-600">{a.raw ?? '—'}</td>
                          <td className="px-3 py-2 text-center">{isFailing ? <span className="text-red-600 font-bold">⚠</span> : <span className="text-emerald-500">✔</span>}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <p className="text-gray-400 text-center py-8">{lang === 'ar' ? 'لا توجد بيانات SMART' : 'No SMART attributes available'}</p>
              )}
            </div>
          </motion.div>
        </div>
        );
      })()}

    </div>
  );
}

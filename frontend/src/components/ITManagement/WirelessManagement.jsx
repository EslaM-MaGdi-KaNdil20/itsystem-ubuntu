import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { toast, Toaster } from 'react-hot-toast';
import { useLang } from '../../contexts/LanguageContext';
import PageHeader from '../PageHeader';
import {
  FiWifi, FiActivity, FiClock, FiRadio, FiRefreshCw, FiSearch,
  FiSmartphone, FiAlertTriangle, FiDownload, FiUpload,
  FiTrendingUp, FiX, FiShield, FiBarChart2,
  FiHeart, FiAlertCircle, FiInfo, FiChevronRight, FiLayers
} from 'react-icons/fi';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';

const API_URL = `${window.location.protocol}//${window.location.hostname}:3000/api`;
const authHeaders = () => ({ 'Content-Type': 'application/json' });

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(i > 1 ? 1 : 0)} ${sizes[i]}`;
}

function formatTime(date) {
  if (!date) return '—';
  return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDateTime(date) {
  if (!date) return '—';
  return new Date(date).toLocaleString();
}

const PIE_COLORS = ['#14b8a6', '#8b5cf6', '#3b82f6', '#f59e0b', '#ef4444', '#ec4899', '#10b981', '#6366f1', '#64748b'];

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

function SeverityBadge({ severity }) {
  const styles = { critical: 'bg-red-100 text-red-700 border-red-200', warning: 'bg-amber-100 text-amber-700 border-amber-200', info: 'bg-blue-100 text-blue-700 border-blue-200' };
  const icons = { critical: <FiAlertCircle size={12} />, warning: <FiAlertTriangle size={12} />, info: <FiInfo size={12} /> };
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${styles[severity] || styles.info}`}>
      {icons[severity] || icons.info} {severity}
    </span>
  );
}

function HealthGauge({ score, breakdown, t }) {
  const color = score >= 80 ? '#10b981' : score >= 60 ? '#f59e0b' : '#ef4444';
  const label = score >= 80 ? t('wireless.health_excellent') : score >= 60 ? t('wireless.health_good') : score >= 40 ? t('wireless.health_fair') : t('wireless.health_poor');
  const circumference = 2 * Math.PI * 54;
  const strokeDashoffset = circumference - (score / 100) * circumference;
  return (
    <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm">
      <h3 className="text-sm font-bold text-gray-700 mb-4 flex items-center gap-2">
        <FiHeart size={16} className="text-rose-500" /> {t('wireless.health_score')}
      </h3>
      <div className="flex items-center gap-6">
        <div className="relative w-32 h-32 flex-shrink-0">
          <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
            <circle cx="60" cy="60" r="54" fill="none" stroke="#f1f5f9" strokeWidth="8" />
            <circle cx="60" cy="60" r="54" fill="none" stroke={color} strokeWidth="8"
              strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={strokeDashoffset}
              className="transition-all duration-1000" />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-extrabold" style={{ color }}>{score}</span>
            <span className="text-[10px] font-bold text-gray-400 uppercase">{label}</span>
          </div>
        </div>
        {breakdown && (
          <div className="flex-1 space-y-2">
            {Object.entries(breakdown).map(([key, val]) => (
              <div key={key} className="flex items-center gap-2">
                <div className="flex-1">
                  <div className="flex justify-between text-[11px] mb-0.5">
                    <span className="text-gray-500 font-medium">{t(`wireless.health_${key}`) || key}</span>
                    <span className="font-bold text-gray-700">{val.score}%</span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full transition-all ${val.score >= 80 ? 'bg-emerald-500' : val.score >= 60 ? 'bg-amber-500' : 'bg-red-500'}`}
                      style={{ width: `${val.score}%` }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function APDetailModal({ mac, onClose, apiFetch, t }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    (async () => {
      try { setData(await apiFetch(`/omada/ap-detail/${encodeURIComponent(mac)}`)); }
      catch (e) { toast.error(e.message); }
      finally { setLoading(false); }
    })();
  }, [mac, apiFetch]);
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[85vh] overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-teal-50 to-emerald-50">
          <div>
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2"><FiRadio className="text-teal-500" /> {data?.ap?.name || mac}</h3>
            <p className="text-xs font-mono text-gray-400 mt-0.5">{mac}</p>
          </div>
          <div className="flex items-center gap-3">
            {data?.ap && <StatusBadge status={data.ap.status} />}
            <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors"><FiX size={18} /></button>
          </div>
        </div>
        <div className="p-6 overflow-y-auto max-h-[calc(85vh-80px)]">
          {loading ? (
            <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" /></div>
          ) : !data?.ap ? (
            <p className="text-gray-400 text-sm text-center py-8">{t('wireless.no_data')}</p>
          ) : (
            <div className="space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  [t('wireless.ap_model'), data.ap.model],
                  [t('wireless.ap_ip'), data.ap.ip_address, true],
                  ['Firmware', data.ap.firmware],
                  [t('wireless.ap_site'), data.ap.site_name],
                ].map(([lbl, val, mono], i) => (
                  <div key={i} className="bg-gray-50 rounded-xl p-3">
                    <div className="text-[10px] text-gray-400 font-bold uppercase">{lbl}</div>
                    <div className={`text-sm font-bold text-gray-800 mt-1 ${mono ? 'font-mono' : ''}`}>{val || '—'}</div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-teal-50 border border-teal-100 rounded-xl p-4">
                  <div className="text-[10px] text-teal-600 font-bold uppercase mb-1">CPU</div>
                  <UsageBar value={data.ap.cpu_used} />
                </div>
                <div className="bg-cyan-50 border border-cyan-100 rounded-xl p-4">
                  <div className="text-[10px] text-cyan-600 font-bold uppercase mb-1">Memory</div>
                  <UsageBar value={data.ap.mem_used} color="cyan" />
                </div>
                <div className="bg-violet-50 border border-violet-100 rounded-xl p-4">
                  <div className="text-[10px] text-violet-600 font-bold uppercase mb-1">{t('wireless.ap_clients')}</div>
                  <div className="text-2xl font-extrabold text-violet-700">{data.connected_clients?.length || 0}</div>
                </div>
              </div>
              {data.ssids?.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-gray-500 uppercase mb-2">SSIDs</h4>
                  <div className="flex flex-wrap gap-2">
                    {data.ssids.map((s, i) => (
                      <span key={i} className="px-3 py-1 bg-indigo-50 text-indigo-700 rounded-full text-xs font-semibold border border-indigo-100">
                        {s.ssid} <span className="text-indigo-400">({s.client_count})</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {/* Radio Settings */}
              {(data.ap.channel_2g || data.ap.channel_5g || data.ap.tx_power_2g || data.ap.tx_power_5g) ? (
                <div>
                  <h4 className="text-xs font-bold text-gray-500 uppercase mb-2">{t('wireless.radio_settings')}</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-amber-50 border border-amber-100 rounded-xl p-3">
                      <div className="text-[10px] text-amber-600 font-bold uppercase mb-2">2.4 GHz</div>
                      <div className="space-y-1 text-xs">
                        <div className="flex justify-between"><span className="text-gray-500">{t('wireless.channel')}:</span><span className="font-bold text-gray-800">{data.ap.channel_2g || '—'}</span></div>
                        <div className="flex justify-between"><span className="text-gray-500">{t('wireless.tx_power')}:</span><span className="font-bold text-gray-800">{data.ap.tx_power_2g ? `${data.ap.tx_power_2g} dBm` : '—'}</span></div>
                        <div className="flex justify-between"><span className="text-gray-500">{t('wireless.radio_mode')}:</span><span className="font-bold text-gray-800">{data.ap.radio_mode_2g || '—'}</span></div>
                      </div>
                    </div>
                    <div className="bg-blue-50 border border-blue-100 rounded-xl p-3">
                      <div className="text-[10px] text-blue-600 font-bold uppercase mb-2">5 GHz</div>
                      <div className="space-y-1 text-xs">
                        <div className="flex justify-between"><span className="text-gray-500">{t('wireless.channel')}:</span><span className="font-bold text-gray-800">{data.ap.channel_5g || '—'}</span></div>
                        <div className="flex justify-between"><span className="text-gray-500">{t('wireless.tx_power')}:</span><span className="font-bold text-gray-800">{data.ap.tx_power_5g ? `${data.ap.tx_power_5g} dBm` : '—'}</span></div>
                        <div className="flex justify-between"><span className="text-gray-500">{t('wireless.radio_mode')}:</span><span className="font-bold text-gray-800">{data.ap.radio_mode_5g || '—'}</span></div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}
              {data.client_history?.length > 1 && (
                <div>
                  <h4 className="text-xs font-bold text-gray-500 uppercase mb-2">{t('wireless.clients_over_time')}</h4>
                  <div className="h-40">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={data.client_history.map(h => ({ time: formatTime(h.time_bucket), clients: +h.client_count }))}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="time" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                        <Area type="monotone" dataKey="clients" fill="#14b8a6" fillOpacity={0.2} stroke="#14b8a6" strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
              {data.connected_clients?.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-gray-500 uppercase mb-2">{t('wireless.tab_clients')} ({data.connected_clients.length})</h4>
                  <div className="overflow-x-auto border border-gray-100 rounded-xl">
                    <table className="w-full text-xs">
                      <thead><tr className="bg-gray-50 border-b border-gray-100">
                        {[t('wireless.client_name'), 'IP', 'SSID', t('wireless.signal'), '↓/↑'].map((h, i) => (
                          <th key={i} className="text-start py-2 px-3 text-gray-400 font-bold">{h}</th>
                        ))}
                      </tr></thead>
                      <tbody className="divide-y divide-gray-50">
                        {data.connected_clients.map((c, i) => (
                          <tr key={i} className="hover:bg-gray-50/50">
                            <td className="py-2 px-3 font-semibold text-gray-700">{c.hostname || c.mac}</td>
                            <td className="py-2 px-3 font-mono text-gray-500">{c.ip_address || '—'}</td>
                            <td className="py-2 px-3 text-gray-500">{c.ssid || '—'}</td>
                            <td className="py-2 px-3"><SignalIndicator level={c.signal_level} /></td>
                            <td className="py-2 px-3"><span className="text-blue-600">{formatBytes(c.traffic_down)}</span><span className="text-gray-300 mx-1">/</span><span className="text-purple-600">{formatBytes(c.traffic_up)}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

function MacLookupModal({ mac, onClose, apiFetch, t }) {
  const [data, setData] = useState(null);
  const [roaming, setRoaming] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState('history');

  useEffect(() => {
    (async () => {
      try {
        const [histRes, roamRes] = await Promise.all([
          apiFetch(`/omada/client-history/${encodeURIComponent(mac)}`),
          apiFetch(`/omada/roaming/${encodeURIComponent(mac)}`),
        ]);
        setData(histRes);
        setRoaming(roamRes);
      } catch (e) { toast.error(e.message); }
      finally { setLoading(false); }
    })();
  }, [mac, apiFetch]);

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[85vh] overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
          <div>
            <h3 className="text-sm font-bold text-gray-900">{t('wireless.mac_history')}</h3>
            <p className="text-xs font-mono text-gray-400 mt-0.5">{mac}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors"><FiX size={18} /></button>
        </div>
        <div className="p-6 overflow-y-auto max-h-[calc(85vh-80px)]">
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
              <div className="flex gap-2">
                <button onClick={() => setActiveView('history')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-colors ${activeView === 'history' ? 'bg-teal-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                  {t('wireless.connection_log')}
                </button>
                <button onClick={() => setActiveView('roaming')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-colors ${activeView === 'roaming' ? 'bg-violet-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                  {t('wireless.roaming_history')}
                </button>
              </div>
              {activeView === 'history' && (
                data.history?.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead><tr className="border-b border-gray-100">
                        {[t('wireless.time'), 'AP', 'SSID', 'IP', t('wireless.signal'), '↓/↑'].map((h, i) => (
                          <th key={i} className="text-start py-2 px-2 text-gray-400 font-bold">{h}</th>
                        ))}
                      </tr></thead>
                      <tbody className="divide-y divide-gray-50">
                        {data.history.map((h, i) => (
                          <tr key={i} className="hover:bg-gray-50/50">
                            <td className="py-2 px-2 font-mono text-gray-500 text-[11px]">{formatDateTime(h.seen_at)}</td>
                            <td className="py-2 px-2 text-gray-700">{h.ap_name || '—'}</td>
                            <td className="py-2 px-2 text-gray-600">{h.ssid || '—'}</td>
                            <td className="py-2 px-2 font-mono text-gray-500">{h.ip_address || '—'}</td>
                            <td className="py-2 px-2">{h.signal_level || 0}%</td>
                            <td className="py-2 px-2"><span className="text-blue-600">{formatBytes(h.traffic_down)}</span><span className="text-gray-300 mx-1">/</span><span className="text-purple-600">{formatBytes(h.traffic_up)}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : <p className="text-gray-400 text-sm text-center py-4">{t('wireless.no_history')}</p>
              )}
              {activeView === 'roaming' && (
                roaming?.transitions?.length > 0 ? (
                  <div className="space-y-1">
                    {roaming.transitions.map((tr, i) => (
                      <div key={i} className="flex items-start gap-3 p-2 rounded-lg hover:bg-violet-50/50 transition-colors">
                        <div className="flex flex-col items-center mt-1">
                          <div className="w-3 h-3 rounded-full bg-violet-500 border-2 border-white shadow" />
                          {i < roaming.transitions.length - 1 && <div className="w-0.5 h-6 bg-violet-200" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-gray-800">{tr.ap_name || tr.ap_mac}</span>
                            <span className="text-[10px] text-gray-400">({tr.ssid})</span>
                            <span className="text-[10px] font-mono text-gray-400 ms-auto">{formatDateTime(tr.seen_at)}</span>
                          </div>
                          <div className="flex items-center gap-2 mt-0.5">
                            <SignalIndicator level={tr.signal_level} />
                            {tr.from_ap && <span className="text-[10px] text-violet-500">← {t('wireless.roamed_from')} {tr.from_ap}</span>}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6">
                    <span className="text-2xl">📍</span>
                    <p className="text-gray-400 text-xs mt-2">{t('wireless.no_roaming')}</p>
                  </div>
                )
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
  const [alerts, setAlerts] = useState(null);
  const [ssidData, setSsidData] = useState(null);
  const [healthScore, setHealthScore] = useState(null);
  const [historyStats, setHistoryStats] = useState(null);
  const [unknownDevices, setUnknownDevices] = useState(null);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterActive, setFilterActive] = useState('all');
  const [macLookup, setMacLookup] = useState('');
  const [selectedMac, setSelectedMac] = useState(null);
  const [selectedAP, setSelectedAP] = useState(null);
  const [chartRange, setChartRange] = useState('24h');
  const [refreshCountdown, setRefreshCountdown] = useState(30);
  const [deviceInsights, setDeviceInsights] = useState(null);
  const [compareMode, setCompareMode] = useState(false);
  const [compareSelected, setCompareSelected] = useState([]);
  const [compareData, setCompareData] = useState(null);
  const [clientPage, setClientPage] = useState(1);
  const [clientTotal, setClientTotal] = useState(0);
  const [clientTotalPages, setClientTotalPages] = useState(1);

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

  const fetchClients = useCallback(async (page = clientPage) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterActive !== 'all') params.set('active', filterActive === 'active' ? 'true' : 'false');
      if (searchQuery) params.set('search', searchQuery);
      params.set('page', page);
      params.set('pageSize', '50');
      const data = await apiFetch(`/omada/clients?${params}`);
      setClients(data.clients || []);
      setClientTotal(data.total || 0);
      setClientTotalPages(data.totalPages || 1);
      setClientPage(data.page || 1);
    } catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  }, [apiFetch, filterActive, searchQuery, clientPage]);

  const fetchAlerts = useCallback(async () => {
    try { setAlerts(await apiFetch('/omada/alerts')); } catch (e) { console.error(e); }
  }, [apiFetch]);

  const fetchSSID = useCallback(async () => {
    try { setSsidData(await apiFetch('/omada/ssid-analytics')); } catch (e) { console.error(e); }
  }, [apiFetch]);

  const fetchHealth = useCallback(async () => {
    try { setHealthScore(await apiFetch('/omada/health-score')); } catch (e) { console.error(e); }
  }, [apiFetch]);

  const fetchHistoryStats = useCallback(async () => {
    try { setHistoryStats(await apiFetch(`/omada/history-stats?range=${chartRange}`)); } catch (e) { console.error(e); }
  }, [apiFetch, chartRange]);

  const fetchUnknown = useCallback(async () => {
    try { setUnknownDevices(await apiFetch('/omada/unknown-devices')); } catch (e) { console.error(e); }
  }, [apiFetch]);

  const fetchDeviceInsights = useCallback(async () => {
    try { setDeviceInsights(await apiFetch('/omada/device-insights')); } catch (e) { console.error(e); }
  }, [apiFetch]);

  const fetchCompare = useCallback(async (macs) => {
    if (!macs || macs.length < 2) return;
    try { setCompareData(await apiFetch(`/omada/compare-aps?macs=${macs.join(',')}`)); } catch (e) { toast.error(e.message); }
  }, [apiFetch]);

  const handleExport = useCallback(async (format) => {
    try {
      const data = await apiFetch('/omada/export?type=all');
      if (format === 'json') {
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = `wireless-report-${new Date().toISOString().split('T')[0]}.json`; a.click();
        URL.revokeObjectURL(url);
      } else if (format === 'csv') {
        const rows = [['MAC', 'Name', 'IP', 'SSID', 'AP', 'Signal', 'Download', 'Upload', 'OS', 'Band', 'WiFi', 'Status']];
        (data.clients || []).forEach(c => rows.push([c.mac, c.hostname, c.ip_address, c.ssid, c.ap_name, c.signal_level, c.traffic_down, c.traffic_up, c.os, c.band, c.wifi_mode, c.active ? 'Active' : 'Inactive']));
        const csv = rows.map(r => r.map(v => `"${(v ?? '').toString().replace(/"/g, '""')}"`).join(',')).join('\n');
        const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = `wireless-clients-${new Date().toISOString().split('T')[0]}.csv`; a.click();
        URL.revokeObjectURL(url);
      }
      toast.success(t('wireless.export_success'));
    } catch (e) { toast.error(e.message); }
  }, [apiFetch, t]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      await apiFetch('/omada/sync', { method: 'POST' });
      toast.success(t('wireless.sync_success'));
      await Promise.all([fetchStats(), fetchDashboard(), fetchHealth(), fetchAlerts()]);
      if (activeTab === 'aps') fetchAPs();
      if (activeTab === 'clients') fetchClients();
      if (activeTab === 'analytics') fetchHistoryStats();
      if (activeTab === 'ssid') fetchSSID();
      if (activeTab === 'unknown') fetchUnknown();
      if (activeTab === 'insights') fetchDeviceInsights();
    } catch (e) { toast.error(e.message || t('wireless.sync_failed')); }
    finally { setSyncing(false); }
  };

  const handleMacSearch = () => {
    const mac = macLookup.trim();
    if (mac.length >= 6) setSelectedMac(mac);
  };

  useEffect(() => { fetchStats(); fetchDashboard(); fetchHealth(); fetchAlerts(); }, [fetchStats, fetchDashboard, fetchHealth, fetchAlerts]);

  useEffect(() => {
    if (activeTab === 'aps') fetchAPs();
    else if (activeTab === 'clients') fetchClients();
    else if (activeTab === 'dashboard') { fetchDashboard(); fetchHealth(); }
    else if (activeTab === 'analytics') fetchHistoryStats();
    else if (activeTab === 'alerts') fetchAlerts();
    else if (activeTab === 'ssid') fetchSSID();
    else if (activeTab === 'unknown') fetchUnknown();
    else if (activeTab === 'insights') fetchDeviceInsights();
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'clients') { setClientPage(1); fetchClients(1); }
  }, [filterActive, searchQuery]);

  useEffect(() => { fetchHistoryStats(); }, [chartRange]);

  // Auto-refresh every 30s
  useEffect(() => {
    const iv = setInterval(() => { fetchStats(); setRefreshCountdown(30); }, 30000);
    return () => clearInterval(iv);
  }, [fetchStats]);

  // Countdown timer
  useEffect(() => {
    const iv = setInterval(() => setRefreshCountdown(c => c > 0 ? c - 1 : 30), 1000);
    return () => clearInterval(iv);
  }, []);

  const criticalCount = alerts?.alerts?.filter(a => a.severity === 'critical').length || 0;

  const tabs = [
    { id: 'dashboard', label: t('wireless.tab_dashboard'), icon: <FiTrendingUp size={14} /> },
    { id: 'analytics', label: t('wireless.tab_analytics'), icon: <FiBarChart2 size={14} /> },
    { id: 'aps', label: t('wireless.tab_aps'), icon: <FiRadio size={14} /> },
    { id: 'clients', label: t('wireless.tab_clients'), icon: <FiSmartphone size={14} /> },
    { id: 'ssid', label: 'SSID', icon: <FiLayers size={14} /> },
    { id: 'insights', label: t('wireless.tab_insights'), icon: <FiActivity size={14} /> },
    { id: 'alerts', label: t('wireless.tab_alerts'), icon: <FiAlertTriangle size={14} />, badge: criticalCount },
    { id: 'unknown', label: t('wireless.tab_unknown'), icon: <FiShield size={14} /> },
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
        <div className="flex items-center gap-3">
          {/* Auto-refresh countdown */}
          <div className="flex items-center gap-1.5 text-xs text-gray-400">
            <div className="relative w-5 h-5">
              <svg viewBox="0 0 24 24" className="w-5 h-5 -rotate-90">
                <circle cx="12" cy="12" r="10" fill="none" stroke="#e5e7eb" strokeWidth="2" />
                <circle cx="12" cy="12" r="10" fill="none" stroke="#14b8a6" strokeWidth="2"
                  strokeDasharray={62.83} strokeDashoffset={62.83 - (refreshCountdown / 30) * 62.83}
                  strokeLinecap="round" className="transition-all duration-1000" />
              </svg>
            </div>
            <span className="font-mono font-bold">{refreshCountdown}s</span>
          </div>
          {stats?.last_sync_status === 'success' && (
            <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200/60">Auto-Sync</span>
          )}
          <div className="relative group">
            <button className="flex items-center gap-1.5 px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-50 transition-colors">
              <FiDownload size={13} /> {t('wireless.export_data')}
            </button>
            <div className="absolute right-0 top-full mt-1 bg-white rounded-xl shadow-xl border border-gray-100 py-1 z-50 invisible group-hover:visible opacity-0 group-hover:opacity-100 transition-all min-w-[120px]">
              <button onClick={() => handleExport('csv')} className="w-full text-left px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-teal-50 hover:text-teal-700 transition-colors">CSV</button>
              <button onClick={() => handleExport('json')} className="w-full text-left px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-teal-50 hover:text-teal-700 transition-colors">JSON</button>
            </div>
          </div>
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
              className={`relative px-4 py-4 text-sm font-bold transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === tab.id ? 'text-teal-700 bg-white' : 'text-gray-500 hover:text-gray-800 hover:bg-gray-100/50'}`}>
              {tab.icon} {tab.label}
              {tab.badge > 0 && <span className="bg-red-500 text-white text-[9px] font-bold rounded-full w-4 h-4 flex items-center justify-center">{tab.badge}</span>}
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
                    {/* Health Score + Controller Info */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {healthScore && <HealthGauge score={healthScore.score} breakdown={healthScore.breakdown} t={t} />}
                      {stats && (
                        <div className="bg-teal-50 border border-teal-100 rounded-2xl p-6 shadow-sm">
                          <h3 className="text-sm font-bold text-teal-700 mb-3 flex items-center gap-2">
                            <FiWifi size={16} /> {t('wireless.controller_info')}
                          </h3>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                            <div><span className="text-gray-500">{t('wireless.controller_url')}:</span> <span className="font-mono text-gray-800 ms-1 text-xs break-all">{stats.controller_url || '—'}</span></div>
                            <div><span className="text-gray-500">{t('wireless.site_name')}:</span> <span className="font-semibold text-gray-800 ms-1">{stats.site_name || stats.sites?.[0]?.site_name || '—'}</span></div>
                            <div><span className="text-gray-500">{t('wireless.aps_online')}:</span> <span className="font-bold text-emerald-600 ms-1">{stats.online_aps ?? 0} / {stats.total_aps ?? 0}</span></div>
                            <div><span className="text-gray-500">{t('wireless.clients_active')}:</span> <span className="font-bold text-teal-600 ms-1">{stats.active_clients ?? 0} / {stats.total_clients ?? 0}</span></div>
                          </div>
                        </div>
                      )}
                    </div>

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
                                  <div key={i} className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                                    onClick={() => setSelectedAP(ap.mac)}>
                                    <div className={`w-2 h-2 rounded-full flex-shrink-0 ${isOnline ? 'bg-emerald-500' : 'bg-red-400'}`} />
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center justify-between">
                                        <span className="text-xs font-semibold text-gray-700 truncate">{ap.name || ap.mac}</span>
                                        <span className="text-xs font-bold text-teal-600">{ap.clients_count} {t('wireless.clients_count')}</span>
                                      </div>
                                      <div className="flex gap-4 mt-1.5">
                                        <div className="flex-1"><span className="text-[10px] text-gray-400">CPU</span><UsageBar value={ap.cpu_used} /></div>
                                        <div className="flex-1"><span className="text-[10px] text-gray-400">MEM</span><UsageBar value={ap.mem_used} color="cyan" /></div>
                                      </div>
                                    </div>
                                    <FiChevronRight size={14} className="text-gray-300" />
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
                {/* Compare toolbar */}
                <div className="flex items-center gap-3 mb-4">
                  <button onClick={() => { setCompareMode(!compareMode); setCompareSelected([]); setCompareData(null); }}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 ${compareMode ? 'bg-teal-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                    <FiLayers size={14} /> {t('wireless.compare_aps')}
                  </button>
                  {compareMode && compareSelected.length >= 2 && (
                    <button onClick={() => fetchCompare()} className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-500 text-white hover:bg-indigo-600 transition-colors">
                      {t('wireless.compare_selected')} ({compareSelected.length})
                    </button>
                  )}
                  {compareMode && <span className="text-xs text-gray-400">{t('wireless.select_to_compare')}</span>}
                </div>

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
                          {compareMode && <th className="py-3 px-2 w-8"></th>}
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
                        {aps.map((ap, i) => {
                          const isSelected = compareSelected.includes(ap.mac);
                          return (
                          <tr key={ap.id || i} className={`hover:bg-gray-50/50 transition-colors cursor-pointer ${isSelected ? 'bg-teal-50' : ''}`}
                            onClick={() => compareMode ? setCompareSelected(prev => prev.includes(ap.mac) ? prev.filter(m => m !== ap.mac) : prev.length < 5 ? [...prev, ap.mac] : prev) : setSelectedAP(ap.mac)}>
                            {compareMode && <td className="py-3 px-2"><input type="checkbox" checked={isSelected} readOnly className="w-4 h-4 text-teal-600 rounded" /></td>}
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
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Compare Results */}
                {compareData && (
                  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-bold text-gray-700 flex items-center gap-2">
                        <FiLayers className="text-indigo-500" /> {t('wireless.compare_results')}
                      </h3>
                      <button onClick={() => setCompareData(null)} className="text-gray-400 hover:text-gray-600"><FiX size={18} /></button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm border border-gray-100 rounded-xl overflow-hidden">
                        <thead>
                          <tr className="bg-gray-50">
                            <th className="text-start py-3 px-4 text-xs font-bold text-gray-500 uppercase">{t('wireless.compare_metric')}</th>
                            {compareData.map(ap => (
                              <th key={ap.mac} className="text-start py-3 px-4 text-xs font-bold text-gray-700">{ap.name || ap.mac}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                          {[
                            { key: t('wireless.ap_model'), fn: ap => ap.model || '—' },
                            { key: t('wireless.ap_status'), fn: ap => ap.status === 1 ? '🟢' : ap.status === 0 ? '🔴' : '🟡' },
                            { key: 'IP', fn: ap => ap.ip_address || '—' },
                            { key: t('wireless.ap_clients'), fn: ap => ap.client_stats?.total_clients ?? 0 },
                            { key: t('wireless.active'), fn: ap => ap.client_stats?.active_clients ?? 0 },
                            { key: 'CPU', fn: ap => ap.cpu_used ? `${ap.cpu_used}%` : '—' },
                            { key: 'MEM', fn: ap => ap.mem_used ? `${ap.mem_used}%` : '—' },
                            { key: t('wireless.download'), fn: ap => formatBytes(ap.client_stats?.total_down) },
                            { key: t('wireless.upload'), fn: ap => formatBytes(ap.client_stats?.total_up) },
                            { key: '2.4GHz', fn: ap => ap.band_breakdown?.find(b => b.band === '2.4GHz')?.count || 0 },
                            { key: '5GHz', fn: ap => ap.band_breakdown?.find(b => b.band === '5GHz')?.count || 0 },
                          ].map((row, ri) => (
                            <tr key={ri} className={ri % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}>
                              <td className="py-2.5 px-4 text-xs font-semibold text-gray-500">{row.key}</td>
                              {compareData.map(ap => (
                                <td key={ap.mac} className="py-2.5 px-4 text-xs font-bold text-gray-800">{row.fn(ap)}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </motion.div>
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
                  <span className="text-xs text-gray-400 ms-auto">{clientTotal || clients.length} {t('wireless.clients_count')}</span>
                </div>

                {loading ? (
                  <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" /></div>
                ) : clients.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-4xl mb-3">💻</p>
                    <p className="text-gray-500 text-sm">{t('wireless.no_clients')}</p>
                  </div>
                ) : (
                  <>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-100">
                          <th className="text-start py-3 px-2 text-xs font-bold text-gray-400 uppercase tracking-wider">{t('wireless.client_name')}</th>
                          <th className="text-start py-3 px-2 text-xs font-bold text-gray-400 uppercase tracking-wider">{t('wireless.client_ip')}</th>
                          <th className="text-start py-3 px-2 text-xs font-bold text-gray-400 uppercase tracking-wider">{t('wireless.client_ssid')}</th>
                          <th className="text-start py-3 px-2 text-xs font-bold text-gray-400 uppercase tracking-wider">{t('wireless.client_ap')}</th>
                          <th className="text-start py-3 px-2 text-xs font-bold text-gray-400 uppercase tracking-wider">OS</th>
                          <th className="text-start py-3 px-2 text-xs font-bold text-gray-400 uppercase tracking-wider">{t('wireless.band')}</th>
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
                            <td className="py-3 px-2 text-gray-600 text-xs">{c.os || '—'}</td>
                            <td className="py-3 px-2 text-xs"><span className={`px-2 py-0.5 rounded-full font-semibold ${c.band === '5GHz' ? 'bg-blue-50 text-blue-600' : c.band === '2.4GHz' ? 'bg-amber-50 text-amber-600' : 'bg-gray-50 text-gray-400'}`}>{c.band || '—'}</span></td>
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
                  {/* Pagination */}
                  {clientTotalPages > 1 && (
                    <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
                      <span className="text-xs text-gray-400">
                        {t('wireless.page_info')} {clientPage} / {clientTotalPages} ({clientTotal} {t('wireless.clients_count')})
                      </span>
                      <div className="flex items-center gap-1">
                        <button onClick={() => { setClientPage(p => p - 1); fetchClients(clientPage - 1); }} disabled={clientPage <= 1}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-gray-200 disabled:opacity-30 hover:bg-gray-50 transition-colors">
                          ‹ {t('wireless.prev')}
                        </button>
                        {Array.from({ length: Math.min(clientTotalPages, 5) }, (_, i) => {
                          let pageNum;
                          if (clientTotalPages <= 5) pageNum = i + 1;
                          else if (clientPage <= 3) pageNum = i + 1;
                          else if (clientPage >= clientTotalPages - 2) pageNum = clientTotalPages - 4 + i;
                          else pageNum = clientPage - 2 + i;
                          return (
                            <button key={pageNum} onClick={() => { setClientPage(pageNum); fetchClients(pageNum); }}
                              className={`w-8 h-8 rounded-lg text-xs font-bold transition-colors ${pageNum === clientPage ? 'bg-teal-500 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
                              {pageNum}
                            </button>
                          );
                        })}
                        <button onClick={() => { setClientPage(p => p + 1); fetchClients(clientPage + 1); }} disabled={clientPage >= clientTotalPages}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-gray-200 disabled:opacity-30 hover:bg-gray-50 transition-colors">
                          {t('wireless.next')} ›
                        </button>
                      </div>
                    </div>
                  )}
                  </>
                )}
              </motion.div>
            )}

            {/* ── ANALYTICS ── */}
            {activeTab === 'analytics' && (
              <motion.div key="analytics" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-sm font-bold text-gray-700 flex items-center gap-2">
                    <FiBarChart2 className="text-teal-500" /> {t('wireless.historical_analytics')}
                  </h3>
                  <div className="flex rounded-xl overflow-hidden border border-gray-200">
                    {['24h', '7d', '30d'].map(r => (
                      <button key={r} onClick={() => setChartRange(r)}
                        className={`px-4 py-2 text-xs font-bold transition-colors ${chartRange === r ? 'bg-teal-500 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}>
                        {r === '24h' ? t('wireless.range_24h') : r === '7d' ? t('wireless.range_7d') : t('wireless.range_30d')}
                      </button>
                    ))}
                  </div>
                </div>
                {!historyStats ? (
                  <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" /></div>
                ) : (
                  <div className="space-y-6">
                    {/* Connected Clients Over Time */}
                    <div className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm">
                      <h4 className="text-xs font-bold text-gray-500 uppercase mb-4">{t('wireless.clients_over_time')}</h4>
                      <div className="h-64">
                        {historyStats.clients_over_time?.length > 1 ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={historyStats.clients_over_time.map(h => ({
                              time: chartRange === '30d' ? new Date(h.time_bucket).toLocaleDateString([], { month: 'short', day: 'numeric' }) : formatTime(h.time_bucket),
                              clients: +h.unique_clients,
                            }))}>
                              <defs>
                                <linearGradient id="clientGrad" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="0%" stopColor="#14b8a6" stopOpacity={0.3} />
                                  <stop offset="100%" stopColor="#14b8a6" stopOpacity={0} />
                                </linearGradient>
                              </defs>
                              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                              <XAxis dataKey="time" tick={{ fontSize: 10 }} />
                              <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 12, border: '1px solid #e5e7eb' }} />
                              <Area type="monotone" dataKey="clients" fill="url(#clientGrad)" stroke="#14b8a6" strokeWidth={2.5} name={t('wireless.tab_clients')} />
                            </AreaChart>
                          </ResponsiveContainer>
                        ) : <p className="text-gray-400 text-xs text-center py-16">{t('wireless.no_chart_data')}</p>}
                      </div>
                    </div>

                    {/* Bandwidth Over Time */}
                    <div className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm">
                      <h4 className="text-xs font-bold text-gray-500 uppercase mb-4">{t('wireless.bandwidth_over_time')}</h4>
                      <div className="h-64">
                        {historyStats.clients_over_time?.length > 1 ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={historyStats.clients_over_time.map(h => ({
                              time: chartRange === '30d' ? new Date(h.time_bucket).toLocaleDateString([], { month: 'short', day: 'numeric' }) : formatTime(h.time_bucket),
                              down: Math.round(+(h.total_down || 0) / 1024 / 1024),
                              up: Math.round(+(h.total_up || 0) / 1024 / 1024),
                            }))}>
                              <defs>
                                <linearGradient id="downGrad" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.3} />
                                  <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
                                </linearGradient>
                                <linearGradient id="upGrad" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.3} />
                                  <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} />
                                </linearGradient>
                              </defs>
                              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                              <XAxis dataKey="time" tick={{ fontSize: 10 }} />
                              <YAxis tick={{ fontSize: 10 }} unit=" MB" />
                              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 12, border: '1px solid #e5e7eb' }} />
                              <Area type="monotone" dataKey="down" fill="url(#downGrad)" stroke="#3b82f6" strokeWidth={2} name={t('wireless.download')} />
                              <Area type="monotone" dataKey="up" fill="url(#upGrad)" stroke="#8b5cf6" strokeWidth={2} name={t('wireless.upload')} />
                            </AreaChart>
                          </ResponsiveContainer>
                        ) : <p className="text-gray-400 text-xs text-center py-16">{t('wireless.no_chart_data')}</p>}
                      </div>
                    </div>

                    {/* Peak Hours */}
                    <div className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm">
                      <h4 className="text-xs font-bold text-gray-500 uppercase mb-4">{t('wireless.peak_hours')}</h4>
                      <div className="h-52">
                        {historyStats.peak_hours?.length > 0 ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={historyStats.peak_hours.map(h => ({
                              hour: `${String(h.hour).padStart(2, '0')}:00`,
                              clients: +h.avg_clients,
                            }))}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                              <XAxis dataKey="hour" tick={{ fontSize: 9 }} interval={1} />
                              <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 12, border: '1px solid #e5e7eb' }} />
                              <Bar dataKey="clients" fill="#14b8a6" radius={[4, 4, 0, 0]} name={t('wireless.tab_clients')} />
                            </BarChart>
                          </ResponsiveContainer>
                        ) : <p className="text-gray-400 text-xs text-center py-12">{t('wireless.no_chart_data')}</p>}
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* ── SSID ANALYTICS ── */}
            {activeTab === 'ssid' && (
              <motion.div key="ssid" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {!ssidData ? (
                  <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" /></div>
                ) : ssidData.ssids?.length === 0 ? (
                  <div className="text-center py-12"><span className="text-4xl">📶</span><p className="text-gray-400 text-sm mt-3">{t('wireless.no_data')}</p></div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm">
                      <h4 className="text-xs font-bold text-gray-500 uppercase mb-4">{t('wireless.ssid_distribution')}</h4>
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie data={ssidData.ssids.map(s => ({ name: s.ssid, value: +s.active_clients }))}
                              cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                              {ssidData.ssids.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                            </Pie>
                            <Tooltip contentStyle={{ fontSize: 12, borderRadius: 12 }} />
                            <Legend wrapperStyle={{ fontSize: 11 }} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                    <div className="space-y-3">
                      {ssidData.ssids.map((s, i) => {
                        const totalTraffic = +(s.total_traffic || 0);
                        const maxTraffic = +(ssidData.ssids[0]?.total_traffic || 1);
                        return (
                          <div key={i} className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                                <span className="text-sm font-bold text-gray-800">{s.ssid}</span>
                              </div>
                              <span className="text-xs font-bold text-teal-600">{s.active_clients} / {s.total_clients} {t('wireless.clients_count')}</span>
                            </div>
                            <div className="grid grid-cols-3 gap-2 text-xs mb-2">
                              <div><span className="text-gray-400">{t('wireless.signal')}:</span> <span className="font-bold">{Math.round(s.avg_signal || 0)}%</span></div>
                              <div><span className="text-gray-400">↓:</span> <span className="font-bold text-blue-600">{formatBytes(s.total_down)}</span></div>
                              <div><span className="text-gray-400">↑:</span> <span className="font-bold text-purple-600">{formatBytes(s.total_up)}</span></div>
                            </div>
                            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                              <div className="h-full rounded-full transition-all" style={{ width: `${(totalTraffic / maxTraffic * 100)}%`, backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* ── DEVICE INSIGHTS ── */}
            {activeTab === 'insights' && (
              <motion.div key="insights" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-gray-700 flex items-center gap-2">
                    <FiActivity className="text-teal-500" /> {t('wireless.device_insights')}
                  </h3>
                  <button onClick={fetchDeviceInsights} className="text-xs text-teal-600 font-semibold hover:underline flex items-center gap-1">
                    <FiRefreshCw size={12} /> {t('wireless.refresh')}
                  </button>
                </div>
                {!deviceInsights ? (
                  <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" /></div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Band Distribution */}
                    <div className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm">
                      <h4 className="text-xs font-bold text-gray-500 uppercase mb-4">{t('wireless.band_distribution')}</h4>
                      <div className="h-56">
                        {deviceInsights.band_distribution?.length > 0 ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie data={deviceInsights.band_distribution.map(b => ({ name: b.band || 'Unknown', value: +b.count, active: +b.active_count }))}
                                cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}>
                                {deviceInsights.band_distribution.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                              </Pie>
                              <Tooltip formatter={(val, name, props) => [`${val} (${props.payload.active} ${t('wireless.active')})`, name]} />
                              <Legend />
                            </PieChart>
                          </ResponsiveContainer>
                        ) : <p className="text-gray-400 text-sm text-center pt-16">{t('wireless.no_chart_data')}</p>}
                      </div>
                    </div>

                    {/* OS Distribution */}
                    <div className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm">
                      <h4 className="text-xs font-bold text-gray-500 uppercase mb-4">{t('wireless.os_distribution')}</h4>
                      <div className="h-56">
                        {deviceInsights.os_distribution?.length > 0 ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={deviceInsights.os_distribution.slice(0, 10).map(o => ({ name: o.os, total: +o.count, active: +o.active_count }))} layout="vertical" margin={{ left: 60 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                              <XAxis type="number" tick={{ fontSize: 11 }} />
                              <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={55} />
                              <Tooltip />
                              <Bar dataKey="total" fill="#6366f1" radius={[0, 4, 4, 0]} name={t('wireless.filter_all')} />
                              <Bar dataKey="active" fill="#10b981" radius={[0, 4, 4, 0]} name={t('wireless.active')} />
                            </BarChart>
                          </ResponsiveContainer>
                        ) : <p className="text-gray-400 text-sm text-center pt-16">{t('wireless.no_chart_data')}</p>}
                      </div>
                    </div>

                    {/* WiFi Standard */}
                    <div className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm">
                      <h4 className="text-xs font-bold text-gray-500 uppercase mb-4">{t('wireless.wifi_standard')}</h4>
                      <div className="h-56">
                        {deviceInsights.wifi_standard?.length > 0 ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie data={deviceInsights.wifi_standard.map(w => ({ name: w.wifi_mode || 'Unknown', value: +w.count }))}
                                cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}>
                                {deviceInsights.wifi_standard.map((_, i) => <Cell key={i} fill={PIE_COLORS[(i + 2) % PIE_COLORS.length]} />)}
                              </Pie>
                              <Tooltip />
                              <Legend />
                            </PieChart>
                          </ResponsiveContainer>
                        ) : <p className="text-gray-400 text-sm text-center pt-16">{t('wireless.no_chart_data')}</p>}
                      </div>
                    </div>

                    {/* Device Categories */}
                    <div className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm">
                      <h4 className="text-xs font-bold text-gray-500 uppercase mb-4">{t('wireless.device_categories')}</h4>
                      <div className="h-56">
                        {deviceInsights.device_categories?.length > 0 ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={deviceInsights.device_categories.slice(0, 10).map(d => ({ name: d.device_category, total: +d.count, active: +d.active_count }))} layout="vertical" margin={{ left: 70 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                              <XAxis type="number" tick={{ fontSize: 11 }} />
                              <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={65} />
                              <Tooltip />
                              <Bar dataKey="total" fill="#f59e0b" radius={[0, 4, 4, 0]} name={t('wireless.filter_all')} />
                              <Bar dataKey="active" fill="#10b981" radius={[0, 4, 4, 0]} name={t('wireless.active')} />
                            </BarChart>
                          </ResponsiveContainer>
                        ) : <p className="text-gray-400 text-sm text-center pt-16">{t('wireless.no_chart_data')}</p>}
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* ── ALERTS ── */}
            {activeTab === 'alerts' && (
              <motion.div key="alerts" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-gray-700 flex items-center gap-2">
                    <FiAlertTriangle className="text-amber-500" /> {t('wireless.active_alerts')}
                  </h3>
                  <button onClick={fetchAlerts} className="text-xs text-teal-600 font-semibold hover:underline flex items-center gap-1">
                    <FiRefreshCw size={12} /> {t('wireless.refresh')}
                  </button>
                </div>
                {!alerts ? (
                  <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" /></div>
                ) : alerts.alerts?.length === 0 ? (
                  <div className="text-center py-16">
                    <span className="text-5xl">🎉</span>
                    <p className="text-gray-500 text-sm mt-4 font-semibold">{t('wireless.no_alerts')}</p>
                    <p className="text-gray-400 text-xs mt-1">{t('wireless.all_systems_ok')}</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {alerts.alerts.map((alert, i) => (
                      <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                        className={`flex items-start gap-3 p-4 rounded-xl border transition-colors cursor-pointer hover:shadow-sm ${
                          alert.severity === 'critical' ? 'bg-red-50 border-red-200 hover:bg-red-100/50' :
                          alert.severity === 'warning' ? 'bg-amber-50 border-amber-200 hover:bg-amber-100/50' :
                          'bg-blue-50 border-blue-200 hover:bg-blue-100/50'
                        }`}
                        onClick={() => alert.mac && (alert.type.startsWith('ap_') || alert.type.startsWith('high_') ? setSelectedAP(alert.mac) : setSelectedMac(alert.mac))}>
                        <div className={`mt-0.5 ${alert.severity === 'critical' ? 'text-red-500' : alert.severity === 'warning' ? 'text-amber-500' : 'text-blue-500'}`}>
                          {alert.severity === 'critical' ? <FiAlertCircle size={20} /> : alert.severity === 'warning' ? <FiAlertTriangle size={20} /> : <FiInfo size={20} />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-bold text-gray-800">{alert.title}</span>
                            <SeverityBadge severity={alert.severity} />
                          </div>
                          <p className="text-xs text-gray-500 mt-1">{alert.detail}</p>
                          {alert.time && <p className="text-[10px] text-gray-400 mt-1">{formatDateTime(alert.time)}</p>}
                        </div>
                        {alert.mac && <FiChevronRight size={16} className="text-gray-300 mt-1" />}
                      </motion.div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {/* ── UNKNOWN DEVICES ── */}
            {activeTab === 'unknown' && (
              <motion.div key="unknown" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-gray-700 flex items-center gap-2">
                    <FiShield className="text-orange-500" /> {t('wireless.unknown_devices')}
                    {unknownDevices && <span className="text-xs font-normal text-gray-400">({unknownDevices.total} {t('wireless.clients_count')})</span>}
                  </h3>
                  <span className="text-[10px] text-gray-400">{t('wireless.unknown_hint')}</span>
                </div>
                {!unknownDevices ? (
                  <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" /></div>
                ) : unknownDevices.unknown?.length === 0 ? (
                  <div className="text-center py-16">
                    <span className="text-5xl">🔒</span>
                    <p className="text-gray-500 text-sm mt-4 font-semibold">{t('wireless.no_unknown')}</p>
                    <p className="text-gray-400 text-xs mt-1">{t('wireless.all_registered')}</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-100">
                          {[t('wireless.client_name'), 'MAC', 'IP', 'SSID', 'AP', t('wireless.signal'), t('wireless.client_status')].map((h, i) => (
                            <th key={i} className="text-start py-3 px-2 text-xs font-bold text-gray-400 uppercase tracking-wider">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {unknownDevices.unknown.map((d, i) => (
                          <tr key={i} className="hover:bg-orange-50/50 transition-colors cursor-pointer" onClick={() => setSelectedMac(d.mac)}>
                            <td className="py-3 px-2 font-semibold text-gray-800">{d.hostname || '—'}</td>
                            <td className="py-3 px-2 font-mono text-xs text-gray-500">{d.mac}</td>
                            <td className="py-3 px-2 font-mono text-xs text-gray-500">{d.ip_address || '—'}</td>
                            <td className="py-3 px-2 text-xs text-gray-600">{d.ssid || '—'}</td>
                            <td className="py-3 px-2 text-xs text-gray-600">{d.ap_name || '—'}</td>
                            <td className="py-3 px-2"><SignalIndicator level={d.signal_level} /></td>
                            <td className="py-3 px-2">
                              <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${d.active ? 'bg-orange-100 text-orange-700' : 'bg-gray-100 text-gray-500'}`}>
                                {d.active ? t('wireless.connected') : t('wireless.disconnected')}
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

      {/* Modals */}
      {selectedMac && <MacLookupModal mac={selectedMac} onClose={() => setSelectedMac(null)} apiFetch={apiFetch} t={t} />}
      {selectedAP && <APDetailModal mac={selectedAP} onClose={() => setSelectedAP(null)} apiFetch={apiFetch} t={t} />}
    </div>
  );
}

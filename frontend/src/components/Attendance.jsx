import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { apiGet, apiPost, apiPut, apiDelete } from '../utils/api';
import { useLang } from '../contexts/LanguageContext';
import PageHeader from './PageHeader';

// ─── Tab Buttons ───
const tabs = [
  { id: 'devices', key: 'tabDevices', icon: '🖥️' },
  { id: 'mappings', key: 'tabMappings', icon: '🔗' },
  { id: 'logs', key: 'tabLogs', icon: '📋' },
  { id: 'report', key: 'tabReport', icon: '📊' },
];

export default function Attendance() {
  const { t, lang } = useLang();
  const [activeTab, setActiveTab] = useState('devices');

  return (
    <div className="p-4 md:p-6 space-y-6">
      <PageHeader title={t('attendance.title')} subtitle={t('attendance.subtitle')} />

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-1 flex gap-1">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-all ${
              activeTab === tab.id
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <span className="ml-2">{tab.icon}</span>
            {t('attendance.' + tab.key)}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
          {activeTab === 'devices' && <DevicesTab />}
          {activeTab === 'mappings' && <MappingsTab />}
          {activeTab === 'logs' && <LogsTab />}
          {activeTab === 'report' && <ReportTab />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
//  DEVICES TAB
// ═══════════════════════════════════════════════════════════════
function DevicesTab() {
  const { t, lang } = useLang();
  const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', ip_address: '', port: 4370 });
  const [editId, setEditId] = useState(null);
  const [testing, setTesting] = useState(null);
  const [syncing, setSyncing] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deviceToDelete, setDeviceToDelete] = useState(null);

  useEffect(() => { fetchDevices(); }, []);

  const fetchDevices = async () => {
    try {
      const data = await apiGet('/attendance/devices');
      setDevices(data);
    } catch (err) { toast.error(err.message); }
    setLoading(false);
  };

  const handleSave = async () => {
    try {
      if (editId) {
        await apiPut(`/attendance/devices/${editId}`, form);
        toast.success(t('attendance.deviceUpdated'));
      } else {
        await apiPost('/attendance/devices', form);
        toast.success(t('attendance.deviceAdded'));
      }
      setShowModal(false);
      setForm({ name: '', ip_address: '', port: 4370 });
      setEditId(null);
      fetchDevices();
    } catch (err) { toast.error(err.message); }
  };

  const openDeleteModal = (device) => { setDeviceToDelete(device); setShowDeleteModal(true); };

  const confirmDelete = async () => {
    try {
      await apiDelete(`/attendance/devices/${deviceToDelete.id}`);
      toast.success(t('attendance.deviceDeleted'));
      setShowDeleteModal(false);
      setDeviceToDelete(null);
      fetchDevices();
    } catch (err) { toast.error(err.message); }
  };

  const testConnection = async (device) => {
    setTesting(device.id);
    try {
      const result = await apiPost('/attendance/devices/test', { ip_address: device.ip_address, port: device.port });
      toast.success(t('attendance.testSuccess').replace('{message}', result.message).replace('{userCount}', result.info?.userCount || 0).replace('{logCount}', result.info?.logCount || 0));
    } catch (err) { toast.error(err.message); }
    setTesting(null);
  };

  const syncUsers = async (device) => {
    setSyncing(device.id);
    try {
      const result = await apiPost(`/attendance/devices/${device.id}/sync-users`);
      toast.success(result.message);
      fetchDevices();
    } catch (err) { toast.error(err.message); }
    setSyncing(null);
  };

  const syncAttendance = async (device) => {
    setSyncing(device.id);
    try {
      const result = await apiPost(`/attendance/devices/${device.id}/sync-attendance`);
      toast.success(result.message);
      fetchDevices();
    } catch (err) { toast.error(err.message); }
    setSyncing(null);
  };

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div></div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-bold text-slate-700">{t('attendance.connectedDevices')}</h2>
        <button onClick={() => { setForm({ name: '', ip_address: '', port: 4370 }); setEditId(null); setShowModal(true); }}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition text-sm font-medium flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          {t('attendance.addDevice')}
        </button>
      </div>

      {devices.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <div className="text-5xl mb-3">🖥️</div>
          <p className="text-slate-500 font-medium">{t('attendance.noDevices')}</p>
          <p className="text-slate-400 text-sm mt-1">{t('attendance.noDevicesHint')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {devices.map(device => (
            <div key={device.id} className="bg-white rounded-xl border border-slate-200 p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${device.is_active ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" /></svg>
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800">{device.name}</h3>
                    <p className="text-xs text-slate-500 font-mono">{device.ip_address}:{device.port}</p>
                  </div>
                </div>
                <div className={`px-2 py-0.5 rounded-full text-xs font-semibold ${device.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                  {device.is_active ? t('attendance.deviceActive') : t('attendance.deviceInactive')}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs mb-4">
                <div className="bg-slate-50 rounded-lg p-2 text-center">
                  <div className="text-slate-400 mb-0.5">{t('attendance.users')}</div>
                  <div className="font-bold text-slate-700">{device.total_users || 0}</div>
                </div>
                <div className="bg-slate-50 rounded-lg p-2 text-center">
                  <div className="text-slate-400 mb-0.5">{t('attendance.lastSync')}</div>
                  <div className="font-bold text-slate-700">{device.last_sync_at ? new Date(device.last_sync_at).toLocaleDateString(locale) : '—'}</div>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button onClick={() => testConnection(device)} disabled={testing === device.id}
                  className="flex-1 px-2 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-xs font-medium hover:bg-blue-100 transition disabled:opacity-50">
                  {testing === device.id ? t('attendance.testing') : t('attendance.testBtn')}
                </button>
                <button onClick={() => syncUsers(device)} disabled={syncing === device.id}
                  className="flex-1 px-2 py-1.5 bg-violet-50 text-violet-600 rounded-lg text-xs font-medium hover:bg-violet-100 transition disabled:opacity-50">
                  {syncing === device.id ? '⏳' : '👥'} {t('attendance.usersBtn')}
                </button>
                <button onClick={() => syncAttendance(device)} disabled={syncing === device.id}
                  className="flex-1 px-2 py-1.5 bg-emerald-50 text-emerald-600 rounded-lg text-xs font-medium hover:bg-emerald-100 transition disabled:opacity-50">
                  {syncing === device.id ? '⏳' : '📋'} {t('attendance.attendanceBtn')}
                </button>
                <button onClick={() => { setForm({ name: device.name, ip_address: device.ip_address, port: device.port, is_active: device.is_active }); setEditId(device.id); setShowModal(true); }}
                  className="px-2 py-1.5 bg-amber-50 text-amber-600 rounded-lg text-xs font-medium hover:bg-amber-100 transition">
                  ✏️
                </button>
                <button onClick={() => openDeleteModal(device)}
                  className="px-2 py-1.5 bg-rose-50 text-rose-600 rounded-lg text-xs font-medium hover:bg-rose-100 transition">
                  🗑️
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Device Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowModal(false)}>
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
              <h3 className="text-lg font-bold text-slate-800 mb-4">{editId ? t('attendance.editDevice') : t('attendance.addFingerprintDevice')}</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">{t('attendance.deviceName')}</label>
                  <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                    placeholder={t('attendance.deviceNamePlaceholder')} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">{t('attendance.ipAddress')}</label>
                  <input value={form.ip_address} onChange={e => setForm({ ...form, ip_address: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm font-mono" dir="ltr"
                    placeholder="192.168.1.100" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">{t('attendance.port')}</label>
                  <input type="number" value={form.port} onChange={e => setForm({ ...form, port: parseInt(e.target.value) || 4370 })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm font-mono" dir="ltr" />
                </div>
                {editId && (
                  <div className="flex items-center gap-2">
                    <input type="checkbox" id="is_active" checked={form.is_active !== false} onChange={e => setForm({ ...form, is_active: e.target.checked })}
                      className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
                    <label htmlFor="is_active" className="text-sm text-slate-600">{t('attendance.deviceIsActive')}</label>
                  </div>
                )}
              </div>
              <div className="flex gap-3 mt-6">
                <button onClick={handleSave} className="flex-1 py-2.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition text-sm font-medium">
                  {editId ? t('attendance.saveChanges') : t('attendance.add')}
                </button>
                <button onClick={() => setShowModal(false)} className="px-6 py-2.5 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 transition text-sm font-medium">
                  {t('attendance.cancel')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowDeleteModal(false)}>
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 text-center" onClick={e => e.stopPropagation()}>
              <div className="w-14 h-14 bg-rose-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-7 h-7 text-rose-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.694-.833-2.464 0L4.34 16.5c-.77.833.192 2.5 1.732 2.5z" /></svg>
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-2">{t('attendance.confirmDeleteTitle')}</h3>
              <p className="text-slate-500 text-sm mb-6">{t('attendance.confirmDeleteMsg').replace('{name}', deviceToDelete?.name)}</p>
              <div className="flex gap-3">
                <button onClick={confirmDelete} className="flex-1 py-2.5 bg-rose-600 text-white rounded-lg hover:bg-rose-700 transition text-sm font-medium">{t('attendance.yesDelete')}</button>
                <button onClick={() => setShowDeleteModal(false)} className="flex-1 py-2.5 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 transition text-sm font-medium">{t('attendance.cancel')}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
//  MAPPINGS TAB
// ═══════════════════════════════════════════════════════════════
function MappingsTab() {
  const { t, lang } = useLang();
  const [devices, setDevices] = useState([]);
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [mappings, setMappings] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [syncing, setSyncing] = useState(false);

  useEffect(() => { fetchInit(); }, []);

  const fetchInit = async () => {
    try {
      const [devs, emps] = await Promise.all([
        apiGet('/attendance/devices'),
        apiGet('/employees')
      ]);
      setDevices(devs);
      setEmployees(emps);
      if (devs.length > 0) {
        setSelectedDevice(devs[0].id);
        await fetchMappings(devs[0].id);
      }
    } catch (err) { toast.error(err.message); }
    setLoading(false);
  };

  const fetchMappings = async (deviceId) => {
    try {
      const data = await apiGet(`/attendance/devices/${deviceId}/mappings`);
      setMappings(data);
    } catch (err) { toast.error(err.message); }
  };

  const handleDeviceChange = async (deviceId) => {
    setSelectedDevice(deviceId);
    setLoading(true);
    await fetchMappings(deviceId);
    setLoading(false);
  };

  const handleMapUser = async (mappingId, employeeId) => {
    try {
      await apiPut(`/attendance/mappings/${mappingId}`, { employee_id: employeeId });
      toast.success(t('attendance.userLinked'));
      fetchMappings(selectedDevice);
      // Refresh employees list to get updated codes
      const emps = await apiGet('/employees');
      setEmployees(emps);
    } catch (err) { toast.error(err.message); }
  };

  const handleBulkAutoMap = async () => {
    setSyncing(true);
    try {
      const result = await apiPost('/attendance/bulk-auto-map');
      toast.success(result.message);
      fetchMappings(selectedDevice);
      const emps = await apiGet('/employees');
      setEmployees(emps);
    } catch (err) { toast.error(err.message); }
    setSyncing(false);
  };

  const handleBulkSyncCodes = async () => {
    setSyncing(true);
    try {
      const result = await apiPost('/attendance/bulk-sync-codes');
      toast.success(result.message);
      fetchMappings(selectedDevice);
      const emps = await apiGet('/employees');
      setEmployees(emps);
    } catch (err) { toast.error(err.message); }
    setSyncing(false);
  };

  const filteredMappings = mappings.filter(m =>
    (m.zk_user_name || '').toLowerCase().includes(search.toLowerCase()) ||
    (m.zk_user_id || '').includes(search) ||
    (m.employee_name || '').toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div></div>;

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
        <h2 className="text-lg font-bold text-slate-700">{t('attendance.mapUsersTitle')}</h2>
        <div className="flex gap-3 flex-wrap">
          <button onClick={handleBulkAutoMap} disabled={syncing}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm font-medium flex items-center gap-2 disabled:opacity-50">
            {syncing ? '...' : '🔗 ربط تلقائي بالكود'}
          </button>
          <button onClick={handleBulkSyncCodes} disabled={syncing}
            className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition text-sm font-medium flex items-center gap-2 disabled:opacity-50">
            {syncing ? t('attendance.syncing') : t('attendance.syncCodes')}
          </button>
          <select value={selectedDevice || ''} onChange={e => handleDeviceChange(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500">
            {devices.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder={t('attendance.searchPlaceholder')}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 w-48" />
        </div>
      </div>

      {/* Info Banner */}
      <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3 flex items-start gap-3">
        <span className="text-lg">💡</span>
        <div className="text-xs text-indigo-700">
          <strong>{t('attendance.autoLinkLabel')}</strong> {t('attendance.autoLinkInfo')}{' '}
          {t('attendance.autoLinkAction')}
        </div>
      </div>

      {mappings.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <div className="text-5xl mb-3">🔗</div>
          <p className="text-slate-500 font-medium">{t('attendance.noMappingUsers')}</p>
          <p className="text-slate-400 text-sm mt-1">{t('attendance.noMappingUsersHint')}</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-4 py-3 text-start font-semibold text-slate-600">{t('attendance.fingerprintID')}</th>
                  <th className="px-4 py-3 text-start font-semibold text-slate-600">{t('attendance.nameInDevice')}</th>
                  <th className="px-4 py-3 text-start font-semibold text-slate-600">{t('attendance.linkedEmployee')}</th>
                  <th className="px-4 py-3 text-start font-semibold text-slate-600">{t('attendance.employeeCode')}</th>
                  <th className="px-4 py-3 text-start font-semibold text-slate-600">{t('attendance.status')}</th>
                  <th className="px-4 py-3 text-start font-semibold text-slate-600">{t('attendance.link')}</th>
                </tr>
              </thead>
              <tbody>
                {filteredMappings.map(m => (
                  <tr key={m.id} className="border-b border-slate-100 hover:bg-slate-50/50">
                    <td className="px-4 py-3 font-mono text-slate-700 font-bold">{m.zk_user_id}</td>
                    <td className="px-4 py-3 text-slate-700 font-medium">{m.zk_user_name || '—'}</td>
                    <td className="px-4 py-3">
                      {m.employee_name ? (
                        <div>
                          <span className="font-medium text-slate-700">{m.employee_name}</span>
                          {m.department_name && <span className="text-xs text-slate-400 mr-2">({m.department_name})</span>}
                        </div>
                      ) : (
                        <span className="text-slate-400">{t('attendance.notLinked')}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {m.employee_code ? (
                        <span className={`px-2 py-0.5 rounded font-mono text-xs font-bold ${m.employee_code === m.zk_user_id ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                          {m.employee_code}
                          {m.employee_code === m.zk_user_id && ' ✓'}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${m.is_mapped ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                        {m.is_mapped ? t('attendance.linked') : t('attendance.notLinkedStatus')}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={m.employee_id || ''}
                        onChange={e => handleMapUser(m.id, e.target.value)}
                        className="px-2 py-1 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 max-w-[200px]"
                      >
                        <option value="">{t('attendance.selectEmployee')}</option>
                        {employees.map(emp => (
                          <option key={emp.id} value={emp.id}>
                            {emp.full_name} ({emp.employee_code || emp.id})
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-500 flex items-center justify-between">
            <span>{t('attendance.totalUsers').replace('{count}', filteredMappings.length)}</span>
            <span className="flex items-center gap-4">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                {t('attendance.linkedCount').replace('{count}', filteredMappings.filter(m => m.is_mapped).length)}
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                {t('attendance.notLinkedCount').replace('{count}', filteredMappings.filter(m => !m.is_mapped).length)}
              </span>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
//  LOGS TAB
// ═══════════════════════════════════════════════════════════════
function LogsTab() {
  const { t, lang } = useLang();
  const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [filters, setFilters] = useState({
    date: new Date().toISOString().split('T')[0],
    employee_id: '',
    device_id: ''
  });
  const [devices, setDevices] = useState([]);
  const [employees, setEmployees] = useState([]);

  useEffect(() => { fetchInit(); }, []);

  const fetchInit = async () => {
    try {
      const [devs, emps] = await Promise.all([
        apiGet('/attendance/devices'),
        apiGet('/employees')
      ]);
      setDevices(devs);
      setEmployees(emps);
      await fetchLogs();
      await fetchStats();
    } catch (err) { toast.error(err.message); }
  };

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.date) params.append('date', filters.date);
      if (filters.employee_id) params.append('employee_id', filters.employee_id);
      if (filters.device_id) params.append('device_id', filters.device_id);
      const data = await apiGet(`/attendance/logs?${params.toString()}`);
      setLogs(data);
    } catch (err) { toast.error(err.message); }
    setLoading(false);
  };

  const fetchStats = async () => {
    try {
      const data = await apiGet(`/attendance/stats?date=${filters.date}`);
      setStats(data);
    } catch (err) { /* silent */ }
  };

  const handleFilter = () => {
    fetchLogs();
    fetchStats();
  };

  const punchTypeLabel = (type) => {
    const types = { 0: t('attendance.punchIn'), 1: t('attendance.punchOut'), 2: t('attendance.punchBreak'), 3: t('attendance.punchReturn'), 4: t('attendance.punchOvertimeStart'), 5: t('attendance.punchOvertimeEnd') };
    return types[type] || type;
  };

  return (
    <div className="space-y-4">
      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
            <div className="text-2xl font-bold text-indigo-600">{stats.totalEmployees}</div>
            <div className="text-xs text-slate-500 mt-1">{t('attendance.totalEmployees')}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
            <div className="text-2xl font-bold text-emerald-600">{stats.presentToday}</div>
            <div className="text-xs text-slate-500 mt-1">{t('attendance.presentToday')}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
            <div className="text-2xl font-bold text-rose-600">{stats.absentToday}</div>
            <div className="text-xs text-slate-500 mt-1">{t('attendance.absent')}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
            <div className="text-2xl font-bold text-violet-600">{stats.totalRecords}</div>
            <div className="text-xs text-slate-500 mt-1">{t('attendance.totalRecords')}</div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4">
        <div className="flex flex-wrap gap-3 items-end">
          <div>
            <label className="block text-xs text-slate-500 mb-1">{t('attendance.dateLabel')}</label>
            <input type="date" value={filters.date} onChange={e => setFilters({ ...filters, date: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">{t('attendance.employeeLabel')}</label>
            <select value={filters.employee_id} onChange={e => setFilters({ ...filters, employee_id: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 min-w-[180px]">
              <option value="">{t('attendance.allFilter')}</option>
              {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.full_name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">{t('attendance.deviceLabel')}</label>
            <select value={filters.device_id} onChange={e => setFilters({ ...filters, device_id: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 min-w-[150px]">
              <option value="">{t('attendance.allFilter')}</option>
              {devices.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <button onClick={handleFilter} className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition text-sm font-medium">
            {t('attendance.searchBtn')}
          </button>
        </div>
      </div>

      {/* Logs Table */}
      {loading ? (
        <div className="flex justify-center py-10"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div></div>
      ) : logs.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <div className="text-5xl mb-3">📋</div>
          <p className="text-slate-500 font-medium">{t('attendance.noLogsForDay')}</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-4 py-3 text-start font-semibold text-slate-600">{t('attendance.logEmployee')}</th>
                  <th className="px-4 py-3 text-start font-semibold text-slate-600">{t('attendance.logDepartment')}</th>
                  <th className="px-4 py-3 text-start font-semibold text-slate-600">{t('attendance.logTime')}</th>
                  <th className="px-4 py-3 text-start font-semibold text-slate-600">{t('attendance.logType')}</th>
                  <th className="px-4 py-3 text-start font-semibold text-slate-600">{t('attendance.logDevice')}</th>
                  <th className="px-4 py-3 text-start font-semibold text-slate-600">{t('attendance.logFingerprintID')}</th>
                </tr>
              </thead>
              <tbody>
                {logs.map(log => (
                  <tr key={log.id} className="border-b border-slate-100 hover:bg-slate-50/50">
                    <td className="px-4 py-3 font-medium text-slate-700">
                      {log.employee_name || <span className="text-slate-400">{t('attendance.notLinkedLog').replace('{id}', log.zk_user_id)}</span>}
                    </td>
                    <td className="px-4 py-3 text-slate-500">{log.department_name || '—'}</td>
                    <td className="px-4 py-3 text-slate-700 font-mono text-xs" dir="ltr">
                      {new Date(log.timestamp).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        log.punch_type === 0 ? 'bg-emerald-100 text-emerald-700' :
                        log.punch_type === 1 ? 'bg-rose-100 text-rose-700' :
                        'bg-blue-100 text-blue-700'
                      }`}>
                        {punchTypeLabel(log.punch_type)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{log.device_name || '—'}</td>
                    <td className="px-4 py-3 text-slate-400 font-mono text-xs">{log.zk_user_id}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-500">
            {t('attendance.totalLogsCount').replace('{count}', logs.length)}
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
//  DAILY REPORT TAB
// ═══════════════════════════════════════════════════════════════
function ReportTab() {
  const { t, lang } = useLang();
  const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
  const [report, setReport] = useState(null);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchReport(); }, []);

  const fetchReport = async () => {
    setLoading(true);
    try {
      const data = await apiGet(`/attendance/daily-report?date=${date}`);
      setReport(data);
    } catch (err) { toast.error(err.message); }
    setLoading(false);
  };

  const formatTime = (ts) => {
    if (!ts) return '—';
    return new Date(ts).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  };

  const formatHours = (hours) => {
    if (!hours || hours < 0) return '—';
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    return t('attendance.hoursMinutes').replace('{h}', h).replace('{m}', m);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
        <h2 className="text-lg font-bold text-slate-700">{t('attendance.reportTitle')}</h2>
        <div className="flex gap-3 items-center">
          <input type="date" value={date} onChange={e => setDate(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
          <button onClick={fetchReport} className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition text-sm font-medium">
            {t('attendance.showReport')}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-10"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div></div>
      ) : !report || report.records.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <div className="text-5xl mb-3">📊</div>
          <p className="text-slate-500 font-medium">{t('attendance.noReportData')}</p>
          <p className="text-slate-400 text-sm mt-1">{t('attendance.noReportDataHint')}</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-4 py-3 text-start font-semibold text-slate-600">{t('attendance.reportHash')}</th>
                  <th className="px-4 py-3 text-start font-semibold text-slate-600">{t('attendance.reportEmployee')}</th>
                  <th className="px-4 py-3 text-start font-semibold text-slate-600">{t('attendance.reportCode')}</th>
                  <th className="px-4 py-3 text-start font-semibold text-slate-600">{t('attendance.reportDepartment')}</th>
                  <th className="px-4 py-3 text-start font-semibold text-slate-600">{t('attendance.reportFirstIn')}</th>
                  <th className="px-4 py-3 text-start font-semibold text-slate-600">{t('attendance.reportLastOut')}</th>
                  <th className="px-4 py-3 text-start font-semibold text-slate-600">{t('attendance.reportPunchCount')}</th>
                  <th className="px-4 py-3 text-start font-semibold text-slate-600">{t('attendance.reportWorkHours')}</th>
                </tr>
              </thead>
              <tbody>
                {report.records.map((rec, idx) => (
                  <tr key={idx} className="border-b border-slate-100 hover:bg-slate-50/50">
                    <td className="px-4 py-3 text-slate-400">{idx + 1}</td>
                    <td className="px-4 py-3 font-medium text-slate-700">{rec.employee_name}</td>
                    <td className="px-4 py-3 text-slate-500 font-mono text-xs">{rec.employee_code || '—'}</td>
                    <td className="px-4 py-3 text-slate-500">{rec.department_name || '—'}</td>
                    <td className="px-4 py-3 font-mono text-emerald-600 font-semibold">{formatTime(rec.first_in)}</td>
                    <td className="px-4 py-3 font-mono text-rose-600 font-semibold">{formatTime(rec.last_out)}</td>
                    <td className="px-4 py-3 text-center">
                      <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-full text-xs font-semibold">{rec.punch_count}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`font-semibold ${parseFloat(rec.hours_worked) >= 8 ? 'text-emerald-600' : parseFloat(rec.hours_worked) >= 6 ? 'text-amber-600' : 'text-rose-600'}`}>
                        {formatHours(parseFloat(rec.hours_worked))}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-500 flex justify-between">
            <span>{t('attendance.reportDate').replace('{date}', new Date(report.date).toLocaleDateString(locale, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }))}</span>
            <span>{t('attendance.reportTotalPresent').replace('{count}', report.records.length)}</span>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast, Toaster } from 'react-hot-toast';
import { API_URL, getAuthHeaders, handleAuthError } from '../utils/api';
import { useLang } from '../contexts/LanguageContext';

const ADComputers = () => {
  const { t, lang } = useLang();
  const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
  const [computers, setComputers] = useState([]);
  const [stats, setStats] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedComputer, setSelectedComputer] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignTarget, setAssignTarget] = useState(null);
  const [assignEmployeeId, setAssignEmployeeId] = useState('');
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [showDeleteKeyModal, setShowDeleteKeyModal] = useState(false);
  const [deleteKeyTargetId, setDeleteKeyTargetId] = useState(null);

  // ── Alert Settings & Errors ──────────────────────────
  const [showAlertSettingsModal, setShowAlertSettingsModal] = useState(false);
  const [alertSettings, setAlertSettings] = useState({
    email_alerts_enabled: true,
    email_recipients: '',
    system_notifications: true,
    notify_offline_computers: true,
    offline_days_threshold: 30,
    notify_low_disk: true,
    low_disk_threshold_gb: 10,
    notify_agent_errors: true,
    notify_disabled_accounts: false,
    check_interval_minutes: 60
  });
  const [alertSettingsSaving, setAlertSettingsSaving] = useState(false);
  const [errors, setErrors] = useState([]);
  const [errorsSummary, setErrorsSummary] = useState(null);
  const [errorsLoading, setErrorsLoading] = useState(false);
  const [showErrorsPanel, setShowErrorsPanel] = useState(false);
  const [errorsFilter, setErrorsFilter] = useState('open');

  const authFetch = async (url, options = {}) => {
    const response = await fetch(url, {
      ...options,
      headers: { ...getAuthHeaders(), ...(options.headers || {}) }
    });
    await handleAuthError(response);
    return response;
  };

  const downloadAgentScript = async (type = 'agent') => {
    try {
      const endpoint = type === 'gpo' ? 'gpo-script' : 'collector-script';
      const filename = type === 'gpo' ? 'IT-Agent-Install.bat' : 'IT-Agent.ps1';
      const response = await authFetch(`${API_URL}/ad/computers/${endpoint}`);
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
        toast.success(t('adComputers.downloadSuccess').replace('{filename}', filename), { icon: '📥' });
      } else {
        toast.error(t('adComputers.downloadFailed'));
      }
    } catch (error) {
      toast.error(t('adComputers.downloadError'));
    }
  };

  const [showAgentMenu, setShowAgentMenu] = useState(false);
  const [showAddToAssetsModal, setShowAddToAssetsModal] = useState(false);
  const [addToAssetsData, setAddToAssetsData] = useState(null);
  const [deviceTypes, setDeviceTypes] = useState([]);
  const [selectedDeviceType, setSelectedDeviceType] = useState('');
  const [addingToAssets, setAddingToAssets] = useState(false);
  const [showKeysModal, setShowKeysModal] = useState(false);
  const [agentKeys, setAgentKeys] = useState([]);
  const [newKeyName, setNewKeyName] = useState('');
  const [generatedKey, setGeneratedKey] = useState(null);
  const [keysLoading, setKeysLoading] = useState(false);

  const loadAgentKeys = async () => {
    setKeysLoading(true);
    try {
      const res = await authFetch(`${API_URL}/agent/keys`);
      if (res.ok) setAgentKeys(await res.json());
    } catch { toast.error(t('adComputers.keysLoadFailed')); }
    finally { setKeysLoading(false); }
  };

  const createAgentKey = async () => {
    if (!newKeyName.trim()) return toast.error(t('adComputers.enterKeyName'));
    try {
      const res = await authFetch(`${API_URL}/agent/keys`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newKeyName.trim() })
      });
      if (res.ok) {
        const data = await res.json();
        setGeneratedKey(data.key);
        setNewKeyName('');
        loadAgentKeys();
        toast.success(t('adComputers.keyCreated'), { icon: '🔑' });
      }
    } catch { toast.error(t('adComputers.genericError')); }
  };

  const revokeAgentKey = async (id) => {
    try {
      const res = await authFetch(`${API_URL}/agent/keys/${id}/revoke`, { method: 'PATCH' });
      if (res.ok) { loadAgentKeys(); toast.success(t('adComputers.keyRevoked')); }
    } catch { toast.error(t('adComputers.genericError')); }
  };

  const deleteAgentKey = (id) => {
    setDeleteKeyTargetId(id);
    setShowDeleteKeyModal(true);
  };

  const confirmDeleteAgentKey = async () => {
    try {
      const res = await authFetch(`${API_URL}/agent/keys/${deleteKeyTargetId}`, { method: 'DELETE' });
      if (res.ok) { loadAgentKeys(); toast.success(t('adComputers.keyDeleted')); }
    } catch { toast.error(t('adComputers.genericError')); }
    finally { setShowDeleteKeyModal(false); setDeleteKeyTargetId(null); }
  };

  const downloadSetupScript = async () => {
    if (!generatedKey) return toast.error(t('adComputers.createKeyFirst'));
    try {
      const serverUrl = window.location.origin.replace('5173', '3000');
      const res = await authFetch(`${API_URL}/agent/setup?key=${encodeURIComponent(generatedKey)}&server=${encodeURIComponent(serverUrl)}`);
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = 'IT-Agent-Setup.ps1';
        document.body.appendChild(a); a.click(); a.remove();
        window.URL.revokeObjectURL(url);
        toast.success(t('adComputers.setupDownloaded'), { icon: '📥' });
      }
    } catch { toast.error(t('adComputers.setupDownloadFailed')); }
  };

  const fetchComputers = async () => {
    setLoading(true);
    try {
      const response = await authFetch(`${API_URL}/ad/computers/fetch`);
      if (response.ok) {
        const data = await response.json();
        setComputers(data.computers || []);
        setStats(data.stats || null);
        toast.success(t('adComputers.computersUpdated').replace('{count}', data.computers?.length || 0), { icon: '🔄' });
      } else {
        const err = await response.json();
        toast.error(err.error || t('adComputers.fetchFailed'));
      }
    } catch (error) {
      toast.error(t('adComputers.adConnectionFailed'));
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const response = await fetch(`${API_URL}/employees`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}`, 'Content-Type': 'application/json' } });
      if (response.ok) setEmployees(await response.json());
    } catch (error) { console.error(error); }
  };

  const fetchDeviceTypes = async () => {
    try {
      const response = await authFetch(`${API_URL}/devices/types`);
      if (response.ok) setDeviceTypes(await response.json());
    } catch (error) { console.error(error); }
  };

  const fetchDetails = async (name) => {
    // Use cached data directly — no need to query AD server
    const cachedComp = computers.find(c => c.name === name);
    if (cachedComp) {
      setSelectedComputer({
        ...cachedComp,
        groups: []
      });
      setShowDetailsModal(true);
    }
  };

  const handleAssign = async () => {
    if (!assignTarget) return;
    try {
      const response = await authFetch(`${API_URL}/ad/computers/assign`, {
        method: 'POST',
        body: JSON.stringify({
          computer_name: assignTarget.name,
          employee_id: assignEmployeeId || null
        })
      });
      if (response.ok) {
        const data = await response.json();
        toast.success(data.message);
        if (data.auto_returned) {
          toast.success(t('adComputers.autoReturnedAsset'), { duration: 4000 });
        }
        setShowAssignModal(false);
        // If employee assigned AND device not in asset management → prompt
        if (assignEmployeeId && data.device_in_assets === false) {
          setAddToAssetsData({
            computer_name: assignTarget.name,
            employee_id: assignEmployeeId,
            serial_number: data.serial_number || '',
            specs: data.specs || assignTarget.specs || {}
          });
          if (deviceTypes.length === 0) await fetchDeviceTypes();
          setSelectedDeviceType('');
          setShowAddToAssetsModal(true);
        }
        setAssignTarget(null);
        setAssignEmployeeId('');
        fetchCachedComputers();
      } else {
        toast.error(t('adComputers.assignFailed'));
      }
    } catch (error) {
      toast.error(t('adComputers.genericError'));
    }
  };

  const handleAddToAssets = async () => {
    if (!addToAssetsData || !selectedDeviceType) return toast.error(t('adComputers.selectDeviceTypeFirst'));
    setAddingToAssets(true);
    try {
      const specs = addToAssetsData.specs || {};

      // Create or reactivate device — backend handles duplicates automatically
      const createRes = await authFetch(`${API_URL}/devices`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          device_type_id: parseInt(selectedDeviceType),
          asset_tag: addToAssetsData.computer_name,
          brand: specs.manufacturer || '',
          model: specs.model || addToAssetsData.computer_name,
          serial_number: addToAssetsData.serial_number,
          cpu: specs.processor || '',
          ram: specs.ram_gb ? `${specs.ram_gb} GB` : '',
          os: specs.os || '',
          ip_address: specs.ip_address || '',
          mac_address: specs.mac_address || '',
          status: 'available',
          notes: t('adComputers.autoAddedNote').replace('{name}', addToAssetsData.computer_name)
        })
      });
      if (!createRes.ok) {
        const err = await createRes.json();
        throw new Error(err.error || t('adComputers.createDeviceFailed'));
      }
      const device = await createRes.json();

      // Step 2: Assign to employee only if device is not already assigned
      if (device && device.status !== 'assigned') {
        const assignRes = await authFetch(`${API_URL}/devices/assign`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ device_id: device.id, employee_id: addToAssetsData.employee_id })
        });
        if (!assignRes.ok) {
          const err = await assignRes.json();
          throw new Error(err.error || t('adComputers.assignDeviceFailed'));
        }
      }

      toast.success(t('adComputers.addedToAssets'), { duration: 4000 });
      setShowAddToAssetsModal(false);
      setAddToAssetsData(null);
    } catch (error) {
      toast.error(error.message || t('adComputers.genericError'));
    } finally {
      setAddingToAssets(false);
    }
  };

  const loadAlertSettings = async () => {
    try {
      const res = await authFetch(`${API_URL}/ad/computers/alert-settings`);
      if (res.ok) setAlertSettings(await res.json());
    } catch { /* silent */ }
  };

  const saveAlertSettings = async () => {
    setAlertSettingsSaving(true);
    try {
      const res = await authFetch(`${API_URL}/ad/computers/alert-settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(alertSettings)
      });
      if (res.ok) {
        toast.success('✅ تم حفظ إعدادات التنبيهات');
        setShowAlertSettingsModal(false);
      } else {
        toast.error('فشل في حفظ الإعدادات');
      }
    } catch { toast.error('حدث خطأ'); }
    finally { setAlertSettingsSaving(false); }
  };

  const loadErrors = async (filter = errorsFilter) => {
    setErrorsLoading(true);
    try {
      const resolved = filter === 'open' ? 'false' : filter === 'resolved' ? 'true' : '';
      const res = await authFetch(`${API_URL}/ad/computers/errors?limit=50${resolved ? `&resolved=${resolved}` : ''}`);
      if (res.ok) {
        const data = await res.json();
        setErrors(data.errors || []);
        setErrorsSummary(data.summary || null);
      }
    } catch { /* silent */ }
    finally { setErrorsLoading(false); }
  };

  const resolveError = async (id) => {
    try {
      const res = await authFetch(`${API_URL}/ad/computers/errors/${id}/resolve`, { method: 'PATCH' });
      if (res.ok) {
        toast.success('تم تحديد الخطأ كمحلول ✓');
        loadErrors();
      }
    } catch { toast.error('حدث خطأ'); }
  };

  const deleteErrorItem = async (id) => {
    try {
      const res = await authFetch(`${API_URL}/ad/computers/errors/${id}`, { method: 'DELETE' });
      if (res.ok) { loadErrors(); toast.success('تم الحذف'); }
    } catch { toast.error('حدث خطأ'); }
  };

  const fetchCachedComputers = async () => {
    setLoading(true);
    try {
      const response = await authFetch(`${API_URL}/ad/computers`);
      if (response.ok) {
        const data = await response.json();
        if (data.computers?.length > 0) {
          setComputers(data.computers);
          setStats(data.stats || null);
        }
      }
    } catch (error) {
      console.error('Failed to load cached computers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCachedComputers();
    fetchEmployees();
    fetchDeviceTypes();
    loadAlertSettings();
    loadErrors();
  }, []);

  // Filter
  const filtered = computers.filter(c => {
    const matchSearch = !search || 
      (c.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (c.dns_name || '').toLowerCase().includes(search.toLowerCase()) ||
      (c.os || '').toLowerCase().includes(search.toLowerCase()) ||
      (c.ou || '').toLowerCase().includes(search.toLowerCase()) ||
      (c.description || '').toLowerCase().includes(search.toLowerCase()) ||
      (c.managed_by?.displayName || '').toLowerCase().includes(search.toLowerCase()) ||
      (c.assigned_user?.employee_name || '').toLowerCase().includes(search.toLowerCase());
    
    const matchType = typeFilter === 'all' || c.type === typeFilter;
    const matchStatus = statusFilter === 'all' ||
      (statusFilter === 'active' && c.is_active) ||
      (statusFilter === 'inactive' && !c.is_active) ||
      (statusFilter === 'enabled' && c.is_enabled) ||
      (statusFilter === 'disabled' && !c.is_enabled);
    
    return matchSearch && matchType && matchStatus;
  });

  const formatDate = (d) => {
    if (!d) return '—';
    return new Date(d).toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const formatDateTime = (d) => {
    if (!d) return '—';
    return new Date(d).toLocaleString(locale, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const typeLabels = { workstation: t('adComputers.typeWorkstation'), server: t('adComputers.typeServer'), domain_controller: t('adComputers.typeDC'), lab: t('adComputers.typeLab'), other: t('adComputers.typeOther') };
  const typeColors = { workstation: 'bg-blue-100 text-blue-700', server: 'bg-purple-100 text-purple-700', domain_controller: 'bg-amber-100 text-amber-700', lab: 'bg-teal-100 text-teal-700', other: 'bg-slate-100 text-slate-600' };
  const typeIcons = { workstation: '🖥️', server: '🗄️', domain_controller: '🏰', lab: '🔬', other: '📟' };

  return (
    <div className="p-6 max-w-[1600px] mx-auto" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <Toaster position="top-center" />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-cyan-500/30">
              <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
            </div>
            {t('adComputers.pageTitle')}
          </h1>
          <p className="text-slate-500 text-sm mt-1">{t('adComputers.pageSubtitle')}</p>
        </div>
        <div className="flex items-center gap-3">
          {stats?.last_sync && (
            <span className="text-xs text-slate-400 hidden md:block">
              {t('adComputers.lastUpdate')} {new Date(stats.last_sync).toLocaleString(locale, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
          {/* Agent Download Dropdown */}
          <div className="relative">
            <button onClick={() => setShowAgentMenu(!showAgentMenu)}
              className="flex items-center gap-2 px-4 py-3 bg-gradient-to-r from-emerald-500 to-green-600 text-white rounded-xl font-semibold shadow-lg shadow-emerald-500/25 hover:shadow-xl hover:shadow-emerald-500/40 transition-all">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
              Agent
              <svg className={`w-4 h-4 transition-transform ${showAgentMenu ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
            </button>
            {showAgentMenu && (
              <div className="absolute left-0 mt-2 w-64 bg-white rounded-xl shadow-2xl border border-slate-200 z-50 overflow-hidden">
                <button onClick={() => { downloadAgentScript('agent'); setShowAgentMenu(false); }}
                  className="w-full px-4 py-3 text-start hover:bg-emerald-50 flex items-center gap-3 transition-colors border-b border-slate-100">
                  <span className="text-2xl">📄</span>
                  <div>
                    <p className="font-semibold text-slate-800 text-sm">IT-Agent.ps1</p>
                    <p className="text-xs text-slate-500">{t('adComputers.scriptSimple')}</p>
                  </div>
                </button>
                <button onClick={() => { downloadAgentScript('gpo'); setShowAgentMenu(false); }}
                  className="w-full px-4 py-3 text-start hover:bg-emerald-50 flex items-center gap-3 transition-colors">
                  <span className="text-2xl">⚙️</span>
                  <div>
                    <p className="font-semibold text-slate-800 text-sm">IT-Agent-Install.bat</p>
                    <p className="text-xs text-slate-500">{t('adComputers.scriptGPO')}</p>
                  </div>
                </button>
                <div className="border-t border-slate-200"/>
                <button onClick={() => { setShowAgentMenu(false); setGeneratedKey(null); loadAgentKeys(); setShowKeysModal(true); }}
                  className="w-full px-4 py-3 text-start hover:bg-indigo-50 flex items-center gap-3 transition-colors">
                  <span className="text-2xl">🔑</span>
                  <div>
                    <p className="font-semibold text-slate-800 text-sm">{t('adComputers.manageApiKeys')}</p>
                    <p className="text-xs text-slate-500">{t('adComputers.permanentKeys')}</p>
                  </div>
                </button>
              </div>
            )}
          </div>
          <button onClick={fetchComputers} disabled={loading}
            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-xl font-semibold shadow-lg shadow-cyan-500/25 hover:shadow-xl hover:shadow-cyan-500/40 transition-all disabled:opacity-50">
            {loading ? (
              <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
            ) : (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
            )}
            {loading ? t('adComputers.updating') : t('adComputers.updateFromAD')}
          </button>

          {/* Alert Settings Button */}
          <div className="relative">
            <button
              onClick={() => { setShowAlertSettingsModal(true); }}
              className="relative flex items-center gap-2 px-4 py-3 bg-white border-2 border-orange-300 text-orange-600 rounded-xl font-semibold hover:bg-orange-50 hover:border-orange-400 transition-all shadow-sm"
              title="إعدادات تنبيهات الأجهزة"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              تنبيهات
              {errorsSummary?.open > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {errorsSummary.open > 9 ? '9+' : errorsSummary.open}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 mb-6">
          {[
            { label: t('adComputers.total'), value: stats.total, color: 'from-slate-500 to-slate-600', icon: '🖥️' },
            { label: t('adComputers.active'), value: stats.active, color: 'from-emerald-500 to-green-600', icon: '🟢' },
            { label: t('adComputers.inactive'), value: stats.inactive, color: 'from-red-500 to-rose-600', icon: '🔴' },
            { label: t('adComputers.workstation'), value: stats.workstations, color: 'from-blue-500 to-indigo-600', icon: '💻' },
            { label: t('adComputers.server'), value: stats.servers, color: 'from-purple-500 to-violet-600', icon: '🗄️' },
            { label: t('adComputers.dc'), value: stats.domain_controllers, color: 'from-amber-500 to-orange-600', icon: '🏰' },
            { label: t('adComputers.withSpecs'), value: stats.specs_count || 0, color: 'from-teal-500 to-cyan-600', icon: '⚙️' },
          ].map((s, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              className="bg-white rounded-xl p-4 shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-2">
                <span className="text-2xl">{s.icon}</span>
                <span className={`text-2xl font-bold bg-gradient-to-r ${s.color} bg-clip-text text-transparent`}>{s.value}</span>
              </div>
              <p className="text-xs text-slate-500 font-medium">{s.label}</p>
            </motion.div>
          ))}
        </div>
      )}

      {/* ── Errors / Alerts Panel ─────────────────────────── */}
      <div className="bg-white rounded-xl shadow-sm border border-orange-200 mb-6 overflow-hidden">
          <div
            className="flex items-center justify-between px-5 py-3 bg-gradient-to-r from-orange-50 to-amber-50 cursor-pointer"
            onClick={() => { setShowErrorsPanel(!showErrorsPanel); if (!showErrorsPanel) loadErrors(); }}
          >
            <div className="flex items-center gap-3">
              <span className="text-xl">⚠️</span>
              <div>
                <span className="font-bold text-orange-700 text-sm">تنبيهات الأجهزة</span>
                {errorsSummary && (
                  <span className="text-xs text-orange-500 mr-2">
                    {errorsSummary.open} مشكلة مفتوحة
                    {errorsSummary.critical > 0 && <span className="text-red-500 font-bold"> ({errorsSummary.critical} حرجة)</span>}
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={(e) => { e.stopPropagation(); setShowAlertSettingsModal(true); }}
                className="text-xs text-orange-500 hover:text-orange-700 border border-orange-200 rounded-lg px-2.5 py-1 hover:bg-orange-50 transition-colors">
                إعدادات التنبيهات
              </button>
              <svg className={`w-4 h-4 text-orange-500 transition-transform ${showErrorsPanel ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>

          {showErrorsPanel && (
            <div className="p-4">
              {/* Filter tabs */}
              <div className="flex items-center gap-2 mb-4">
                {[
                  { key: 'open',     label: 'مفتوحة',  active: 'bg-orange-100 text-orange-700 border border-orange-300' },
                  { key: 'resolved', label: 'محلولة',  active: 'bg-emerald-100 text-emerald-700 border border-emerald-300' },
                  { key: 'all',      label: 'الكل',    active: 'bg-slate-200 text-slate-700 border border-slate-300' }
                ].map(({ key, label, active }) => (
                  <button key={key}
                    onClick={() => { setErrorsFilter(key); loadErrors(key); }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${errorsFilter === key ? active : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}`}>
                    {label}
                  </button>
                ))}
                <button onClick={() => loadErrors(errorsFilter)} className="ml-auto text-xs text-slate-400 hover:text-slate-600 flex items-center gap-1">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                  تحديث
                </button>
              </div>

              {errorsLoading ? (
                <div className="flex justify-center py-8"><svg className="w-6 h-6 animate-spin text-orange-400" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg></div>
              ) : errors.length === 0 ? (
                <div className="text-center py-8 text-slate-400">
                  <span className="text-3xl">✅</span>
                  <p className="mt-2 text-sm">لا توجد أخطاء {errorsFilter === 'open' ? 'مفتوحة' : errorsFilter === 'resolved' ? 'محلولة' : ''}</p>
                </div>
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {errors.map(err => {
                    const sevBg     = err.severity === 'critical' ? 'bg-red-50 border-red-200'    : err.severity === 'warning' ? 'bg-amber-50 border-amber-200'   : 'bg-blue-50 border-blue-200';
                    const sevBadge  = err.severity === 'critical' ? 'bg-red-100 text-red-700'     : err.severity === 'warning' ? 'bg-amber-100 text-amber-700'    : 'bg-blue-100 text-blue-700';
                    const sevIcon   = err.severity === 'critical' ? '🔴' : err.severity === 'warning' ? '🟠' : '🔵';
                    const sevLabel  = err.severity === 'critical' ? 'حرج' : err.severity === 'warning' ? 'تحذير' : 'معلومة';
                    const typeIcon  = err.error_type === 'low_disk' ? '💾' : err.error_type === 'offline' ? '📴' : err.error_type === 'agent_error' ? '🤖' : '⚠️';
                    return (
                      <div key={err.id}
                        className={`flex items-start gap-3 p-3 rounded-xl border ${err.is_resolved ? 'bg-slate-50 border-slate-200 opacity-70' : sevBg}`}>
                        <div className="text-lg mt-0.5">{typeIcon}</div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="text-sm font-bold text-slate-800 truncate">{err.computer_name}</span>
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${sevBadge}`}>
                              {sevIcon} {sevLabel}
                            </span>
                            {err.is_resolved && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold">✓ محلول</span>}
                            {err.email_sent && <span title="تم إرسال إيميل" className="text-[10px] text-slate-400">📧</span>}
                          </div>
                          <p className="text-xs text-slate-700 font-medium">{err.title}</p>
                          {err.details && <p className="text-[11px] text-slate-500 mt-0.5 truncate">{err.details.split('\n')[0]}</p>}
                          <p className="text-[10px] text-slate-400 mt-1">
                            {new Date(err.created_at).toLocaleString('ar-EG')}
                            {err.resolved_by && ` • حُل بواسطة: ${err.resolved_by}`}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {!err.is_resolved && (
                            <button onClick={() => resolveError(err.id)}
                              className="text-[11px] px-2 py-1 bg-emerald-100 text-emerald-600 rounded-lg hover:bg-emerald-200 font-semibold transition-colors">
                              حل
                            </button>
                          )}
                          <button onClick={() => deleteErrorItem(err.id)}
                            className="text-[11px] px-2 py-1 bg-red-100 text-red-500 rounded-lg hover:bg-red-200 font-semibold transition-colors">
                            حذف
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

      {/* OS Breakdown */}
      {stats?.os_breakdown && Object.keys(stats.os_breakdown).length > 0 && (
        <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100 mb-6">
          <h3 className="text-sm font-bold text-slate-700 mb-3">{t('adComputers.operatingSystems')}</h3>
          <div className="flex flex-wrap gap-2">
            {Object.entries(stats.os_breakdown).sort((a, b) => b[1] - a[1]).map(([os, count]) => (
              <span key={os} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 rounded-lg text-xs font-medium text-slate-700 border border-slate-200">
                {os.includes('Server') ? '🗄️' : os.includes('10') ? '🪟' : os.includes('11') ? '🪟' : '💻'}
                <span>{os}</span>
                <span className="bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded-md text-[10px] font-bold">{count}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      {computers.length > 0 && (
        <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100 mb-6">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="flex-1 relative">
              <svg className="w-5 h-5 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
              <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder={t('adComputers.searchPlaceholder')}
                className="w-full pr-10 pl-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/30 focus:border-cyan-500" />
            </div>
            <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}
              className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/30">
              <option value="all">{t('adComputers.allTypes')}</option>
              <option value="workstation">{t('adComputers.typeWorkstation')}</option>
              <option value="server">{t('adComputers.typeServer')}</option>
              <option value="domain_controller">{t('adComputers.typeDC')}</option>
              <option value="lab">{t('adComputers.typeLab')}</option>
              <option value="other">{t('adComputers.typeOther')}</option>
            </select>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
              className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/30">
              <option value="all">{t('adComputers.allStatuses')}</option>
              <option value="active">{t('adComputers.activeStatus')}</option>
              <option value="inactive">{t('adComputers.inactiveStatus')}</option>
              <option value="enabled">{t('adComputers.enabledStatus')}</option>
              <option value="disabled">{t('adComputers.disabledStatus')}</option>
            </select>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            {t('adComputers.showingOf').replace('{filtered}', filtered.length).replace('{total}', computers.length)}
          </div>
        </div>
      )}

      {/* Empty State */}
      {!loading && computers.length === 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="text-center py-20 bg-white rounded-2xl shadow-sm border border-slate-100">
          <div className="text-6xl mb-4">🖥️</div>
          <h3 className="text-xl font-bold text-slate-700 mb-2">{t('adComputers.noDevicesYet')}</h3>
          <p className="text-slate-500 mb-6">{t('adComputers.noDevicesDesc')}</p>
          <button onClick={fetchComputers} className="px-6 py-3 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all">
            {t('adComputers.updateFromAD')}
          </button>
        </motion.div>
      )}

      {/* Loading */}
      {loading && (
        <div className="text-center py-20">
          <svg className="w-12 h-12 animate-spin mx-auto text-cyan-500 mb-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
          <p className="text-slate-500 font-medium">{t('adComputers.loadingData')}</p>
        </div>
      )}

      {/* Computers Grid */}
      {!loading && filtered.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((comp, idx) => (
            <motion.div key={comp.name || idx}
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(idx * 0.02, 0.3) }}
              className={`bg-white rounded-xl shadow-sm border hover:shadow-lg transition-all cursor-pointer group ${
                !comp.is_active ? 'border-slate-200 opacity-75' : comp.type === 'server' || comp.type === 'domain_controller' ? 'border-purple-200' : 'border-slate-100'
              }`}
              onClick={() => fetchDetails(comp.name)}
            >
              {/* Card Header */}
              <div className={`px-4 py-3 rounded-t-xl flex items-center justify-between ${
                comp.type === 'domain_controller' ? 'bg-gradient-to-r from-amber-50 to-orange-50' :
                comp.type === 'server' ? 'bg-gradient-to-r from-purple-50 to-violet-50' :
                comp.is_active ? 'bg-gradient-to-r from-blue-50 to-cyan-50' : 'bg-slate-50'
              }`}>
                <div className="flex items-center gap-2">
                  <span className="text-xl">{typeIcons[comp.type] || '📟'}</span>
                  <div>
                    <h3 className="font-bold text-sm text-slate-800 group-hover:text-cyan-600 transition-colors">{comp.name}</h3>
                    {comp.dns_name && <p className="text-[10px] text-slate-400 font-mono">{comp.dns_name}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {comp.is_active ? (
                    <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full shadow-sm shadow-emerald-500/50"></span>
                  ) : (
                    <span className="w-2.5 h-2.5 bg-slate-300 rounded-full"></span>
                  )}
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${typeColors[comp.type] || 'bg-slate-100 text-slate-600'}`}>
                    {typeLabels[comp.type] || comp.type}
                  </span>
                </div>
              </div>

              {/* Card Body */}
              <div className="px-4 py-3 space-y-2">
                {/* OS */}
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-slate-400">💿</span>
                  <span className="text-slate-600 truncate">{comp.os || t('adComputers.unknown')}</span>
                  {comp.os_version && <span className="text-slate-400 text-[10px]">v{comp.os_version}</span>}
                </div>

                {/* OU */}
                {comp.ou && (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-400">📂</span>
                    <span className="text-slate-500 truncate">{comp.ou}</span>
                  </div>
                )}

                {/* Last Logon */}
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-slate-400">🕐</span>
                  <span className={comp.is_active ? 'text-emerald-600 font-medium' : 'text-slate-400'}>
                    {comp.last_logon ? formatDate(comp.last_logon) : t('adComputers.noLogon')}
                  </span>
                </div>

                {/* Specs Preview */}
                {comp.specs && (
                  <div className="flex items-center gap-3 text-xs pt-1 border-t border-slate-100">
                    {comp.specs.ram_gb && (
                      <span className="flex items-center gap-1 text-teal-600">
                        <span>💾</span>{comp.specs.ram_gb} GB
                      </span>
                    )}
                    {comp.specs.processor && (
                      <span className="flex items-center gap-1 text-slate-500 truncate flex-1" title={comp.specs.processor}>
                        <span>⚡</span>{comp.specs.processor.split('@')[0].replace(/\(TM\)|\(R\)|CPU|Processor/gi, '').trim().slice(0, 25)}
                      </span>
                    )}
                  </div>
                )}

                {/* Managed By or Assigned User */}
                {(comp.managed_by || comp.assigned_user) && (
                  <div className="flex items-center gap-2 text-xs pt-1 border-t border-slate-100">
                    <span className="text-slate-400">👤</span>
                    <span className="text-indigo-600 font-medium truncate">
                      {comp.assigned_user?.employee_name || comp.managed_by?.displayName || '—'}
                    </span>
                    {comp.assigned_user?.department && (
                      <span className="text-[10px] text-slate-400">({comp.assigned_user.department})</span>
                    )}
                  </div>
                )}

                {/* Description */}
                {comp.description && (
                  <div className="text-[11px] text-slate-400 truncate pt-1">
                    {comp.description}
                  </div>
                )}
              </div>

              {/* Card Footer */}
              <div className="px-4 py-2 border-t border-slate-50 flex items-center justify-between bg-slate-50/50 rounded-b-xl">
                <button onClick={(e) => { e.stopPropagation(); setAssignTarget(comp); setAssignEmployeeId(comp.assigned_user?.employee_id || ''); setShowAssignModal(true); }}
                  className="text-[11px] text-indigo-500 hover:text-indigo-700 font-medium flex items-center gap-1 transition-colors">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                  {comp.assigned_user ? t('adComputers.changeLink') : t('adComputers.linkEmployee')}
                </button>
                <span className="text-[10px] text-slate-400">
                  {!comp.is_enabled && t('adComputers.statusDisabledIcon')}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Details Modal */}
      <AnimatePresence>
        {showDetailsModal && selectedComputer && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowDetailsModal(false)}>
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden"
              onClick={e => e.stopPropagation()}>
              {/* Modal Header */}
              <div className={`px-6 py-4 ${
                selectedComputer.type === 'domain_controller' ? 'bg-gradient-to-r from-amber-500 to-orange-500' :
                selectedComputer.type === 'server' ? 'bg-gradient-to-r from-purple-500 to-violet-600' :
                'bg-gradient-to-r from-cyan-500 to-blue-600'
              } text-white`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{typeIcons[selectedComputer.type] || '📟'}</span>
                    <div>
                      <h2 className="text-xl font-bold">{selectedComputer.name}</h2>
                      {selectedComputer.dns_name && <p className="text-sm opacity-80 font-mono">{selectedComputer.dns_name}</p>}
                    </div>
                  </div>
                  <button onClick={() => setShowDetailsModal(false)} className="p-2 hover:bg-white/20 rounded-lg transition-colors">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </div>
              </div>

              {/* Modal Body */}
              <div className="p-6 overflow-y-auto max-h-[60vh] space-y-4">
                {/* Status Row */}
                <div className="flex flex-wrap gap-2">
                  <span className={`px-3 py-1 rounded-lg text-xs font-bold ${selectedComputer.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                    {selectedComputer.is_active ? t('adComputers.statusActive') : t('adComputers.statusInactive')}
                  </span>
                  <span className={`px-3 py-1 rounded-lg text-xs font-bold ${selectedComputer.is_enabled ? 'bg-blue-100 text-blue-700' : 'bg-slate-200 text-slate-600'}`}>
                    {selectedComputer.is_enabled ? t('adComputers.statusEnabled') : t('adComputers.statusDisabledBadge')}
                  </span>
                  <span className={`px-3 py-1 rounded-lg text-xs font-bold ${typeColors[selectedComputer.type]}`}>
                    {typeLabels[selectedComputer.type]}
                  </span>
                </div>

                {/* Info Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <InfoRow icon="💿" label={t('adComputers.osLabel')} value={selectedComputer.os || t('adComputers.unknown')} />
                  <InfoRow icon="📦" label={t('adComputers.versionLabel')} value={selectedComputer.os_version || '—'} />
                  <InfoRow icon="📂" label="OU" value={selectedComputer.ou || '—'} />
                  <InfoRow icon="🕐" label={t('adComputers.lastLogon')} value={formatDateTime(selectedComputer.last_logon)} />
                  <InfoRow icon="📅" label={t('adComputers.createdDate')} value={formatDateTime(selectedComputer.created)} />
                  <InfoRow icon="🔄" label={t('adComputers.lastModified')} value={formatDateTime(selectedComputer.last_changed)} />
                  {selectedComputer.description && <InfoRow icon="📝" label={t('adComputers.descriptionLabel')} value={selectedComputer.description} />}
                  {selectedComputer.location && <InfoRow icon="📍" label={t('adComputers.locationLabel')} value={selectedComputer.location} />}
                </div>

                {/* Managed By */}
                {selectedComputer.managed_by && (
                  <div className="bg-indigo-50 rounded-xl p-4 border border-indigo-100">
                    <h4 className="text-sm font-bold text-indigo-800 mb-2 flex items-center gap-2">
                      <span>👤</span> {t('adComputers.managedBy')}
                    </h4>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div><span className="text-indigo-400 text-xs">{t('adComputers.managedName')}</span> <span className="text-indigo-800 font-medium">{selectedComputer.managed_by.displayName}</span></div>
                      <div><span className="text-indigo-400 text-xs">{t('adComputers.managedUser')}</span> <span className="text-indigo-800 font-mono text-xs">{selectedComputer.managed_by.username}</span></div>
                      {selectedComputer.managed_by.department && <div><span className="text-indigo-400 text-xs">{t('adComputers.managedDept')}</span> <span className="text-indigo-800">{selectedComputer.managed_by.department}</span></div>}
                      {selectedComputer.managed_by.email && <div><span className="text-indigo-400 text-xs">{t('adComputers.managedEmail')}</span> <span className="text-indigo-800 text-xs">{selectedComputer.managed_by.email}</span></div>}
                    </div>
                  </div>
                )}

                {/* Assigned User */}
                {selectedComputer.assigned_user && (
                  <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-100">
                    <h4 className="text-sm font-bold text-emerald-800 mb-2 flex items-center gap-2">
                      <span>🔗</span> {t('adComputers.linkedEmployee')}
                    </h4>
                    <div className="text-sm text-emerald-800">
                      <span className="font-medium">{selectedComputer.assigned_user.full_name_en || selectedComputer.assigned_user.employee_name}</span>
                      {selectedComputer.assigned_user.department_name && <span className="text-emerald-500 text-xs mr-2">({selectedComputer.assigned_user.department_name})</span>}
                    </div>
                  </div>
                )}

                {/* Hardware Specs */}
                {selectedComputer.specs && (
                  <div className="bg-gradient-to-br from-teal-50 to-cyan-50 rounded-xl p-4 border border-teal-100">
                    <h4 className="text-sm font-bold text-teal-800 mb-3 flex items-center gap-2">
                      <span>⚙️</span> {t('adComputers.deviceSpecs')}
                      {selectedComputer.specs.updated_at && (
                        <span className="text-[10px] text-teal-400 font-normal mr-auto">
                          {t('adComputers.specUpdate')} {formatDateTime(selectedComputer.specs.updated_at)}
                        </span>
                      )}
                    </h4>
                    <div className="grid grid-cols-2 gap-3">
                      {selectedComputer.specs.processor && (
                        <div className="col-span-2 bg-white/60 rounded-lg p-2.5 border border-teal-100">
                          <p className="text-[10px] text-teal-400 font-bold uppercase">{t('adComputers.processor')}</p>
                          <p className="text-sm text-teal-800 font-medium">{selectedComputer.specs.processor}</p>
                        </div>
                      )}
                      {selectedComputer.specs.ram_gb && (
                        <div className="bg-white/60 rounded-lg p-2.5 border border-teal-100">
                          <p className="text-[10px] text-teal-400 font-bold uppercase">{t('adComputers.ramMemory')}</p>
                          <p className="text-lg text-teal-700 font-bold">{selectedComputer.specs.ram_gb} <span className="text-sm font-normal">GB</span></p>
                        </div>
                      )}
                      {selectedComputer.specs.disk_size_gb && (
                        <div className="bg-white/60 rounded-lg p-2.5 border border-teal-100">
                          <p className="text-[10px] text-teal-400 font-bold uppercase">{t('adComputers.totalStorage')}</p>
                          <p className="text-lg text-teal-700 font-bold">
                            {selectedComputer.specs.disk_size_gb} <span className="text-sm font-normal">GB</span>
                            {selectedComputer.specs.disk_free_gb && (
                              <span className="text-xs text-teal-500 font-normal mr-1">
                                ({selectedComputer.specs.disk_free_gb} {t('adComputers.freeSpace')})
                              </span>
                            )}
                          </p>
                        </div>
                      )}
                      {/* Individual Disks */}
                      {selectedComputer.specs.disks && selectedComputer.specs.disks.length > 0 && (
                        <div className="col-span-2 bg-white/60 rounded-lg p-2.5 border border-teal-100">
                          <p className="text-[10px] text-teal-400 font-bold uppercase mb-2">{t('adComputers.disks')} ({selectedComputer.specs.disks.length})</p>
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                            {selectedComputer.specs.disks.map((disk, idx) => (
                              <div key={idx} className="bg-teal-50 rounded-lg p-2 border border-teal-200">
                                <div className="flex items-center gap-1.5 mb-1">
                                  <span className="text-lg">💾</span>
                                  <span className="font-bold text-teal-800">{disk.drive}</span>
                                  {disk.label && <span className="text-[10px] text-teal-500">({disk.label})</span>}
                                </div>
                                <div className="text-xs text-teal-700">
                                  <span className="font-medium">{disk.size_gb} GB</span>
                                  <span className="text-teal-400 mx-1">|</span>
                                  <span className="text-emerald-600">{disk.free_gb} GB {t('adComputers.diskFree')}</span>
                                </div>
                                <div className="mt-1 h-1.5 bg-teal-200 rounded-full overflow-hidden">
                                  <div 
                                    className="h-full bg-gradient-to-r from-teal-500 to-emerald-500 rounded-full"
                                    style={{ width: `${Math.min(100, ((disk.size_gb - disk.free_gb) / disk.size_gb) * 100)}%` }}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      {selectedComputer.specs.manufacturer && (
                        <div className="bg-white/60 rounded-lg p-2.5 border border-teal-100">
                          <p className="text-[10px] text-teal-400 font-bold uppercase">{t('adComputers.manufacturer')}</p>
                          <p className="text-sm text-teal-800 font-medium">{selectedComputer.specs.manufacturer}</p>
                        </div>
                      )}
                      {selectedComputer.specs.model && (
                        <div className="bg-white/60 rounded-lg p-2.5 border border-teal-100">
                          <p className="text-[10px] text-teal-400 font-bold uppercase">{t('adComputers.modelLabel')}</p>
                          <p className="text-sm text-teal-800 font-medium">{selectedComputer.specs.model}</p>
                        </div>
                      )}
                      {selectedComputer.specs.serial_number && (
                        <div className="bg-white/60 rounded-lg p-2.5 border border-teal-100">
                          <p className="text-[10px] text-teal-400 font-bold uppercase">{t('adComputers.serialNumber')}</p>
                          <p className="text-xs text-teal-800 font-mono">{selectedComputer.specs.serial_number}</p>
                        </div>
                      )}
                      {selectedComputer.specs.ip_address && (
                        <div className="bg-white/60 rounded-lg p-2.5 border border-teal-100">
                          <p className="text-[10px] text-teal-400 font-bold uppercase">IP Address</p>
                          <p className="text-sm text-teal-800 font-mono">{selectedComputer.specs.ip_address}</p>
                        </div>
                      )}
                      {selectedComputer.specs.mac_address && (
                        <div className="bg-white/60 rounded-lg p-2.5 border border-teal-100">
                          <p className="text-[10px] text-teal-400 font-bold uppercase">MAC Address</p>
                          <p className="text-xs text-teal-800 font-mono">{selectedComputer.specs.mac_address}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Groups */}
                {selectedComputer.groups?.length > 0 && (
                  <div>
                    <h4 className="text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
                      <span>🏷️</span> {t('adComputers.groups')} ({selectedComputer.groups.length})
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedComputer.groups.map((g, i) => (
                        <span key={i} className="px-2 py-1 bg-slate-100 text-slate-600 rounded-lg text-[11px] font-mono">{g}</span>
                      ))}
                    </div>
                  </div>
                )}

                {/* DN */}
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
                  <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Distinguished Name</p>
                  <p className="text-xs text-slate-600 font-mono break-all">{selectedComputer.dn}</p>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-3 border-t border-slate-100 flex gap-2 bg-slate-50">
                <button onClick={() => { setAssignTarget(selectedComputer); setAssignEmployeeId(selectedComputer.assigned_user?.assigned_employee_id || ''); setShowAssignModal(true); setShowDetailsModal(false); }}
                  className="flex-1 px-4 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-colors">
                  🔗 {t('adComputers.linkEmployee')}
                </button>
                <button onClick={() => setShowDetailsModal(false)}
                  className="px-6 py-2.5 bg-slate-200 text-slate-700 rounded-xl text-sm font-semibold hover:bg-slate-300 transition-colors">
                  {t('adComputers.close')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Assign Modal */}
      <AnimatePresence>
        {showAssignModal && assignTarget && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowAssignModal(false)}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6"
              onClick={e => e.stopPropagation()}>
              <h3 className="text-lg font-bold text-slate-800 mb-1 flex items-center gap-2">
                🔗 {t('adComputers.assignEmployee')}
              </h3>
              <p className="text-sm text-slate-500 mb-4">
                {t('adComputers.deviceLabel')} <span className="font-bold text-cyan-600">{assignTarget.name}</span>
              </p>

              <select value={assignEmployeeId} onChange={e => setAssignEmployeeId(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 mb-4">
                <option value="">{t('adComputers.noLink')}</option>
                {employees.map(emp => (
                  <option key={emp.id} value={emp.id}>
                    {emp.full_name} {emp.employee_code ? `(${emp.employee_code})` : ''}
                  </option>
                ))}
              </select>

              <div className="flex gap-2">
                <button onClick={handleAssign}
                  className="flex-1 px-4 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-colors">
                  {assignEmployeeId ? t('adComputers.linkBtn') : t('adComputers.unlinkBtn')}
                </button>
                <button onClick={() => { setShowAssignModal(false); setAssignTarget(null); }}
                  className="px-6 py-2.5 bg-slate-200 text-slate-700 rounded-xl text-sm font-semibold hover:bg-slate-300 transition-colors">
                  {t('adComputers.cancel')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add to Assets Modal */}
      <AnimatePresence>
        {showAddToAssetsModal && addToAssetsData && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
              <div className="bg-gradient-to-r from-emerald-500 to-teal-600 px-6 py-4 text-white">
                <h3 className="text-lg font-bold">📦 {t('adComputers.addToAssets')}</h3>
                <p className="text-sm opacity-80 mt-0.5">{t('adComputers.notInAssets')}</p>
              </div>
              <div className="p-6 space-y-4">
                {/* Device info */}
                <div className="bg-slate-50 rounded-xl p-4 space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-slate-500">{t('adComputers.deviceName')}</span><span className="font-semibold">{addToAssetsData.computer_name}</span></div>
                  {addToAssetsData.specs?.manufacturer && <div className="flex justify-between"><span className="text-slate-500">{t('adComputers.manufacturerLabel')}</span><span className="font-semibold">{addToAssetsData.specs.manufacturer}</span></div>}
                  {addToAssetsData.specs?.model && <div className="flex justify-between"><span className="text-slate-500">{t('adComputers.model')}</span><span className="font-semibold">{addToAssetsData.specs.model}</span></div>}
                  <div className="flex justify-between"><span className="text-slate-500">Serial Number</span><span className="font-mono font-semibold text-cyan-700">{addToAssetsData.serial_number}</span></div>
                </div>

                {/* Device type selection */}
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">{t('adComputers.deviceType')} <span className="text-red-500">*</span></label>
                  <select value={selectedDeviceType} onChange={e => setSelectedDeviceType(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30">
                    <option value="">{t('adComputers.selectDeviceType')}</option>
                    {deviceTypes.map(dt => (
                      <option key={dt.id} value={dt.id}>{dt.icon} {dt.name_ar || dt.name}</option>
                    ))}
                  </select>
                </div>

                <div className="flex gap-2 pt-1">
                  <button onClick={handleAddToAssets} disabled={addingToAssets || !selectedDeviceType}
                    className="flex-1 px-4 py-2.5 bg-emerald-600 text-white rounded-xl text-sm font-semibold hover:bg-emerald-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
                    {addingToAssets ? <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg> : '✅'}
                    {addingToAssets ? t('adComputers.addingToAssets') : t('adComputers.addToAssetsBtn')}
                  </button>
                  <button onClick={() => { setShowAddToAssetsModal(false); setAddToAssetsData(null); }}
                    className="px-5 py-2.5 bg-slate-200 text-slate-700 rounded-xl text-sm font-semibold hover:bg-slate-300 transition-colors">
                    {t('adComputers.ignore')}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Agent API Keys Modal */}
      <AnimatePresence>
        {showKeysModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={(e) => e.target === e.currentTarget && setShowKeysModal(false)}>
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
              {/* Header */}
              <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-4 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold">🔑 Agent API Keys</h2>
                    <p className="text-sm opacity-80 mt-0.5">{t('adComputers.keysSubtitle')}</p>
                  </div>
                  <button onClick={() => setShowKeysModal(false)} className="text-white/80 hover:text-white transition-colors">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-5">
                {/* Generated Key Display */}
                {generatedKey && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                    <p className="text-amber-800 font-bold text-sm mb-2">{t('adComputers.saveKeyWarning')}</p>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 bg-white border border-amber-300 rounded-lg px-3 py-2 text-xs font-mono text-amber-900 break-all select-all">{generatedKey}</code>
                      <button onClick={() => { navigator.clipboard.writeText(generatedKey); toast.success(t('adComputers.copied')); }}
                        className="p-2 bg-amber-100 hover:bg-amber-200 rounded-lg transition-colors text-amber-700" title={t('adComputers.copy')}>
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                      </button>
                    </div>
                    <button onClick={downloadSetupScript}
                      className="mt-3 w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-colors">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                      {t('adComputers.downloadWithKey')}
                    </button>
                  </div>
                )}

                {/* Create New Key */}
                <div>
                  <p className="text-sm font-semibold text-slate-700 mb-2">{t('adComputers.createNewKey')}</p>
                  <div className="flex gap-2">
                    <input value={newKeyName} onChange={(e) => setNewKeyName(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && createAgentKey()}
                      placeholder={t('adComputers.keyNamePlaceholder')}
                      className="flex-1 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-400 focus:outline-none" />
                    <button onClick={createAgentKey}
                      className="px-4 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-colors whitespace-nowrap">
                      {t('adComputers.createKeyBtn')}
                    </button>
                  </div>
                </div>

                {/* Keys List */}
                <div>
                  <p className="text-sm font-semibold text-slate-700 mb-2">{t('adComputers.currentKeys')}</p>
                  {keysLoading ? (
                    <div className="flex justify-center py-6"><svg className="w-8 h-8 animate-spin text-indigo-400" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg></div>
                  ) : agentKeys.length === 0 ? (
                    <div className="text-center py-6 text-slate-400 text-sm">{t('adComputers.noKeysYet')}</div>
                  ) : (
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {agentKeys.map(k => (
                        <div key={k.id} className={`flex items-center gap-3 p-3 rounded-xl border transition-colors ${k.is_active ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-200 opacity-60'}`}>
                          <span className="text-xl">{k.is_active ? '✅' : '🔒'}</span>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-slate-800 truncate">{k.name}</p>
                            <p className="text-xs text-slate-500 font-mono">{k.key_preview}</p>
                            {k.last_used && <p className="text-[10px] text-slate-400">{t('adComputers.lastUsed')} {new Date(k.last_used).toLocaleDateString(locale)} · {k.use_count} {t('adComputers.timesUsed')}</p>}
                          </div>
                          <div className="flex gap-1">
                            {k.is_active && (
                              <button onClick={() => revokeAgentKey(k.id)} title={t('adComputers.revoke')}
                                className="p-1.5 bg-amber-100 text-amber-700 rounded-lg hover:bg-amber-200 transition-colors text-xs">🚫</button>
                            )}
                            <button onClick={() => deleteAgentKey(k.id)} title={t('adComputers.deleteKey')}
                              className="p-1.5 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors text-xs">🗑️</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Details Loading Overlay */}
      {detailsLoading && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40 flex items-center justify-center">
          <div className="bg-white rounded-2xl p-8 shadow-2xl flex flex-col items-center gap-3">
            <svg className="w-10 h-10 animate-spin text-cyan-500" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
            <p className="text-slate-600 font-medium">{t('adComputers.loadingDetails')}</p>
          </div>
        </div>
      )}

      <AnimatePresence>
        {showDeleteKeyModal && (          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => { setShowDeleteKeyModal(false); setDeleteKeyTargetId(null); }}>
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }} transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
              <div className="flex flex-col items-center text-center gap-4">
                <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center">
                  <svg className="w-7 h-7 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">{t('adComputers.deleteTitle')}</h3>
                  <p className="text-sm text-gray-500 mt-1">{t('adComputers.confirmDeleteKey')}</p>
                </div>
                <div className="flex gap-3 w-full">
                  <button onClick={() => { setShowDeleteKeyModal(false); setDeleteKeyTargetId(null); }}
                    className="flex-1 px-4 py-2.5 border border-gray-300 rounded-xl text-gray-600 hover:bg-gray-50 font-medium">
                    {t('adComputers.cancelDelete')}
                  </button>
                  <button onClick={confirmDeleteAgentKey}
                    className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-xl hover:bg-red-700 font-medium">
                    {t('adComputers.yesDelete')}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Alert Settings Modal ─────────────────────────── */}
      <AnimatePresence>
        {showAlertSettingsModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowAlertSettingsModal(false)}>
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }} transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              onClick={e => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden"
            >
              {/* Modal Header */}
              <div className="bg-gradient-to-r from-orange-500 to-amber-500 px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">🔔</span>
                  <div>
                    <h2 className="text-lg font-bold text-white">إعدادات تنبيهات الأجهزة</h2>
                    <p className="text-orange-100 text-xs mt-0.5">تحكم في كيفية إرسال تنبيهات أخطاء الأجهزة</p>
                  </div>
                </div>
                <button onClick={() => setShowAlertSettingsModal(false)}
                  className="text-white/80 hover:text-white transition-colors">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">

                {/* Email Alerts */}
                <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">📧</span>
                      <span className="font-bold text-slate-800">تنبيهات البريد الإلكتروني</span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer"
                        checked={!!alertSettings.email_alerts_enabled}
                        onChange={e => setAlertSettings(s => ({ ...s, email_alerts_enabled: e.target.checked }))} />
                      <div className="w-10 h-5 bg-slate-200 peer-checked:bg-orange-500 rounded-full transition-colors peer-checked:after:translate-x-5 after:absolute after:top-0.5 after:right-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-transform"></div>
                    </label>
                  </div>
                  {alertSettings.email_alerts_enabled && (
                    <div>
                      <label className="text-xs font-semibold text-slate-600 block mb-1">المستلمون (مفصولة بفاصلة)</label>
                      <input
                        type="text"
                        value={alertSettings.email_recipients || ''}
                        onChange={e => setAlertSettings(s => ({ ...s, email_recipients: e.target.value }))}
                        placeholder="admin@example.com, it@example.com"
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                      />
                      <p className="text-[10px] text-slate-400 mt-1">إذا تُرك فارغاً سيُستخدم EMAIL_RECIPIENT من ملف .env</p>
                    </div>
                  )}
                </div>

                {/* System Notifications */}
                <div className="flex items-center justify-between bg-purple-50 rounded-xl p-4 border border-purple-100">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">🔔</span>
                    <div>
                      <span className="font-bold text-slate-800 text-sm">إشعارات النظام</span>
                      <p className="text-[11px] text-slate-500">تظهر في قائمة الإشعارات داخل النظام</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer"
                      checked={!!alertSettings.system_notifications}
                      onChange={e => setAlertSettings(s => ({ ...s, system_notifications: e.target.checked }))} />
                    <div className="w-10 h-5 bg-slate-200 peer-checked:bg-purple-500 rounded-full transition-colors peer-checked:after:translate-x-5 after:absolute after:top-0.5 after:right-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-transform"></div>
                  </label>
                </div>

                {/* What to monitor */}
                <div>
                  <p className="text-sm font-bold text-slate-700 mb-3">ماذا أراقب؟</p>
                  <div className="space-y-3">

                    {/* Low Disk */}
                    <div className={`rounded-xl p-4 border transition-all ${alertSettings.notify_low_disk ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-200'}`}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">💾</span>
                          <span className="font-semibold text-slate-800 text-sm">مساحة القرص المنخفضة</span>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input type="checkbox" className="sr-only peer"
                            checked={!!alertSettings.notify_low_disk}
                            onChange={e => setAlertSettings(s => ({ ...s, notify_low_disk: e.target.checked }))} />
                          <div className="w-10 h-5 bg-slate-200 peer-checked:bg-amber-500 rounded-full transition-colors peer-checked:after:translate-x-5 after:absolute after:top-0.5 after:right-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-transform"></div>
                        </label>
                      </div>
                      {alertSettings.notify_low_disk && (
                        <div className="flex items-center gap-2 mt-2">
                          <label className="text-xs text-slate-600 font-medium whitespace-nowrap">الحد الأدنى (GB)</label>
                          <input type="number" min="1" max="500"
                            value={alertSettings.low_disk_threshold_gb || 10}
                            onChange={e => setAlertSettings(s => ({ ...s, low_disk_threshold_gb: parseFloat(e.target.value) }))}
                            className="w-24 border border-slate-200 rounded-lg px-2 py-1.5 text-sm text-center focus:outline-none focus:ring-2 focus:ring-amber-400" />
                          <span className="text-xs text-slate-400">تنبيه إذا كانت المساحة الحرة أقل من هذه القيمة</span>
                        </div>
                      )}
                    </div>

                    {/* Offline Computers */}
                    <div className={`rounded-xl p-4 border transition-all ${alertSettings.notify_offline_computers ? 'bg-slate-50 border-slate-300' : 'bg-slate-50 border-slate-200'}`}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">📴</span>
                          <span className="font-semibold text-slate-800 text-sm">الأجهزة غير المتصلة</span>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input type="checkbox" className="sr-only peer"
                            checked={!!alertSettings.notify_offline_computers}
                            onChange={e => setAlertSettings(s => ({ ...s, notify_offline_computers: e.target.checked }))} />
                          <div className="w-10 h-5 bg-slate-200 peer-checked:bg-slate-600 rounded-full transition-colors peer-checked:after:translate-x-5 after:absolute after:top-0.5 after:right-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-transform"></div>
                        </label>
                      </div>
                      {alertSettings.notify_offline_computers && (
                        <div className="flex items-center gap-2 mt-2">
                          <label className="text-xs text-slate-600 font-medium whitespace-nowrap">بعد (أيام)</label>
                          <input type="number" min="1" max="365"
                            value={alertSettings.offline_days_threshold || 30}
                            onChange={e => setAlertSettings(s => ({ ...s, offline_days_threshold: parseInt(e.target.value) }))}
                            className="w-24 border border-slate-200 rounded-lg px-2 py-1.5 text-sm text-center focus:outline-none focus:ring-2 focus:ring-slate-400" />
                          <span className="text-xs text-slate-400">يوماً بدون تسجيل دخول</span>
                        </div>
                      )}
                    </div>

                    {/* Agent Errors */}
                    <div className="flex items-center justify-between bg-red-50 rounded-xl p-4 border border-red-100">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">🤖</span>
                        <div>
                          <span className="font-semibold text-slate-800 text-sm">أخطاء الـ Agent</span>
                          <p className="text-[11px] text-slate-500">الأخطاء المُرسلة من السكريبت على الجهاز مباشرةً</p>
                        </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" className="sr-only peer"
                          checked={!!alertSettings.notify_agent_errors}
                          onChange={e => setAlertSettings(s => ({ ...s, notify_agent_errors: e.target.checked }))} />
                        <div className="w-10 h-5 bg-slate-200 peer-checked:bg-red-500 rounded-full transition-colors peer-checked:after:translate-x-5 after:absolute after:top-0.5 after:right-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-transform"></div>
                      </label>
                    </div>
                  </div>
                </div>

                {/* Check interval */}
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-lg">⏱️</span>
                    <span className="font-bold text-slate-800 text-sm">فترة الفحص التلقائي</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input type="number" min="10" max="1440"
                      value={alertSettings.check_interval_minutes || 60}
                      onChange={e => setAlertSettings(s => ({ ...s, check_interval_minutes: parseInt(e.target.value) }))}
                      className="w-24 border border-slate-200 rounded-lg px-2 py-1.5 text-sm text-center focus:outline-none focus:ring-2 focus:ring-slate-400" />
                    <span className="text-xs text-slate-500">دقيقة (الفحص يتم مرة واحدة كل ساعة كحد أقصى)</span>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4 border-t border-slate-100 flex gap-3 bg-slate-50">
                <button onClick={() => setShowAlertSettingsModal(false)}
                  className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-100 font-medium transition-colors">
                  إلغاء
                </button>
                <button onClick={saveAlertSettings} disabled={alertSettingsSaving}
                  className="flex-1 px-4 py-2.5 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-xl font-semibold hover:opacity-90 disabled:opacity-60 transition-all shadow-sm">
                  {alertSettingsSaving ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
                      جاري الحفظ...
                    </span>
                  ) : '💾 حفظ الإعدادات'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// Info Row Component
const InfoRow = ({ icon, label, value }) => (
  <div className="flex items-start gap-2 bg-slate-50 rounded-lg p-2.5 border border-slate-100">
    <span className="text-sm mt-0.5">{icon}</span>
    <div className="min-w-0">
      <p className="text-[10px] text-slate-400 font-bold uppercase">{label}</p>
      <p className="text-sm text-slate-700 font-medium truncate">{value}</p>
    </div>
  </div>
);

export default ADComputers;

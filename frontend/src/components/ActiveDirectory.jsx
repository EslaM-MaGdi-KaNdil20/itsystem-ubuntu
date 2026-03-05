import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast, Toaster } from 'react-hot-toast';
import { apiGet, apiPost, apiPut } from '../utils/api';
import ADDepartmentsTab from './ITManagement/ADDepartmentsTab';
import { useLang } from '../contexts/LanguageContext';
import {
  FiServer, FiUsers, FiRefreshCw, FiSearch, FiCheck,
  FiX, FiLink, FiUserPlus, FiSettings, FiActivity,
  FiShield, FiZap, FiFilter, FiClock, FiAlertTriangle,
  FiCheckCircle, FiDatabase, FiChevronDown, FiUser,
  FiMail, FiPhone, FiMapPin, FiBriefcase, FiGlobe,
  FiSave, FiPlay, FiExternalLink, FiLock
} from 'react-icons/fi';

const API_URL = `${window.location.protocol}//${window.location.hostname}:3000/api`;

export default function ActiveDirectory() {
  const { t, lang } = useLang();
  const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
  const [activeTab, setActiveTab] = useState('config');
  const [loading, setLoading] = useState(false);

  // Config state
  const [config, setConfig] = useState({
    domain_name: '', server_url: '', base_dn: '', bind_dn: '', bind_password: '',
    search_filter: '(&(objectClass=user)(objectCategory=person))',
    use_ssl: false, port: 389, sync_interval_minutes: 60,
    auto_sync_enabled: false, auto_create_users: false,
    default_role: 'user', sync_employees: true,
    users_ou: '', default_groups: ''
  });
  const [configured, setConfigured] = useState(false);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);

  // Users state
  const [adUsers, setAdUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [syncFilter, setSyncFilter] = useState('');
  const [enabledFilter, setEnabledFilter] = useState('');
  const [departments, setDepartments] = useState([]);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [syncing, setSyncing] = useState(false);

  // Stats state
  const [stats, setStats] = useState(null);

  // Sync logs state
  const [syncLogs, setSyncLogs] = useState([]);

  // Bulk action state
  const [bulkAction, setBulkAction] = useState(null);
  const [bulkPassword, setBulkPassword] = useState('ADUser@2026');
  const [bulkRole, setBulkRole] = useState('user');
  const [bulkProcessing, setBulkProcessing] = useState(false);

  // Employee creation preview modal
  const [previewData, setPreviewData] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [creatingEmployee, setCreatingEmployee] = useState(false);

  // Departments sync state
  const [ousList, setOusList] = useState([]);
  const [groupsList, setGroupsList] = useState([]);
  const [syncedDepts, setSyncedDepts] = useState([]);
  const [deptView, setDeptView] = useState('ous'); // 'ous' | 'groups' | 'synced'
  const [selectedOUs, setSelectedOUs] = useState([]);
  const [selectedGroups, setSelectedGroups] = useState([]);
  const [fetchingOUs, setFetchingOUs] = useState(false);
  const [fetchingGroups, setFetchingGroups] = useState(false);
  const [syncingDepts, setSyncingDepts] = useState(false);

  const fetchConfig = useCallback(async () => {
    try {
      const data = await apiGet('/ad/config');
      setConfigured(data.configured);
      if (data.config) setConfig(data.config);
    } catch (e) { /* not configured yet */ }
  }, []);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (searchTerm) params.set('search', searchTerm);
      if (departmentFilter) params.set('department', departmentFilter);
      if (syncFilter) params.set('synced', syncFilter);
      if (enabledFilter) params.set('enabled', enabledFilter);
      const data = await apiGet(`/ad/users?${params.toString()}`);
      setAdUsers(data.users || []);
      setDepartments(data.departments || []);
    } catch (e) {
      toast.error(t('activeDirectory.errorFetchUsers'));
    } finally { setLoading(false); }
  }, [searchTerm, departmentFilter, syncFilter, enabledFilter]);

  const fetchStats = useCallback(async () => {
    try {
      const data = await apiGet('/ad/stats');
      setStats(data);
    } catch (e) { /* no stats yet */ }
  }, []);

  const fetchLogs = useCallback(async () => {
    try {
      const data = await apiGet('/ad/sync-logs');
      setSyncLogs(data);
    } catch (e) { /* ignore */ }
  }, []);

  useEffect(() => {
    fetchConfig();
    fetchStats();
  }, []);

  const fetchSyncedDepts = useCallback(async () => {
    try {
      const data = await apiGet('/ad/groups-ous');
      setSyncedDepts(data.items || []);
    } catch (e) {}
  }, []);

  useEffect(() => {
    if (activeTab === 'users') fetchUsers();
    if (activeTab === 'logs') fetchLogs();
    if (activeTab === 'overview') fetchStats();
    if (activeTab === 'departments') fetchSyncedDepts();
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'users') fetchUsers();
  }, [searchTerm, departmentFilter, syncFilter, enabledFilter]);

  // Save config
  const handleSaveConfig = async () => {
    if (!config.domain_name || !config.server_url || !config.base_dn || !config.bind_dn) {
      toast.error(t('activeDirectory.fillRequiredFields'));
      return;
    }
    setSaving(true);
    try {
      await apiPost('/ad/config', config);
      toast.success(t('activeDirectory.configSaved'));
      setConfigured(true);
    } catch (e) {
      toast.error(e.message || t('activeDirectory.errorSaveConfig'));
    } finally { setSaving(false); }
  };

  // Test connection
  const handleTestConnection = async () => {
    setTesting(true);
    try {
      const data = await apiPost('/ad/test-connection', config);
      toast.success(data.message, { duration: 5000 });
    } catch (e) {
      toast.error(e.message || t('activeDirectory.connectionFailed'), { duration: 5000 });
    } finally { setTesting(false); }
  };

  // Sync users
  const handleSync = async () => {
    setSyncing(true);
    try {
      const data = await apiPost('/ad/sync');
      toast.success(`${data.message} — ${t('activeDirectory.logNew')}: ${data.stats.new}, ${t('activeDirectory.logUpdated')}: ${data.stats.updated}`, { duration: 5000 });
      fetchUsers();
      fetchStats();
    } catch (e) {
      toast.error(e.message || t('activeDirectory.syncError'));
    } finally { setSyncing(false); }
  };

  // Select all / none
  const toggleSelectAll = () => {
    if (selectedUsers.length === adUsers.length) setSelectedUsers([]);
    else setSelectedUsers(adUsers.map(u => u.id));
  };

  const toggleSelect = (id) => {
    setSelectedUsers(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  // Bulk create users
  const handleBulkCreateUsers = async () => {
    if (selectedUsers.length === 0) { toast.error(t('activeDirectory.selectUsersFirst')); return; }
    setBulkProcessing(true);
    try {
      const data = await apiPost('/ad/bulk-create-users', {
        ad_user_ids: selectedUsers,
        role: bulkRole,
        default_password: bulkPassword
      });
      toast.success(data.message, { duration: 5000 });
      setSelectedUsers([]);
      setBulkAction(null);
      fetchUsers();
      fetchStats();
    } catch (e) {
      toast.error(e.message || t('activeDirectory.error'));
    } finally { setBulkProcessing(false); }
  };

  // Bulk create employees
  const handleBulkCreateEmployees = async () => {
    if (selectedUsers.length === 0) { toast.error(t('activeDirectory.selectUsersFirst')); return; }
    setBulkProcessing(true);
    try {
      const data = await apiPost('/ad/bulk-create-employees', { ad_user_ids: selectedUsers });
      toast.success(data.message, { duration: 6000 });
      setSelectedUsers([]);
      setBulkAction(null);
      fetchUsers();
      fetchStats();
    } catch (e) {
      toast.error(e.message || t('activeDirectory.error'));
    } finally { setBulkProcessing(false); }
  };

  // Single user create
  const handleCreateUser = async (adUserId) => {
    try {
      const data = await apiPost('/ad/create-user', { ad_user_id: adUserId, role: 'user' });
      toast.success(data.message);
      fetchUsers();
      fetchStats();
    } catch (e) { toast.error(e.message || t('activeDirectory.error')); }
  };

  const handleCreateEmployee = async (adUserId) => {
    // Show preview modal first
    setPreviewLoading(true);
    try {
      const data = await apiGet(`/ad/preview-employee/${adUserId}`);
      setPreviewData({ ...data, ad_user_id: adUserId });
    } catch (e) {
      toast.error(e.message || t('activeDirectory.previewError'));
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleConfirmCreateEmployee = async () => {
    if (!previewData) return;
    setCreatingEmployee(true);
    try {
      const data = await apiPost('/ad/create-employee', { ad_user_id: previewData.ad_user_id });
      const isLink = !!previewData.existing_employee;
      const empName = previewData.ad_user.display_name;
      
      // Build rich custom toast
      toast.custom((toastRef) => (
        <div className={`${toastRef.visible ? 'animate-enter' : 'animate-leave'} max-w-sm w-full bg-white shadow-2xl rounded-2xl pointer-events-auto border overflow-hidden`}>
          <div className={`px-4 py-3 ${isLink ? 'bg-gradient-to-r from-amber-500 to-orange-500' : 'bg-gradient-to-r from-emerald-500 to-teal-500'} text-white`}>
            <div className="flex items-center gap-2">
              <span className="text-xl">{isLink ? '🔗' : '✅'}</span>
              <div>
                <p className="font-bold text-sm">{isLink ? t('activeDirectory.linkedSuccess') : t('activeDirectory.employeeCreated')}</p>
                <p className="text-xs opacity-90">{empName}</p>
              </div>
            </div>
          </div>
          <div className="px-4 py-3 space-y-2">
            {data.department && (
              <div className="flex items-center gap-2 text-sm">
                <span className="w-6 h-6 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center text-xs">🏢</span>
                <span className="text-gray-500">{t('activeDirectory.departmentLabel')}</span>
                <span className="font-semibold text-gray-800">{data.department}</span>
              </div>
            )}
            {data.autoLinked?.fingerprint && (
              <div className="flex items-center gap-2 text-sm">
                <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-xs font-bold">{data.autoLinked.fingerprint.id}</span>
                <span className="text-gray-500">{t('activeDirectory.fingerprintLabel')}</span>
                <span className="font-semibold text-gray-800">{data.autoLinked.fingerprint.name || data.autoLinked.fingerprint.id}</span>
              </div>
            )}
            {data.autoLinked?.email && (
              <div className="flex items-center gap-2 text-sm">
                <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs">📧</span>
                <span className="text-gray-500">{t('activeDirectory.emailLabel')}</span>
                <span className="font-semibold text-gray-800 text-xs" dir="ltr">{data.autoLinked.email}</span>
              </div>
            )}
            {!data.autoLinked?.fingerprint && !data.autoLinked?.email && !data.department && (
              <p className="text-sm text-gray-500">{data.message}</p>
            )}
          </div>
          <button onClick={() => toast.dismiss(toastRef.id)} className="w-full py-2 text-xs text-gray-400 hover:text-gray-600 hover:bg-gray-50 border-t transition-colors">
            {t('activeDirectory.closeBtn')}
          </button>
        </div>
      ), { duration: 8000 });

      setPreviewData(null);
      fetchUsers();
      fetchStats();
    } catch (e) {
      toast.error(e.message || t('activeDirectory.error'));
    } finally {
      setCreatingEmployee(false);
    }
  };

  const handleUnlink = async (adUserId, type) => {
    try {
      await apiPut(`/ad/unlink/${adUserId}`, { type });
      toast.success(t('activeDirectory.unlinkSuccess'));
      fetchUsers();
      fetchStats();
    } catch (e) { toast.error(e.message || t('activeDirectory.error')); }
  };

  const handleFetchOUs = async () => {
    setFetchingOUs(true);
    try {
      const data = await apiGet('/ad/fetch-ous');
      setOusList(data.ous || []);
      toast.success(t('activeDirectory.fetchedOUs').replace('{count}', data.count));
    } catch (e) {
      toast.error(e.message || t('activeDirectory.errorFetchOUs'));
    } finally { setFetchingOUs(false); }
  };

  const handleFetchGroups = async () => {
    setFetchingGroups(true);
    try {
      const data = await apiGet('/ad/fetch-groups');
      setGroupsList(data.groups || []);
      toast.success(t('activeDirectory.fetchedGroups').replace('{count}', data.count));
    } catch (e) {
      toast.error(e.message || t('activeDirectory.errorFetchGroups'));
    } finally { setFetchingGroups(false); }
  };

  const handleSyncAsDepts = async (items) => {
    if (items.length === 0) { toast.error(t('activeDirectory.selectItemsFirst')); return; }
    setSyncingDepts(true);
    try {
      const data = await apiPost('/ad/sync-as-departments', { items });
      toast.success(data.message, { duration: 5000 });
      setSelectedOUs([]);
      setSelectedGroups([]);
      fetchSyncedDepts();
    } catch (e) {
      toast.error(e.message || t('activeDirectory.syncError'));
    } finally { setSyncingDepts(false); }
  };

  const tabs = [
    { id: 'overview', label: t('activeDirectory.tabOverview'), icon: FiActivity },
    { id: 'config', label: t('activeDirectory.tabConfig'), icon: FiSettings },
    { id: 'users', label: t('activeDirectory.tabUsers'), icon: FiUsers },
    { id: 'departments', label: t('activeDirectory.tabDepartments'), icon: FiDatabase },
    { id: 'logs', label: t('activeDirectory.tabLogs'), icon: FiClock },
  ];

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <Toaster position="top-center" />

      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-cyan-500 rounded-xl flex items-center justify-center shadow-lg">
            <FiServer className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Active Directory</h1>
            <p className="text-gray-500 text-sm">{t('activeDirectory.pageSubtitle')}</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 bg-white rounded-xl p-2 shadow-sm border border-gray-100 overflow-x-auto">
        {tabs.map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-200'
                  : 'text-gray-500 hover:bg-gray-50'
              }`}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {/* ═══════════════════ OVERVIEW TAB ═══════════════════ */}
        {activeTab === 'overview' && (
          <motion.div key="overview" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            {!stats || stats.total === 0 ? (
              <div className="bg-white rounded-xl shadow-lg p-12 text-center">
                <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <FiServer className="w-10 h-10 text-blue-400" />
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">{t('activeDirectory.noSyncYet')}</h3>
                <p className="text-gray-500 mb-6">{t('activeDirectory.noSyncDesc')}</p>
                <button onClick={() => setActiveTab('config')} className="px-6 py-3 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 transition-colors">
                  {t('activeDirectory.setupConnection')}
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Stats Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: t('activeDirectory.totalAdUsers'), value: stats.total, icon: FiUsers, color: 'blue', gradient: 'from-blue-500 to-blue-600' },
                    { label: t('activeDirectory.enabledAccounts'), value: stats.enabled, icon: FiCheckCircle, color: 'emerald', gradient: 'from-emerald-500 to-emerald-600' },
                    { label: t('activeDirectory.linkedToSystem'), value: stats.syncedUsers, icon: FiLink, color: 'purple', gradient: 'from-purple-500 to-purple-600' },
                    { label: t('activeDirectory.linkedAsEmployees'), value: stats.syncedEmployees, icon: FiBriefcase, color: 'amber', gradient: 'from-amber-500 to-amber-600' },
                  ].map((card, i) => (
                    <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
                      className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                      <div className="flex items-center justify-between mb-3">
                        <div className={`w-10 h-10 bg-gradient-to-br ${card.gradient} rounded-lg flex items-center justify-center`}>
                          <card.icon className="w-5 h-5 text-white" />
                        </div>
                        <span className="text-3xl font-black text-gray-800">{card.value}</span>
                      </div>
                      <p className="text-sm text-gray-500 font-medium">{card.label}</p>
                    </motion.div>
                  ))}
                </div>

                {/* Extra info */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                    <div className="flex items-center gap-2 mb-3 text-gray-700 font-bold">
                      <FiDatabase className="text-blue-500" /> {t('activeDirectory.syncInfo')}
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between"><span className="text-gray-500">{t('activeDirectory.lastSync')}</span><span className="font-medium">{stats.lastSync ? new Date(stats.lastSync).toLocaleString(locale) : t('activeDirectory.notSyncedYet')}</span></div>
                      <div className="flex justify-between"><span className="text-gray-500">{t('activeDirectory.statusLabel')}</span><span className={`font-bold ${stats.lastSyncStatus === 'success' ? 'text-emerald-600' : 'text-amber-600'}`}>{stats.lastSyncStatus === 'success' ? t('activeDirectory.syncStatusSuccess') : stats.lastSyncStatus || '—'}</span></div>
                      <div className="flex justify-between"><span className="text-gray-500">{t('activeDirectory.adDepartments')}</span><span className="font-medium">{stats.departments}</span></div>
                    </div>
                  </div>

                  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                    <div className="flex items-center gap-2 mb-3 text-gray-700 font-bold">
                      <FiUserPlus className="text-purple-500" /> {t('activeDirectory.linkStatus')}
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between"><span className="text-gray-500">{t('activeDirectory.unlinkedUsers')}</span><span className="font-bold text-amber-600">{stats.unsyncedUsers}</span></div>
                      <div className="flex justify-between"><span className="text-gray-500">{t('activeDirectory.disabledAccounts')}</span><span className="font-bold text-red-600">{stats.disabled}</span></div>
                    </div>
                  </div>

                  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex flex-col items-center justify-center gap-3">
                    <button onClick={handleSync} disabled={syncing}
                      className="w-full py-3 bg-gradient-to-r from-blue-600 to-cyan-500 text-white rounded-lg font-bold hover:shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                      <FiRefreshCw className={syncing ? 'animate-spin' : ''} />
                      {syncing ? t('activeDirectory.syncing') : t('activeDirectory.syncNow')}
                    </button>
                    <button onClick={() => setActiveTab('users')}
                      className="w-full py-3 bg-gray-100 text-gray-700 rounded-lg font-bold hover:bg-gray-200 transition-all flex items-center justify-center gap-2">
                      <FiUsers /> {t('activeDirectory.viewUsers')}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* ═══════════════════ CONFIG TAB ═══════════════════ */}
        {activeTab === 'config' && (
          <motion.div key="config" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center gap-3 mb-6 pb-4 border-b">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center">
                  <FiSettings className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-800">{t('activeDirectory.configTitle')}</h2>
                  <p className="text-sm text-gray-500">{t('activeDirectory.configSubtitle')}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Domain Name */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1.5">
                    <FiGlobe className="inline ml-1 text-blue-500" /> {t('activeDirectory.domainName')}
                  </label>
                  <input type="text" value={config.domain_name} onChange={e => setConfig({ ...config, domain_name: e.target.value })}
                    placeholder="example.local" className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                  <p className="text-xs text-gray-400 mt-1">{t('activeDirectory.domainHint')}</p>
                </div>

                {/* Server URL */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1.5">
                    <FiServer className="inline ml-1 text-blue-500" /> {t('activeDirectory.serverUrl')}
                  </label>
                  <input type="text" value={config.server_url} onChange={e => setConfig({ ...config, server_url: e.target.value })}
                    placeholder={lang === 'ar' ? '192.168.1.10 أو dc.example.local' : '192.168.1.10 or dc.example.local'} className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                </div>

                {/* Base DN */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-bold text-gray-700 mb-1.5">
                    <FiDatabase className="inline ml-1 text-blue-500" /> Base DN
                  </label>
                  <input type="text" value={config.base_dn} onChange={e => setConfig({ ...config, base_dn: e.target.value })}
                    placeholder="DC=example,DC=local" className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm" />
                  <p className="text-xs text-gray-400 mt-1">{lang === 'ar' ? 'مثال: DC=company,DC=local' : 'Example: DC=company,DC=local'}</p>
                </div>

                {/* Bind DN */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1.5">
                    <FiUser className="inline ml-1 text-blue-500" /> {t('activeDirectory.bindDnLabel')}
                  </label>
                  <input type="text" value={config.bind_dn} onChange={e => setConfig({ ...config, bind_dn: e.target.value })}
                    placeholder="CN=Admin,CN=Users,DC=example,DC=local" className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm" />
                  <p className="text-xs text-gray-400 mt-1">{t('activeDirectory.bindDnHint')}</p>
                </div>

                {/* Bind Password */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1.5">
                    <FiLock className="inline ml-1 text-blue-500" /> {t('activeDirectory.bindPassword')}
                  </label>
                  <input type="password" value={config.bind_password} onChange={e => setConfig({ ...config, bind_password: e.target.value })}
                    placeholder="••••••••" className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                </div>

                {/* Port */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1.5">{t('activeDirectory.portLabel')}</label>
                  <input type="number" value={config.port} onChange={e => setConfig({ ...config, port: parseInt(e.target.value) })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                </div>

                {/* SSL */}
                <div className="flex items-center gap-3 mt-6">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" checked={config.use_ssl} onChange={e => setConfig({ ...config, use_ssl: e.target.checked, port: e.target.checked ? 636 : 389 })} className="sr-only peer" />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-100 rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-blue-600 after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
                  </label>
                  <span className="text-sm font-bold text-gray-700">{t('activeDirectory.useSSL')}</span>
                </div>

                {/* Search Filter */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-bold text-gray-700 mb-1.5">
                    <FiFilter className="inline ml-1 text-blue-500" /> {t('activeDirectory.searchFilter')}
                  </label>
                  <input type="text" value={config.search_filter} onChange={e => setConfig({ ...config, search_filter: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm" />
                </div>

                {/* Users OU — picker from AD */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-bold text-gray-700 mb-1.5">
                    <FiDatabase className="inline ml-1 text-purple-500" />
                    {lang === 'ar' ? 'مسار OU إنشاء المستخدمين (Onboarding)' : 'Users OU for Onboarding'}
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <select
                        value={config.users_ou || ''}
                        onChange={e => setConfig({ ...config, users_ou: e.target.value })}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm appearance-none bg-white"
                      >
                        <option value="">{lang === 'ar' ? '— استخدام Base DN الافتراضي —' : '— Use default Base DN —'}</option>
                        {(ousList || []).map(ou => (
                          <option key={ou.distinguished_name} value={ou.distinguished_name}>
                            {ou.name} — {ou.distinguished_name}
                          </option>
                        ))}
                      </select>
                      <FiChevronDown className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                    </div>
                    <button type="button" onClick={handleFetchOUs}
                      disabled={fetchingOUs}
                      className="px-4 py-2.5 bg-purple-50 text-purple-600 border border-purple-200 rounded-lg hover:bg-purple-100 transition-all disabled:opacity-50 flex items-center gap-1.5 whitespace-nowrap text-sm font-medium"
                    >
                      <FiRefreshCw className={fetchingOUs ? 'animate-spin' : ''} size={14} />
                      {fetchingOUs
                        ? (lang === 'ar' ? 'جاري السحب...' : 'Fetching...')
                        : (lang === 'ar' ? 'سحب من AD' : 'Fetch from AD')}
                    </button>
                  </div>
                  {config.users_ou && (
                    <p className="text-xs text-purple-500 mt-1.5 font-mono bg-purple-50 px-2 py-1 rounded">
                      {config.users_ou}
                    </p>
                  )}
                  <p className="text-xs text-gray-400 mt-1">
                    {lang === 'ar'
                      ? 'اختار الـ OU اللي هيتضاف فيها حسابات الموظفين الجدد تلقائياً — اضغط "سحب من AD" لجلب القائمة'
                      : 'Select the OU where new employee accounts will be created — click "Fetch from AD" to load the list'}
                  </p>
                </div>

                {/* Default Groups — multi-select from AD */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-bold text-gray-700 mb-1.5">
                    <FiUsers className="inline ml-1 text-purple-500" />
                    {lang === 'ar' ? 'الجروبات الافتراضية عند الإنشاء' : 'Default Groups on Creation'}
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <select
                        value=""
                        onChange={e => {
                          if (!e.target.value) return;
                          const current = (config.default_groups || '').split(',').map(s => s.trim()).filter(Boolean);
                          if (!current.includes(e.target.value)) {
                            setConfig({ ...config, default_groups: [...current, e.target.value].join(',') });
                          }
                          e.target.value = '';
                        }}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm appearance-none bg-white"
                      >
                        <option value="">{lang === 'ar' ? '— اختر جروب لإضافته —' : '— Select a group to add —'}</option>
                        {(groupsList || []).map(g => (
                          <option key={g.distinguished_name || g.name} value={g.name}>
                            {g.name}{g.member_count ? ` (${g.member_count})` : ''}
                          </option>
                        ))}
                      </select>
                      <FiChevronDown className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                    </div>
                    <button type="button" onClick={handleFetchGroups}
                      disabled={fetchingGroups}
                      className="px-4 py-2.5 bg-purple-50 text-purple-600 border border-purple-200 rounded-lg hover:bg-purple-100 transition-all disabled:opacity-50 flex items-center gap-1.5 whitespace-nowrap text-sm font-medium"
                    >
                      <FiRefreshCw className={fetchingGroups ? 'animate-spin' : ''} size={14} />
                      {fetchingGroups
                        ? (lang === 'ar' ? 'جاري السحب...' : 'Fetching...')
                        : (lang === 'ar' ? 'سحب من AD' : 'Fetch from AD')}
                    </button>
                  </div>
                  {/* Selected groups chips */}
                  {config.default_groups && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {config.default_groups.split(',').map(s => s.trim()).filter(Boolean).map(grp => (
                        <span key={grp} className="inline-flex items-center gap-1 px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-xs font-medium">
                          <FiShield size={12} /> {grp}
                          <button type="button" onClick={() => {
                            const updated = config.default_groups.split(',').map(s => s.trim()).filter(g => g && g !== grp).join(',');
                            setConfig({ ...config, default_groups: updated });
                          }} className="mr-1 hover:text-red-600 transition-colors">
                            <FiX size={12} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                  <p className="text-xs text-gray-400 mt-1">
                    {lang === 'ar'
                      ? 'اختار الجروبات اللي المستخدم الجديد هيتضاف ليها تلقائياً — ممكن تختار أكتر من واحد'
                      : 'Select groups new users should be added to automatically — you can select multiple'}
                  </p>
                </div>
              </div>

              {/* Auto-sync settings */}
              <div className="mt-6 pt-6 border-t">
                <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <FiZap className="text-amber-500" /> {t('activeDirectory.advancedSettings')}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="flex items-center gap-3">
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" checked={config.auto_create_users} onChange={e => setConfig({ ...config, auto_create_users: e.target.checked })} className="sr-only peer" />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:ring-4 peer-focus:ring-blue-100 rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-blue-600 after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
                    </label>
                    <span className="text-sm font-medium text-gray-700">{t('activeDirectory.autoCreateUser')}</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" checked={config.sync_employees} onChange={e => setConfig({ ...config, sync_employees: e.target.checked })} className="sr-only peer" />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:ring-4 peer-focus:ring-blue-100 rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-blue-600 after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
                    </label>
                    <span className="text-sm font-medium text-gray-700">{t('activeDirectory.syncAsEmployees')}</span>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('activeDirectory.defaultRole')}</label>
                    <select value={config.default_role} onChange={e => setConfig({ ...config, default_role: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500">
                      <option value="user">{t('activeDirectory.roleUser')}</option>
                      <option value="support">{t('activeDirectory.roleSupport')}</option>
                      <option value="admin">{t('activeDirectory.roleAdmin')}</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="mt-6 pt-6 border-t flex items-center gap-3 flex-wrap">
                <button onClick={handleTestConnection} disabled={testing}
                  className="px-6 py-2.5 bg-amber-500 text-white rounded-lg font-bold hover:bg-amber-600 transition-all disabled:opacity-50 flex items-center gap-2">
                  <FiPlay className={testing ? 'animate-pulse' : ''} size={16} />
                  {testing ? t('activeDirectory.testingConnection') : t('activeDirectory.testConnection')}
                </button>
                <button onClick={handleSaveConfig} disabled={saving}
                  className="px-6 py-2.5 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 transition-all disabled:opacity-50 flex items-center gap-2">
                  <FiSave size={16} />
                  {saving ? t('activeDirectory.savingConfig') : t('activeDirectory.saveConfig')}
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* ═══════════════════ USERS TAB ═══════════════════ */}
        {activeTab === 'users' && (
          <motion.div key="users" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <div className="space-y-4">
              {/* Toolbar */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
                <div className="flex flex-wrap items-center gap-3">
                  {/* Search */}
                  <div className="relative flex-1 min-w-[200px]">
                    <FiSearch className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                      placeholder={t('activeDirectory.searchPlaceholder')}
                      className="w-full pr-10 pl-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                  </div>

                  {/* Filters */}
                  <select value={departmentFilter} onChange={e => setDepartmentFilter(e.target.value)}
                    className="px-3 py-2.5 border border-gray-200 rounded-lg text-sm">
                    <option value="">{t('activeDirectory.allDepartments')}</option>
                    {departments.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>

                  <select value={syncFilter} onChange={e => setSyncFilter(e.target.value)}
                    className="px-3 py-2.5 border border-gray-200 rounded-lg text-sm">
                    <option value="">{t('activeDirectory.allStatuses')}</option>
                    <option value="true">{t('activeDirectory.linked')}</option>
                    <option value="false">{t('activeDirectory.unlinked')}</option>
                  </select>

                  <select value={enabledFilter} onChange={e => setEnabledFilter(e.target.value)}
                    className="px-3 py-2.5 border border-gray-200 rounded-lg text-sm">
                    <option value="">{t('activeDirectory.all')}</option>
                    <option value="true">{t('activeDirectory.enabled')}</option>
                    <option value="false">{t('activeDirectory.disabled')}</option>
                  </select>

                  {/* Sync button */}
                  <button onClick={handleSync} disabled={syncing}
                    className="px-4 py-2.5 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2 text-sm">
                    <FiRefreshCw className={syncing ? 'animate-spin' : ''} size={14} />
                    {syncing ? t('activeDirectory.syncingBtn') : t('activeDirectory.syncBtn')}
                  </button>
                </div>

                {/* Bulk actions */}
                {selectedUsers.length > 0 && (
                  <div className="mt-3 pt-3 border-t flex items-center gap-3 flex-wrap">
                    <span className="text-sm font-bold text-blue-600">{t('activeDirectory.selectedCount').replace('{count}', selectedUsers.length)}</span>
                    <button onClick={() => setBulkAction('users')}
                      className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-bold hover:bg-purple-700 flex items-center gap-1.5">
                      <FiUserPlus size={14} /> {t('activeDirectory.createUsers')}
                    </button>
                    <button onClick={() => setBulkAction('employees')}
                      className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-bold hover:bg-emerald-700 flex items-center gap-1.5">
                      <FiBriefcase size={14} /> {t('activeDirectory.createEmployees')}
                    </button>
                    <button onClick={() => setSelectedUsers([])} className="px-3 py-2 text-gray-500 hover:text-gray-700 text-sm">
                      {t('activeDirectory.deselectAll')}
                    </button>
                  </div>
                )}
              </div>

              {/* Bulk action modal */}
              <AnimatePresence>
                {bulkAction && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                    className="bg-white rounded-xl shadow-lg border-2 border-blue-200 p-5 overflow-hidden">
                    <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                      {bulkAction === 'users' ? <><FiUserPlus className="text-purple-500" /> {t('activeDirectory.bulkCreateUsers')}</> : <><FiBriefcase className="text-emerald-500" /> {t('activeDirectory.bulkCreateEmployees')}</>}
                    </h3>
                    {bulkAction === 'users' && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                          <label className="block text-sm font-bold text-gray-700 mb-1">{t('activeDirectory.defaultPassword')}</label>
                          <input type="text" value={bulkPassword} onChange={e => setBulkPassword(e.target.value)}
                            className="w-full px-3 py-2 border rounded-lg" />
                        </div>
                        <div>
                          <label className="block text-sm font-bold text-gray-700 mb-1">{t('activeDirectory.roleLabel')}</label>
                          <select value={bulkRole} onChange={e => setBulkRole(e.target.value)}
                            className="w-full px-3 py-2 border rounded-lg">
                            <option value="user">{t('activeDirectory.roleUser')}</option>
                            <option value="support">{t('activeDirectory.roleSupport')}</option>
                            <option value="admin">{t('activeDirectory.roleAdmin')}</option>
                          </select>
                        </div>
                      </div>
                    )}
                    <div className="flex gap-3">
                      <button onClick={bulkAction === 'users' ? handleBulkCreateUsers : handleBulkCreateEmployees}
                        disabled={bulkProcessing}
                        className="px-6 py-2.5 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2">
                        {bulkProcessing ? <FiRefreshCw className="animate-spin" /> : <FiCheck />}
                        {bulkProcessing ? t('activeDirectory.processing') : t('activeDirectory.createCount').replace('{count}', selectedUsers.length).replace('{type}', bulkAction === 'users' ? t('activeDirectory.userType') : t('activeDirectory.employeeType'))}
                      </button>
                      <button onClick={() => setBulkAction(null)} className="px-6 py-2.5 bg-gray-100 text-gray-700 rounded-lg font-bold hover:bg-gray-200">
                        {t('activeDirectory.cancel')}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Users Table */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                {loading ? (
                  <div className="flex items-center justify-center py-20">
                    <FiRefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
                  </div>
                ) : adUsers.length === 0 ? (
                  <div className="text-center py-16">
                    <FiUsers className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500 font-medium">{t('activeDirectory.noUsersYet')}</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 border-b">
                        <tr>
                          <th className="px-4 py-3 text-start">
                            <input type="checkbox" checked={selectedUsers.length === adUsers.length && adUsers.length > 0}
                              onChange={toggleSelectAll} className="rounded border-gray-300" />
                          </th>
                          <th className="px-4 py-3 text-start font-bold text-gray-600">{t('activeDirectory.thUser')}</th>
                          <th className="px-4 py-3 text-start font-bold text-gray-600">{t('activeDirectory.thEmail')}</th>
                          <th className="px-4 py-3 text-start font-bold text-gray-600">{t('activeDirectory.thDepartment')}</th>
                          <th className="px-4 py-3 text-start font-bold text-gray-600">{t('activeDirectory.thTitle')}</th>
                          <th className="px-4 py-3 text-start font-bold text-gray-600">{t('activeDirectory.thStatus')}</th>
                          <th className="px-4 py-3 text-start font-bold text-gray-600">{t('activeDirectory.thLink')}</th>
                          <th className="px-4 py-3 text-start font-bold text-gray-600">{t('activeDirectory.thActions')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {adUsers.map(user => (
                          <tr key={user.id} className={`hover:bg-blue-50/30 transition-colors ${selectedUsers.includes(user.id) ? 'bg-blue-50' : ''}`}>
                            <td className="px-4 py-3">
                              <input type="checkbox" checked={selectedUsers.includes(user.id)}
                                onChange={() => toggleSelect(user.id)} className="rounded border-gray-300" />
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs ${user.is_enabled ? 'bg-blue-500' : 'bg-gray-400'}`}>
                                  {(user.display_name || '?')[0]}
                                </div>
                                <div>
                                  <p className="font-medium text-gray-800">{user.display_name}</p>
                                  <p className="text-xs text-gray-400">{user.sam_account_name}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-gray-600">{user.email || '—'}</td>
                            <td className="px-4 py-3 text-gray-600">{user.department || '—'}</td>
                            <td className="px-4 py-3 text-gray-600">{user.title || '—'}</td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold ${user.is_enabled ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                                {user.is_enabled ? <><FiCheckCircle size={10} /> {t('activeDirectory.statusEnabled')}</> : <><FiX size={10} /> {t('activeDirectory.statusDisabled')}</>}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="space-y-0.5">
                                {user.is_synced_user && (
                                  <span className="flex items-center gap-1 text-xs text-purple-600 font-medium">
                                    <FiLink size={10} /> {t('activeDirectory.userPrefix')} {user.local_user_name || user.local_user_email}
                                  </span>
                                )}
                                {user.is_synced_employee && (
                                  <span className="flex items-center gap-1 text-xs text-emerald-600 font-medium">
                                    <FiLink size={10} /> {t('activeDirectory.employeePrefix')} {user.local_employee_name}
                                  </span>
                                )}
                                {!user.is_synced_user && !user.is_synced_employee && (
                                  <span className="text-xs text-gray-400">{t('activeDirectory.notLinked')}</span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1">
                                {!user.is_synced_user && (
                                  <button onClick={() => handleCreateUser(user.id)} title={t('activeDirectory.createUserTitle')}
                                    className="p-1.5 text-purple-600 hover:bg-purple-50 rounded-lg transition-colors">
                                    <FiUserPlus size={14} />
                                  </button>
                                )}
                                {!user.is_synced_employee && (
                                  <button onClick={() => handleCreateEmployee(user.id)} title={t('activeDirectory.createEmployeeTitle')}
                                    className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors">
                                    <FiBriefcase size={14} />
                                  </button>
                                )}
                                {user.is_synced_user && (
                                  <button onClick={() => handleUnlink(user.id, 'user')} title={t('activeDirectory.unlinkUserTitle')}
                                    className="p-1.5 text-red-400 hover:bg-red-50 rounded-lg transition-colors">
                                    <FiX size={14} />
                                  </button>
                                )}
                                {user.is_synced_employee && (
                                  <button onClick={() => handleUnlink(user.id, 'employee')} title={t('activeDirectory.unlinkEmployeeTitle')}
                                    className="p-1.5 text-amber-400 hover:bg-amber-50 rounded-lg transition-colors">
                                    <FiX size={14} />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {adUsers.length > 0 && (
                  <div className="px-4 py-3 bg-gray-50 border-t text-sm text-gray-500">
                    {t('activeDirectory.totalUsers').replace('{count}', adUsers.length)}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* ═══════════════════ LOGS TAB ═══════════════════ */}
        {activeTab === 'logs' && (
          <motion.div key="logs" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="px-6 py-4 border-b flex items-center justify-between">
                <h3 className="font-bold text-gray-800 flex items-center gap-2">
                  <FiClock className="text-blue-500" /> {t('activeDirectory.syncLog')}
                </h3>
                <button onClick={fetchLogs} className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1">
                  <FiRefreshCw size={14} /> {t('activeDirectory.refresh')}
                </button>
              </div>
              {syncLogs.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <FiClock className="w-10 h-10 mx-auto mb-2 opacity-40" />
                  {t('activeDirectory.noLogsYet')}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 border-b">
                      <tr>
                        <th className="px-4 py-3 text-start font-bold text-gray-600">{t('activeDirectory.logDate')}</th>
                        <th className="px-4 py-3 text-start font-bold text-gray-600">{t('activeDirectory.logType')}</th>
                        <th className="px-4 py-3 text-start font-bold text-gray-600">{t('activeDirectory.logStatus')}</th>
                        <th className="px-4 py-3 text-start font-bold text-gray-600">{t('activeDirectory.logTotal')}</th>
                        <th className="px-4 py-3 text-start font-bold text-gray-600">{t('activeDirectory.logNew')}</th>
                        <th className="px-4 py-3 text-start font-bold text-gray-600">{t('activeDirectory.logUpdated')}</th>
                        <th className="px-4 py-3 text-start font-bold text-gray-600">{t('activeDirectory.logErrors')}</th>
                        <th className="px-4 py-3 text-start font-bold text-gray-600">{t('activeDirectory.logDuration')}</th>
                        <th className="px-4 py-3 text-start font-bold text-gray-600">{t('activeDirectory.logTriggeredBy')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {syncLogs.map(log => (
                        <tr key={log.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-4 py-3 text-gray-600">{new Date(log.created_at).toLocaleString(locale)}</td>
                          <td className="px-4 py-3 text-gray-700 font-medium">{log.sync_type}</td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold ${log.status === 'success' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                              {log.status === 'success' ? <FiCheckCircle size={10} /> : <FiAlertTriangle size={10} />}
                              {log.status === 'success' ? t('activeDirectory.logSuccess') : t('activeDirectory.logPartial')}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-medium">{log.total_found}</td>
                          <td className="px-4 py-3 text-emerald-600 font-bold">{log.new_imported}</td>
                          <td className="px-4 py-3 text-blue-600 font-bold">{log.updated}</td>
                          <td className="px-4 py-3 text-red-600 font-bold">{log.errors}</td>
                          <td className="px-4 py-3 text-gray-500">{log.duration_ms ? `${(log.duration_ms / 1000).toFixed(1)}s` : '—'}</td>
                          <td className="px-4 py-3 text-gray-600">{log.triggered_by}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* ═══════════════════ DEPARTMENTS TAB ═══════════════════ */}
        {activeTab === 'departments' && (
          <ADDepartmentsTab
            deptView={deptView} setDeptView={setDeptView}
            ousList={ousList} groupsList={groupsList} syncedDepts={syncedDepts}
            selectedOUs={selectedOUs} setSelectedOUs={setSelectedOUs}
            selectedGroups={selectedGroups} setSelectedGroups={setSelectedGroups}
            fetchingOUs={fetchingOUs} fetchingGroups={fetchingGroups} syncingDepts={syncingDepts}
            handleFetchOUs={handleFetchOUs} handleFetchGroups={handleFetchGroups}
            handleSyncAsDepts={handleSyncAsDepts} fetchSyncedDepts={fetchSyncedDepts}
          />
        )}
      </AnimatePresence>

      {/* ═══════════════════ EMPLOYEE PREVIEW MODAL ═══════════════════ */}
      <AnimatePresence>
        {(previewData || previewLoading) && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => !creatingEmployee && setPreviewData(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              <div className={`px-6 py-4 ${previewData?.existing_employee ? 'bg-gradient-to-r from-amber-500 to-orange-500' : 'bg-gradient-to-r from-emerald-600 to-teal-600'}`}>
                <h3 className="text-white font-bold text-lg flex items-center gap-2">
                  <FiBriefcase /> {previewData?.existing_employee ? t('activeDirectory.linkExistingEmployee') : t('activeDirectory.createNewEmployee')}
                </h3>
                <p className={`text-sm mt-1 ${previewData?.existing_employee ? 'text-amber-100' : 'text-emerald-100'}`}>
                  {previewData?.existing_employee 
                    ? t('activeDirectory.willLinkToExisting').replace('{name}', previewData.existing_employee.full_name)
                    : t('activeDirectory.previewAutoLinkData')}
                </p>
              </div>

              {previewLoading ? (
                <div className="p-8 text-center">
                  <div className="animate-spin w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full mx-auto mb-3" />
                  <p className="text-gray-500">{t('activeDirectory.fetchingData')}</p>
                </div>
              ) : previewData ? (
                <div className="p-6 space-y-4">
                  {/* Existing Employee Banner */}
                  {previewData.existing_employee && (
                    <div className="bg-amber-50 rounded-xl p-4 border border-amber-200">
                      <h4 className="font-bold text-amber-800 text-sm mb-2 flex items-center gap-1">⚡ {t('activeDirectory.existingInSystem')}</h4>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div><span className="text-gray-500">{t('activeDirectory.nameLabel')}</span> <span className="font-medium text-gray-800">{previewData.existing_employee.full_name}</span></div>
                        <div><span className="text-gray-500">{t('activeDirectory.codeLabel')}</span> <span className="font-medium text-gray-800 font-mono">{previewData.existing_employee.employee_code}</span></div>
                        {previewData.existing_employee.email && <div className="col-span-2"><span className="text-gray-500">{t('activeDirectory.emailLinkLabel')}</span> <span className="font-medium text-gray-800 text-xs">{previewData.existing_employee.email}</span></div>}
                      </div>
                      <p className="text-xs text-amber-600 mt-2">{t('activeDirectory.willLinkAndUpdate')}</p>
                    </div>
                  )}

                  {/* AD User Info */}
                  <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
                    <h4 className="font-bold text-blue-800 text-sm mb-2 flex items-center gap-1"><FiUser size={14} /> {t('activeDirectory.adData')}</h4>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div><span className="text-gray-500">{t('activeDirectory.nameLabel')}</span> <span className="font-medium text-gray-800">{previewData.ad_user.display_name}</span></div>
                      <div><span className="text-gray-500">{t('activeDirectory.adUsername')}</span> <span className="font-medium text-gray-800 font-mono">{previewData.ad_user.sam_account_name}</span></div>
                      {previewData.ad_user.title && <div><span className="text-gray-500">{t('activeDirectory.adTitle')}</span> <span className="font-medium text-gray-800">{previewData.ad_user.title}</span></div>}
                      {previewData.ad_user.email && <div><span className="text-gray-500">{t('activeDirectory.adEmail')}</span> <span className="font-medium text-gray-800 text-xs">{previewData.ad_user.email}</span></div>}
                    </div>
                  </div>

                  {/* Auto-linked data */}
                  <div className="space-y-3">
                    {/* Department */}
                    <div className={`rounded-xl p-4 border flex items-center gap-3 ${previewData.auto_link.department ? 'bg-purple-50 border-purple-100' : 'bg-gray-50 border-gray-200'}`}>
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${previewData.auto_link.department ? 'bg-purple-200 text-purple-700' : 'bg-gray-200 text-gray-400'}`}>
                        <FiMapPin size={18} />
                      </div>
                      <div className="flex-1">
                        <div className="text-xs text-gray-500 font-medium">{t('activeDirectory.department')}</div>
                        <div className={`font-bold ${previewData.auto_link.department ? 'text-purple-800' : 'text-gray-400'}`}>
                          {previewData.auto_link.department ? previewData.auto_link.department.name : t('activeDirectory.noDepartmentFound')}
                        </div>
                      </div>
                      {previewData.auto_link.department && <FiCheckCircle className="text-purple-500" size={20} />}
                    </div>

                    {/* Fingerprint */}
                    <div className={`rounded-xl p-4 border flex items-center gap-3 ${
                      previewData.auto_link.fingerprint?.status === 'already_linked' ? 'bg-teal-50 border-teal-100' :
                      previewData.auto_link.fingerprint ? 'bg-emerald-50 border-emerald-100' : 'bg-gray-50 border-gray-200'
                    }`}>
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg font-bold ${
                        previewData.auto_link.fingerprint ? 'bg-emerald-200 text-emerald-700' : 'bg-gray-200 text-gray-400'
                      }`}>
                        {previewData.auto_link.fingerprint ? previewData.auto_link.fingerprint.id : '?'}
                      </div>
                      <div className="flex-1">
                        <div className="text-xs text-gray-500 font-medium">{t('activeDirectory.fingerprintCode')}</div>
                        {previewData.auto_link.fingerprint ? (
                          <div>
                            <span className="font-bold text-emerald-800 text-lg">{previewData.auto_link.fingerprint.id}</span>
                            <span className="text-emerald-600 text-sm mr-2">— {previewData.auto_link.fingerprint.name}</span>
                            {previewData.auto_link.fingerprint.status === 'already_linked' && (
                              <span className="text-xs bg-teal-100 text-teal-700 px-2 py-0.5 rounded-full mr-1">{t('activeDirectory.alreadyLinked')}</span>
                            )}
                          </div>
                        ) : (
                          <div className="text-gray-400 font-bold">{t('activeDirectory.noFingerprintFound')}</div>
                        )}
                      </div>
                      {previewData.auto_link.fingerprint && <FiCheckCircle className={`${previewData.auto_link.fingerprint.status === 'already_linked' ? 'text-teal-500' : 'text-emerald-500'}`} size={20} />}
                    </div>

                    {/* Email */}
                    <div className={`rounded-xl p-4 border flex items-center gap-3 ${
                      previewData.auto_link.email?.status === 'already_linked' ? 'bg-sky-50 border-sky-100' :
                      previewData.auto_link.email ? 'bg-blue-50 border-blue-100' : 'bg-gray-50 border-gray-200'
                    }`}>
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${previewData.auto_link.email ? 'bg-blue-200 text-blue-700' : 'bg-gray-200 text-gray-400'}`}>
                        <FiMail size={18} />
                      </div>
                      <div className="flex-1">
                        <div className="text-xs text-gray-500 font-medium">{t('activeDirectory.emailCpanel')}</div>
                        <div className={`font-bold ${previewData.auto_link.email ? 'text-blue-800' : 'text-gray-400'}`}>
                          {previewData.auto_link.email ? previewData.auto_link.email.address : t('activeDirectory.noEmailFound')}
                          {previewData.auto_link.email?.status === 'already_linked' && (
                            <span className="text-xs bg-sky-100 text-sky-700 px-2 py-0.5 rounded-full mr-2 font-normal">{t('activeDirectory.alreadyLinked')}</span>
                          )}
                        </div>
                      </div>
                      {previewData.auto_link.email && <FiCheckCircle className={`${previewData.auto_link.email.status === 'already_linked' ? 'text-sky-500' : 'text-blue-500'}`} size={20} />}
                    </div>

                    {/* Employee Code */}
                    <div className="bg-amber-50 rounded-xl p-4 border border-amber-100 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-amber-200 text-amber-700 flex items-center justify-center font-bold text-sm">
                        ID
                      </div>
                      <div className="flex-1">
                        <div className="text-xs text-gray-500 font-medium">{t('activeDirectory.employeeCode')}</div>
                        <div className="font-bold font-mono text-amber-800">{previewData.auto_link.employee_code}</div>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={handleConfirmCreateEmployee}
                      disabled={creatingEmployee}
                      className={`flex-1 text-white py-3 rounded-xl font-bold transition-colors disabled:opacity-50 flex items-center justify-center gap-2 ${
                        previewData.existing_employee 
                          ? 'bg-amber-600 hover:bg-amber-700'
                          : 'bg-emerald-600 hover:bg-emerald-700'
                      }`}
                    >
                      {creatingEmployee ? (
                        <><div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" /> {t('activeDirectory.processing')}</>
                      ) : previewData.existing_employee ? (
                        <><FiLink size={16} /> {t('activeDirectory.confirmLink')}</>
                      ) : (
                        <><FiCheckCircle size={16} /> {t('activeDirectory.confirmCreate')}</>
                      )}
                    </button>
                    <button
                      onClick={() => setPreviewData(null)}
                      disabled={creatingEmployee}
                      className="px-6 py-3 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition-colors disabled:opacity-50"
                    >
                      {t('activeDirectory.cancel')}
                    </button>
                  </div>
                </div>
              ) : null}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

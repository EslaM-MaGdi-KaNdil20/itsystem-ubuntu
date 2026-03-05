import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast, Toaster } from 'react-hot-toast';
import { API_URL, getAuthHeaders, handleAuthError } from '../../utils/api';
import { useLang } from '../../contexts/LanguageContext';

const EmailAccounts = () => {
  const { t, lang } = useLang();
  const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
  const [emails, setEmails] = useState([]);
  const [stats, setStats] = useState(null);
  const [hostingStats, setHostingStats] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [showSyncLogs, setShowSyncLogs] = useState(false);
  const [editingEmail, setEditingEmail] = useState(null);
  const [showPassword, setShowPassword] = useState({});
  const [syncing, setSyncing] = useState(false);
  const [testingConnection, setTestingConnection] = useState(false);
  const [syncLogs, setSyncLogs] = useState([]);
  const [filter, setFilter] = useState('cpanel'); // cpanel, manual
  const [searchQuery, setSearchQuery] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);

  const [formData, setFormData] = useState({
    email_address: '', employee_id: '', email_type: 'work', password: '',
    server_incoming: '', server_outgoing: '', quota_mb: '', quota_used_mb: '',
    status: 'active', notes: ''
  });

  const [hostingConfig, setHostingConfig] = useState({
    server_url: '', port: 2083, username: '', api_token: '',
    cpanel_user: '', domain: '', use_ssl: true,
    auto_sync_enabled: false, sync_interval_minutes: 4,
    alert_enabled: true, alert_threshold_percent: 85, alert_email: ''
  });

  const authFetch = async (url, options = {}) => {
    const response = await fetch(url, {
      ...options,
      headers: { ...getAuthHeaders(), ...(options.headers || {}) }
    });
    await handleAuthError(response);
    return response;
  };

  const fetchEmails = async () => {
    try {
      const response = await authFetch(`${API_URL}/email-accounts`);
      const data = await response.json();
      setEmails(Array.isArray(data) ? data : []);
    } catch (error) { toast.error(t('emailAccounts.loadError')); }
    finally { setLoading(false); }
  };

  const fetchStats = async () => {
    try {
      const response = await authFetch(`${API_URL}/email-accounts/stats`);
      if (response.ok) setStats(await response.json());
    } catch (error) { console.error(error); }
  };

  const fetchHostingStats = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      const response = await fetch(`${API_URL}/hosting/stats`, {
        headers: getAuthHeaders()
      });
      if (response.ok) setHostingStats(await response.json());
    } catch (error) { console.error(error); }
  };

  const fetchHostingConfig = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      const response = await fetch(`${API_URL}/hosting/config`, {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const data = await response.json();
        if (data && data.id) {
          setHostingConfig(prev => ({
            ...prev,
            ...data,
            auto_sync_enabled: data.auto_sync_enabled ?? false,
            sync_interval_minutes: data.sync_interval_minutes ?? 4,
            alert_enabled: data.alert_enabled ?? true,
            alert_threshold_percent: data.alert_threshold_percent ?? 85,
            alert_email: data.alert_email ?? ''
          }));
        }
      }
    } catch (error) { console.error(error); }
  };

  const fetchEmployees = async () => {
    try {
      const response = await authFetch(`${API_URL}/employees`);
      const empData = await response.json();
      setEmployees(Array.isArray(empData) ? empData : []);
    } catch (error) { console.error(error); }
  };

  const fetchSyncLogs = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      const response = await fetch(`${API_URL}/hosting/sync-logs`, {
        headers: getAuthHeaders()
      });
      if (response.ok) setSyncLogs(await response.json());
    } catch (error) { console.error(error); }
  };

  useEffect(() => { fetchEmails(); fetchStats(); fetchHostingStats(); fetchEmployees(); }, []);

  // ─── Email CRUD ───
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const url = editingEmail ? `${API_URL}/email-accounts/${editingEmail.id}` : `${API_URL}/email-accounts`;
      const response = await fetch(url, {
        method: editingEmail ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      if (response.ok) {
        toast.success(editingEmail ? t('emailAccounts.updateSuccess') : t('emailAccounts.addSuccess'));
        setShowModal(false); resetForm(); fetchEmails(); fetchStats(); fetchHostingStats();
      }
    } catch (error) { toast.error(t('emailAccounts.error')); }
  };

  const handleDelete = (id) => {
    setDeleteTargetId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    try {
      await authFetch(`${API_URL}/email-accounts/${deleteTargetId}`, { method: 'DELETE' });
      toast.success(t('emailAccounts.deleteSuccess')); fetchEmails(); fetchStats(); fetchHostingStats();
    } catch (error) { toast.error(t('emailAccounts.deleteError')); }
    finally { setShowDeleteModal(false); setDeleteTargetId(null); }
  };

  const resetForm = () => {
    setFormData({ email_address: '', employee_id: '', email_type: 'work', password: '', server_incoming: '', server_outgoing: '', quota_mb: '', quota_used_mb: '', status: 'active', notes: '' });
    setEditingEmail(null);
  };

  const openEdit = (email) => { setEditingEmail(email); setFormData({ ...email, password: '' }); setShowModal(true); };

  // ─── Hosting / cPanel ───
  const handleSaveConfig = async (e) => {
    e.preventDefault();
    try {
      const response = await authFetch(`${API_URL}/hosting/config`, {
        method: 'POST',
        body: JSON.stringify(hostingConfig)
      });
      const data = await response.json();
      if (response.ok) {
        toast.success(data.message || t('emailAccounts.configSaved'));
        setShowConfigModal(false);
        fetchHostingStats();
      } else {
        toast.error(data.error || t('emailAccounts.configSaveError'));
      }
    } catch (error) { toast.error(t('emailAccounts.error')); }
  };

  const handleTestConnection = async () => {
    setTestingConnection(true);
    try {
      const response = await authFetch(`${API_URL}/hosting/test-connection`, {
        method: 'POST',
        body: JSON.stringify(hostingConfig)
      });
      const data = await response.json();
      if (response.ok) {
        toast.success(data.message || t('emailAccounts.connectionSuccess'));
      } else {
        toast.error(data.error || t('emailAccounts.connectionFail'));
      }
    } catch (error) { toast.error(t('emailAccounts.connectionServerError')); }
    finally { setTestingConnection(false); }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      const response = await authFetch(`${API_URL}/hosting/sync-emails`, {
        method: 'POST'
      });
      const data = await response.json();
      if (response.ok) {
        toast.success(t('emailAccounts.syncSuccess').replace('{new}', data.new).replace('{updated}', data.updated));
        fetchEmails(); fetchStats(); fetchHostingStats();
      } else {
        toast.error(data.error || t('emailAccounts.syncError'));
      }
    } catch (error) { toast.error(t('emailAccounts.syncError')); }
    finally { setSyncing(false); }
  };

  const openConfigModal = async () => {
    await fetchHostingConfig();
    setShowConfigModal(true);
  };

  const openSyncLogs = async () => {
    await fetchSyncLogs();
    setShowSyncLogs(true);
  };

  const togglePassword = (id) => setShowPassword(prev => ({ ...prev, [id]: !prev[id] }));

  // ─── Link / Unlink Employee ───
  const [linkingEmail, setLinkingEmail] = useState(null); // email id being linked
  const [autoLinking, setAutoLinking] = useState(false);

  const handleLinkEmployee = async (emailId, employeeId) => {
    try {
      const response = await authFetch(`${API_URL}/email-accounts/${emailId}/link`, {
        method: 'PUT',
        body: JSON.stringify({ employee_id: employeeId })
      });
      if (response.ok) {
        toast.success(t('emailAccounts.linkSuccess'));
        setLinkingEmail(null);
        fetchEmails(); fetchStats(); fetchHostingStats();
      } else {
        const data = await response.json();
        toast.error(data.error || t('emailAccounts.linkError'));
      }
    } catch (error) { toast.error(t('emailAccounts.error')); }
  };

  const handleUnlinkEmployee = async (emailId) => {
    try {
      const response = await authFetch(`${API_URL}/email-accounts/${emailId}/link`, {
        method: 'DELETE'
      });
      if (response.ok) {
        toast.success(t('emailAccounts.unlinkSuccess'));
        fetchEmails(); fetchStats(); fetchHostingStats();
      }
    } catch (error) { toast.error(t('emailAccounts.error')); }
  };

  const handleAutoLinkAll = async () => {
    setAutoLinking(true);
    try {
      const response = await authFetch(`${API_URL}/email-accounts/auto-link`, {
        method: 'POST'
      });
      const data = await response.json();
      if (response.ok) {
        if (data.linked > 0) {
          toast.success(t('emailAccounts.autoLinkSuccess').replace('{count}', data.linked));
        } else {
          toast.success(t('emailAccounts.noAutoLink'));
        }
        fetchEmails(); fetchStats(); fetchHostingStats();
      } else {
        toast.error(data.error || t('emailAccounts.autoLinkError'));
      }
    } catch (error) { toast.error(t('emailAccounts.error')); }
    finally { setAutoLinking(false); }
  };

  const statusColors = { active: 'bg-green-100 text-green-700', inactive: 'bg-gray-100 text-gray-700', suspended: 'bg-red-100 text-red-700' };
  const statusLabels = { active: t('emailAccounts.statusActive'), inactive: t('emailAccounts.statusInactive'), suspended: t('emailAccounts.statusSuspended') };
  const typeLabels = { work: t('emailAccounts.typeWork'), personal: t('emailAccounts.typePersonal'), shared: t('emailAccounts.typeShared') };

  // Filter emails
  const cpanelCount = emails.filter(e => e.source === 'cpanel').length;
  const manualCount = emails.filter(e => e.source !== 'cpanel').length;

  const filteredEmails = emails.filter(e => {
    if (filter === 'cpanel' && e.source !== 'cpanel') return false;
    if (filter === 'manual' && e.source === 'cpanel') return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const haystack = [
        e.email_address, e.employee_name, e.domain,
        e.status, e.email_type, e.notes
      ].filter(Boolean).join(' ').toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  if (loading) return <div className="flex justify-center items-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div></div>;

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <Toaster position="top-center" />
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">📧 {t('emailAccounts.title')}</h1>
        <p className="text-gray-600">{t('emailAccounts.subtitle')}</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg p-5 text-white">
          <div className="text-sm opacity-90">{t('emailAccounts.totalAccounts')}</div>
          <div className="text-3xl font-bold mt-2">{hostingStats?.total || stats?.total_accounts || 0}</div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-gradient-to-r from-cyan-500 to-cyan-600 rounded-lg p-5 text-white">
          <div className="text-sm opacity-90">{t('emailAccounts.fromHosting')}</div>
          <div className="text-3xl font-bold mt-2">{hostingStats?.cpanel_synced || 0}</div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="bg-gradient-to-r from-green-500 to-green-600 rounded-lg p-5 text-white">
          <div className="text-sm opacity-90">{t('emailAccounts.linkedToEmployee')}</div>
          <div className="text-3xl font-bold mt-2">{hostingStats?.linked || 0}</div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-gradient-to-r from-orange-500 to-orange-600 rounded-lg p-5 text-white">
          <div className="text-sm opacity-90">{t('emailAccounts.unlinked')}</div>
          <div className="text-3xl font-bold mt-2">{hostingStats?.unlinked || 0}</div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg p-5 text-white">
          <div className="text-sm opacity-90">{t('emailAccounts.spaceUsed')}</div>
          <div className="text-3xl font-bold mt-2">{Math.round((hostingStats?.total_used || 0))} MB</div>
        </motion.div>
      </div>

      {/* Last Sync Info */}
      {hostingStats?.last_sync_at && (
        <div className={`mb-4 p-3 rounded-lg text-sm flex items-center gap-2 ${
          hostingStats.last_sync_status === 'success' ? 'bg-green-50 text-green-700 border border-green-200' :
          hostingStats.last_sync_status === 'error' ? 'bg-red-50 text-red-700 border border-red-200' :
          'bg-yellow-50 text-yellow-700 border border-yellow-200'
        }`}>
          <span>{hostingStats.last_sync_status === 'success' ? '✅' : hostingStats.last_sync_status === 'error' ? '❌' : '⚠️'}</span>
          <span>{t('emailAccounts.lastSync')} {new Date(hostingStats.last_sync_at).toLocaleString(locale)}</span>
          {hostingStats.last_sync_message && <span>— {(() => {
            try {
              const msg = JSON.parse(hostingStats.last_sync_message);
              if (msg.key === 'autoSync') {
                const errPart = msg.errors > 0 ? t('emailAccounts.syncResultErrors').replace('{errors}', msg.errors) : '';
                return t('emailAccounts.syncResultMsg')
                  .replace('{total}', msg.total)
                  .replace('{new}', msg.new)
                  .replace('{updated}', msg.updated)
                  .replace('{errors}', errPart);
              }
              if (msg.key === 'autoSyncError') return t('emailAccounts.syncErrorMsg');
              return hostingStats.last_sync_message;
            } catch { return hostingStats.last_sync_message; }
          })()}</span>}
          {hostingConfig.auto_sync_enabled && (
            <span className="mr-2 px-2 py-0.5 bg-green-100 text-green-700 rounded-full text-xs">🔄 {t('emailAccounts.autoSyncEvery').replace('{minutes}', hostingConfig.sync_interval_minutes)}</span>
          )}
        </div>
      )}

      {/* ── Tabs ── */}
      <div className="flex gap-3 mb-4">
        <button
          onClick={() => { setFilter('cpanel'); setSearchQuery(''); }}
          className={`relative flex items-center gap-3 px-5 py-3.5 rounded-2xl font-bold text-sm transition-all duration-200 shadow-sm border ${
            filter === 'cpanel'
              ? 'bg-gradient-to-r from-cyan-500 to-sky-600 text-white border-transparent shadow-cyan-200 shadow-md scale-[1.02]'
              : 'bg-white text-gray-500 border-gray-200 hover:border-cyan-300 hover:text-cyan-600'
          }`}
        >
          <span className={`flex items-center justify-center w-9 h-9 rounded-xl ${
            filter === 'cpanel' ? 'bg-white/20' : 'bg-cyan-50'
          }`}>
            <svg className={`w-5 h-5 ${filter === 'cpanel' ? 'text-white' : 'text-cyan-500'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="2" y="3" width="20" height="14" rx="2"/>
              <path d="M8 21h8M12 17v4"/>
              <path d="M7 8h.01M10 8h4"/>
            </svg>
          </span>
          <div className="text-start">
            <div className={`text-[11px] font-medium leading-none mb-0.5 ${filter === 'cpanel' ? 'text-white/70' : 'text-gray-400'}`}>{t('emailAccounts.tabHostingSub')}</div>
            <div>{t('emailAccounts.tabHostingLabel')}</div>
          </div>
          <span className={`mr-1 min-w-[26px] text-center px-2 py-0.5 rounded-full text-xs font-black ${
            filter === 'cpanel' ? 'bg-white/25 text-white' : 'bg-cyan-100 text-cyan-700'
          }`}>{cpanelCount}</span>
        </button>

        <button
          onClick={() => { setFilter('manual'); setSearchQuery(''); }}
          className={`relative flex items-center gap-3 px-5 py-3.5 rounded-2xl font-bold text-sm transition-all duration-200 shadow-sm border ${
            filter === 'manual'
              ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white border-transparent shadow-indigo-200 shadow-md scale-[1.02]'
              : 'bg-white text-gray-500 border-gray-200 hover:border-indigo-300 hover:text-indigo-600'
          }`}
        >
          <span className={`flex items-center justify-center w-9 h-9 rounded-xl ${
            filter === 'manual' ? 'bg-white/20' : 'bg-indigo-50'
          }`}>
            <svg className={`w-5 h-5 ${filter === 'manual' ? 'text-white' : 'text-indigo-500'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"/>
              <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
            </svg>
          </span>
          <div className="text-start">
            <div className={`text-[11px] font-medium leading-none mb-0.5 ${filter === 'manual' ? 'text-white/70' : 'text-gray-400'}`}>{t('emailAccounts.tabExternalSub')}</div>
            <div>{t('emailAccounts.tabExternalLabel')}</div>
          </div>
          <span className={`mr-1 min-w-[26px] text-center px-2 py-0.5 rounded-full text-xs font-black ${
            filter === 'manual' ? 'bg-white/25 text-white' : 'bg-indigo-100 text-indigo-700'
          }`}>{manualCount}</span>
        </button>
      </div>

      {/* Toolbar */}
      <div className="bg-white rounded-lg shadow-md p-4 mb-6 flex flex-wrap justify-between items-center gap-3">
        <div className="flex items-center gap-2">
          {/* Search */}
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`🔍 ${t('emailAccounts.searchPlaceholder')}`}
              className="px-4 py-2 pr-10 border rounded-lg text-sm bg-gray-50 w-64 focus:ring-2 focus:ring-blue-300 focus:border-blue-400 outline-none"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')}
                className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                ✕
              </button>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {filter === 'cpanel' && (
            <>
              <button onClick={openSyncLogs}
                className="px-4 py-2 text-gray-600 border rounded-lg hover:bg-gray-50 text-sm">
                📋 {t('emailAccounts.syncLogs')}
              </button>
              <button onClick={openConfigModal}
                className="px-4 py-2 text-gray-600 border rounded-lg hover:bg-gray-50 text-sm">
                ⚙️ {t('emailAccounts.hostingSettings')}
              </button>
              <button onClick={handleAutoLinkAll} disabled={autoLinking}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 text-sm flex items-center gap-2">
                {autoLinking ? <span className="animate-spin">⏳</span> : '🔗'} {t('emailAccounts.autoLink')}
              </button>
              <button onClick={handleSync} disabled={syncing}
                className="px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 disabled:opacity-50 text-sm flex items-center gap-2">
                {syncing ? <span className="animate-spin">⏳</span> : '🔄'} {t('emailAccounts.syncFromCpanel')}
              </button>
            </>
          )}
          {filter === 'manual' && (
            <button onClick={() => setShowModal(true)}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm flex items-center gap-2">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M12 5v14M5 12h14"/></svg>
              {t('emailAccounts.tabAddExternal')}
            </button>
          )}
        </div>
      </div>

      {/* Email Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredEmails.map((email) => (
          <motion.div key={email.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
            className={`bg-white rounded-lg shadow-md p-6 border-r-4 ${email.source === 'cpanel' ? 'border-r-cyan-500' : 'border-r-indigo-500'}`}>
            <div className="flex justify-between items-start mb-4">
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold text-lg truncate" dir="ltr">{email.email_address}</h3>
                {email.employee_id ? (
                  <div className="flex items-center gap-1 mt-1">
                    <span className="text-sm text-green-600">👤 {email.employee_name || t('emailAccounts.employeeHash').replace('{id}', email.employee_id)}</span>
                    <button onClick={() => handleUnlinkEmployee(email.id)} 
                      className="text-red-400 hover:text-red-600 text-xs mr-1" title={t('emailAccounts.unlinkTooltip')}>✕</button>
                  </div>
                ) : (
                  <div className="mt-1">
                    {linkingEmail === email.id ? (
                      <div className="flex items-center gap-1">
                        <select 
                          onChange={(e) => { if (e.target.value) handleLinkEmployee(email.id, parseInt(e.target.value)); }}
                          className="text-xs border rounded px-1 py-0.5 max-w-[180px]"
                          autoFocus>
                          <option value="">{t('emailAccounts.selectEmployee')}</option>
                          {employees.map(emp => (
                            <option key={emp.id} value={emp.id}>{emp.full_name}</option>
                          ))}
                        </select>
                        <button onClick={() => setLinkingEmail(null)} className="text-gray-400 hover:text-gray-600 text-xs">✕</button>
                      </div>
                    ) : (
                      <button onClick={() => setLinkingEmail(email.id)} 
                        className="text-sm text-orange-500 hover:text-orange-700 flex items-center gap-1">
                        🔗 {t('emailAccounts.linkToEmployee')}
                      </button>
                    )}
                  </div>
                )}
              </div>
              <div className="flex flex-col items-end gap-1 mr-2">
                <span className={`px-2 py-1 rounded-full text-xs ${statusColors[email.status]}`}>{statusLabels[email.status]}</span>
                {email.source === 'cpanel' && (
                  <span className="px-2 py-0.5 rounded-full text-xs bg-cyan-100 text-cyan-700">cPanel</span>
                )}
              </div>
            </div>
            <div className="space-y-2 text-sm text-gray-600">
              <div className="flex justify-between"><span>{t('emailAccounts.typeField')}</span><span>{typeLabels[email.email_type] || email.email_type}</span></div>
              {(email.quota_mb || email.disk_used_mb) && (
                <div className="flex justify-between">
                  <span>{t('emailAccounts.spaceField')}</span>
                  <span dir="ltr">{email.disk_used_mb || email.quota_used_mb || 0} / {email.quota_mb || '∞'} MB</span>
                </div>
              )}
              {email.quota_mb && email.disk_used_mb > 0 && (
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className="bg-cyan-500 h-2 rounded-full transition-all" 
                    style={{ width: `${Math.min(100, (email.disk_used_mb / email.quota_mb) * 100)}%` }} />
                </div>
              )}
              {email.domain && <div className="flex justify-between"><span>{t('emailAccounts.domainField')}</span><span dir="ltr">{email.domain}</span></div>}
              {email.decrypted_password && (
                <div className="flex justify-between items-center">
                  <span>{t('emailAccounts.passwordField')}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs">{showPassword[email.id] ? email.decrypted_password : '••••••••'}</span>
                    <button onClick={() => togglePassword(email.id)} className="text-blue-600 text-xs">{showPassword[email.id] ? t('emailAccounts.hide') : t('emailAccounts.show')}</button>
                  </div>
                </div>
              )}
              {email.last_synced_at && (
                <div className="flex justify-between text-xs text-gray-400">
                  <span>{t('emailAccounts.lastSyncField')}</span>
                  <span>{new Date(email.last_synced_at).toLocaleDateString(locale)}</span>
                </div>
              )}
            </div>
            <div className="mt-4 pt-4 border-t flex justify-end gap-2">
              <button
                onClick={() => openEdit(email)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 hover:text-blue-700 border border-blue-100 hover:border-blue-200 transition-all duration-150 group"
              >
                <svg className="w-3.5 h-3.5 transition-transform group-hover:scale-110" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
                {t('emailAccounts.edit')}
              </button>
              <button
                onClick={() => handleDelete(email.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-red-500 bg-red-50 hover:bg-red-100 hover:text-red-700 border border-red-100 hover:border-red-200 transition-all duration-150 group"
              >
                <svg className="w-3.5 h-3.5 transition-transform group-hover:scale-110" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="3 6 5 6 21 6"/>
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                  <path d="M10 11v6M14 11v6"/>
                  <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
                </svg>
                {t('emailAccounts.delete')}
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      {filteredEmails.length === 0 && (
        <div className="text-center py-12 text-gray-400">
          <div className="text-5xl mb-4">📭</div>
          <p>{searchQuery ? t('emailAccounts.noResultsFor').replace('{query}', searchQuery) : filter !== 'all' ? t('emailAccounts.noFilterResults') : t('emailAccounts.noAccounts')}</p>
          <p className="text-sm mt-2">{t('emailAccounts.emptyHint')}</p>
        </div>
      )}

      {/* ─── Add/Edit Email Modal ─── */}
      <AnimatePresence>
        {showModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50" onClick={(e) => e.stopPropagation()}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} onClick={(e) => e.stopPropagation()} className="bg-white rounded-lg p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto">
              <h2 className="text-2xl font-bold mb-6">{editingEmail ? t('emailAccounts.editAccount') : t('emailAccounts.addManualAccount')}</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2"><label className="block text-sm font-medium mb-1">{t('emailAccounts.emailLabel')}</label><input type="email" required value={formData.email_address} onChange={(e) => setFormData({...formData, email_address: e.target.value})} className="w-full px-3 py-2 border rounded-lg" /></div>
                  <div><label className="block text-sm font-medium mb-1">{t('emailAccounts.employeeLabel')}</label><select value={formData.employee_id} onChange={(e) => setFormData({...formData, employee_id: e.target.value})} className="w-full px-3 py-2 border rounded-lg"><option value="">{t('emailAccounts.selectEmployeeOption')}</option>{employees.map(emp => <option key={emp.id} value={emp.id}>{emp.name}</option>)}</select></div>
                  <div><label className="block text-sm font-medium mb-1">{t('emailAccounts.typeLabel')}</label><select value={formData.email_type} onChange={(e) => setFormData({...formData, email_type: e.target.value})} className="w-full px-3 py-2 border rounded-lg"><option value="work">{t('emailAccounts.typeWork')}</option><option value="personal">{t('emailAccounts.typePersonal')}</option><option value="shared">{t('emailAccounts.typeShared')}</option></select></div>
                  <div className="col-span-2"><label className="block text-sm font-medium mb-1">{t('emailAccounts.passwordLabel')} {!editingEmail && '*'}</label><input type="password" required={!editingEmail} value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} className="w-full px-3 py-2 border rounded-lg" placeholder={editingEmail ? t('emailAccounts.passwordKeepPlaceholder') : ''} /></div>
                  <div><label className="block text-sm font-medium mb-1">{t('emailAccounts.incomingServer')}</label><input type="text" value={formData.server_incoming} onChange={(e) => setFormData({...formData, server_incoming: e.target.value})} className="w-full px-3 py-2 border rounded-lg" /></div>
                  <div><label className="block text-sm font-medium mb-1">{t('emailAccounts.outgoingServer')}</label><input type="text" value={formData.server_outgoing} onChange={(e) => setFormData({...formData, server_outgoing: e.target.value})} className="w-full px-3 py-2 border rounded-lg" /></div>
                  <div><label className="block text-sm font-medium mb-1">{t('emailAccounts.quotaLabel')}</label><input type="number" value={formData.quota_mb} onChange={(e) => setFormData({...formData, quota_mb: e.target.value})} className="w-full px-3 py-2 border rounded-lg" /></div>
                  <div><label className="block text-sm font-medium mb-1">{t('emailAccounts.statusLabel')}</label><select value={formData.status} onChange={(e) => setFormData({...formData, status: e.target.value})} className="w-full px-3 py-2 border rounded-lg"><option value="active">{t('emailAccounts.statusActive')}</option><option value="inactive">{t('emailAccounts.statusInactive')}</option><option value="suspended">{t('emailAccounts.statusSuspended')}</option></select></div>
                </div>
                <div><label className="block text-sm font-medium mb-1">{t('emailAccounts.notesLabel')}</label><textarea value={formData.notes} onChange={(e) => setFormData({...formData, notes: e.target.value})} className="w-full px-3 py-2 border rounded-lg" rows="2" /></div>
                <div className="flex justify-end gap-4 mt-6">
                  <button type="button" onClick={() => { setShowModal(false); resetForm(); }} className="px-6 py-2 border rounded-lg">{t('emailAccounts.cancel')}</button>
                  <button type="submit" className="px-6 py-2 bg-blue-600 text-white rounded-lg">{editingEmail ? t('emailAccounts.update') : t('emailAccounts.add')}</button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Hosting Config Modal ─── */}
      <AnimatePresence>
        {showConfigModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50"
            onClick={() => setShowConfigModal(false)}>
            <motion.div initial={{ scale: 0.95, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }} transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-hidden flex flex-col">

              {/* Header */}
              <div className="relative bg-gradient-to-l from-cyan-600 to-teal-600 px-7 py-5 flex items-center justify-between flex-shrink-0">
                <div className="absolute inset-0 opacity-10" style={{backgroundImage:'radial-gradient(circle at 20% 50%, white 1px, transparent 1px)', backgroundSize:'24px 24px'}} />
                <div className="relative flex items-center gap-4">
                  <div className="w-12 h-12 bg-white/20 backdrop-blur rounded-2xl flex items-center justify-center text-2xl shadow-lg">🌐</div>
                  <div>
                    <h2 className="text-xl font-black text-white tracking-tight">{t('emailAccounts.configTitle')}</h2>
                    <p className="text-cyan-100 text-sm font-medium">{t('emailAccounts.configSubtitle')}</p>
                  </div>
                </div>
                <button onClick={() => setShowConfigModal(false)}
                  className="relative w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors text-lg font-bold">
                  ✕
                </button>
              </div>

              <form onSubmit={handleSaveConfig} className="flex-1 overflow-y-auto">
                <div className="p-7 space-y-6">

                  {/* ── Connection ── */}
                  <div className="rounded-2xl border border-cyan-100 bg-gradient-to-br from-cyan-50/60 to-teal-50/40 p-5">
                    <h3 className="font-black text-cyan-700 mb-4 flex items-center gap-2 text-sm uppercase tracking-wider">
                      🔌 {lang === 'ar' ? 'إعدادات الاتصال' : 'Connection Settings'}
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="col-span-2">
                        <label className="block text-xs font-bold text-gray-600 mb-1.5 uppercase tracking-wide">{t('emailAccounts.serverUrl')}</label>
                        <input type="text" required value={hostingConfig.server_url}
                          onChange={(e) => setHostingConfig({...hostingConfig, server_url: e.target.value})}
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-4 focus:ring-cyan-500/10 focus:border-cyan-500 outline-none text-sm font-mono bg-white shadow-sm transition-all" dir="ltr"
                          placeholder="server.example.com" />
                        <p className="text-[11px] text-gray-400 mt-1">IP أو hostname الخاص بـ cPanel server</p>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-600 mb-1.5 uppercase tracking-wide">{t('emailAccounts.port')}</label>
                        <input type="number" value={hostingConfig.port}
                          onChange={(e) => setHostingConfig({...hostingConfig, port: parseInt(e.target.value) || 2083})}
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-4 focus:ring-cyan-500/10 focus:border-cyan-500 outline-none text-sm font-mono bg-white shadow-sm transition-all" dir="ltr" />
                        <p className="text-[11px] text-gray-400 mt-1">2083 (SSL) أو 2082</p>
                      </div>

                      <div className="flex items-center">
                        <div className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 shadow-sm">
                          <label className="flex items-center justify-between cursor-pointer">
                            <span className="text-sm font-bold text-gray-700">{t('emailAccounts.useSSL')}</span>
                            <div className="relative">
                              <input type="checkbox" checked={hostingConfig.use_ssl}
                                onChange={(e) => setHostingConfig({...hostingConfig, use_ssl: e.target.checked})}
                                className="sr-only peer" />
                              <div className="w-11 h-6 bg-gray-200 peer-focus:ring-4 peer-focus:ring-cyan-100 rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-cyan-500 after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all after:shadow-sm"></div>
                            </div>
                          </label>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-600 mb-1.5 uppercase tracking-wide">{t('emailAccounts.cpanelUsername')}</label>
                        <input type="text" required value={hostingConfig.username}
                          onChange={(e) => setHostingConfig({...hostingConfig, username: e.target.value, cpanel_user: e.target.value})}
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-4 focus:ring-cyan-500/10 focus:border-cyan-500 outline-none text-sm font-mono bg-white shadow-sm transition-all" dir="ltr"
                          placeholder="root / admin" />
                        <p className="text-[11px] text-gray-400 mt-1">{t('emailAccounts.cpanelUserHint')}</p>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-600 mb-1.5 uppercase tracking-wide">{t('emailAccounts.domainLabel')}</label>
                        <input type="text" required value={hostingConfig.domain}
                          onChange={(e) => setHostingConfig({...hostingConfig, domain: e.target.value})}
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-4 focus:ring-cyan-500/10 focus:border-cyan-500 outline-none text-sm font-mono bg-white shadow-sm transition-all" dir="ltr"
                          placeholder="sobek.com.eg" />
                        <p className="text-[11px] text-gray-400 mt-1">الدومين الرئيسي على الاستضافة</p>
                      </div>

                      <div className="col-span-2">
                        <label className="block text-xs font-bold text-gray-600 mb-1.5 uppercase tracking-wide">{t('emailAccounts.apiToken')}</label>
                        <input type="password" required value={hostingConfig.api_token}
                          onChange={(e) => setHostingConfig({...hostingConfig, api_token: e.target.value})}
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-4 focus:ring-cyan-500/10 focus:border-cyan-500 outline-none text-sm font-mono bg-white shadow-sm transition-all tracking-widest" dir="ltr"
                          placeholder="••••••••••••••••••••••••••••••••" />
                        <p className="text-[11px] text-gray-400 mt-1">
                          {t('emailAccounts.apiTokenHint')} — cPanel → Security → Manage API Tokens → Create
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* ── Auto Sync ── */}
                  <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50/60 to-indigo-50/40 p-5">
                    <h3 className="font-black text-blue-700 mb-4 flex items-center gap-2 text-sm uppercase tracking-wider">
                      🔄 {t('emailAccounts.autoSyncTitle')}
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-white border border-gray-200 rounded-xl px-4 py-3 shadow-sm">
                        <label className="flex items-center justify-between cursor-pointer">
                          <div>
                            <p className="text-sm font-bold text-gray-700">{t('emailAccounts.enableAutoSync')}</p>
                            <p className="text-[11px] text-gray-400 mt-0.5">مزامنة تلقائية دورية مع cPanel</p>
                          </div>
                          <div className="relative mr-2">
                            <input type="checkbox" checked={hostingConfig.auto_sync_enabled}
                              onChange={(e) => setHostingConfig({...hostingConfig, auto_sync_enabled: e.target.checked})}
                              className="sr-only peer" />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:ring-4 peer-focus:ring-blue-100 rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-blue-500 after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all after:shadow-sm"></div>
                          </div>
                        </label>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-600 mb-1.5 uppercase tracking-wide">{t('emailAccounts.everyMinutes')}</label>
                        <div className="flex items-center gap-2">
                          <input type="number" min="1" max="1440" value={hostingConfig.sync_interval_minutes}
                            onChange={(e) => setHostingConfig({...hostingConfig, sync_interval_minutes: parseInt(e.target.value) || 4})}
                            className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none text-sm font-mono bg-white shadow-sm transition-all" dir="ltr" />
                          <span className="text-xs text-gray-500 whitespace-nowrap">دقيقة</span>
                        </div>
                      </div>
                    </div>
                    {hostingConfig.auto_sync_enabled && (
                      <div className="mt-3 flex items-center gap-2 text-xs text-green-700 bg-green-50 border border-green-100 rounded-xl px-3 py-2">
                        <span className="text-green-500 text-base">✅</span>
                        {t('emailAccounts.autoSyncEnabled').replace('{minutes}', hostingConfig.sync_interval_minutes)}
                      </div>
                    )}
                  </div>

                  {/* ── Alerts ── */}
                  <div className="rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50/60 to-orange-50/40 p-5">
                    <h3 className="font-black text-amber-700 mb-4 flex items-center gap-2 text-sm uppercase tracking-wider">
                      🔔 {t('emailAccounts.alertTitle')}
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-white border border-gray-200 rounded-xl px-4 py-3 shadow-sm">
                        <label className="flex items-center justify-between cursor-pointer">
                          <div>
                            <p className="text-sm font-bold text-gray-700">{t('emailAccounts.enableAlerts')}</p>
                            <p className="text-[11px] text-gray-400 mt-0.5">تنبيه لما الكوتا تكتمل</p>
                          </div>
                          <div className="relative mr-2">
                            <input type="checkbox" checked={hostingConfig.alert_enabled}
                              onChange={(e) => setHostingConfig({...hostingConfig, alert_enabled: e.target.checked})}
                              className="sr-only peer" />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:ring-4 peer-focus:ring-amber-100 rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-amber-500 after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all after:shadow-sm"></div>
                          </div>
                        </label>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-600 mb-1.5 uppercase tracking-wide">{t('emailAccounts.alertThreshold')}</label>
                        <div className="flex items-center gap-2">
                          <input type="number" min="50" max="99" value={hostingConfig.alert_threshold_percent}
                            onChange={(e) => setHostingConfig({...hostingConfig, alert_threshold_percent: parseInt(e.target.value) || 85})}
                            className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-4 focus:ring-amber-500/10 focus:border-amber-500 outline-none text-sm font-mono bg-white shadow-sm transition-all" dir="ltr" />
                          <span className="text-xs text-gray-500">%</span>
                        </div>
                      </div>
                      <div className="col-span-2">
                        <label className="block text-xs font-bold text-gray-600 mb-1.5 uppercase tracking-wide">{t('emailAccounts.alertEmail')}</label>
                        <input type="email" value={hostingConfig.alert_email}
                          onChange={(e) => setHostingConfig({...hostingConfig, alert_email: e.target.value})}
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-4 focus:ring-amber-500/10 focus:border-amber-500 outline-none text-sm bg-white shadow-sm transition-all" dir="ltr"
                          placeholder="admin@company.com" />
                        <p className="text-[11px] text-gray-400 mt-1">{t('emailAccounts.alertEmailHint')}</p>
                      </div>
                    </div>
                    {hostingConfig.alert_enabled && (
                      <div className="mt-3 flex items-center gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2">
                        <span className="text-amber-500 text-base">⚠️</span>
                        {t('emailAccounts.alertThresholdMsg').replace('{percent}', hostingConfig.alert_threshold_percent)}
                      </div>
                    )}
                  </div>

                </div>

                {/* Footer */}
                <div className="flex items-center justify-between px-7 py-4 border-t bg-gray-50/80 flex-shrink-0">
                  <button type="button" onClick={handleTestConnection} disabled={testingConnection}
                    className="px-5 py-2.5 border border-cyan-300 text-cyan-700 rounded-xl hover:bg-cyan-50 disabled:opacity-50 flex items-center gap-2 text-sm font-bold transition-all">
                    {testingConnection
                      ? <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg> جاري الاختبار...</>
                      : <><span>🔌</span> {t('emailAccounts.testConnection')}</>}
                  </button>
                  <div className="flex gap-3">
                    <button type="button" onClick={() => setShowConfigModal(false)}
                      className="px-6 py-2.5 border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-100 text-sm font-bold transition-all">
                      {t('emailAccounts.cancel')}
                    </button>
                    <button type="submit"
                      className="px-6 py-2.5 bg-gradient-to-l from-cyan-600 to-teal-600 text-white rounded-xl hover:from-cyan-700 hover:to-teal-700 text-sm font-bold shadow-lg shadow-cyan-200 transition-all active:scale-95 flex items-center gap-2">
                      <span>💾</span> {t('emailAccounts.save')}
                    </button>
                  </div>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Sync Logs Modal ─── */}
      <AnimatePresence>
        {showSyncLogs && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-lg p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto">
              <h2 className="text-xl font-bold mb-4">📋 {t('emailAccounts.syncLogsTitle')}</h2>
              {syncLogs.length === 0 ? (
                <p className="text-center py-8 text-gray-400">{t('emailAccounts.noSyncLogs')}</p>
              ) : (
                <div className="space-y-3">
                  {syncLogs.map(log => (
                    <div key={log.id} className={`p-3 rounded-lg border text-sm ${
                      log.status === 'success' ? 'border-green-200 bg-green-50' :
                      log.status === 'error' ? 'border-red-200 bg-red-50' :
                      'border-yellow-200 bg-yellow-50'
                    }`}>
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="font-medium">
                            {log.status === 'success' ? '✅' : log.status === 'error' ? '❌' : log.status === 'sent' ? '📧' : '⚠️'}
                            {log.sync_type === 'auto_sync' ? ' 🔄 ' : log.sync_type === 'disk_alert' ? ' 🔔 ' : ' '}
                            {log.message}
                          </span>
                          {log.total_found > 0 && (
                            <div className="text-xs text-gray-500 mt-1">
                              {t('emailAccounts.logTotal')} {log.total_found} | {t('emailAccounts.logNew')} {log.new_count} | {t('emailAccounts.logUpdated')} {log.updated_count} | {t('emailAccounts.logErrors')} {log.error_count}
                            </div>
                          )}
                        </div>
                        <span className="text-xs text-gray-400 whitespace-nowrap mr-2">
                          {new Date(log.created_at).toLocaleString(locale)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex justify-end mt-4">
                <button onClick={() => setShowSyncLogs(false)} className="px-6 py-2 border rounded-lg">{t('emailAccounts.close')}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showDeleteModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => { setShowDeleteModal(false); setDeleteTargetId(null); }}>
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
                  <h3 className="text-lg font-bold text-gray-900">{t('emailAccounts.deleteTitle')}</h3>
                  <p className="text-sm text-gray-500 mt-1">{t('emailAccounts.deleteConfirm')}</p>
                </div>
                <div className="flex gap-3 w-full">
                  <button onClick={() => { setShowDeleteModal(false); setDeleteTargetId(null); }}
                    className="flex-1 px-4 py-2.5 border border-gray-300 rounded-xl text-gray-600 hover:bg-gray-50 font-medium">
                    {t('emailAccounts.cancelDelete')}
                  </button>
                  <button onClick={confirmDelete}
                    className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-xl hover:bg-red-700 font-medium">
                    {t('emailAccounts.yesDelete')}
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

export default EmailAccounts;

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast, Toaster } from 'react-hot-toast';
import { apiGet, apiPut, apiPost } from '../utils/api';
import { useLang } from '../contexts/LanguageContext';
import {
  FiSettings, FiImage, FiClock, FiShield, FiAlertTriangle,
  FiCheckCircle, FiUsers, FiSave, FiRefreshCw, FiZap,
  FiTrendingUp, FiTarget, FiArrowUp, FiBell, FiMonitor, FiLock,
  FiServer, FiTrash2, FiEdit2, FiPlus,
  FiGlobe, FiDatabase, FiUser, FiFilter, FiPlay, FiChevronDown, FiWifi
} from 'react-icons/fi';

// Toggle Switch Component
const Toggle = ({ checked, onChange, color = 'indigo' }) => {
  const colors = {
    indigo: 'peer-checked:bg-indigo-500', orange: 'peer-checked:bg-orange-500',
    purple: 'peer-checked:bg-purple-500', amber: 'peer-checked:bg-amber-500',
    red: 'peer-checked:bg-red-500', slate: 'peer-checked:bg-slate-600',
    emerald: 'peer-checked:bg-emerald-500', rose: 'peer-checked:bg-rose-500',
  };
  return (
    <label className="relative inline-flex items-center cursor-pointer">
      <input type="checkbox" className="sr-only peer" checked={!!checked} onChange={e => onChange(e.target.checked)} />
      <div className={`w-10 h-5 bg-slate-200 ${colors[color]} rounded-full transition-colors peer-checked:after:translate-x-5 after:absolute after:top-0.5 after:right-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-transform`} />
    </label>
  );
};

const API_URL = `/api`;

export default function Settings() {
  const { t, lang } = useLang();
  const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
  const [activeTab, setActiveTab] = useState('company');
  const [logoInfo, setLogoInfo] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);

  // SLA State
  const [slaPolicies, setSlaPolicies] = useState([]);
  const [slaStats, setSlaStats] = useState(null);
  const [itUsers, setItUsers] = useState([]);
  const [slaLoading, setSlaLoading] = useState(false);
  const [savingPolicy, setSavingPolicy] = useState(null);
  const [showDeleteLogoModal, setShowDeleteLogoModal] = useState(false);

  // AD Alert Settings State
  const [alertSettings, setAlertSettings] = useState({});
  const [alertLoading, setAlertLoading] = useState(false);
  const [alertSaving, setAlertSaving] = useState(false);

  // Switch email-alerts toggle (feature ON/OFF lives here centrally)
  const [switchAlertEmail, setSwitchAlertEmail] = useState(true);
  const [printerAlertEmail, setPrinterAlertEmail] = useState(true);

  // Notification Preferences State
  const [notifPrefs, setNotifPrefs] = useState({
    license_expiry: true, warranty_expiry: true, contract_expiry: true,
    sla_breach: true, server_health: true, email_quota: true,
    expiry_days_before: 30,
  });
  const [notifSaving, setNotifSaving] = useState(false);

  // Security State
  const [securitySettings, setSecuritySettings] = useState({
    min_password_length: 8, require_uppercase: true, require_numbers: true,
    require_special_chars: false, session_timeout_minutes: 480, max_login_attempts: 5,
  });
  const [securitySaving, setSecuritySaving] = useState(false);

  // AD Config State
  const [adConfig, setAdConfig] = useState({
    domain_name: '', server_url: '', base_dn: '', bind_dn: '', bind_password: '',
    search_filter: '(&(objectClass=user)(objectCategory=person))',
    use_ssl: false, port: 389, sync_interval_minutes: 60,
    auto_sync_enabled: false, auto_create_users: false,
    default_role: 'user', sync_employees: true,
    users_ou: '', default_groups: ''
  });
  const [adConfigured, setAdConfigured] = useState(false);
  const [adTesting, setAdTesting] = useState(false);
  const [adSaving, setAdSaving] = useState(false);
  const [adOusList, setAdOusList] = useState([]);
  const [adGroupsList, setAdGroupsList] = useState([]);
  const [fetchingOUs, setFetchingOUs] = useState(false);
  const [fetchingGroups, setFetchingGroups] = useState(false);

  // Proxmox State
  const [proxmoxConfigs, setProxmoxConfigs] = useState([]);
  const [proxmoxThresholds, setProxmoxThresholds] = useState([]);
  const [showProxmoxConfigModal, setShowProxmoxConfigModal] = useState(false);
  const [editProxmoxConfig, setEditProxmoxConfig] = useState(null);
  const [proxmoxForm, setProxmoxForm] = useState({ host: '', port: 8006, token_id: '', token_secret: '', node_name: '', verify_ssl: false, label: 'Proxmox Server' });
  const [proxmoxTesting, setProxmoxTesting] = useState(false);
  const [proxmoxTestResult, setProxmoxTestResult] = useState(null);
  const [showDeleteProxmoxModal, setShowDeleteProxmoxModal] = useState(false);
  const [deleteProxmoxId, setDeleteProxmoxId] = useState(null);
  const [proxmoxThresholdMetrics, setProxmoxThresholdMetrics] = useState([]);
  const [proxmoxThresholdSaving, setProxmoxThresholdSaving] = useState(false);

  // Omada State
  const [omadaConfig, setOmadaConfig] = useState(null);
  const [omadaForm, setOmadaForm] = useState({ controller_url: '', client_id: '', client_secret: '' });
  const [omadaSaving, setOmadaSaving] = useState(false);
  const [omadaTesting, setOmadaTesting] = useState(false);
  const [omadaTestResult, setOmadaTestResult] = useState(null);
  const [omadaSites, setOmadaSites] = useState([]);

  const isSuperAdmin = () => {
    try { const u = JSON.parse(localStorage.getItem('user')); return u?.role === 'super_admin'; } catch { return false; }
  };

  useEffect(() => { fetchLogoInfo(); }, []);

  useEffect(() => {
    if (activeTab === 'sla') fetchSLAData();
    if (activeTab === 'alerts') { fetchAlertSettings(); fetchSwitchAlertEmail(); fetchPrinterAlertEmail(); }
    if (activeTab === 'notifications') fetchNotifPrefs();
    if (activeTab === 'security') fetchSecuritySettings();
    if (activeTab === 'ad_config') fetchAdConfig();
    if (activeTab === 'proxmox') { fetchProxmoxConfigs(); fetchProxmoxThresholds(); }
    if (activeTab === 'omada') fetchOmadaConfig();
    if (activeTab === 'omada') fetchOmadaConfig();
  }, [activeTab]);

  const fetchSLAData = async () => {
    setSlaLoading(true);
    try {
      const [policies, stats, users] = await Promise.all([
        apiGet('/sla/policies'),
        apiGet('/sla/stats'),
        apiGet('/tickets/it-users')
      ]);
      setSlaPolicies(policies);
      setSlaStats(stats);
      setItUsers(users);
    } catch (err) {
      console.error('Error fetching SLA data:', err);
      toast.error(t('settings.sla_fetch_error'));
    } finally {
      setSlaLoading(false);
    }
  };

  const updatePolicy = async (id, updates) => {
    setSavingPolicy(id);
    try {
      await apiPut(`/sla/policies/${id}`, updates);
      toast.success(t('settings.sla_policy_updated'));
      fetchSLAData();
    } catch (err) {
      toast.error(t('settings.sla_policy_update_error'));
    } finally {
      setSavingPolicy(null);
    }
  };

  const fetchLogoInfo = async () => {
    try {
      const res = await fetch(`${API_URL}/logo/info`, { credentials: 'include', headers: { 'Content-Type': 'application/json' } });
      const data = await res.json();
      setLogoInfo(data);
      
      if (data.exists) {
        setPreviewUrl(`${API_URL.replace('/api', '')}${data.path}?t=${Date.now()}`);
      }
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error(t('settings.select_image_only'));
      return;
    }

    // Validate file size (2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast.error(t('settings.image_too_large'));
      return;
    }

    // Upload
    const formData = new FormData();
    formData.append('logo', file);

    try {
      setUploading(true);
      const res = await fetch(`${API_URL}/logo/upload`, {
        method: 'POST',
        credentials: 'include',
        body: formData
      });

      if (res.ok) {
        toast.success(t('settings.logo_uploaded'));
        fetchLogoInfo();
      } else {
        toast.error(t('settings.logo_upload_failed'));
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error(t('settings.logo_upload_error'));
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = () => {
    setShowDeleteLogoModal(true);
  };

  const confirmDeleteLogo = async () => {
    try {
      const res = await fetch(`${API_URL}/logo`, { method: 'DELETE', credentials: 'include' });
      if (res.ok) { toast.success(t('settings.logo_deleted')); setPreviewUrl(null); fetchLogoInfo(); }
      else toast.error(t('settings.logo_delete_failed'));
    } catch (error) { console.error('Error:', error); toast.error(t('settings.logo_delete_error')); }
    finally { setShowDeleteLogoModal(false); }
  };

  // AD Alert Settings handlers
  const fetchAlertSettings = async () => {
    setAlertLoading(true);
    try { const data = await apiGet('/ad/computers/alert-settings'); setAlertSettings(data); }
    catch { /* silent */ }
    finally { setAlertLoading(false); }
  };

  const saveAlertSettings = async () => {
    setAlertSaving(true);
    try { await apiPut('/ad/computers/alert-settings', alertSettings); toast.success(t('settings.alert_saved')); }
    catch { toast.error(t('settings.alert_save_error')); }
    finally { setAlertSaving(false); }
  };

  const updateAlertToggle = async (key, value) => {
    const updated = { ...alertSettings, [key]: value };
    setAlertSettings(updated);
    try {
      await apiPut('/ad/computers/alert-settings', updated);
      toast.success(t('settings.alert_saved'));
    } catch {
      toast.error(t('settings.alert_save_error'));
      setAlertSettings(s => ({ ...s, [key]: !value })); // revert on error
    }
  };

  const fetchSwitchAlertEmail = async () => {
    try { const d = await apiGet('/switches/notify-settings'); setSwitchAlertEmail(!!d.switch_alerts_email); }
    catch { /* silent */ }
  };

  const toggleSwitchAlertEmail = async (value) => {
    setSwitchAlertEmail(value);
    try {
      await apiPut('/switches/notify-settings', { switch_alerts_email: value });
      toast.success(t('settings.alert_saved'));
    } catch {
      toast.error(t('settings.alert_save_error'));
      setSwitchAlertEmail(!value);
    }
  };

  const fetchPrinterAlertEmail = async () => {
    try { const d = await apiGet('/ad/computers/alert-settings'); setPrinterAlertEmail(d.printer_alerts_email !== false); }
    catch { /* silent */ }
  };

  const togglePrinterAlertEmail = async (value) => {
    setPrinterAlertEmail(value);
    try {
      await apiPut('/ad/computers/alert-settings', { ...alertSettings, printer_alerts_email: value });
      setAlertSettings(s => ({ ...s, printer_alerts_email: value }));
      toast.success(t('settings.alert_saved'));
    } catch {
      toast.error(t('settings.alert_save_error'));
      setPrinterAlertEmail(!value);
    }
  };

  // Notification Preferences handlers
  const fetchNotifPrefs = async () => {
    try {
      const data = await apiGet('/settings/notifications');
      if (data && Object.keys(data).length) setNotifPrefs(data);
    } catch { /* use defaults */ }
  };

  const saveNotifPrefs = async () => {
    setNotifSaving(true);
    try {
      await apiPut('/settings/notifications', notifPrefs);
      toast.success(t('settings.notif_saved'));
    } catch { toast.error(t('settings.alert_save_error')); }
    finally { setNotifSaving(false); }
  };

  // Security Settings handlers
  const fetchSecuritySettings = async () => {
    try {
      const data = await apiGet('/settings/security');
      if (data && Object.keys(data).length) setSecuritySettings(data);
    } catch { /* use defaults */ }
  };

  const saveSecuritySettings = async () => {
    setSecuritySaving(true);
    try {
      await apiPut('/settings/security', securitySettings);
      toast.success(t('settings.security_saved'));
    } catch (err) {
      const msg = err?.response?.data?.error || t('settings.alert_save_error');
      toast.error(msg);
    }
    finally { setSecuritySaving(false); }
  };

  // AD Config handlers
  const fetchAdConfig = async () => {
    try {
      const data = await apiGet('/ad/config');
      setAdConfigured(data.configured);
      if (data.config) setAdConfig(data.config);
    } catch (e) { /* not configured yet */ }
  };

  const handleSaveAdConfig = async () => {
    if (!adConfig.domain_name || !adConfig.server_url || !adConfig.base_dn || !adConfig.bind_dn) {
      toast.error(t('settings.ad_fill_required'));
      return;
    }
    setAdSaving(true);
    try {
      await apiPost('/ad/config', adConfig);
      toast.success(t('settings.ad_config_saved'));
      setAdConfigured(true);
    } catch (e) {
      toast.error(e.message || t('settings.ad_config_error'));
    } finally { setAdSaving(false); }
  };

  const handleTestAdConnection = async () => {
    setAdTesting(true);
    try {
      const data = await apiPost('/ad/test-connection', adConfig);
      toast.success(data.message, { duration: 5000 });
    } catch (e) {
      toast.error(e.message || t('settings.ad_connection_failed'), { duration: 5000 });
    } finally { setAdTesting(false); }
  };

  const handleFetchOUs = async () => {
    setFetchingOUs(true);
    try {
      const data = await apiGet('/ad/fetch-ous');
      setAdOusList(data.ous || []);
      toast.success(t('settings.ad_fetched_ous').replace('{count}', data.count));
    } catch (e) {
      toast.error(e.message || t('settings.ad_error_fetch_ous'));
    } finally { setFetchingOUs(false); }
  };

  const handleFetchGroups = async () => {
    setFetchingGroups(true);
    try {
      const data = await apiGet('/ad/fetch-groups');
      setAdGroupsList(data.groups || []);
      toast.success(t('settings.ad_fetched_groups').replace('{count}', data.count));
    } catch (e) {
      toast.error(e.message || t('settings.ad_error_fetch_groups'));
    } finally { setFetchingGroups(false); }
  };

  // Proxmox handlers
  const authHeaders = () => ({ 'Content-Type': 'application/json' });

  const fetchProxmoxConfigs = async () => {
    try {
      const res = await fetch(`${API_URL}/proxmox/config`, { credentials: 'include', headers: authHeaders() });
      if (res.ok) setProxmoxConfigs(await res.json());
    } catch (e) { console.error(e); }
  };

  const fetchProxmoxThresholds = async () => {
    try {
      const res = await fetch(`${API_URL}/proxmox/thresholds`, { credentials: 'include', headers: authHeaders() });
      if (res.ok) {
        const data = await res.json();
        setProxmoxThresholds(data);
        initThresholdMetrics(data);
      }
    } catch (e) { console.error(e); }
  };

  const defaultThresholdMetrics = [
    { metric: 'cpu', labelKey: 'settings.proxmox_node_cpu', warning: 80, critical: 95, enabled: true },
    { metric: 'memory', labelKey: 'settings.proxmox_node_memory', warning: 80, critical: 95, enabled: true },
    { metric: 'disk', labelKey: 'settings.proxmox_node_disk', warning: 85, critical: 95, enabled: true },
    { metric: 'guest_cpu', labelKey: 'settings.proxmox_guest_cpu', warning: 85, critical: 95, enabled: false },
    { metric: 'guest_memory', labelKey: 'settings.proxmox_guest_memory', warning: 85, critical: 95, enabled: false },
  ];

  const initThresholdMetrics = (thresholds) => {
    setProxmoxThresholdMetrics(
      defaultThresholdMetrics.map(d => {
        const existing = thresholds.find(th => th.metric === d.metric);
        return existing
          ? { ...d, warning: parseFloat(existing.warning_threshold), critical: parseFloat(existing.critical_threshold), enabled: existing.enabled }
          : d;
      })
    );
  };

  const openProxmoxConfigModal = (config = null) => {
    setEditProxmoxConfig(config);
    setProxmoxForm(config
      ? { ...config, token_secret: '' }
      : { host: '', port: 8006, token_id: '', token_secret: '', node_name: '', verify_ssl: false, label: 'Proxmox Server' }
    );
    setProxmoxTestResult(null);
    setShowProxmoxConfigModal(true);
  };

  const handleProxmoxTest = async () => {
    setProxmoxTesting(true); setProxmoxTestResult(null);
    try {
      const res = await fetch(`${API_URL}/proxmox/test-connection`, { method: 'POST', credentials: 'include', headers: authHeaders(), body: JSON.stringify(proxmoxForm) });
      setProxmoxTestResult(await res.json());
    } catch (e) { setProxmoxTestResult({ success: false, error: e.message }); }
    finally { setProxmoxTesting(false); }
  };

  const handleSaveProxmoxConfig = async () => {
    try {
      const url = editProxmoxConfig ? `${API_URL}/proxmox/config/${editProxmoxConfig.id}` : `${API_URL}/proxmox/config`;
      const method = editProxmoxConfig ? 'PUT' : 'POST';
      const res = await fetch(url, { method, credentials: 'include', headers: authHeaders(), body: JSON.stringify(proxmoxForm) });
      if (res.ok) { toast.success(t('settings.proxmox_config_saved')); setShowProxmoxConfigModal(false); setEditProxmoxConfig(null); fetchProxmoxConfigs(); }
      else { const err = await res.json(); toast.error(err.error); }
    } catch (e) { toast.error(e.message); }
  };

  const confirmDeleteProxmoxConfig = async () => {
    try {
      await fetch(`${API_URL}/proxmox/config/${deleteProxmoxId}`, { method: 'DELETE', credentials: 'include', headers: authHeaders() });
      fetchProxmoxConfigs();
      toast.success(t('settings.proxmox_config_deleted'));
    } catch (e) { toast.error(e.message); }
    finally { setShowDeleteProxmoxModal(false); setDeleteProxmoxId(null); }
  };

  const handleSaveProxmoxThresholds = async () => {
    setProxmoxThresholdSaving(true);
    try {
      const res = await fetch(`${API_URL}/proxmox/thresholds`, {
        method: 'POST', credentials: 'include', headers: authHeaders(),
        body: JSON.stringify({ metrics: proxmoxThresholdMetrics })
      });
      if (res.ok) { toast.success(t('settings.proxmox_thresholds_saved')); fetchProxmoxThresholds(); }
      else { toast.error((await res.json()).error); }
    } catch (e) { toast.error(e.message); }
    finally { setProxmoxThresholdSaving(false); }
  };

  // ── Omada handlers ──
  const fetchOmadaConfig = async () => {
    try {
      const data = await apiGet('/omada/config');
      if (data.config) {
        setOmadaConfig(data.config);
        setOmadaForm(f => ({ ...f, controller_url: data.config.controller_url || '', client_id: data.config.client_id || '' }));
      }
    } catch (e) { console.error(e); }
  };

  const saveOmadaConfig = async () => {
    setOmadaSaving(true);
    try {
      await apiPut('/omada/config', omadaForm);
      toast.success(t('settings.omada_saved'));
      fetchOmadaConfig();
    } catch (e) { toast.error(e.message || t('settings.omada_save_error')); }
    finally { setOmadaSaving(false); }
  };

  const testOmadaConnection = async () => {
    setOmadaTesting(true);
    setOmadaTestResult(null);
    try {
      const data = await apiPost('/omada/test-connection', omadaForm);
      setOmadaTestResult({ success: true, message: data.message, sites: data.sites });
      setOmadaSites(data.sites || []);
    } catch (err) {
      setOmadaTestResult({ success: false, message: err.message || t('settings.omada_test_failed') });
    }
    finally { setOmadaTesting(false); }
  };

  const formatMinutes = (mins) => {
    if (!mins || mins <= 0) return '—';
    if (mins < 60) return t('settings.minutes_label').replace('{mins}', mins);
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (m === 0) return t('settings.hours_label').replace('{h}', h);
    return t('settings.hours_minutes_label').replace('{h}', h).replace('{m}', m);
  };

  const priorityConfig = {
    urgent: { key: 'priority_urgent', color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200', icon: '🔴' },
    high:   { key: 'priority_high', color: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-200', icon: '🟠' },
    medium: { key: 'priority_medium', color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-200', icon: '🔵' },
    low:    { key: 'priority_low', color: 'text-gray-600', bg: 'bg-gray-50', border: 'border-gray-200', icon: '⚪' },
  };

  const tabs = [
    { id: 'company', label: t('settings.tab_company'), icon: FiImage, color: 'text-purple-500' },
    { id: 'sla', label: t('settings.tab_sla'), icon: FiShield, color: 'text-indigo-500' },
    { id: 'alerts', label: t('settings.tab_alerts'), icon: FiMonitor, color: 'text-orange-500' },
    { id: 'ad_config', label: t('settings.tab_ad_config'), icon: FiGlobe, color: 'text-blue-500' },
    { id: 'proxmox', label: t('settings.tab_proxmox'), icon: FiServer, color: 'text-cyan-500' },
    { id: 'omada', label: t('settings.tab_omada'), icon: FiWifi, color: 'text-teal-500' },
    { id: 'notifications', label: t('settings.tab_notifications'), icon: FiBell, color: 'text-rose-500' },,
    { id: 'security', label: t('settings.tab_security'), icon: FiLock, color: 'text-emerald-500' },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <Toaster position="top-center" />
      
      {/* Page Header */}
      <div className="mb-8">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/25">
            <FiSettings className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-gray-800">{t('settings.page_title')}</h1>
            <p className="text-gray-500 text-sm mt-0.5">{t('settings.page_subtitle')}</p>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-1.5 mb-8 bg-white rounded-2xl p-2 shadow-sm border border-gray-100 overflow-x-auto">
        {tabs.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold transition-all whitespace-nowrap ${
                isActive
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/25'
                  : 'text-gray-500 hover:bg-gray-50 hover:text-gray-700'
              }`}
            >
              <Icon size={16} className={isActive ? 'text-white' : tab.color} />
              {tab.label}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {/* ═══════════════════ COMPANY INFO TAB ═══════════════════ */}
        {activeTab === 'company' && (
          <motion.div
            key="company"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="flex items-center gap-3 p-6 pb-4 border-b border-gray-100">
              <div className="w-11 h-11 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
                <FiImage className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-gray-800">{t('settings.company_logo')}</h2>
                <p className="text-xs text-gray-500">{t('settings.logo_appears_in_pdf')}</p>
              </div>
            </div>

            <div className="p-6 grid md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-3">{t('settings.preview')}</h3>
                <div className="border-2 border-dashed border-gray-200 rounded-xl p-6 bg-gray-50/50 flex items-center justify-center min-h-[200px]">
                  {previewUrl ? (
                    <img src={previewUrl} alt="Company Logo" className="max-w-full max-h-[180px] object-contain" />
                  ) : (
                    <div className="text-center text-gray-400">
                      <FiImage className="w-14 h-14 mx-auto mb-2 opacity-40" />
                      <p className="text-sm">{t('settings.no_logo')}</p>
                    </div>
                  )}
                </div>
                {logoInfo?.exists && (
                  <div className="mt-3 text-xs text-gray-500 space-y-1">
                    <p>📁 {t('settings.file_size')} {(logoInfo.size / 1024).toFixed(2)} KB</p>
                    <p>📅 {t('settings.last_modified')} {new Date(logoInfo.modified).toLocaleString(locale)}</p>
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-3">{t('settings.upload_new_logo')}</h3>
                <div className="space-y-4">
                  <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-sm text-blue-800">
                    <p className="font-semibold mb-1">💡 {t('settings.tips')}</p>
                    <ul className="list-disc list-inside space-y-1 text-xs">
                      <li>{t('settings.max_size_2mb')}</li>
                      <li>{t('settings.supported_formats')}</li>
                      <li>{t('settings.recommended_dimensions')}</li>
                    </ul>
                  </div>
                  <label className="block">
                    <input type="file" accept="image/*" onChange={handleFileSelect} disabled={uploading} className="hidden" />
                    <div className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                      uploading ? 'border-gray-300 bg-gray-50 cursor-not-allowed' : 'border-indigo-300 bg-indigo-50/50 hover:bg-indigo-50'
                    }`}>
                      {uploading ? (
                        <div className="flex items-center justify-center gap-2">
                          <FiRefreshCw className="animate-spin text-indigo-600" />
                          <span className="text-indigo-600 font-medium">{t('settings.uploading')}</span>
                        </div>
                      ) : (
                        <>
                          <FiImage className="w-10 h-10 mx-auto mb-2 text-indigo-500" />
                          <p className="text-indigo-600 font-semibold text-sm">{t('settings.click_to_select')}</p>
                        </>
                      )}
                    </div>
                  </label>
                  {previewUrl && (
                    <button onClick={handleDelete} className="w-full py-2.5 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition font-medium flex items-center justify-center gap-2 text-sm border border-red-100">
                      {t('settings.delete_logo')}
                    </button>
                  )}
                </div>
              </div>
            </div>
            </div>
          </motion.div>
        )}

        {/* ═══════════════════ SLA TAB ═══════════════════ */}
        {activeTab === 'sla' && (
          <motion.div
            key="sla"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            {slaLoading ? (
              <div className="bg-white rounded-2xl shadow-sm p-12 text-center border border-gray-100">
                <FiRefreshCw className="w-8 h-8 mx-auto mb-3 text-indigo-500 animate-spin" />
                <p className="text-gray-500">{t('settings.sla_loading')}</p>
              </div>
            ) : (
              <>
                {/* SLA Overview Cards */}
                {slaStats && (
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0 }}
                      className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                      <div className="flex items-center justify-between mb-3">
                        <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                          <FiCheckCircle className="text-emerald-600" size={20} />
                        </div>
                        <span className="text-2xl font-black text-emerald-600">{slaStats.compliance.response_rate}%</span>
                      </div>
                      <p className="text-sm font-bold text-gray-700">{t('settings.response_compliance')}</p>
                      <p className="text-xs text-gray-400 mt-1">{t('settings.response_compliance_desc')}</p>
                    </motion.div>

                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
                      className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                      <div className="flex items-center justify-between mb-3">
                        <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                          <FiTarget className="text-blue-600" size={20} />
                        </div>
                        <span className="text-2xl font-black text-blue-600">{slaStats.compliance.resolution_rate}%</span>
                      </div>
                      <p className="text-sm font-bold text-gray-700">{t('settings.resolution_compliance')}</p>
                      <p className="text-xs text-gray-400 mt-1">{t('settings.resolution_compliance_desc')}</p>
                    </motion.div>

                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
                      className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                      <div className="flex items-center justify-between mb-3">
                        <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                          <FiAlertTriangle className="text-red-600" size={20} />
                        </div>
                        <span className="text-2xl font-black text-red-600">{slaStats.compliance.total_breaches}</span>
                      </div>
                      <p className="text-sm font-bold text-gray-700">{t('settings.total_breaches')}</p>
                      <p className="text-xs text-gray-400 mt-1">{t('settings.breaches_detail').replace('{response}', slaStats.compliance.response_breaches).replace('{resolution}', slaStats.compliance.resolution_breaches)}</p>
                    </motion.div>

                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
                      className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                      <div className="flex items-center justify-between mb-3">
                        <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                          <FiArrowUp className="text-amber-600" size={20} />
                        </div>
                        <span className="text-2xl font-black text-amber-600">{slaStats.compliance.escalated}</span>
                      </div>
                      <p className="text-sm font-bold text-gray-700">{t('settings.escalations')}</p>
                      <p className="text-xs text-gray-400 mt-1">{t('settings.auto_escalated')}</p>
                    </motion.div>
                  </div>
                )}

                {/* Average Times */}
                {slaStats?.avg_times && (
                  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                    <h3 className="text-base font-bold text-gray-700 mb-4 flex items-center gap-2">
                      <FiTrendingUp className="text-indigo-500" /> {t('settings.avg_times')}
                    </h3>
                    <div className="grid grid-cols-2 gap-6">
                      <div className="bg-indigo-50 rounded-lg p-4 text-center">
                        <p className="text-xs text-indigo-500 font-bold mb-1">{t('settings.avg_response_time')}</p>
                        <p className="text-xl font-black text-indigo-700">
                          {formatMinutes(slaStats.avg_times.avg_response_minutes)}
                        </p>
                      </div>
                      <div className="bg-purple-50 rounded-lg p-4 text-center">
                        <p className="text-xs text-purple-500 font-bold mb-1">{t('settings.avg_resolution_time')}</p>
                        <p className="text-xl font-black text-purple-700">
                          {formatMinutes(slaStats.avg_times.avg_resolution_minutes)}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* SLA Policies Configuration */}
                <div className="bg-white rounded-xl shadow-lg p-6">
                  <div className="flex items-center justify-between mb-6 pb-4 border-b">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center">
                        <FiShield className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-gray-800">{t('settings.sla_policies')}</h2>
                        <p className="text-sm text-gray-500">{t('settings.sla_policies_desc')}</p>
                      </div>
                    </div>
                    <button onClick={fetchSLAData} className="text-indigo-500 hover:bg-indigo-50 p-2 rounded-lg transition">
                      <FiRefreshCw size={18} />
                    </button>
                  </div>

                  <div className="space-y-4">
                    {slaPolicies.map((policy) => {
                      const config = priorityConfig[policy.priority] || priorityConfig.medium;
                      return (
                        <SLAPolicyCard
                          key={policy.id}
                          policy={policy}
                          config={config}
                          itUsers={itUsers}
                          saving={savingPolicy === policy.id}
                          onSave={(updates) => updatePolicy(policy.id, updates)}
                          formatMinutes={formatMinutes}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* At Risk Tickets */}
                {slaStats?.at_risk?.length > 0 && (
                  <div className="bg-white rounded-xl shadow-sm border border-red-100 p-6">
                    <h3 className="text-base font-bold text-red-700 mb-4 flex items-center gap-2">
                      <FiAlertTriangle className="text-red-500" /> {t('settings.at_risk_tickets')} ({slaStats.at_risk.length})
                    </h3>
                    <div className="space-y-3">
                      {slaStats.at_risk.map(ticket => (
                        <div key={ticket.id} className="flex items-center justify-between bg-red-50 border border-red-100 rounded-lg p-3">
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-mono text-red-500 font-bold">{ticket.ticket_number}</span>
                            <span className="text-sm font-bold text-gray-800 truncate max-w-[200px]">{ticket.title}</span>
                            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${priorityConfig[ticket.priority]?.bg || 'bg-gray-100'} ${priorityConfig[ticket.priority]?.color || 'text-gray-600'}`}>
                              {t(`settings.${priorityConfig[ticket.priority]?.key}`)}
                            </span>
                          </div>
                          <div className="text-xs font-bold text-red-600">
                            {ticket.response_minutes_left != null && ticket.response_minutes_left > 0
                              ? t('settings.response_left').replace('{time}', formatMinutes(Math.round(ticket.response_minutes_left)))
                              : ticket.resolution_minutes_left != null && ticket.resolution_minutes_left > 0
                              ? t('settings.resolution_left').replace('{time}', formatMinutes(Math.round(ticket.resolution_minutes_left)))
                              : t('settings.expired')}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Recent Breaches */}
                {slaStats?.recent_breaches?.length > 0 && (
                  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                    <h3 className="text-base font-bold text-gray-700 mb-4 flex items-center gap-2">
                      <FiClock className="text-gray-500" /> {t('settings.recent_breaches')}
                    </h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-gray-500 text-xs border-b">
                            <th className="text-start py-2 px-3">{t('settings.th_ticket')}</th>
                            <th className="text-start py-2 px-3">{t('settings.th_type')}</th>
                            <th className="text-start py-2 px-3">{t('settings.th_target')}</th>
                            <th className="text-start py-2 px-3">{t('settings.th_actual')}</th>
                            <th className="text-start py-2 px-3">{t('settings.th_date')}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {slaStats.recent_breaches.slice(0, 10).map(breach => (
                            <tr key={breach.id} className="border-b border-gray-50 hover:bg-gray-50">
                              <td className="py-2 px-3 font-mono text-xs font-bold text-indigo-600">{breach.ticket_number}</td>
                              <td className="py-2 px-3">
                                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                                  breach.breach_type === 'response' ? 'bg-orange-100 text-orange-700' : 'bg-red-100 text-red-700'
                                }`}>
                                  {breach.breach_type === 'response' ? t('settings.breach_response') : t('settings.breach_resolution')}
                                </span>
                              </td>
                              <td className="py-2 px-3 text-gray-600">{formatMinutes(breach.target_minutes)}</td>
                              <td className="py-2 px-3 text-red-600 font-bold">{formatMinutes(breach.actual_minutes)}</td>
                              <td className="py-2 px-3 text-gray-400 text-xs">{new Date(breach.breached_at).toLocaleString(locale)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            )}
          </motion.div>
        )}

        {/* ═══════════════════ AD ALERTS TAB ═══════════════════ */}
        {activeTab === 'alerts' && (
          <motion.div key="alerts" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-6">
            {alertLoading ? (
              <div className="bg-white rounded-2xl shadow-sm p-12 text-center border border-gray-100">
                <FiRefreshCw className="w-8 h-8 mx-auto mb-3 text-orange-500 animate-spin" />
                <p className="text-gray-500">{t('settings.alerts_loading')}</p>
              </div>
            ) : (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="flex items-center gap-3 p-6 pb-4 border-b border-gray-100">
                  <div className="w-11 h-11 bg-gradient-to-br from-orange-500 to-amber-500 rounded-xl flex items-center justify-center">
                    <FiMonitor className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-gray-800">{t('settings.alert_title')}</h2>
                    <p className="text-xs text-gray-500">{t('settings.alert_subtitle')}</p>
                  </div>
                </div>
                <div className="p-6 space-y-5">
                  {/* Email Alerts */}
                  <div className="bg-blue-50 rounded-xl p-5 border border-blue-100">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">📧</span>
                        <span className="font-bold text-slate-800">{t('settings.alert_email')}</span>
                      </div>
                      <Toggle checked={alertSettings.email_alerts_enabled} onChange={v => updateAlertToggle('email_alerts_enabled', v)} color="indigo" />
                    </div>
                    {alertSettings.email_alerts_enabled && (
                      <div className="mt-3">
                        <label className="text-xs font-semibold text-slate-600 block mb-1.5">{t('settings.alert_recipients')}</label>
                        <input type="text" value={alertSettings.email_recipients || ''} onChange={e => setAlertSettings(s => ({ ...s, email_recipients: e.target.value }))}
                          placeholder="admin@example.com, it@example.com"
                          className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
                        <p className="text-[10px] text-slate-400 mt-1">{t('settings.alert_recipients_hint')}</p>
                      </div>
                    )}
                  </div>

                  {/* System Notifications */}
                  <div className="flex items-center justify-between bg-purple-50 rounded-xl p-5 border border-purple-100">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">🔔</span>
                      <div>
                        <span className="font-bold text-slate-800 text-sm">{t('settings.alert_system_notif')}</span>
                        <p className="text-[11px] text-slate-500">{t('settings.alert_system_notif_desc')}</p>
                      </div>
                    </div>
                    <Toggle checked={alertSettings.system_notifications} onChange={v => updateAlertToggle('system_notifications', v)} color="purple" />
                  </div>

                  {/* Monitoring Options */}
                  <div>
                    <p className="text-sm font-bold text-slate-700 mb-3">{t('settings.alert_what_monitor')}</p>
                    <div className="space-y-3">
                      {/* Low Disk */}
                      <div className={`rounded-xl p-4 border transition-all ${alertSettings.notify_low_disk ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-200'}`}>
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <span className="text-lg">💾</span>
                            <span className="font-semibold text-slate-800 text-sm">{t('settings.alert_low_disk')}</span>
                          </div>
                          <Toggle checked={alertSettings.notify_low_disk} onChange={v => updateAlertToggle('notify_low_disk', v)} color="amber" />
                        </div>
                        {alertSettings.notify_low_disk && (
                          <div className="flex items-center gap-2 mt-2">
                            <label className="text-xs text-slate-600 font-medium whitespace-nowrap">{t('settings.alert_min_gb')}</label>
                            <input type="number" min="1" max="500" value={alertSettings.low_disk_threshold_gb || 10}
                              onChange={e => setAlertSettings(s => ({ ...s, low_disk_threshold_gb: parseFloat(e.target.value) }))}
                              className="w-24 border border-slate-200 rounded-lg px-2 py-1.5 text-sm text-center focus:outline-none focus:ring-2 focus:ring-amber-400" />
                            <span className="text-xs text-slate-400">{t('settings.alert_min_gb_hint')}</span>
                          </div>
                        )}
                      </div>

                      {/* Offline Computers */}
                      <div className={`rounded-xl p-4 border transition-all ${alertSettings.notify_offline_computers ? 'bg-slate-100 border-slate-300' : 'bg-slate-50 border-slate-200'}`}>
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <span className="text-lg">📴</span>
                            <span className="font-semibold text-slate-800 text-sm">{t('settings.alert_offline')}</span>
                          </div>
                          <Toggle checked={alertSettings.notify_offline_computers} onChange={v => updateAlertToggle('notify_offline_computers', v)} color="slate" />
                        </div>
                        {alertSettings.notify_offline_computers && (
                          <div className="flex items-center gap-2 mt-2">
                            <label className="text-xs text-slate-600 font-medium whitespace-nowrap">{t('settings.alert_after_days')}</label>
                            <input type="number" min="1" max="365" value={alertSettings.offline_days_threshold || 30}
                              onChange={e => setAlertSettings(s => ({ ...s, offline_days_threshold: parseInt(e.target.value) }))}
                              className="w-24 border border-slate-200 rounded-lg px-2 py-1.5 text-sm text-center focus:outline-none focus:ring-2 focus:ring-slate-400" />
                            <span className="text-xs text-slate-400">{t('settings.alert_after_days_hint')}</span>
                          </div>
                        )}
                      </div>

                      {/* Agent Errors */}
                      <div className="flex items-center justify-between bg-red-50 rounded-xl p-4 border border-red-100">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">🤖</span>
                          <div>
                            <span className="font-semibold text-slate-800 text-sm">{t('settings.alert_agent_errors')}</span>
                            <p className="text-[11px] text-slate-500">{t('settings.alert_agent_errors_desc')}</p>
                          </div>
                        </div>
                        <Toggle checked={alertSettings.notify_agent_errors} onChange={v => updateAlertToggle('notify_agent_errors', v)} color="red" />
                      </div>

                      {/* Switch Email Alerts */}
                      <div className={`flex items-center justify-between rounded-xl p-4 border transition-all ${switchAlertEmail ? 'bg-cyan-50 border-cyan-200' : 'bg-slate-50 border-slate-200'}`}>
                        <div className="flex items-center gap-2">
                          <span className="text-lg">🖧</span>
                          <div>
                            <span className="font-semibold text-slate-800 text-sm">{t('settings.alert_switches') || 'تنبيهات السويتشات بالبريد'}</span>
                            <p className="text-[11px] text-slate-500">{t('settings.alert_switches_desc') || 'إرسال إيميل عند سقوط سويتش أو انقطاع بورت'}</p>
                          </div>
                        </div>
                        <Toggle checked={switchAlertEmail} onChange={toggleSwitchAlertEmail} color="emerald" />
                      </div>

                      {/* Printer Email Alerts */}
                      <div className={`flex items-center justify-between rounded-xl p-4 border transition-all ${printerAlertEmail ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-200'}`}>
                        <div className="flex items-center gap-2">
                          <span className="text-lg">🖨️</span>
                          <div>
                            <span className="font-semibold text-slate-800 text-sm">{t('settings.alert_printers') || 'تنبيهات الطابعات بالبريد'}</span>
                            <p className="text-[11px] text-slate-500">{t('settings.alert_printers_desc') || 'إرسال إيميل عند انقطاع طابعة أو نفاد الحبر'}</p>
                          </div>
                        </div>
                        <Toggle checked={printerAlertEmail} onChange={togglePrinterAlertEmail} color="emerald" />
                      </div>
                    </div>
                  </div>

                  {/* Check Interval */}
                  <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-lg">⏱️</span>
                      <span className="font-bold text-slate-800 text-sm">{t('settings.alert_check_interval')}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input type="number" min="10" max="1440" value={alertSettings.check_interval_minutes || 60}
                        onChange={e => setAlertSettings(s => ({ ...s, check_interval_minutes: parseInt(e.target.value) }))}
                        className="w-24 border border-slate-200 rounded-lg px-2 py-1.5 text-sm text-center focus:outline-none focus:ring-2 focus:ring-slate-400" />
                      <span className="text-xs text-slate-500">{t('settings.alert_check_interval_hint')}</span>
                    </div>
                  </div>
                </div>

                {/* Save Button */}
                <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/50 flex justify-end">
                  <button onClick={saveAlertSettings} disabled={alertSaving}
                    className="px-8 py-2.5 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-xl font-bold hover:opacity-90 disabled:opacity-60 transition-all shadow-sm flex items-center gap-2">
                    {alertSaving ? <FiRefreshCw className="animate-spin" size={14} /> : <FiSave size={14} />}
                    {alertSaving ? t('settings.saving') : t('settings.save')}
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* ═══════════════════ AD CONFIG TAB ═══════════════════ */}
        {activeTab === 'ad_config' && (
          <motion.div key="ad_config" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="flex items-center gap-3 p-6 pb-4 border-b border-gray-100">
                <div className="w-11 h-11 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center">
                  <FiGlobe className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-800">{t('settings.ad_config_title')}</h2>
                  <p className="text-xs text-gray-500">{t('settings.ad_config_subtitle')}</p>
                </div>
              </div>

              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Domain Name */}
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1.5">
                      <FiGlobe className="inline ml-1 text-blue-500" /> {t('settings.ad_domain_name')}
                    </label>
                    <input type="text" value={adConfig.domain_name} onChange={e => setAdConfig({ ...adConfig, domain_name: e.target.value })}
                      placeholder="example.local" className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                    <p className="text-xs text-gray-400 mt-1">{t('settings.ad_domain_hint')}</p>
                  </div>

                  {/* Server URL */}
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1.5">
                      <FiServer className="inline ml-1 text-blue-500" /> {t('settings.ad_server_url')}
                    </label>
                    <input type="text" value={adConfig.server_url} onChange={e => setAdConfig({ ...adConfig, server_url: e.target.value })}
                      placeholder={lang === 'ar' ? '192.168.1.10 أو dc.example.local' : '192.168.1.10 or dc.example.local'}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                  </div>

                  {/* Base DN */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-bold text-gray-700 mb-1.5">
                      <FiDatabase className="inline ml-1 text-blue-500" /> Base DN
                    </label>
                    <input type="text" value={adConfig.base_dn} onChange={e => setAdConfig({ ...adConfig, base_dn: e.target.value })}
                      placeholder="DC=example,DC=local" className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm" />
                    <p className="text-xs text-gray-400 mt-1">{lang === 'ar' ? 'مثال: DC=company,DC=local' : 'Example: DC=company,DC=local'}</p>
                  </div>

                  {/* Bind DN */}
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1.5">
                      <FiUser className="inline ml-1 text-blue-500" /> {t('settings.ad_bind_dn')}
                    </label>
                    <input type="text" value={adConfig.bind_dn} onChange={e => setAdConfig({ ...adConfig, bind_dn: e.target.value })}
                      placeholder="CN=Admin,CN=Users,DC=example,DC=local" className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm" />
                    <p className="text-xs text-gray-400 mt-1">{t('settings.ad_bind_dn_hint')}</p>
                  </div>

                  {/* Bind Password */}
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1.5">
                      <FiLock className="inline ml-1 text-blue-500" /> {t('settings.ad_bind_password')}
                    </label>
                    <input type="password" value={adConfig.bind_password} onChange={e => setAdConfig({ ...adConfig, bind_password: e.target.value })}
                      placeholder="••••••••" className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                  </div>

                  {/* Port */}
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1.5">{t('settings.ad_port')}</label>
                    <input type="number" value={adConfig.port} onChange={e => setAdConfig({ ...adConfig, port: parseInt(e.target.value) })}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                  </div>

                  {/* SSL */}
                  <div className="flex items-center gap-3 mt-6">
                    <Toggle checked={adConfig.use_ssl} onChange={v => setAdConfig({ ...adConfig, use_ssl: v, port: v ? 636 : 389 })} color="indigo" />
                    <span className="text-sm font-bold text-gray-700">{t('settings.ad_use_ssl')}</span>
                  </div>

                  {/* Search Filter */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-bold text-gray-700 mb-1.5">
                      <FiFilter className="inline ml-1 text-blue-500" /> {t('settings.ad_search_filter')}
                    </label>
                    <input type="text" value={adConfig.search_filter} onChange={e => setAdConfig({ ...adConfig, search_filter: e.target.value })}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm" />
                  </div>

                  {/* Users OU */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-bold text-gray-700 mb-1.5">
                      <FiDatabase className="inline ml-1 text-purple-500" /> {t('settings.ad_users_ou')}
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <select value={adConfig.users_ou || ''} onChange={e => setAdConfig({ ...adConfig, users_ou: e.target.value })}
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm appearance-none bg-white">
                          <option value="">{t('settings.ad_default_base_dn')}</option>
                          {(adOusList || []).map(ou => (
                            <option key={ou.distinguished_name} value={ou.distinguished_name}>{ou.name} — {ou.distinguished_name}</option>
                          ))}
                        </select>
                        <FiChevronDown className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                      </div>
                      <button type="button" onClick={handleFetchOUs} disabled={fetchingOUs}
                        className="px-4 py-2.5 bg-purple-50 text-purple-600 border border-purple-200 rounded-lg hover:bg-purple-100 transition-all disabled:opacity-50 flex items-center gap-1.5 whitespace-nowrap text-sm font-medium">
                        <FiRefreshCw className={fetchingOUs ? 'animate-spin' : ''} size={14} />
                        {fetchingOUs ? t('settings.ad_fetching') : t('settings.ad_fetch_from_ad')}
                      </button>
                    </div>
                    {adConfig.users_ou && (
                      <p className="text-xs text-purple-500 mt-1.5 font-mono bg-purple-50 px-2 py-1 rounded">{adConfig.users_ou}</p>
                    )}
                    <p className="text-xs text-gray-400 mt-1">{t('settings.ad_users_ou_hint')}</p>
                  </div>

                  {/* Default Groups */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-bold text-gray-700 mb-1.5">
                      <FiUsers className="inline ml-1 text-purple-500" /> {t('settings.ad_default_groups')}
                    </label>
                    <div className="flex gap-2">
                      <button type="button" onClick={handleFetchGroups} disabled={fetchingGroups}
                        className="px-4 py-2.5 bg-purple-50 text-purple-600 border border-purple-200 rounded-lg hover:bg-purple-100 transition-all disabled:opacity-50 flex items-center gap-1.5 text-sm font-medium">
                        <FiRefreshCw className={fetchingGroups ? 'animate-spin' : ''} size={14} />
                        {fetchingGroups ? t('settings.ad_fetching') : t('settings.ad_fetch_from_ad')}
                      </button>
                    </div>
                    {adGroupsList.length > 0 && (
                      <div className="mt-2 max-h-48 overflow-y-auto border border-gray-200 rounded-lg bg-white divide-y divide-gray-100">
                        {adGroupsList.map(g => {
                          const selected = (adConfig.default_groups || '').split(',').map(s => s.trim()).filter(Boolean).includes(g.name);
                          return (
                            <label key={g.distinguished_name || g.name} className={`flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-purple-50 transition-colors ${selected ? 'bg-purple-50' : ''}`}>
                              <input type="checkbox" checked={selected} onChange={() => {
                                const current = (adConfig.default_groups || '').split(',').map(s => s.trim()).filter(Boolean);
                                const updated = selected ? current.filter(x => x !== g.name) : [...current, g.name];
                                setAdConfig({ ...adConfig, default_groups: updated.join(',') });
                              }} className="w-4 h-4 accent-purple-600 rounded" />
                              <span className="text-sm text-gray-700 flex-1">{g.name}</span>
                              {g.member_count > 0 && <span className="text-xs text-gray-400">{g.member_count} عضو</span>}
                            </label>
                          );
                        })}
                      </div>
                    )}
                    {adConfig.default_groups && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {adConfig.default_groups.split(',').map(s => s.trim()).filter(Boolean).map(grp => (
                          <span key={grp} className="inline-flex items-center gap-1 px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-xs font-medium">
                            <FiShield size={12} /> {grp}
                            <button type="button" onClick={() => {
                              const updated = adConfig.default_groups.split(',').map(s => s.trim()).filter(g => g && g !== grp).join(',');
                              setAdConfig({ ...adConfig, default_groups: updated });
                            }} className="mr-1 hover:text-red-600 transition-colors">
                              ✕
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                    <p className="text-xs text-gray-400 mt-1">{t('settings.ad_default_groups_hint')}</p>
                  </div>
                </div>

                {/* Advanced Settings */}
                <div className="mt-6 pt-6 border-t">
                  <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                    <FiZap className="text-amber-500" /> {t('settings.ad_advanced')}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="flex items-center gap-3">
                      <Toggle checked={adConfig.auto_create_users} onChange={v => setAdConfig({ ...adConfig, auto_create_users: v })} color="indigo" />
                      <span className="text-sm font-medium text-gray-700">{t('settings.ad_auto_create')}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Toggle checked={adConfig.sync_employees} onChange={v => setAdConfig({ ...adConfig, sync_employees: v })} color="indigo" />
                      <span className="text-sm font-medium text-gray-700">{t('settings.ad_sync_employees')}</span>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{t('settings.ad_default_role')}</label>
                      <select value={adConfig.default_role} onChange={e => setAdConfig({ ...adConfig, default_role: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500">
                        <option value="user">{t('settings.ad_role_user')}</option>
                        <option value="support">{t('settings.ad_role_support')}</option>
                        <option value="admin">{t('settings.ad_role_admin')}</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-6 pt-6 border-t flex items-center gap-3 flex-wrap">
                  <button onClick={handleTestAdConnection} disabled={adTesting}
                    className="px-6 py-2.5 bg-amber-500 text-white rounded-xl font-bold hover:bg-amber-600 transition-all disabled:opacity-50 flex items-center gap-2">
                    <FiPlay className={adTesting ? 'animate-pulse' : ''} size={16} />
                    {adTesting ? t('settings.ad_testing') : t('settings.ad_test_connection')}
                  </button>
                  <button onClick={handleSaveAdConfig} disabled={adSaving}
                    className="px-6 py-2.5 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all disabled:opacity-50 flex items-center gap-2">
                    <FiSave size={16} />
                    {adSaving ? t('settings.saving') : t('settings.save')}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* ═══════════════════ PROXMOX TAB ═══════════════════ */}
        {activeTab === 'proxmox' && (
          <motion.div key="proxmox" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-6">
            {/* Connection Configs */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="flex items-center justify-between p-6 pb-4 border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-xl flex items-center justify-center">
                    <FiServer className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-gray-800">{t('settings.proxmox_connections')}</h2>
                    <p className="text-xs text-gray-500">{t('settings.proxmox_connections_desc')}</p>
                  </div>
                </div>
                {isSuperAdmin() && (
                  <button onClick={() => openProxmoxConfigModal(null)}
                    className="flex items-center gap-1.5 px-4 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 text-white rounded-xl font-bold hover:opacity-90 transition-all shadow-sm text-sm">
                    <FiPlus size={14} /> {t('settings.proxmox_add')}
                  </button>
                )}
              </div>
              <div className="p-6">
                {proxmoxConfigs.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="text-5xl mb-3">🔌</div>
                    <p className="text-gray-400 font-medium">{t('settings.proxmox_no_configs')}</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {proxmoxConfigs.map(c => (
                      <div key={c.id} className={`rounded-xl p-4 border-2 transition-all ${c.is_active ? 'border-emerald-300 bg-emerald-50/30' : 'border-gray-100 bg-gray-50/30'}`}>
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-bold text-gray-800 flex items-center gap-2">
                              {c.label}
                              {c.is_active && <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">{t('settings.proxmox_active')}</span>}
                            </h4>
                            <p className="text-sm text-gray-500 font-mono mt-1">{c.host}:{c.port} • {c.node_name || t('settings.proxmox_auto_detect')}</p>
                            <p className="text-xs text-gray-400 mt-1">Token: {c.token_id}</p>
                          </div>
                          {isSuperAdmin() && (
                            <div className="flex gap-1">
                              <button onClick={() => openProxmoxConfigModal(c)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"><FiEdit2 size={15} /></button>
                              <button onClick={() => { setDeleteProxmoxId(c.id); setShowDeleteProxmoxModal(true); }} className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"><FiTrash2 size={15} /></button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Threshold Settings */}
            {proxmoxThresholdMetrics.length > 0 && (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="flex items-center gap-3 p-6 pb-4 border-b border-gray-100">
                  <div className="w-11 h-11 bg-gradient-to-br from-amber-500 to-orange-500 rounded-xl flex items-center justify-center">
                    <FiAlertTriangle className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-gray-800">{t('settings.proxmox_thresholds_title')}</h2>
                    <p className="text-xs text-gray-500">{t('settings.proxmox_thresholds_desc')}</p>
                  </div>
                </div>
                <div className="p-6">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b">
                          <th className="text-start py-2 text-sm font-medium text-gray-600">{t('settings.proxmox_metric')}</th>
                          <th className="text-center py-2 text-sm font-medium text-gray-600 px-4">{t('settings.proxmox_enabled')}</th>
                          <th className="text-center py-2 text-sm font-medium text-gray-600 px-4">⚠️ {t('settings.proxmox_warning')}</th>
                          <th className="text-center py-2 text-sm font-medium text-gray-600 px-4">🔴 {t('settings.proxmox_critical')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {proxmoxThresholdMetrics.map((m, idx) => (
                          <tr key={m.metric} className="border-b last:border-0">
                            <td className="py-3 text-sm font-medium text-gray-800">{t(m.labelKey)}</td>
                            <td className="py-3 px-4 text-center">
                              <Toggle checked={m.enabled} onChange={v => {
                                const up = [...proxmoxThresholdMetrics]; up[idx] = { ...up[idx], enabled: v }; setProxmoxThresholdMetrics(up);
                              }} color="indigo" />
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex items-center justify-center gap-1">
                                <input type="number" min="0" max="100" className="w-20 border border-slate-200 rounded-lg px-3 py-1.5 text-sm text-center focus:outline-none focus:ring-2 focus:ring-amber-400" value={m.warning}
                                  onChange={e => { const up = [...proxmoxThresholdMetrics]; up[idx] = { ...up[idx], warning: parseFloat(e.target.value) || 0 }; setProxmoxThresholdMetrics(up); }}
                                  disabled={!m.enabled} />
                                <span className="text-sm text-gray-400">%</span>
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex items-center justify-center gap-1">
                                <input type="number" min="0" max="100" className="w-20 border border-slate-200 rounded-lg px-3 py-1.5 text-sm text-center focus:outline-none focus:ring-2 focus:ring-red-400" value={m.critical}
                                  onChange={e => { const up = [...proxmoxThresholdMetrics]; up[idx] = { ...up[idx], critical: parseFloat(e.target.value) || 0 }; setProxmoxThresholdMetrics(up); }}
                                  disabled={!m.enabled} />
                                <span className="text-sm text-gray-400">%</span>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/50 flex justify-end">
                  <button onClick={handleSaveProxmoxThresholds} disabled={proxmoxThresholdSaving}
                    className="px-8 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 text-white rounded-xl font-bold hover:opacity-90 disabled:opacity-60 transition-all shadow-sm flex items-center gap-2">
                    {proxmoxThresholdSaving ? <FiRefreshCw className="animate-spin" size={14} /> : <FiSave size={14} />}
                    {proxmoxThresholdSaving ? t('settings.saving') : t('settings.save')}
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* ═══════════════════ OMADA TAB ═══════════════════ */}
        {activeTab === 'omada' && (
          <motion.div key="omada" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="flex items-center gap-3 p-6 pb-4 border-b border-gray-100">
                <div className="w-11 h-11 bg-gradient-to-br from-teal-500 to-emerald-600 rounded-xl flex items-center justify-center">
                  <FiWifi className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-800">{t('settings.omada_title')}</h2>
                  <p className="text-xs text-gray-500">{t('settings.omada_subtitle')}</p>
                </div>
              </div>
              <div className="p-6 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wider">{t('settings.omada_url')}</label>
                    <input type="text" value={omadaForm.controller_url} onChange={e => setOmadaForm({...omadaForm, controller_url: e.target.value})}
                      placeholder="https://10.1.10.55:8043" dir="ltr"
                      className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wider">{t('settings.omada_client_id')}</label>
                    <input type="text" value={omadaForm.client_id} onChange={e => setOmadaForm({...omadaForm, client_id: e.target.value})}
                      placeholder="8f8a6d65be654041929d22754e3a3b8f" dir="ltr"
                      className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wider">{t('settings.omada_client_secret')}</label>
                    <input type="password" value={omadaForm.client_secret} onChange={e => setOmadaForm({...omadaForm, client_secret: e.target.value})}
                      placeholder="••••••••••••••••••••••••••••••••" dir="ltr"
                      className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400" />
                  </div>
                </div>
                {omadaTestResult && (
                  <div className={`flex items-start gap-3 p-4 rounded-xl border ${omadaTestResult.success ? 'bg-teal-50 border-teal-200 text-teal-800' : 'bg-red-50 border-red-200 text-red-700'}`}>
                    {omadaTestResult.success ? <FiCheckCircle className="mt-0.5 flex-shrink-0" /> : <FiAlertTriangle className="mt-0.5 flex-shrink-0" />}
                    <div>
                      <p className="text-sm font-semibold">{omadaTestResult.message}</p>
                      {omadaTestResult.sites?.length > 0 && (
                        <p className="text-xs mt-1">{t('settings.omada_sites')}: {omadaTestResult.sites.map(s => s.name).join(', ')}</p>
                      )}
                    </div>
                  </div>
                )}
                {omadaConfig?.last_sync_at && (
                  <p className="text-xs text-gray-400">{t('settings.omada_last_sync')}: {new Date(omadaConfig.last_sync_at).toLocaleString()}</p>
                )}
              </div>
              <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/50 flex justify-between items-center gap-3 flex-wrap">
                <button onClick={testOmadaConnection} disabled={omadaTesting || !omadaForm.controller_url}
                  className="px-5 py-2.5 bg-white border border-teal-300 text-teal-700 rounded-xl font-semibold text-sm hover:bg-teal-50 disabled:opacity-50 flex items-center gap-2">
                  {omadaTesting ? <FiRefreshCw className="animate-spin" size={14} /> : <FiPlay size={14} />}
                  {omadaTesting ? t('settings.testing') : t('settings.omada_test_btn')}
                </button>
                <button onClick={saveOmadaConfig} disabled={omadaSaving}
                  className="px-8 py-2.5 bg-gradient-to-r from-teal-500 to-emerald-600 text-white rounded-xl font-bold hover:opacity-90 disabled:opacity-60 flex items-center gap-2 shadow-sm">
                  {omadaSaving ? <FiRefreshCw className="animate-spin" size={14} /> : <FiSave size={14} />}
                  {omadaSaving ? t('settings.saving') : t('settings.save')}
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* ═══════════════════ NOTIFICATIONS TAB ═══════════════════ */}
        {activeTab === 'notifications' && (
          <motion.div key="notifications" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="flex items-center gap-3 p-6 pb-4 border-b border-gray-100">
                <div className="w-11 h-11 bg-gradient-to-br from-rose-500 to-pink-500 rounded-xl flex items-center justify-center">
                  <FiBell className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-800">{t('settings.notif_title')}</h2>
                  <p className="text-xs text-gray-500">{t('settings.notif_subtitle')}</p>
                </div>
              </div>
              <div className="p-6 space-y-4">
                {[
                  { key: 'license_expiry', icon: '🔑', title: t('settings.notif_license_expiry'), desc: t('settings.notif_license_expiry_desc'), color: 'amber' },
                  { key: 'warranty_expiry', icon: '🛡️', title: t('settings.notif_warranty_expiry'), desc: t('settings.notif_warranty_expiry_desc'), color: 'indigo' },
                  { key: 'contract_expiry', icon: '📋', title: t('settings.notif_contract_expiry'), desc: t('settings.notif_contract_expiry_desc'), color: 'purple' },
                  { key: 'sla_breach', icon: '⏱️', title: t('settings.notif_sla_breach'), desc: t('settings.notif_sla_breach_desc'), color: 'red' },
                  { key: 'server_health', icon: '📊', title: t('settings.notif_server_health'), desc: t('settings.notif_server_health_desc'), color: 'emerald' },
                  { key: 'email_quota', icon: '📧', title: t('settings.notif_email_quota'), desc: t('settings.notif_email_quota_desc'), color: 'rose' },
                ].map(item => (
                  <div key={item.key} className="flex items-center justify-between bg-gray-50 rounded-xl p-4 border border-gray-100 hover:border-gray-200 transition-colors">
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{item.icon}</span>
                      <div>
                        <span className="font-bold text-slate-800 text-sm">{item.title}</span>
                        <p className="text-[11px] text-slate-500">{item.desc}</p>
                      </div>
                    </div>
                    <Toggle checked={notifPrefs[item.key]} onChange={v => setNotifPrefs(s => ({ ...s, [item.key]: v }))} color={item.color} />
                  </div>
                ))}

                {/* Advance Warning Period */}
                <div className="bg-indigo-50 rounded-xl p-5 border border-indigo-100 mt-4">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-lg">📅</span>
                    <span className="font-bold text-slate-800 text-sm">{t('settings.notif_advance_warning')}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <input type="number" min="7" max="180" value={notifPrefs.expiry_days_before}
                      onChange={e => setNotifPrefs(s => ({ ...s, expiry_days_before: parseInt(e.target.value) }))}
                      className="w-24 border border-indigo-200 rounded-lg px-2 py-2 text-sm text-center focus:outline-none focus:ring-2 focus:ring-indigo-400" />
                    <span className="text-sm text-slate-600">{t('settings.notif_days_before')}</span>
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/50 flex justify-end">
                <button disabled={notifSaving}
                  onClick={saveNotifPrefs}
                  className="px-8 py-2.5 bg-gradient-to-r from-rose-500 to-pink-500 text-white rounded-xl font-bold hover:opacity-90 disabled:opacity-60 transition-all shadow-sm flex items-center gap-2">
                  {notifSaving ? <FiRefreshCw className="animate-spin" size={14} /> : <FiSave size={14} />}
                  {notifSaving ? t('settings.saving') : t('settings.save')}
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* ═══════════════════ SECURITY TAB ═══════════════════ */}
        {activeTab === 'security' && (
          <motion.div key="security" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="flex items-center gap-3 p-6 pb-4 border-b border-gray-100">
                <div className="w-11 h-11 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center">
                  <FiLock className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-800">{t('settings.security_title')}</h2>
                  <p className="text-xs text-gray-500">{t('settings.security_subtitle')}</p>
                </div>
              </div>
              <div className="p-6 space-y-6">
                {/* Password Policy */}
                <div>
                  <h3 className="text-sm font-bold text-gray-700 mb-4 flex items-center gap-2">
                    <FiLock className="text-gray-400" size={14} /> {t('settings.security_password_policy')}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                      <label className="text-xs font-bold text-slate-600 block mb-2">{t('settings.security_min_length')}</label>
                      <input type="number" min="6" max="32" value={securitySettings.min_password_length}
                        onChange={e => setSecuritySettings(s => ({ ...s, min_password_length: parseInt(e.target.value) }))}
                        className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400" />
                    </div>
                    <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                      <label className="text-xs font-bold text-slate-600 block mb-2">{t('settings.security_max_attempts')}</label>
                      <input type="number" min="3" max="20" value={securitySettings.max_login_attempts}
                        onChange={e => setSecuritySettings(s => ({ ...s, max_login_attempts: parseInt(e.target.value) }))}
                        className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400" />
                    </div>
                  </div>

                  <div className="mt-4 space-y-3">
                    {[
                      { key: 'require_uppercase', label: t('settings.security_require_upper'), icon: 'Aa' },
                      { key: 'require_numbers', label: t('settings.security_require_numbers'), icon: '123' },
                      { key: 'require_special_chars', label: t('settings.security_require_special'), icon: '@#$' },
                    ].map(item => (
                      <div key={item.key} className="flex items-center justify-between bg-gray-50 rounded-xl p-4 border border-gray-100">
                        <div className="flex items-center gap-3">
                          <span className="w-9 h-9 bg-emerald-100 rounded-lg flex items-center justify-center text-emerald-700 font-mono text-xs font-bold">{item.icon}</span>
                          <span className="font-semibold text-slate-700 text-sm">{item.label}</span>
                        </div>
                        <Toggle checked={securitySettings[item.key]} onChange={v => setSecuritySettings(s => ({ ...s, [item.key]: v }))} color="emerald" />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Session Settings */}
                <div>
                  <h3 className="text-sm font-bold text-gray-700 mb-4 flex items-center gap-2">
                    <FiClock className="text-gray-400" size={14} /> {t('settings.security_session')}
                  </h3>
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                    <label className="text-xs font-bold text-slate-600 block mb-2">{t('settings.security_session_timeout')}</label>
                    <div className="flex items-center gap-3">
                      <input type="number" min="30" max="1440" value={securitySettings.session_timeout_minutes}
                        onChange={e => setSecuritySettings(s => ({ ...s, session_timeout_minutes: parseInt(e.target.value) }))}
                        className="w-32 border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-center focus:outline-none focus:ring-2 focus:ring-emerald-400" />
                      <span className="text-sm text-slate-500">{t('settings.security_minutes')}</span>
                      <span className="text-xs text-slate-400">({formatMinutes(securitySettings.session_timeout_minutes)})</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/50 flex justify-end">
                <button disabled={securitySaving}
                  onClick={saveSecuritySettings}
                  className="px-8 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl font-bold hover:opacity-90 disabled:opacity-60 transition-all shadow-sm flex items-center gap-2">
                  {securitySaving ? <FiRefreshCw className="animate-spin" size={14} /> : <FiSave size={14} />}
                  {securitySaving ? t('settings.saving') : t('settings.save')}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showDeleteLogoModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowDeleteLogoModal(false)}>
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
                  <h3 className="text-lg font-bold text-gray-900">{t('settings.deleteLogoTitle')}</h3>
                  <p className="text-sm text-gray-500 mt-1">{t('settings.confirm_delete_logo')}</p>
                </div>
                <div className="flex gap-3 w-full">
                  <button onClick={() => setShowDeleteLogoModal(false)}
                    className="flex-1 px-4 py-2.5 border border-gray-300 rounded-xl text-gray-600 hover:bg-gray-50 font-medium">
                    {t('settings.cancelDelete')}
                  </button>
                  <button onClick={confirmDeleteLogo}
                    className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-xl hover:bg-red-700 font-medium">
                    {t('settings.yesDelete')}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ═══ Proxmox Config Modal ═══ */}
      <AnimatePresence>
        {showProxmoxConfigModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowProxmoxConfigModal(false)}>
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }} transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              onClick={e => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6">
              <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">⚙️ {t('settings.proxmox_config_title')}</h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">{t('settings.proxmox_label')}</label>
                  <input className="w-full border rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none" value={proxmoxForm.label} onChange={e => setProxmoxForm({ ...proxmoxForm, label: e.target.value })} />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-600 mb-1">{t('settings.proxmox_host')}</label>
                    <input className="w-full border rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none" placeholder="10.1.0.X" value={proxmoxForm.host} onChange={e => setProxmoxForm({ ...proxmoxForm, host: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">{t('settings.proxmox_port')}</label>
                    <input type="number" className="w-full border rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none" value={proxmoxForm.port} onChange={e => setProxmoxForm({ ...proxmoxForm, port: parseInt(e.target.value) })} />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">{t('settings.proxmox_token_id')}</label>
                  <input className="w-full border rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none font-mono text-sm" placeholder="user@pam!token-name" value={proxmoxForm.token_id} onChange={e => setProxmoxForm({ ...proxmoxForm, token_id: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">{t('settings.proxmox_token_secret')}</label>
                  <input type="password" className="w-full border rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none font-mono text-sm"
                    placeholder={editProxmoxConfig ? t('settings.proxmox_leave_blank') : 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx'}
                    value={proxmoxForm.token_secret} onChange={e => setProxmoxForm({ ...proxmoxForm, token_secret: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">{t('settings.proxmox_node_name')}</label>
                  <input className="w-full border rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none" placeholder={t('settings.proxmox_node_placeholder')} value={proxmoxForm.node_name} onChange={e => setProxmoxForm({ ...proxmoxForm, node_name: e.target.value })} />
                </div>
                <label className="flex items-center gap-2 text-sm text-gray-600">
                  <input type="checkbox" className="rounded" checked={proxmoxForm.verify_ssl} onChange={e => setProxmoxForm({ ...proxmoxForm, verify_ssl: e.target.checked })} />
                  {t('settings.proxmox_verify_ssl')}
                </label>
                {proxmoxTestResult && (
                  <div className={`p-3 rounded-xl text-sm ${proxmoxTestResult.success ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                    {proxmoxTestResult.success ? `✅ ${t('settings.proxmox_connected')} — Proxmox VE ${proxmoxTestResult.version}` : `❌ ${proxmoxTestResult.error}`}
                  </div>
                )}
              </div>
              <div className="flex gap-3 mt-5">
                <button onClick={handleProxmoxTest} disabled={proxmoxTesting || !proxmoxForm.host || !proxmoxForm.token_id}
                  className="px-4 py-2.5 bg-amber-500 text-white rounded-xl hover:bg-amber-600 disabled:opacity-50 font-medium text-sm">
                  {proxmoxTesting ? '...' : `🔌 ${t('settings.proxmox_test')}`}
                </button>
                <div className="flex-1" />
                <button onClick={() => setShowProxmoxConfigModal(false)} className="px-4 py-2.5 border border-gray-300 rounded-xl text-gray-600 hover:bg-gray-50">{t('settings.cancel')}</button>
                <button onClick={handleSaveProxmoxConfig} disabled={!proxmoxForm.host || !proxmoxForm.token_id || (!editProxmoxConfig && !proxmoxForm.token_secret)}
                  className="px-4 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 font-medium">{t('settings.save')}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ═══ Delete Proxmox Config Modal ═══ */}
      <AnimatePresence>
        {showDeleteProxmoxModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => { setShowDeleteProxmoxModal(false); setDeleteProxmoxId(null); }}>
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }} transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              onClick={e => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
              <div className="flex flex-col items-center text-center gap-4">
                <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center">
                  <FiTrash2 className="w-7 h-7 text-red-600" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">{t('settings.proxmox_delete_title')}</h3>
                  <p className="text-sm text-gray-500 mt-1">{t('settings.proxmox_delete_confirm')}</p>
                </div>
                <div className="flex gap-3 w-full">
                  <button onClick={() => { setShowDeleteProxmoxModal(false); setDeleteProxmoxId(null); }}
                    className="flex-1 px-4 py-2.5 border border-gray-300 rounded-xl text-gray-600 hover:bg-gray-50 font-medium">
                    {t('settings.cancelDelete')}
                  </button>
                  <button onClick={confirmDeleteProxmoxConfig}
                    className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-xl hover:bg-red-700 font-medium">
                    {t('settings.yesDelete')}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// SLA Policy Card Component
// ═══════════════════════════════════════════════════════════════
function SLAPolicyCard({ policy, config, itUsers, saving, onSave, formatMinutes }) {
  const { t } = useLang();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    response_time_minutes: policy.response_time_minutes,
    resolution_time_minutes: policy.resolution_time_minutes,
    escalation_enabled: policy.escalation_enabled,
    escalation_after_minutes: policy.escalation_after_minutes,
    escalation_to: policy.escalation_to || '',
    is_active: policy.is_active,
  });

  const handleSave = () => {
    onSave({
      ...form,
      escalation_to: form.escalation_to || null,
    });
    setEditing(false);
  };

  return (
    <motion.div
      layout
      className={`border-2 rounded-xl p-5 transition-all ${
        editing ? 'border-indigo-300 bg-indigo-50/30 shadow-lg' : `${config.border} ${config.bg}/30 hover:shadow-md`
      }`}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{config.icon}</span>
          <div>
            <h4 className={`font-bold text-lg ${config.color}`}>{policy.name}</h4>
            <p className="text-xs text-gray-400">{t('settings.priority_label')} {t(`settings.${config.key}`)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-xs font-bold px-3 py-1 rounded-full ${
            policy.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'
          }`}>
            {policy.is_active ? t('settings.policy_active') : t('settings.policy_disabled')}
          </span>
          {!editing ? (
            <button onClick={() => setEditing(true)} className="text-indigo-500 hover:bg-indigo-100 p-2 rounded-lg transition text-sm font-bold">
              <FiSettings size={16} />
            </button>
          ) : (
            <div className="flex gap-1">
              <button onClick={handleSave} disabled={saving} className="bg-indigo-600 text-white px-4 py-1.5 rounded-lg text-xs font-bold hover:bg-indigo-700 flex items-center gap-1 disabled:opacity-50">
                {saving ? <FiRefreshCw className="animate-spin" size={12} /> : <FiSave size={12} />}
                {t('settings.save')}
              </button>
              <button onClick={() => setEditing(false)} className="text-gray-500 hover:bg-gray-100 px-3 py-1.5 rounded-lg text-xs font-bold">
                {t('settings.cancel')}
              </button>
            </div>
          )}
        </div>
      </div>

      {!editing ? (
        /* View Mode */
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg p-3 border border-gray-100">
            <p className="text-[10px] text-gray-400 font-bold mb-1 flex items-center gap-1"><FiZap size={10} /> {t('settings.response_time')}</p>
            <p className="text-base font-black text-gray-800">{formatMinutes(policy.response_time_minutes)}</p>
          </div>
          <div className="bg-white rounded-lg p-3 border border-gray-100">
            <p className="text-[10px] text-gray-400 font-bold mb-1 flex items-center gap-1"><FiClock size={10} /> {t('settings.resolution_time')}</p>
            <p className="text-base font-black text-gray-800">{formatMinutes(policy.resolution_time_minutes)}</p>
          </div>
          <div className="bg-white rounded-lg p-3 border border-gray-100">
            <p className="text-[10px] text-gray-400 font-bold mb-1 flex items-center gap-1"><FiArrowUp size={10} /> {t('settings.escalate_after')}</p>
            <p className="text-base font-black text-gray-800">
              {policy.escalation_enabled ? formatMinutes(policy.escalation_after_minutes) : t('settings.escalation_disabled')}
            </p>
          </div>
          <div className="bg-white rounded-lg p-3 border border-gray-100">
            <p className="text-[10px] text-gray-400 font-bold mb-1 flex items-center gap-1"><FiUsers size={10} /> {t('settings.escalate_to')}</p>
            <p className="text-base font-black text-gray-800 truncate">
              {policy.escalation_user_name || '—'}
            </p>
          </div>
        </div>
      ) : (
        /* Edit Mode */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">{t('settings.response_time_minutes')}</label>
            <input type="number" value={form.response_time_minutes} onChange={e => setForm({...form, response_time_minutes: parseInt(e.target.value)})}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" min="1" />
            <p className="text-[10px] text-gray-400 mt-1">= {formatMinutes(form.response_time_minutes)}</p>
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">{t('settings.resolution_time_minutes')}</label>
            <input type="number" value={form.resolution_time_minutes} onChange={e => setForm({...form, resolution_time_minutes: parseInt(e.target.value)})}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" min="1" />
            <p className="text-[10px] text-gray-400 mt-1">= {formatMinutes(form.resolution_time_minutes)}</p>
          </div>
          <div>
            <label className="flex items-center gap-2 text-xs font-bold text-gray-600 mb-2">
              <input type="checkbox" checked={form.escalation_enabled} onChange={e => setForm({...form, escalation_enabled: e.target.checked})}
                className="w-4 h-4 text-indigo-600 rounded" />
              {t('settings.enable_auto_escalation')}
            </label>
            {form.escalation_enabled && (
              <input type="number" value={form.escalation_after_minutes} onChange={e => setForm({...form, escalation_after_minutes: parseInt(e.target.value)})}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" min="1"
                placeholder={t('settings.escalate_after_minutes_placeholder')} />
            )}
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">{t('settings.escalate_to')}</label>
            <select value={form.escalation_to} onChange={e => setForm({...form, escalation_to: e.target.value})}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none">
              <option value="">{t('settings.no_escalation')}</option>
              {itUsers.map(u => (
                <option key={u.id} value={u.id}>{u.full_name} ({u.role})</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="flex items-center gap-2 text-xs font-bold text-gray-600">
              <input type="checkbox" checked={form.is_active} onChange={e => setForm({...form, is_active: e.target.checked})}
                className="w-4 h-4 text-indigo-600 rounded" />
              {t('settings.policy_enabled')}
            </label>
          </div>
        </div>
      )}
    </motion.div>
  );
}

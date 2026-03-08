import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast, Toaster } from 'react-hot-toast';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { API_URL, handleAuthError } from '../../utils/api';
import { useLang } from '../../contexts/LanguageContext';
import PageHeader from '../PageHeader';

const PrintManagement = () => {
  const { t, lang } = useLang();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [printers, setPrinters] = useState([]);
  const [stats, setStats] = useState(null);
  const [supplies, setSupplies] = useState([]);
  const [quotas, setQuotas] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterType, setFilterType] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showSupplyModal, setShowSupplyModal] = useState(false);
  const [showQuotaModal, setShowQuotaModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showMaintenanceModal, setShowMaintenanceModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [detailData, setDetailData] = useState(null);

  // Phase 18 — Live Monitor & Analytics
  const [liveStatus, setLiveStatus] = useState([]);
  const [liveLoading, setLiveLoading] = useState(false);
  const [jobStats, setJobStats] = useState(null);
  const [jobList, setJobList] = useState([]);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [snmpForm, setSnmpForm] = useState({ community: 'public', snmp_version: 'v2c', port: 161, ipp_enabled: true, ipp_port: 631, enabled: true });
  const [showSnmpModal, setShowSnmpModal] = useState(false);
  const [snmpModalPrinter, setSnmpModalPrinter] = useState(null);
  const [testingSnmp, setTestingSnmp] = useState(false);
  const [snmpTestResult, setSnmpTestResult] = useState(null);
  const liveRefInterval = useRef(null);

  // Phase 19.1/19.5 — Cost Management & Executive Dashboard
  const [execSummary, setExecSummary] = useState(null);
  const [execLoading, setExecLoading] = useState(false);
  const [costSettings, setCostSettings] = useState([]);
  const [costByDept, setCostByDept] = useState([]);
  const [costByUser, setCostByUser] = useState([]);
  const [deptBudgets, setDeptBudgets] = useState([]);
  const [costLoading, setCostLoading] = useState(false);
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [budgetForm, setBudgetForm] = useState({ department_id: '', monthly_budget: '', currency: 'EGP' });
  const [showCostModal, setShowCostModal] = useState(false);
  const [costForm, setCostForm] = useState({ printer_id: '', bw_cost_per_page: 0.05, color_cost_per_page: 0.25, currency: 'EGP' });

  // Phase 19.3 — Smart Maintenance Scheduling
  const [maintenanceSchedules, setMaintenanceSchedules] = useState([]);
  const [dueMaintenances, setDueMaintenances] = useState([]);
  const [scheduleLoading, setScheduleLoading] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduleForm, setScheduleForm] = useState({ printer_id: '', maintenance_type: 'routine', interval_days: 90, interval_pages: '', vendor_id: '', notes: '', is_active: true });
  const [vendors, setVendors] = useState([]);

  // Phase 19.6 — Print Policy Engine
  const [printPolicies, setPrintPolicies] = useState([]);
  const [policyViolations, setPolicyViolations] = useState([]);
  const [policyLoading, setPolicyLoading] = useState(false);
  const [showPolicyModal, setShowPolicyModal] = useState(false);
  const [policyForm, setPolicyForm] = useState({ name: '', department_id: '', user_pattern: '', color_allowed: true, duplex_required: false, daily_page_limit: '', monthly_page_limit: '', allowed_hours_start: '', allowed_hours_end: '', is_active: true });

  // Phase 19.4 — Printer Incidents
  const [printerTickets, setPrinterTickets] = useState([]);

  // Sidebar navigation
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const emptyPrinter = { name: '', model: '', brand: '', serial_number: '', ip_address: '', location: '', department_id: '', type: 'laser', color_support: false, connection_type: 'network', status: 'active', purchase_date: '', warranty_end: '', monthly_duty_cycle: '', notes: '' };
  const emptySupply = { printer_id: '', supply_type: 'toner', color: 'black', model_number: '', current_level: 100, status: 'ok', installed_at: '', expected_yield: '', cost: '', notes: '' };
  const emptyQuota = { department_id: '', monthly_limit: 1000, color_limit: 200, alert_threshold: 80 };
  const emptyMaintenance = { printer_id: '', maintenance_type: 'routine', description: '', performed_by: '', cost: '', next_maintenance: '' };

  const [form, setForm] = useState(emptyPrinter);
  const [supplyForm, setSupplyForm] = useState(emptySupply);
  const [quotaForm, setQuotaForm] = useState(emptyQuota);
  const [maintenanceForm, setMaintenanceForm] = useState(emptyMaintenance);

  const authFetch = async (url, options = {}) => {
    const response = await fetch(url, { ...options, credentials: 'include', headers: { 'Content-Type': 'application/json', ...(options.headers || {}) } });
    await handleAuthError(response);
    return response;
  };

  const fetchStats = useCallback(async () => {
    try {
      const res = await authFetch(`${API_URL}/print-management/stats`);
      if (res.ok) setStats(await res.json());
    } catch (e) { console.error(e); }
  }, []);

  const fetchPrinters = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (filterStatus) params.set('status', filterStatus);
      if (filterType) params.set('type', filterType);
      const res = await authFetch(`${API_URL}/print-management?${params}`);
      if (res.ok) setPrinters(await res.json());
    } catch (e) { toast.error(t('print.load_error')); }
    finally { setLoading(false); }
  }, [search, filterStatus, filterType]);

  const fetchSupplies = useCallback(async () => {
    try {
      const res = await authFetch(`${API_URL}/print-management/supplies/all`);
      if (res.ok) setSupplies(await res.json());
    } catch (e) { console.error(e); }
  }, []);

  const fetchQuotas = useCallback(async () => {
    try {
      const res = await authFetch(`${API_URL}/print-management/quotas/all`);
      if (res.ok) setQuotas(await res.json());
    } catch (e) { console.error(e); }
  }, []);

  const fetchDepartments = useCallback(async () => {
    try {
      const res = await authFetch(`${API_URL}/departments`);
      if (res.ok) setDepartments(await res.json());
    } catch (e) { console.error(e); }
  }, []);

  const fetchLiveStatus = useCallback(async () => {
    setLiveLoading(true);
    try {
      const res = await authFetch(`${API_URL}/print-management/monitoring/live-status`);
      if (res.ok) setLiveStatus(await res.json());
    } catch (e) { console.error(e); }
    finally { setLiveLoading(false); }
  }, []);

  const fetchAnalytics = useCallback(async () => {
    setAnalyticsLoading(true);
    try {
      const [statsRes, jobsRes] = await Promise.all([
        authFetch(`${API_URL}/print-management/monitoring/jobs/stats`),
        authFetch(`${API_URL}/print-management/monitoring/jobs?limit=20`),
      ]);
      if (statsRes.ok) setJobStats(await statsRes.json());
      if (jobsRes.ok) { const d = await jobsRes.json(); setJobList(d.jobs || []); }
    } catch (e) { console.error(e); }
    finally { setAnalyticsLoading(false); }
  }, []);

  const fetchExecSummary = useCallback(async () => {
    setExecLoading(true);
    try {
      const res = await authFetch(`${API_URL}/print-management/executive-summary`);
      if (res.ok) setExecSummary(await res.json());
    } catch (e) { console.error(e); }
    finally { setExecLoading(false); }
  }, []);

  const fetchCostData = useCallback(async () => {
    setCostLoading(true);
    try {
      const [settingsRes, deptRes, userRes, budgetRes] = await Promise.all([
        authFetch(`${API_URL}/print-management/cost/settings`),
        authFetch(`${API_URL}/print-management/cost/by-dept`),
        authFetch(`${API_URL}/print-management/cost/by-user`),
        authFetch(`${API_URL}/print-management/cost/budgets`),
      ]);
      if (settingsRes.ok) setCostSettings(await settingsRes.json());
      if (deptRes.ok) setCostByDept(await deptRes.json());
      if (userRes.ok) setCostByUser(await userRes.json());
      if (budgetRes.ok) setDeptBudgets(await budgetRes.json());
    } catch (e) { console.error(e); }
    finally { setCostLoading(false); }
  }, []);

  const handleSaveCostSettings = async () => {
    if (!costForm.printer_id) return toast.error(t('print.select_printer'));
    try {
      const res = await authFetch(`${API_URL}/print-management/cost/settings/${costForm.printer_id}`, {
        method: 'POST', body: JSON.stringify(costForm),
      });
      if (res.ok) { toast.success(t('print.cost_saved')); setShowCostModal(false); fetchCostData(); }
      else { const e = await res.json(); toast.error(e.error); }
    } catch (e) { toast.error(t('print.save_error')); }
  };

  const handleSaveBudget = async () => {
    if (!budgetForm.department_id || !budgetForm.monthly_budget) return toast.error(t('print.fill_required'));
    try {
      const res = await authFetch(`${API_URL}/print-management/cost/budgets`, {
        method: 'POST', body: JSON.stringify(budgetForm),
      });
      if (res.ok) { toast.success(t('print.budget_saved')); setShowBudgetModal(false); fetchCostData(); }
      else { const e = await res.json(); toast.error(e.error); }
    } catch (e) { toast.error(t('print.save_error')); }
  };

  // ── Phase 19.3: Maintenance Schedules ──
  const fetchVendors = useCallback(async () => {
    try {
      const res = await authFetch(`${API_URL}/vendors`);
      if (res.ok) setVendors(await res.json());
    } catch (_) {}
  }, []);

  const fetchMaintenanceSchedules = useCallback(async () => {
    setScheduleLoading(true);
    try {
      const [schRes, dueRes] = await Promise.all([
        authFetch(`${API_URL}/print-management/maintenance-schedules`),
        authFetch(`${API_URL}/print-management/maintenance-schedules/due`),
      ]);
      if (schRes.ok) setMaintenanceSchedules(await schRes.json());
      if (dueRes.ok) setDueMaintenances(await dueRes.json());
    } catch (e) { console.error(e); }
    finally { setScheduleLoading(false); }
  }, []);

  const handleSaveSchedule = async () => {
    if (!scheduleForm.printer_id || !scheduleForm.maintenance_type) return toast.error(t('print.fill_required'));
    try {
      const res = await authFetch(`${API_URL}/print-management/maintenance-schedules`, {
        method: 'POST', body: JSON.stringify(scheduleForm),
      });
      if (res.ok) { toast.success(t('print.schedule_saved')); setShowScheduleModal(false); fetchMaintenanceSchedules(); }
      else { const e = await res.json(); toast.error(e.error); }
    } catch (e) { toast.error(t('print.save_error')); }
  };

  const handleCompleteSchedule = async (id) => {
    try {
      const res = await authFetch(`${API_URL}/print-management/maintenance-schedules/${id}/complete`, { method: 'POST', body: JSON.stringify({}) });
      if (res.ok) { toast.success(t('print.maintenance_completed')); fetchMaintenanceSchedules(); }
    } catch (e) { toast.error(t('print.save_error')); }
  };

  const handleDeleteSchedule = async (id) => {
    if (!confirm(t('print.confirm_delete'))) return;
    try {
      const res = await authFetch(`${API_URL}/print-management/maintenance-schedules/${id}`, { method: 'DELETE' });
      if (res.ok) { toast.success(t('print.deleted')); fetchMaintenanceSchedules(); }
    } catch (e) { toast.error(t('print.save_error')); }
  };

  // ── Phase 19.6: Print Policies ──
  const fetchPolicies = useCallback(async () => {
    setPolicyLoading(true);
    try {
      const [polRes, violRes] = await Promise.all([
        authFetch(`${API_URL}/print-management/policies`),
        authFetch(`${API_URL}/print-management/policies/violations`),
      ]);
      if (polRes.ok) setPrintPolicies(await polRes.json());
      if (violRes.ok) setPolicyViolations(await violRes.json());
    } catch (e) { console.error(e); }
    finally { setPolicyLoading(false); }
  }, []);

  const handleSavePolicy = async () => {
    if (!policyForm.name) return toast.error(t('print.policy_name_required'));
    try {
      const res = await authFetch(`${API_URL}/print-management/policies`, {
        method: 'POST', body: JSON.stringify(policyForm),
      });
      if (res.ok) { toast.success(t('print.policy_saved')); setShowPolicyModal(false); fetchPolicies(); }
      else { const e = await res.json(); toast.error(e.error); }
    } catch (e) { toast.error(t('print.save_error')); }
  };

  const handleDeletePolicy = async (id) => {
    if (!confirm(t('print.confirm_delete'))) return;
    try {
      const res = await authFetch(`${API_URL}/print-management/policies/${id}`, { method: 'DELETE' });
      if (res.ok) { toast.success(t('print.deleted')); fetchPolicies(); }
    } catch (e) { toast.error(t('print.save_error')); }
  };

  // ── Phase 19.4: Printer Tickets ──
  const fetchPrinterTickets = useCallback(async () => {
    try {
      const res = await authFetch(`${API_URL}/print-management/tickets`);
      if (res.ok) setPrinterTickets(await res.json());
    } catch (_) {}
  }, []);

  // ── Phase 19.2: Export Report ──
  const handleExportReport = (format) => {
    const params = new URLSearchParams();
    const url = `${API_URL}/print-management/reports/${format}?${params}`;
    window.open(url, '_blank');
  };

  useEffect(() => {
    fetchStats();
    fetchPrinters();
    fetchDepartments();
  }, []);

  useEffect(() => {
    if (activeTab === 'supplies') fetchSupplies();
    else if (activeTab === 'quotas') fetchQuotas();
    else if (activeTab === 'live') {
      fetchLiveStatus();
      liveRefInterval.current = setInterval(fetchLiveStatus, 30000);
    } else if (activeTab === 'analytics') fetchAnalytics();
    else if (activeTab === 'dashboard') fetchExecSummary();
    else if (activeTab === 'costs') fetchCostData();
    else if (activeTab === 'maintenance') { fetchMaintenanceSchedules(); fetchVendors(); }
    else if (activeTab === 'policies') fetchPolicies();
    else if (activeTab === 'incidents') fetchPrinterTickets();
    return () => { if (liveRefInterval.current) clearInterval(liveRefInterval.current); };
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'printers') fetchPrinters();
  }, [search, filterStatus, filterType]);

  // Printer CRUD
  const handleSavePrinter = async () => {
    if (!form.name?.trim()) return toast.error(t('print.name_required'));
    try {
      const url = editing ? `${API_URL}/print-management/${editing}` : `${API_URL}/print-management`;
      const res = await authFetch(url, { method: editing ? 'PUT' : 'POST', body: JSON.stringify(form) });
      if (res.ok) {
        toast.success(editing ? t('print.updated') : t('print.created'));
        setShowModal(false); setEditing(null); setForm(emptyPrinter);
        fetchPrinters(); fetchStats();
      } else { const e = await res.json(); toast.error(e.error || t('print.save_error')); }
    } catch (e) { toast.error(t('print.save_error')); }
  };

  const handleDeletePrinter = async (id) => {
    if (!confirm(t('print.confirm_delete'))) return;
    try {
      const res = await authFetch(`${API_URL}/print-management/${id}`, { method: 'DELETE' });
      if (res.ok) { toast.success(t('print.deleted')); fetchPrinters(); fetchStats(); }
    } catch (e) { toast.error(t('print.delete_error')); }
  };

  const handleViewDetail = async (id) => {
    try {
      const res = await authFetch(`${API_URL}/print-management/${id}`);
      if (res.ok) { setDetailData(await res.json()); setShowDetailModal(true); }
    } catch (e) { toast.error(t('print.load_error')); }
  };

  // Supply CRUD
  const handleSaveSupply = async () => {
    if (!supplyForm.printer_id) return toast.error(t('print.select_printer'));
    try {
      const url = supplyForm.id ? `${API_URL}/print-management/supplies/${supplyForm.id}` : `${API_URL}/print-management/supplies`;
      const res = await authFetch(url, { method: supplyForm.id ? 'PUT' : 'POST', body: JSON.stringify(supplyForm) });
      if (res.ok) { toast.success(t('print.supply_saved')); setShowSupplyModal(false); setSupplyForm(emptySupply); fetchSupplies(); fetchStats(); }
      else { const e = await res.json(); toast.error(e.error); }
    } catch (e) { toast.error(t('print.save_error')); }
  };

  const handleDeleteSupply = async (id) => {
    if (!confirm(t('print.confirm_delete'))) return;
    try {
      const res = await authFetch(`${API_URL}/print-management/supplies/${id}`, { method: 'DELETE' });
      if (res.ok) { toast.success(t('print.deleted')); fetchSupplies(); fetchStats(); }
    } catch (e) { toast.error(t('print.delete_error')); }
  };

  // Quota CRUD
  const handleSaveQuota = async () => {
    if (!quotaForm.department_id) return toast.error(t('print.select_department'));
    try {
      const url = quotaForm.id ? `${API_URL}/print-management/quotas/${quotaForm.id}` : `${API_URL}/print-management/quotas`;
      const res = await authFetch(url, { method: quotaForm.id ? 'PUT' : 'POST', body: JSON.stringify(quotaForm) });
      if (res.ok) { toast.success(t('print.quota_saved')); setShowQuotaModal(false); setQuotaForm(emptyQuota); fetchQuotas(); fetchStats(); }
      else { const e = await res.json(); toast.error(e.error); }
    } catch (e) { toast.error(t('print.save_error')); }
  };

  const handleDeleteQuota = async (id) => {
    if (!confirm(t('print.confirm_delete'))) return;
    try {
      const res = await authFetch(`${API_URL}/print-management/quotas/${id}`, { method: 'DELETE' });
      if (res.ok) { toast.success(t('print.deleted')); fetchQuotas(); fetchStats(); }
    } catch (e) { toast.error(t('print.delete_error')); }
  };

  // Maintenance
  const handleSaveMaintenance = async () => {
    if (!maintenanceForm.printer_id || !maintenanceForm.maintenance_type) return toast.error(t('print.fill_required'));
    try {
      const res = await authFetch(`${API_URL}/print-management/maintenance`, { method: 'POST', body: JSON.stringify(maintenanceForm) });
      if (res.ok) { toast.success(t('print.maintenance_saved')); setShowMaintenanceModal(false); setMaintenanceForm(emptyMaintenance); fetchPrinters(); }
      else { const e = await res.json(); toast.error(e.error); }
    } catch (e) { toast.error(t('print.save_error')); }
  };

  const statusColors = { active: 'bg-emerald-100 text-emerald-700', inactive: 'bg-gray-100 text-gray-600', maintenance: 'bg-amber-100 text-amber-700', retired: 'bg-red-100 text-red-700' };
  const supplyColors = { ok: 'bg-emerald-100 text-emerald-700', low: 'bg-amber-100 text-amber-700', critical: 'bg-orange-100 text-orange-700', empty: 'bg-red-100 text-red-700', replaced: 'bg-gray-100 text-gray-600' };
  const typeLabels = { laser: t('print.type_laser'), inkjet: t('print.type_inkjet'), thermal: t('print.type_thermal'), dot_matrix: t('print.type_dot_matrix'), multifunction: t('print.type_multifunction') };

  const handleOpenSnmpModal = (printer) => {
    setSnmpModalPrinter(printer);
    setSnmpTestResult(null);
    setSnmpForm({
      community: printer.community || 'public',
      snmp_version: printer.snmp_version || 'v2c',
      port: printer.snmp_port || 161,
      ipp_enabled: printer.ipp_enabled ?? true,
      ipp_port: printer.ipp_port || 631,
      enabled: printer.snmp_enabled ?? true,
    });
    setShowSnmpModal(true);
  };

  const handleSaveSnmpConfig = async () => {
    if (!snmpModalPrinter) return;
    try {
      const res = await authFetch(`${API_URL}/print-management/monitoring/snmp-config/${snmpModalPrinter.printer_id || snmpModalPrinter.id}`, {
        method: 'POST', body: JSON.stringify(snmpForm),
      });
      if (res.ok) { toast.success(t('print.snmp_saved')); setShowSnmpModal(false); fetchLiveStatus(); }
      else { const e = await res.json(); toast.error(e.error || t('print.save_error')); }
    } catch (e) { toast.error(t('print.save_error')); }
  };

  const handleTestSnmp = async () => {
    if (!snmpModalPrinter) return;
    setTestingSnmp(true); setSnmpTestResult(null);
    try {
      const res = await authFetch(`${API_URL}/print-management/monitoring/test-snmp/${snmpModalPrinter.printer_id || snmpModalPrinter.id}`, {
        method: 'POST', body: JSON.stringify(snmpForm),
      });
      const data = await res.json();
      setSnmpTestResult(data);
    } catch (e) { setSnmpTestResult({ error: e.message }); }
    finally { setTestingSnmp(false); }
  };

  const navSections = [
    {
      title: t('print.nav_overview'),
      items: [
        { id: 'dashboard', label: t('print.tab_dashboard'), icon: '🏠' },
      ]
    },
    {
      title: t('print.nav_devices'),
      items: [
        { id: 'printers', label: t('print.tab_printers'), icon: '🖨️' },
        { id: 'supplies', label: t('print.tab_supplies'), icon: '🎨' },
        { id: 'live', label: t('print.tab_live'), icon: '📡' },
      ]
    },
    {
      title: t('print.nav_analytics'),
      items: [
        { id: 'analytics', label: t('print.tab_analytics'), icon: '📈' },
        { id: 'costs', label: t('print.tab_costs'), icon: '💰' },
      ]
    },
    {
      title: t('print.nav_admin'),
      items: [
        { id: 'quotas', label: t('print.tab_quotas'), icon: '📊' },
        { id: 'maintenance', label: t('print.tab_maintenance'), icon: '🔧', badge: dueMaintenances.length || null },
        { id: 'policies', label: t('print.tab_policies'), icon: '📋' },
        { id: 'incidents', label: t('print.tab_incidents'), icon: '🎫', badge: printerTickets.length || null },
      ]
    },
  ];

  const colorMap = { teal: 'bg-teal-500', violet: 'bg-violet-500', purple: 'bg-purple-500', blue: 'bg-blue-500', gray: 'bg-gray-600', cyan: 'bg-cyan-400', pink: 'bg-fuchsia-500', yellow: 'bg-yellow-400' };
  const UsageBar = ({ value, max, color = 'teal' }) => {
    const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;
    const barColor = pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-amber-500' : (colorMap[color] || 'bg-teal-500');
    return (
      <div className="w-full bg-gray-100 rounded-full h-2.5">
        <div className={`h-2.5 rounded-full transition-all ${barColor}`} style={{ width: `${pct}%` }} />
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100/50">
      <Toaster position="top-center" toastOptions={{ duration: 3000 }} />
      <PageHeader title={t('print.title')} subtitle={t('print.subtitle')} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all relative overflow-hidden group">
              <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:opacity-10 transition-opacity"><span className="text-7xl">🖨️</span></div>
              <div className="text-3xl font-black text-gray-800">{stats.total}</div>
              <div className="text-xs text-gray-500 font-bold mt-1 uppercase tracking-wider">{t('print.total_printers')}</div>
            </div>
            <div className="bg-gradient-to-br from-emerald-50 to-emerald-100/50 rounded-2xl border border-emerald-100 p-5 shadow-sm hover:shadow-md transition-all">
              <div className="text-3xl font-black text-emerald-600">{stats.active}</div>
              <div className="text-xs text-emerald-600/80 font-bold mt-1 uppercase tracking-wider">{t('print.active_printers')}</div>
            </div>
            <div className="bg-gradient-to-br from-amber-50 to-amber-100/50 rounded-2xl border border-amber-100 p-5 shadow-sm hover:shadow-md transition-all">
              <div className="text-3xl font-black text-amber-600">{stats.in_maintenance}</div>
              <div className="text-xs text-amber-600/80 font-bold mt-1 uppercase tracking-wider">{t('print.in_maintenance')}</div>
            </div>
            <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-2xl border border-blue-100 p-5 shadow-sm hover:shadow-md transition-all relative overflow-hidden group">
              <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:opacity-20 transition-opacity"><span className="text-7xl">📄</span></div>
              <div className="text-3xl font-black text-blue-600">{Number(stats.total_pages).toLocaleString()}</div>
              <div className="text-xs text-blue-600/80 font-bold mt-1 uppercase tracking-wider">{t('print.total_pages')}</div>
            </div>
            <div className="bg-gradient-to-br from-orange-50 to-orange-100/50 rounded-2xl border border-orange-100 p-5 shadow-sm hover:shadow-md transition-all relative overflow-hidden">
              <div className="text-3xl font-black text-orange-600">{(stats.supplies?.low || 0) + (stats.supplies?.critical || 0)}</div>
              <div className="text-xs text-orange-600/80 font-bold mt-1 uppercase tracking-wider">{t('print.low_supplies')}</div>
            </div>
            <div className="bg-gradient-to-br from-red-50 to-red-100/50 rounded-2xl border border-red-100 p-5 shadow-sm hover:shadow-md transition-all relative overflow-hidden">
              <div className="absolute top-4 right-4 animate-pulse"><span className="text-red-500 text-sm">⚠️</span></div>
              <div className="text-3xl font-black text-red-600">{stats.supplies?.empty || 0}</div>
              <div className="text-xs text-red-600/80 font-bold mt-1 uppercase tracking-wider">{t('print.empty_supplies')}</div>
            </div>
          </div>
        )}

        {/* Main Layout: Sidebar + Content */}
        <div className="flex gap-0 bg-white rounded-2xl border border-gray-200/60 shadow-sm overflow-hidden min-h-[600px]">
          {/* Mobile sidebar toggle */}
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="lg:hidden fixed bottom-6 right-6 z-50 w-14 h-14 bg-violet-600 text-white rounded-2xl shadow-lg shadow-violet-300 flex items-center justify-center text-xl hover:bg-violet-700 transition-all">
            {sidebarOpen ? '✕' : '☰'}
          </button>

          {/* Sidebar Navigation */}
          <div className={`${sidebarOpen ? 'translate-x-0' : (lang === 'ar' ? 'translate-x-full lg:translate-x-0' : '-translate-x-full lg:translate-x-0')} fixed lg:relative inset-y-0 ${lang === 'ar' ? 'right-0' : 'left-0'} z-40 lg:z-0 w-64 lg:w-56 xl:w-64 flex-shrink-0 transition-transform duration-300 ease-in-out lg:transition-none overflow-y-auto`}>
            <div className="bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 h-full">
              {/* Sidebar header */}
              <div className="px-5 py-5 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-violet-500/20 rounded-xl flex items-center justify-center"><span className="text-lg">🖨️</span></div>
                  <div>
                    <div className="text-sm font-bold text-white">{t('print.sidebar_title')}</div>
                    <div className="text-[10px] text-slate-400 font-medium">{t('print.sidebar_subtitle')}</div>
                  </div>
                </div>
              </div>

              {/* Navigation sections */}
              <nav className="px-3 py-4 space-y-5">
                {navSections.map((section, si) => (
                  <div key={si}>
                    <div className="px-3 mb-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest">{section.title}</div>
                    <div className="space-y-0.5">
                      {section.items.map(item => (
                        <button key={item.id} onClick={() => { setActiveTab(item.id); setSidebarOpen(false); }}
                          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group ${
                            activeTab === item.id
                              ? 'bg-violet-500/20 text-white shadow-sm shadow-violet-500/10'
                              : 'text-slate-400 hover:text-white hover:bg-white/5'
                          }`}>
                          <span className={`text-base transition-transform duration-200 ${activeTab === item.id ? 'scale-110' : 'group-hover:scale-105'}`}>{item.icon}</span>
                          <span className="flex-1 text-start">{item.label}</span>
                          {activeTab === item.id && <div className={`w-1.5 h-5 bg-violet-500 rounded-full`} />}
                          {item.badge && activeTab !== item.id && (
                            <span className="min-w-[20px] h-5 px-1.5 bg-red-500/90 text-white text-[10px] font-bold rounded-full flex items-center justify-center">{item.badge}</span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </nav>

              {/* Sidebar footer — quick stats */}
              {stats && (
                <div className="mx-3 mt-2 mb-4 p-3 bg-white/5 rounded-xl border border-white/10">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="text-center">
                      <div className="text-lg font-black text-white">{stats.active}</div>
                      <div className="text-[9px] text-slate-500 font-bold uppercase">{t('print.active_printers')}</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-black text-emerald-400">{Number(stats.total_pages || 0).toLocaleString()}</div>
                      <div className="text-[9px] text-slate-500 font-bold uppercase">{t('print.total_pages')}</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Mobile overlay */}
          {sidebarOpen && <div className="fixed inset-0 bg-black/40 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />}

          {/* Content area */}
          <div className="flex-1 min-w-0">
          <div className="p-6 bg-white">
            <AnimatePresence mode="wait">
              {/* ── EXECUTIVE DASHBOARD TAB ── */}
              {activeTab === 'dashboard' && (
                <motion.div key="dashboard" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  {execLoading ? (
                    <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" /></div>
                  ) : !execSummary ? (
                    <div className="text-center py-20 bg-gray-50/50 rounded-2xl border-2 border-dashed border-gray-200">
                      <span className="text-6xl">🏠</span>
                      <p className="text-gray-500 text-md mt-4 font-semibold">{t('print.no_dashboard_data')}</p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {/* Export Buttons */}
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => handleExportReport('excel')} className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white rounded-xl text-sm font-bold hover:bg-emerald-600 shadow-sm transition-all">
                          📊 {t('print.export_excel')}
                        </button>
                        <button onClick={() => handleExportReport('pdf')} className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-xl text-sm font-bold hover:bg-red-600 shadow-sm transition-all">
                          📄 {t('print.export_pdf')}
                        </button>
                      </div>
                      {/* KPI Hero Cards */}
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                        {/* Total Pages This Month */}
                        <div className="relative bg-gradient-to-br from-violet-500 to-purple-600 rounded-2xl p-5 text-white shadow-lg shadow-violet-200 overflow-hidden group">
                          <div className="absolute -right-3 -bottom-3 opacity-10 group-hover:opacity-20 transition-opacity text-7xl">📄</div>
                          <div className="text-xs font-bold uppercase tracking-wider opacity-80">{t('print.dash_pages_month')}</div>
                          <div className="text-3xl font-black mt-2">{Number(execSummary.this_month?.total_pages || 0).toLocaleString()}</div>
                          {execSummary.change?.pages_pct != null && (
                            <div className={`flex items-center gap-1 mt-2 text-xs font-bold ${execSummary.change.pages_pct >= 0 ? 'text-emerald-200' : 'text-red-200'}`}>
                              <span>{execSummary.change.pages_pct >= 0 ? '▲' : '▼'}</span>
                              <span>{Math.abs(execSummary.change.pages_pct)}% {t('print.dash_vs_last')}</span>
                            </div>
                          )}
                        </div>

                        {/* Total Cost This Month */}
                        <div className="relative bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl p-5 text-white shadow-lg shadow-emerald-200 overflow-hidden group">
                          <div className="absolute -right-3 -bottom-3 opacity-10 group-hover:opacity-20 transition-opacity text-7xl">💰</div>
                          <div className="text-xs font-bold uppercase tracking-wider opacity-80">{t('print.dash_cost_month')}</div>
                          <div className="text-3xl font-black mt-2">{Number(execSummary.this_month?.total_cost || 0).toLocaleString()} <span className="text-base font-bold opacity-70">EGP</span></div>
                          {execSummary.change?.cost_pct != null && (
                            <div className={`flex items-center gap-1 mt-2 text-xs font-bold ${execSummary.change.cost_pct <= 0 ? 'text-emerald-200' : 'text-red-200'}`}>
                              <span>{execSummary.change.cost_pct >= 0 ? '▲' : '▼'}</span>
                              <span>{Math.abs(execSummary.change.cost_pct)}% {t('print.dash_vs_last')}</span>
                            </div>
                          )}
                        </div>

                        {/* Total Jobs */}
                        <div className="relative bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl p-5 text-white shadow-lg shadow-blue-200 overflow-hidden group">
                          <div className="absolute -right-3 -bottom-3 opacity-10 group-hover:opacity-20 transition-opacity text-7xl">🗂️</div>
                          <div className="text-xs font-bold uppercase tracking-wider opacity-80">{t('print.dash_jobs_month')}</div>
                          <div className="text-3xl font-black mt-2">{Number(execSummary.this_month?.total_jobs || 0).toLocaleString()}</div>
                          {execSummary.change?.jobs_pct != null && (
                            <div className={`flex items-center gap-1 mt-2 text-xs font-bold ${execSummary.change.jobs_pct >= 0 ? 'text-emerald-200' : 'text-red-200'}`}>
                              <span>{execSummary.change.jobs_pct >= 0 ? '▲' : '▼'}</span>
                              <span>{Math.abs(execSummary.change.jobs_pct)}% {t('print.dash_vs_last')}</span>
                            </div>
                          )}
                        </div>

                        {/* Active Users */}
                        <div className="relative bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl p-5 text-white shadow-lg shadow-amber-200 overflow-hidden group">
                          <div className="absolute -right-3 -bottom-3 opacity-10 group-hover:opacity-20 transition-opacity text-7xl">👥</div>
                          <div className="text-xs font-bold uppercase tracking-wider opacity-80">{t('print.dash_active_users')}</div>
                          <div className="text-3xl font-black mt-2">{execSummary.this_month?.unique_users || 0}</div>
                          <div className="text-xs opacity-70 mt-2 font-medium">{execSummary.this_month?.active_printers || 0} {t('print.dash_printers_used')}</div>
                        </div>

                        {/* Alerts */}
                        <div className="relative bg-gradient-to-br from-red-500 to-rose-600 rounded-2xl p-5 text-white shadow-lg shadow-red-200 overflow-hidden group">
                          <div className="absolute -right-3 -bottom-3 opacity-10 group-hover:opacity-20 transition-opacity text-7xl">🔔</div>
                          <div className="text-xs font-bold uppercase tracking-wider opacity-80">{t('print.dash_alerts')}</div>
                          <div className="text-3xl font-black mt-2">{(execSummary.alerts?.errors || 0) + (execSummary.alerts?.warnings || 0)}</div>
                          <div className="text-xs opacity-70 mt-2 font-medium">{execSummary.alerts?.errors || 0} {t('print.dash_errors')} · {execSummary.alerts?.warnings || 0} {t('print.dash_warnings')}</div>
                        </div>
                      </div>

                      {/* Printer Fleet Health */}
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                          <h4 className="text-sm font-extrabold text-gray-700 mb-4 flex items-center gap-2">🖨️ {t('print.dash_fleet_health')}</h4>
                          <div className="flex items-center justify-center">
                            <ResponsiveContainer width="100%" height={180}>
                              <PieChart>
                                <Pie data={[
                                  { name: t('print.status_active'), value: execSummary.printers?.active || 0 },
                                  { name: t('print.status_maintenance'), value: execSummary.printers?.maintenance || 0 },
                                  { name: t('print.status_retired'), value: execSummary.printers?.retired || 0 },
                                ].filter(d => d.value > 0)} dataKey="value" cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={3}
                                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                                  <Cell fill="#10b981" />
                                  <Cell fill="#f59e0b" />
                                  <Cell fill="#ef4444" />
                                </Pie>
                                <Tooltip />
                              </PieChart>
                            </ResponsiveContainer>
                          </div>
                          <div className="flex justify-center gap-4 mt-2 text-xs">
                            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> {t('print.status_active')} ({execSummary.printers?.active || 0})</span>
                            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> {t('print.status_maintenance')} ({execSummary.printers?.maintenance || 0})</span>
                            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-red-500" /> {t('print.status_retired')} ({execSummary.printers?.retired || 0})</span>
                          </div>
                        </div>

                        {/* Top Departments */}
                        <div className="lg:col-span-2 bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                          <h4 className="text-sm font-extrabold text-gray-700 mb-4 flex items-center gap-2">🏢 {t('print.dash_top_depts')}</h4>
                          {execSummary.top_departments?.length > 0 ? (
                            <ResponsiveContainer width="100%" height={200}>
                              <BarChart data={execSummary.top_departments} layout="vertical" margin={{ left: 10, right: 20 }}>
                                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                                <XAxis type="number" tick={{ fontSize: 10 }} />
                                <YAxis dataKey="department_name" type="category" width={100} tick={{ fontSize: 11 }} />
                                <Tooltip formatter={(v, n) => [n === 'total_cost' ? `${v} EGP` : v, n === 'total_cost' ? t('print.cost') : t('print.pages')]} />
                                <Bar dataKey="total_pages" fill="#7c3aed" radius={[0,4,4,0]} name={t('print.pages')} />
                                <Bar dataKey="total_cost" fill="#10b981" radius={[0,4,4,0]} name={t('print.cost')} />
                              </BarChart>
                            </ResponsiveContainer>
                          ) : (
                            <div className="text-center py-10 text-gray-400 text-sm">{t('print.no_data_yet')}</div>
                          )}
                        </div>
                      </div>

                      {/* Color vs BW + Avg Cost */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Color vs BW Breakdown */}
                        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                          <h4 className="text-sm font-extrabold text-gray-700 mb-4 flex items-center gap-2">🎨 {t('print.color_vs_bw')}</h4>
                          {(execSummary.this_month?.color_pages > 0 || execSummary.this_month?.bw_pages > 0) ? (
                            <>
                              <div className="flex items-center gap-6 mb-4">
                                <div className="flex-1">
                                  <div className="text-2xl font-black text-gray-700">{Number(execSummary.this_month?.bw_pages || 0).toLocaleString()}</div>
                                  <div className="text-xs text-gray-400 font-bold uppercase">{t('print.bw_pages')}</div>
                                </div>
                                <div className="flex-1">
                                  <div className="text-2xl font-black text-cyan-600">{Number(execSummary.this_month?.color_pages || 0).toLocaleString()}</div>
                                  <div className="text-xs text-cyan-500 font-bold uppercase">{t('print.color_pages')}</div>
                                </div>
                              </div>
                              <div className="w-full bg-gray-100 rounded-full h-4 overflow-hidden">
                                {(() => {
                                  const total = (execSummary.this_month?.bw_pages || 0) + (execSummary.this_month?.color_pages || 0);
                                  const bwPct = total > 0 ? ((execSummary.this_month?.bw_pages || 0) / total * 100) : 0;
                                  return <div className="h-4 bg-gradient-to-r from-gray-500 to-gray-600 rounded-full" style={{ width: `${bwPct}%` }} />;
                                })()}
                              </div>
                              <div className="flex justify-between text-[10px] text-gray-400 mt-1">
                                <span>{t('print.bw_pages')}</span>
                                <span>{t('print.color_pages')}</span>
                              </div>
                            </>
                          ) : (
                            <div className="text-center py-10 text-gray-400 text-sm">{t('print.no_data_yet')}</div>
                          )}
                        </div>

                        {/* Month Summary Box */}
                        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                          <h4 className="text-sm font-extrabold text-gray-700 mb-4 flex items-center gap-2">📊 {t('print.dash_month_summary')}</h4>
                          <div className="space-y-3">
                            <div className="flex items-center justify-between bg-gray-50 px-4 py-3 rounded-xl">
                              <span className="text-sm font-bold text-gray-600">{t('print.dash_avg_cost_job')}</span>
                              <span className="text-lg font-black text-gray-800">{Number(execSummary.this_month?.avg_cost_per_job || 0).toFixed(2)} <span className="text-xs text-gray-400">EGP</span></span>
                            </div>
                            <div className="flex items-center justify-between bg-gray-50 px-4 py-3 rounded-xl">
                              <span className="text-sm font-bold text-gray-600">{t('print.dash_lifetime_pages')}</span>
                              <span className="text-lg font-black text-gray-800">{Number(execSummary.printers?.lifetime_pages || 0).toLocaleString()}</span>
                            </div>
                            <div className="flex items-center justify-between bg-gray-50 px-4 py-3 rounded-xl">
                              <span className="text-sm font-bold text-gray-600">{t('print.dash_prev_month_cost')}</span>
                              <span className="text-lg font-black text-gray-800">{Number(execSummary.prev_month?.total_cost || 0).toLocaleString()} <span className="text-xs text-gray-400">EGP</span></span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Low Supplies + Unused Printers */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Low Supplies */}
                        <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
                          <div className="px-5 py-3 border-b border-gray-100 bg-orange-50/50 flex items-center gap-2">
                            <span className="animate-pulse">⚠️</span>
                            <h4 className="text-sm font-extrabold text-orange-700">{t('print.dash_low_supplies')} ({execSummary.low_supplies?.length || 0})</h4>
                          </div>
                          {execSummary.low_supplies?.length > 0 ? (
                            <div className="divide-y divide-gray-50">
                              {execSummary.low_supplies.map((s, i) => (
                                <div key={i} className="flex items-center gap-3 px-5 py-3 hover:bg-orange-50/30 transition-colors">
                                  <div className={`w-3 h-3 rounded-full flex-shrink-0 ${s.level <= 5 ? 'bg-red-500' : s.level <= 15 ? 'bg-orange-400' : 'bg-amber-400'}`} />
                                  <div className="flex-1 min-w-0">
                                    <div className="text-sm font-bold text-gray-700 truncate">{s.printer_name}</div>
                                    <div className="text-xs text-gray-400">{s.color} {s.type}</div>
                                  </div>
                                  <div className={`text-sm font-black ${s.level <= 5 ? 'text-red-600' : s.level <= 15 ? 'text-orange-500' : 'text-amber-500'}`}>{s.level}%</div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="text-center py-8 text-gray-400 text-sm">✅ {t('print.dash_all_supplies_ok')}</div>
                          )}
                        </div>

                        {/* Unused Printers */}
                        <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
                          <div className="px-5 py-3 border-b border-gray-100 bg-gray-50/50 flex items-center gap-2">
                            <span>💤</span>
                            <h4 className="text-sm font-extrabold text-gray-700">{t('print.dash_unused_printers')} ({execSummary.unused_printers?.length || 0})</h4>
                          </div>
                          {execSummary.unused_printers?.length > 0 ? (
                            <div className="divide-y divide-gray-50">
                              {execSummary.unused_printers.map((p, i) => (
                                <div key={i} className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50/50 transition-colors">
                                  <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center text-gray-400">🖨️</div>
                                  <div className="flex-1 min-w-0">
                                    <div className="text-sm font-bold text-gray-700 truncate">{p.name}</div>
                                    <div className="text-xs text-gray-400">{p.model} · {p.location || p.department_name || '—'}</div>
                                  </div>
                                  <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 text-[10px] font-bold">{t('print.dash_no_jobs')}</span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="text-center py-8 text-gray-400 text-sm">🎉 {t('print.dash_all_used')}</div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

              {/* ── PRINTERS TAB ── */}
              {activeTab === 'printers' && (
                <motion.div key="printers" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <div className="flex flex-wrap items-center gap-3 mb-6 bg-gray-50 p-3 rounded-xl border border-gray-100">
                    <div className="relative">
                      <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder={t('print.search_placeholder')} dir="ltr"
                        className="pl-10 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-violet-400 w-64 shadow-sm" />
                      <svg className="w-4 h-4 text-gray-400 absolute left-3 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
                    </div>
                    <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="border border-gray-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400 shadow-sm bg-white">
                      <option value="">{t('print.all_statuses')}</option>
                      <option value="active">{t('print.status_active')}</option>
                      <option value="inactive">{t('print.status_inactive')}</option>
                      <option value="maintenance">{t('print.status_maintenance')}</option>
                      <option value="retired">{t('print.status_retired')}</option>
                    </select>
                    <select value={filterType} onChange={e => setFilterType(e.target.value)} className="border border-gray-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400 shadow-sm bg-white">
                      <option value="">{t('print.all_types')}</option>
                      <option value="laser">{t('print.type_laser')}</option>
                      <option value="inkjet">{t('print.type_inkjet')}</option>
                      <option value="thermal">{t('print.type_thermal')}</option>
                      <option value="multifunction">{t('print.type_multifunction')}</option>
                    </select>
                    <button onClick={() => { setEditing(null); setForm(emptyPrinter); setShowModal(true); }}
                      className="ms-auto px-5 py-2.5 bg-gradient-to-r from-violet-600 to-purple-600 text-white rounded-xl text-sm font-bold hover:shadow-lg hover:-translate-y-0.5 transition-all">
                      + {t('print.add_printer')}
                    </button>
                  </div>

                  {loading ? (
                    <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" /></div>
                  ) : printers.length === 0 ? (
                    <div className="text-center py-16">
                      <span className="text-5xl">🖨️</span>
                      <p className="text-gray-500 text-sm mt-4 font-semibold">{t('print.no_printers')}</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-gray-100">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-50/80">
                          <tr className="border-b border-gray-100">
                            <th className="text-start py-3.5 px-4 text-xs font-extrabold text-gray-500 uppercase tracking-widest">{t('print.name')}</th>
                            <th className="text-start py-3.5 px-4 text-xs font-extrabold text-gray-500 uppercase tracking-widest">{t('print.model')}</th>
                            <th className="text-start py-3.5 px-4 text-xs font-extrabold text-gray-500 uppercase tracking-widest">{t('print.type')}</th>
                            <th className="text-start py-3.5 px-4 text-xs font-extrabold text-gray-500 uppercase tracking-widest">IP</th>
                            <th className="text-start py-3.5 px-4 text-xs font-extrabold text-gray-500 uppercase tracking-widest">{t('print.department')}</th>
                            <th className="text-start py-3.5 px-4 text-xs font-extrabold text-gray-500 uppercase tracking-widest">{t('print.status')}</th>
                            <th className="text-start py-3.5 px-4 text-xs font-extrabold text-gray-500 uppercase tracking-widest">{t('print.supplies_status')}</th>
                            <th className="text-start py-3.5 px-4 text-xs font-extrabold text-gray-500 uppercase tracking-widest">{t('print.actions')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {printers.map((p, i) => (
                            <tr key={p.id} className="hover:bg-violet-50/50 transition-colors group">
                              <td className="py-4 px-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-lg shadow-sm">{p.type === 'multifunction' ? '📠' : '🖨️'}</div>
                                  <div>
                                    <div className="font-bold text-gray-800 cursor-pointer group-hover:text-violet-600 transition-colors" onClick={() => handleViewDetail(p.id)}>{p.name}</div>
                                    <div className="text-xs text-gray-400 font-mono tracking-tight">{p.serial_number || '—'}</div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-4 px-4 text-gray-600 text-sm">{p.brand ? <span className="font-semibold">{p.brand}</span> : ''} {p.model ? <span className="text-xs">{p.model}</span> : '—'}</td>
                              <td className="py-4 px-4 text-sm"><span className="bg-gray-100 text-gray-600 px-2 py-1 rounded-md text-xs font-medium border border-gray-200 shadow-sm">{typeLabels[p.type] || p.type}</span></td>
                              <td className="py-4 px-4 font-mono text-xs text-blue-600 bg-blue-50/50 rounded px-2">{p.ip_address || '—'}</td>
                              <td className="py-4 px-4 text-sm text-gray-600 font-medium">{p.department_name || '—'}</td>
                              <td className="py-4 px-4"><span className={`px-3 py-1 rounded-full text-xs font-bold border ${statusColors[p.status].replace('bg-','border-').replace('100','200')} ${statusColors[p.status]}`}>{t(`print.status_${p.status}`)}</span></td>
                              <td className="py-4 px-4">
                                {p.supply_alerts > 0 ? (
                                  <span className="flex items-center gap-1 w-max px-2.5 py-1 rounded-full text-xs font-bold bg-orange-50 border border-orange-200 text-orange-700 shadow-sm"><span className="animate-pulse">⚠️</span> {p.supply_alerts}</span>
                                ) : (
                                  <span className="flex items-center gap-1 w-max px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 border border-emerald-200 text-emerald-700 shadow-sm">✓ OK</span>
                                )}
                              </td>
                              <td className="py-4 px-4">
                                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <button onClick={() => handleViewDetail(p.id)} className="p-1.5 rounded-lg hover:bg-violet-50 text-violet-600 transition-colors" title={t('print.details')}>
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                                  </button>
                                  <button onClick={() => { setEditing(p.id); setForm({ ...emptyPrinter, ...Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v ?? ''])) }); setShowModal(true); }} className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600 transition-colors" title={t('print.edit')}>
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                                  </button>
                                  <button onClick={() => handleDeletePrinter(p.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 transition-colors" title={t('print.delete')}>
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </motion.div>
              )}

              {/* ── SUPPLIES TAB ── */}
              {activeTab === 'supplies' && (
                <motion.div key="supplies" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <div className="flex items-center justify-between mb-6 bg-gray-50 p-3 rounded-xl border border-gray-100">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white shadow-sm rounded-lg flex items-center justify-center text-xl">🎨</div>
                      <h3 className="text-md font-extrabold text-gray-800">{t('print.tab_supplies')}</h3>
                    </div>
                    <button onClick={() => { setSupplyForm(emptySupply); setShowSupplyModal(true); }}
                      className="px-5 py-2.5 bg-gradient-to-r from-violet-600 to-purple-600 text-white rounded-xl text-sm font-bold hover:shadow-lg hover:-translate-y-0.5 transition-all">
                      + {t('print.add_supply')}
                    </button>
                  </div>
                  {supplies.length === 0 ? (
                    <div className="text-center py-20 bg-gray-50/50 rounded-2xl border-2 border-dashed border-gray-200">
                      <span className="text-6xl grayscale opacity-50">🎨</span>
                      <p className="text-gray-500 text-md mt-4 font-semibold">{t('print.no_supplies')}</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                      {supplies.map(s => (
                        <div key={s.id} className="bg-white border border-gray-100 rounded-2xl p-5 hover:shadow-xl hover:border-violet-200 transition-all group relative overflow-hidden">
                          <div className={`absolute top-0 left-0 w-full h-1 ${supplyColors[s.status].includes('emerald') ? 'bg-emerald-400' : supplyColors[s.status].includes('red') ? 'bg-red-500' : supplyColors[s.status].includes('orange') ? 'bg-orange-400' : 'bg-amber-400'}`} />
                          <div className="flex items-start justify-between mb-4 mt-1">
                            <div className="flex gap-3 items-center">
                              <div className="w-10 h-10 rounded-full bg-gray-50 border border-gray-100 flex items-center justify-center shadow-inner">
                                <div className={`w-6 h-6 rounded-full ${s.color === 'black' ? 'bg-gray-800' : s.color === 'cyan' ? 'bg-cyan-400' : s.color === 'magenta' ? 'bg-fuchsia-500' : s.color === 'yellow' ? 'bg-yellow-400' : 'bg-gray-300'}`} />
                              </div>
                              <div>
                                <div className="font-bold text-gray-800 text-sm line-clamp-1" title={s.printer_name}>{s.printer_name}</div>
                                <div className="text-xs text-gray-500 font-medium capitalize tracking-wide">{s.supply_type}</div>
                              </div>
                            </div>
                          </div>
                          
                          <div className="bg-gray-50 rounded-xl p-3 mb-4 border border-gray-100">
                            <div className="flex justify-between items-end mb-2">
                              <span className="text-[10px] uppercase font-bold text-gray-400">{t('print.level')}</span>
                              <span className={`text-xl font-black ${s.current_level < 10 ? 'text-red-600' : s.current_level < 30 ? 'text-amber-500' : 'text-emerald-600'}`}>{s.current_level}%</span>
                            </div>
                            <UsageBar value={s.current_level} max={100} color={s.color === 'black' ? 'gray' : s.color === 'cyan' ? 'cyan' : s.color === 'magenta' ? 'pink' : s.color === 'yellow' ? 'yellow' : 'violet'} />
                            <div className="flex justify-between items-center mt-3">
                              <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border ${supplyColors[s.status].replace('bg-','border-').replace('100','200')} ${supplyColors[s.status]}`}>{t(`print.supply_${s.status}`)}</span>
                              {s.model_number && <span className="text-xs font-mono text-gray-400 bg-white px-2 py-0.5 rounded border border-gray-100 shadow-sm">{s.model_number}</span>}
                            </div>
                          </div>

                          <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => { setSupplyForm(s); setShowSupplyModal(true); }} className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-600 text-xs font-bold hover:bg-blue-100">{t('print.edit')}</button>
                            <button onClick={() => handleDeleteSupply(s.id)} className="px-3 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-bold hover:bg-red-100">{t('print.delete')}</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}

              {/* ── QUOTAS TAB ── */}
              {activeTab === 'quotas' && (
                <motion.div key="quotas" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <div className="flex items-center justify-between mb-6 bg-gray-50 p-3 rounded-xl border border-gray-100">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white shadow-sm rounded-lg flex items-center justify-center text-xl">📊</div>
                      <h3 className="text-md font-extrabold text-gray-800">{t('print.tab_quotas')}</h3>
                    </div>
                    <button onClick={() => { setQuotaForm(emptyQuota); setShowQuotaModal(true); }}
                      className="px-5 py-2.5 bg-gradient-to-r from-violet-600 to-purple-600 text-white rounded-xl text-sm font-bold hover:shadow-lg hover:-translate-y-0.5 transition-all">
                      + {t('print.add_quota')}
                    </button>
                  </div>
                  {quotas.length === 0 ? (
                    <div className="text-center py-20 bg-gray-50/50 rounded-2xl border-2 border-dashed border-gray-200">
                      <span className="text-6xl grayscale opacity-50">📊</span>
                      <p className="text-gray-500 text-md mt-4 font-semibold">{t('print.no_quotas')}</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      {quotas.map(q => (
                        <div key={q.id} className="bg-white border border-gray-100 rounded-2xl p-6 hover:shadow-xl hover:border-violet-200 transition-all group relative overflow-hidden">
                          <div className={`absolute top-0 left-0 w-full h-1 ${q.status === 'exceeded' ? 'bg-red-500' : 'bg-emerald-400'}`} />
                          <div className="flex items-start justify-between mb-6 mt-1">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-violet-50 text-violet-600 flex items-center justify-center text-lg font-bold">🏢</div>
                              <div className="font-extrabold text-gray-800 text-lg">{q.department_name}</div>
                            </div>
                            <span className={`px-3 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border ${q.status === 'exceeded' ? 'bg-red-50 text-red-600 border-red-200 shadow-sm' : 'bg-emerald-50 text-emerald-600 border-emerald-200 shadow-sm'}`}>
                              {q.status === 'exceeded' ? t('print.quota_exceeded') : t('print.quota_active')}
                            </span>
                          </div>
                          
                          <div className="space-y-5 bg-gray-50/80 p-4 rounded-xl border border-gray-100">
                            <div>
                              <div className="flex justify-between items-end mb-2">
                                <span className="text-[10px] font-bold uppercase text-gray-500 tracking-wider bg-white px-2 py-0.5 rounded border border-gray-100 shadow-sm">{t('print.bw_usage')}</span>
                                <span className="font-mono text-sm font-bold text-gray-700">{q.current_usage} <span className="text-gray-400 text-xs font-normal">/ {q.monthly_limit}</span></span>
                              </div>
                              <UsageBar value={q.current_usage} max={q.monthly_limit} color="gray" />
                            </div>
                            <div>
                              <div className="flex justify-between items-end mb-2">
                                <span className="text-[10px] font-bold uppercase tracking-wider bg-gradient-to-r from-cyan-100 via-purple-100 to-yellow-100 text-gray-700 px-2 py-0.5 rounded border border-gray-200 shadow-sm">{t('print.color_usage')}</span>
                                <span className="font-mono text-sm font-bold text-gray-700">{q.color_usage} <span className="text-gray-400 text-xs font-normal">/ {q.color_limit}</span></span>
                              </div>
                              <UsageBar value={q.color_usage} max={q.color_limit} color="purple" />
                            </div>
                          </div>
                          <div className="flex justify-end gap-2 mt-5 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => { setQuotaForm(q); setShowQuotaModal(true); }} className="px-4 py-2 rounded-xl bg-blue-50 text-blue-600 text-xs font-bold hover:bg-blue-100">{t('print.edit')}</button>
                            <button onClick={() => handleDeleteQuota(q.id)} className="px-4 py-2 rounded-xl bg-red-50 text-red-600 text-xs font-bold hover:bg-red-100">{t('print.delete')}</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}

              {/* ── LIVE MONITOR TAB ── */}
              {activeTab === 'live' && (
                <motion.div key="live" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <div className="flex items-center justify-between mb-6 bg-gray-50 p-3 rounded-xl border border-gray-100">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white shadow-sm rounded-lg flex items-center justify-center text-xl">📡</div>
                      <div>
                        <h3 className="text-md font-extrabold text-gray-800">{t('print.tab_live')}</h3>
                        <p className="text-xs text-gray-400">{t('print.live_subtitle')}</p>
                      </div>
                    </div>
                    <button onClick={fetchLiveStatus} className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm font-bold text-gray-600 hover:bg-gray-50 shadow-sm">
                      🔄 {t('print.refresh')}
                    </button>
                  </div>

                  {liveLoading ? (
                    <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" /></div>
                  ) : liveStatus.length === 0 ? (
                    <div className="text-center py-20 bg-gray-50/50 rounded-2xl border-2 border-dashed border-gray-200">
                      <span className="text-6xl">📡</span>
                      <p className="text-gray-500 text-md mt-4 font-semibold">{t('print.no_live_data')}</p>
                      <p className="text-gray-400 text-sm mt-1">{t('print.no_live_hint')}</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                      {liveStatus.map(ls => {
                        const toners = Array.isArray(ls.toner_levels) ? ls.toner_levels : (ls.toner_levels ? JSON.parse(ls.toner_levels) : []);
                        const errors = Array.isArray(ls.error_states) ? ls.error_states : (ls.error_states ? JSON.parse(ls.error_states) : []);
                        const isOnline = ls.reachable && ls.status !== 'offline';
                        return (
                          <div key={ls.printer_id} className={`bg-white border rounded-2xl p-5 shadow-sm hover:shadow-md transition-all relative overflow-hidden ${!isOnline ? 'border-red-200 bg-red-50/30' : errors.length > 0 ? 'border-amber-200 bg-amber-50/20' : 'border-gray-100 hover:border-violet-200'}`}>
                            {/* Status pulse */}
                            <div className="flex items-start justify-between mb-4">
                              <div className="flex items-center gap-3">
                                <div className="relative">
                                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl ${isOnline ? 'bg-emerald-50' : 'bg-red-50'}`}>🖨️</div>
                                  <span className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${isOnline ? 'bg-emerald-400' : 'bg-red-400'}`}>
                                    {isOnline && <span className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-75" />}
                                  </span>
                                </div>
                                <div>
                                  <div className="font-bold text-gray-800 text-sm">{ls.printer_name}</div>
                                  <div className="text-xs text-gray-400 font-mono">{ls.ip_address}</div>
                                </div>
                              </div>
                              <div className="flex items-center gap-1">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${isOnline ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 'bg-red-50 text-red-500 border-red-200'}`}>
                                  {isOnline ? t('print.online') : t('print.offline')}
                                </span>
                                <button onClick={() => handleOpenSnmpModal(ls)} className="p-1 rounded-lg hover:bg-gray-100 text-gray-400 text-xs" title={t('print.snmp_settings')}>⚙️</button>
                              </div>
                            </div>

                            {/* Error states */}
                            {errors.length > 0 && (
                              <div className="mb-3 flex flex-wrap gap-1">
                                {errors.slice(0, 3).map((err, i) => (
                                  <span key={i} className="px-2 py-0.5 rounded bg-amber-100 text-amber-700 text-[10px] font-bold border border-amber-200">⚠️ {err}</span>
                                ))}
                                {errors.length > 3 && <span className="text-xs text-amber-500 font-bold">+{errors.length - 3}</span>}
                              </div>
                            )}

                            {/* Sys info */}
                            {ls.sys_name && (
                              <div className="text-xs text-gray-400 mb-3 truncate" title={ls.sys_descr}>{ls.sys_name}</div>
                            )}

                            {/* Toner levels */}
                            {toners.length > 0 ? (
                              <div className="space-y-2">
                                {toners.map((s, i) => {
                                  const pct = s.level_pct ?? s.level ?? 0;
                                  const colorClass = pct <= 5 ? 'bg-red-500' : pct <= 15 ? 'bg-amber-500' : s.color === 'Black' || s.color === 'K' ? 'bg-gray-700' : s.color === 'Cyan' || s.color === 'C' ? 'bg-cyan-500' : s.color === 'Magenta' || s.color === 'M' ? 'bg-fuchsia-500' : s.color === 'Yellow' || s.color === 'Y' ? 'bg-yellow-400' : 'bg-violet-500';
                                  return (
                                    <div key={i} className="flex items-center gap-2">
                                      <div className={`w-3 h-3 rounded-full flex-shrink-0 ${colorClass}`} />
                                      <div className="flex-1">
                                        <div className="flex justify-between items-center mb-0.5">
                                          <span className="text-[10px] text-gray-500 font-medium">{s.color} {s.type || ''}</span>
                                          <span className={`text-[10px] font-bold ${pct <= 5 ? 'text-red-600' : pct <= 15 ? 'text-amber-600' : 'text-gray-700'}`}>{pct}%</span>
                                        </div>
                                        <div className="w-full bg-gray-100 rounded-full h-1.5">
                                          <div className={`h-1.5 rounded-full transition-all ${colorClass}`} style={{ width: `${Math.min(pct, 100)}%` }} />
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : isOnline ? (
                              <div className="text-center py-3 text-gray-400 text-xs">{t('print.no_toner_data')}</div>
                            ) : null}

                            {/* Page count & poll time */}
                            <div className="mt-4 pt-3 border-t border-gray-100 flex justify-between items-center text-[10px] text-gray-400">
                              {ls.page_count != null && ls.page_count > 0 && (
                                <span>📄 {Number(ls.page_count).toLocaleString()} {t('print.pages_total')}</span>
                              )}
                              {ls.polled_at && (
                                <span title={new Date(ls.polled_at).toLocaleString()}>
                                  🕒 {new Date(ls.polled_at).toLocaleTimeString()}
                                </span>
                              )}
                              {!ls.snmp_enabled && (
                                <button onClick={() => handleOpenSnmpModal(ls)} className="text-violet-500 font-bold hover:underline">{t('print.setup_snmp')}</button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Printers without SNMP */}
                  {printers.filter(p => !liveStatus.find(l => l.printer_id === p.id)).length > 0 && (
                    <div className="mt-6">
                      <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">{t('print.unmonitored_printers')}</div>
                      <div className="flex flex-wrap gap-2">
                        {printers.filter(p => p.ip_address && !liveStatus.find(l => l.printer_id === p.id)).map(p => (
                          <button key={p.id} onClick={() => handleOpenSnmpModal({ printer_id: p.id, id: p.id, printer_name: p.name, ip_address: p.ip_address })}
                            className="flex items-center gap-2 px-3 py-2 bg-gray-50 border border-dashed border-gray-200 rounded-xl text-xs text-gray-500 hover:bg-violet-50 hover:border-violet-300 hover:text-violet-600 transition-all">
                            <span>🖨️</span> {p.name} <span className="font-mono">{p.ip_address}</span> <span className="text-violet-400">+ SNMP</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

              {/* ── ANALYTICS TAB ── */}
              {activeTab === 'analytics' && (
                <motion.div key="analytics" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <div className="flex items-center justify-between mb-6 bg-gray-50 p-3 rounded-xl border border-gray-100">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white shadow-sm rounded-lg flex items-center justify-center text-xl">📈</div>
                      <h3 className="text-md font-extrabold text-gray-800">{t('print.tab_analytics')}</h3>
                    </div>
                    <button onClick={fetchAnalytics} className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm font-bold text-gray-600 hover:bg-gray-50 shadow-sm">
                      🔄 {t('print.refresh')}
                    </button>
                  </div>

                  {analyticsLoading ? (
                    <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" /></div>
                  ) : !jobStats ? (
                    <div className="text-center py-20 bg-gray-50/50 rounded-2xl border-2 border-dashed border-gray-200">
                      <span className="text-6xl">📈</span>
                      <p className="text-gray-500 text-md mt-4 font-semibold">{t('print.no_analytics')}</p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {/* Summary cards */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="bg-gradient-to-br from-violet-50 to-violet-100/50 rounded-2xl border border-violet-100 p-4 shadow-sm">
                          <div className="text-2xl font-black text-violet-700">{Number(jobStats.color_bw?.total_pages || 0).toLocaleString()}</div>
                          <div className="text-xs text-violet-600/80 font-bold mt-1 uppercase tracking-wider">{t('print.total_pages')}</div>
                        </div>
                        <div className="bg-gradient-to-br from-cyan-50 to-cyan-100/50 rounded-2xl border border-cyan-100 p-4 shadow-sm">
                          <div className="text-2xl font-black text-cyan-700">{Number(jobStats.color_bw?.color_pages || 0).toLocaleString()}</div>
                          <div className="text-xs text-cyan-600/80 font-bold mt-1 uppercase tracking-wider">{t('print.color_pages')}</div>
                        </div>
                        <div className="bg-gradient-to-br from-gray-50 to-gray-100/50 rounded-2xl border border-gray-200 p-4 shadow-sm">
                          <div className="text-2xl font-black text-gray-700">{Number(jobStats.color_bw?.bw_pages || 0).toLocaleString()}</div>
                          <div className="text-xs text-gray-600/80 font-bold mt-1 uppercase tracking-wider">{t('print.bw_pages')}</div>
                        </div>
                        <div className="bg-gradient-to-br from-emerald-50 to-emerald-100/50 rounded-2xl border border-emerald-100 p-4 shadow-sm">
                          <div className="text-2xl font-black text-emerald-700">{jobStats.top_users?.length || 0}</div>
                          <div className="text-xs text-emerald-600/80 font-bold mt-1 uppercase tracking-wider">{t('print.active_users')}</div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Top Users */}
                        {jobStats.top_users?.length > 0 && (
                          <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                            <h4 className="text-sm font-extrabold text-gray-700 mb-4">👤 {t('print.top_users')}</h4>
                            <ResponsiveContainer width="100%" height={220}>
                              <BarChart data={jobStats.top_users.slice(0,8)} layout="vertical" margin={{ left: 10, right: 20 }}>
                                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                                <XAxis type="number" tick={{ fontSize: 10 }} />
                                <YAxis dataKey="username" type="category" width={90} tick={{ fontSize: 10 }} />
                                <Tooltip formatter={(v, n) => [v, n === 'total_pages' ? t('print.pages') : t('print.color_pages')]} />
                                <Bar dataKey="total_pages" fill="#7c3aed" radius={[0,4,4,0]} name="total_pages" />
                                <Bar dataKey="color_pages" fill="#06b6d4" radius={[0,4,4,0]} name="color_pages" />
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        )}

                        {/* Color vs BW pie */}
                        {(jobStats.color_bw?.color_pages > 0 || jobStats.color_bw?.bw_pages > 0) && (
                          <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                            <h4 className="text-sm font-extrabold text-gray-700 mb-4">🎨 {t('print.color_vs_bw')}</h4>
                            <ResponsiveContainer width="100%" height={220}>
                              <PieChart>
                                <Pie data={[
                                  { name: t('print.color_pages'), value: jobStats.color_bw.color_pages },
                                  { name: t('print.bw_pages'), value: jobStats.color_bw.bw_pages },
                                ]} dataKey="value" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                                  <Cell fill="#06b6d4" />
                                  <Cell fill="#6b7280" />
                                </Pie>
                                <Tooltip />
                                <Legend />
                              </PieChart>
                            </ResponsiveContainer>
                          </div>
                        )}
                      </div>

                      {/* Daily trend */}
                      {jobStats.daily_trend?.length > 0 && (
                        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                          <h4 className="text-sm font-extrabold text-gray-700 mb-4">📅 {t('print.daily_trend')}</h4>
                          <ResponsiveContainer width="100%" height={200}>
                            <LineChart data={[...jobStats.daily_trend].reverse()}>
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis dataKey="day" tick={{ fontSize: 10 }} tickFormatter={d => d?.slice(5)} />
                              <YAxis tick={{ fontSize: 10 }} />
                              <Tooltip />
                              <Legend />
                              <Line type="monotone" dataKey="pages" stroke="#7c3aed" strokeWidth={2} dot={false} name={t('print.pages')} />
                              <Line type="monotone" dataKey="color_pages" stroke="#06b6d4" strokeWidth={2} dot={false} name={t('print.color_pages')} />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      )}

                      {/* Recent jobs table */}
                      {jobList.length > 0 && (
                        <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
                          <div className="px-5 py-3 border-b border-gray-100 bg-gray-50/50 flex items-center justify-between">
                            <h4 className="text-sm font-extrabold text-gray-700">🗂️ {t('print.recent_jobs')}</h4>
                            <span className="text-xs text-gray-400">{t('print.last_n_jobs', { n: jobList.length })}</span>
                          </div>
                          <div className="overflow-x-auto">
                            <table className="w-full text-xs">
                              <thead className="bg-gray-50">
                                <tr className="border-b border-gray-100">
                                  <th className="text-start py-2.5 px-4 font-extrabold text-gray-400 uppercase tracking-wider">{t('print.printer_name')}</th>
                                  <th className="text-start py-2.5 px-4 font-extrabold text-gray-400 uppercase tracking-wider">{t('print.user')}</th>
                                  <th className="text-start py-2.5 px-4 font-extrabold text-gray-400 uppercase tracking-wider">{t('print.document')}</th>
                                  <th className="text-end py-2.5 px-4 font-extrabold text-gray-400 uppercase tracking-wider">{t('print.pages')}</th>
                                  <th className="text-end py-2.5 px-4 font-extrabold text-gray-400 uppercase tracking-wider">{t('print.color_pages')}</th>
                                  <th className="text-start py-2.5 px-4 font-extrabold text-gray-400 uppercase tracking-wider">{t('print.completed_at')}</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-100">
                                {jobList.map((j, i) => (
                                  <tr key={j.id || i} className="hover:bg-violet-50/30 transition-colors">
                                    <td className="py-2.5 px-4 font-semibold text-gray-700">{j.printer_name}</td>
                                    <td className="py-2.5 px-4 text-gray-600">{j.username || '—'}</td>
                                    <td className="py-2.5 px-4 text-gray-500 max-w-[200px] truncate" title={j.document_name}>{j.document_name || '—'}</td>
                                    <td className="py-2.5 px-4 text-end font-bold text-gray-700">{j.pages || 0}</td>
                                    <td className="py-2.5 px-4 text-end text-cyan-600 font-bold">{j.color_pages || 0}</td>
                                    <td className="py-2.5 px-4 text-gray-400">{j.completed_at ? new Date(j.completed_at).toLocaleDateString() : '—'}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              )}

              {/* ── COSTS TAB ── */}
              {activeTab === 'costs' && (
                <motion.div key="costs" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <div className="flex items-center justify-between mb-6 bg-gray-50 p-3 rounded-xl border border-gray-100">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white shadow-sm rounded-lg flex items-center justify-center text-xl">💰</div>
                      <div>
                        <h3 className="text-md font-extrabold text-gray-800">{t('print.tab_costs')}</h3>
                        <p className="text-xs text-gray-400">{t('print.costs_subtitle')}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => { setCostForm({ printer_id: '', bw_cost_per_page: 0.05, color_cost_per_page: 0.25, currency: 'EGP' }); setShowCostModal(true); }}
                        className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl text-sm font-bold hover:shadow-lg hover:-translate-y-0.5 transition-all">
                        💲 {t('print.set_cost')}
                      </button>
                      <button onClick={() => { setBudgetForm({ department_id: '', monthly_budget: '', currency: 'EGP' }); setShowBudgetModal(true); }}
                        className="px-4 py-2 bg-gradient-to-r from-violet-600 to-purple-600 text-white rounded-xl text-sm font-bold hover:shadow-lg hover:-translate-y-0.5 transition-all">
                        📋 {t('print.set_budget')}
                      </button>
                    </div>
                  </div>

                  {costLoading ? (
                    <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" /></div>
                  ) : (
                    <div className="space-y-6">
                      {/* Cost Settings Table */}
                      {costSettings.length > 0 && (
                        <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
                          <div className="px-5 py-3 border-b border-gray-100 bg-gray-50/50">
                            <h4 className="text-sm font-extrabold text-gray-700">💲 {t('print.cost_settings')}</h4>
                          </div>
                          <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                              <thead className="bg-gray-50">
                                <tr className="border-b border-gray-100">
                                  <th className="text-start py-2.5 px-4 text-xs font-extrabold text-gray-400 uppercase tracking-wider">{t('print.printer_name')}</th>
                                  <th className="text-start py-2.5 px-4 text-xs font-extrabold text-gray-400 uppercase tracking-wider">{t('print.model')}</th>
                                  <th className="text-end py-2.5 px-4 text-xs font-extrabold text-gray-400 uppercase tracking-wider">{t('print.bw_cost_page')}</th>
                                  <th className="text-end py-2.5 px-4 text-xs font-extrabold text-gray-400 uppercase tracking-wider">{t('print.color_cost_page')}</th>
                                  <th className="text-start py-2.5 px-4 text-xs font-extrabold text-gray-400 uppercase tracking-wider">{t('print.currency')}</th>
                                  <th className="text-start py-2.5 px-4 text-xs font-extrabold text-gray-400 uppercase tracking-wider">{t('print.actions')}</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-100">
                                {costSettings.map(cs => (
                                  <tr key={cs.id} className="hover:bg-violet-50/30 transition-colors group">
                                    <td className="py-2.5 px-4 font-bold text-gray-700">{cs.printer_name}</td>
                                    <td className="py-2.5 px-4 text-gray-500 text-xs">{cs.model || '—'}</td>
                                    <td className="py-2.5 px-4 text-end font-mono font-bold text-gray-700">{cs.bw_cost_per_page}</td>
                                    <td className="py-2.5 px-4 text-end font-mono font-bold text-cyan-600">{cs.color_cost_per_page}</td>
                                    <td className="py-2.5 px-4 text-gray-500 text-xs">{cs.currency}</td>
                                    <td className="py-2.5 px-4">
                                      <button onClick={() => { setCostForm({ printer_id: cs.printer_id, bw_cost_per_page: cs.bw_cost_per_page, color_cost_per_page: cs.color_cost_per_page, currency: cs.currency }); setShowCostModal(true); }}
                                        className="px-2 py-1 rounded-lg bg-blue-50 text-blue-600 text-xs font-bold hover:bg-blue-100 opacity-0 group-hover:opacity-100 transition-opacity">{t('print.edit')}</button>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      {/* Department Budgets */}
                      {deptBudgets.length > 0 && (
                        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                          <h4 className="text-sm font-extrabold text-gray-700 mb-4 flex items-center gap-2">📋 {t('print.dept_budgets')}</h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {deptBudgets.map(b => (
                              <div key={b.id} className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                                <div className="flex items-center justify-between mb-3">
                                  <span className="font-bold text-gray-700 text-sm">{b.department_name}</span>
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${(b.usage_percent || 0) >= 90 ? 'bg-red-50 text-red-600 border-red-200' : (b.usage_percent || 0) >= 70 ? 'bg-amber-50 text-amber-600 border-amber-200' : 'bg-emerald-50 text-emerald-600 border-emerald-200'}`}>
                                    {b.usage_percent || 0}%
                                  </span>
                                </div>
                                <div className="flex justify-between text-xs text-gray-500 mb-2">
                                  <span>{t('print.budget_spent')}: {Number(b.spent || 0).toFixed(2)} {b.currency}</span>
                                  <span>{t('print.budget_of')}: {Number(b.monthly_budget || 0).toFixed(2)}</span>
                                </div>
                                <UsageBar value={b.spent || 0} max={b.monthly_budget || 1} color="violet" />
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Charts */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Cost by Department */}
                        {costByDept.length > 0 && (
                          <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                            <h4 className="text-sm font-extrabold text-gray-700 mb-4">🏢 {t('print.cost_by_dept')}</h4>
                            <ResponsiveContainer width="100%" height={250}>
                              <BarChart data={costByDept.slice(0, 8)}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="department_name" tick={{ fontSize: 10 }} angle={-15} textAnchor="end" height={50} />
                                <YAxis tick={{ fontSize: 10 }} />
                                <Tooltip formatter={(v, n) => [`${v} ${n === 'total_cost' ? 'EGP' : ''}`, n === 'bw_cost' ? t('print.bw_cost_label') : n === 'color_cost' ? t('print.color_cost_label') : t('print.cost')]} />
                                <Legend />
                                <Bar dataKey="bw_cost" fill="#6b7280" stackId="a" radius={[0,0,0,0]} name={t('print.bw_cost_label')} />
                                <Bar dataKey="color_cost" fill="#06b6d4" stackId="a" radius={[4,4,0,0]} name={t('print.color_cost_label')} />
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        )}

                        {/* Cost by User */}
                        {costByUser.length > 0 && (
                          <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                            <h4 className="text-sm font-extrabold text-gray-700 mb-4">👤 {t('print.cost_by_user')}</h4>
                            <ResponsiveContainer width="100%" height={250}>
                              <BarChart data={costByUser.slice(0, 8)} layout="vertical" margin={{ left: 10, right: 20 }}>
                                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                                <XAxis type="number" tick={{ fontSize: 10 }} />
                                <YAxis dataKey="username" type="category" width={90} tick={{ fontSize: 10 }} />
                                <Tooltip formatter={(v, n) => [`${v} ${n === 'total_cost' ? 'EGP' : ''}`, n === 'total_cost' ? t('print.cost') : t('print.pages')]} />
                                <Bar dataKey="total_cost" fill="#10b981" radius={[0,4,4,0]} name={t('print.cost')} />
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        )}
                      </div>

                      {/* Empty state if no data at all */}
                      {costSettings.length === 0 && costByDept.length === 0 && deptBudgets.length === 0 && (
                        <div className="text-center py-20 bg-gray-50/50 rounded-2xl border-2 border-dashed border-gray-200">
                          <span className="text-6xl">💰</span>
                          <p className="text-gray-500 text-md mt-4 font-semibold">{t('print.no_cost_data')}</p>
                          <p className="text-gray-400 text-sm mt-1">{t('print.no_cost_hint')}</p>
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              )}

              {/* ── MAINTENANCE SCHEDULE TAB (Phase 19.3) ── */}
              {activeTab === 'maintenance' && (
                <motion.div key="maintenance" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <div className="flex items-center justify-between mb-6 bg-gray-50 p-3 rounded-xl border border-gray-100">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white shadow-sm rounded-lg flex items-center justify-center text-xl">🔧</div>
                      <h3 className="text-md font-extrabold text-gray-800">{t('print.tab_maintenance')}</h3>
                    </div>
                    <button onClick={() => { setScheduleForm({ printer_id: '', maintenance_type: 'routine', interval_days: 90, interval_pages: '', vendor_id: '', notes: '', is_active: true }); setShowScheduleModal(true); }} className="flex items-center gap-2 px-4 py-2 bg-violet-600 text-white rounded-xl text-sm font-bold hover:bg-violet-700 shadow-sm">
                      ＋ {t('print.add_schedule')}
                    </button>
                  </div>

                  {scheduleLoading ? (
                    <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" /></div>
                  ) : (
                    <div className="space-y-6">
                      {/* Overdue / Upcoming Alert */}
                      {dueMaintenances.length > 0 && (
                        <div className="space-y-3">
                          <h4 className="text-sm font-bold text-gray-600 uppercase tracking-wider">{t('print.due_maintenances')}</h4>
                          {dueMaintenances.map(m => (
                            <div key={m.id} className={`flex items-center justify-between p-4 rounded-2xl border ${m.urgency === 'overdue' ? 'bg-red-50 border-red-200' : 'bg-amber-50 border-amber-200'}`}>
                              <div className="flex items-center gap-3">
                                <span className="text-2xl">{m.urgency === 'overdue' ? '🔴' : '🟡'}</span>
                                <div>
                                  <div className="font-bold text-gray-800">{m.printer_name} — {m.maintenance_type}</div>
                                  <div className="text-xs text-gray-500">{t('print.due_date')}: {new Date(m.next_due).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US')} {m.vendor_name ? `| ${t('print.vendor')}: ${m.vendor_name}` : ''}</div>
                                </div>
                              </div>
                              <button onClick={() => handleCompleteSchedule(m.id)} className="px-3 py-1.5 bg-emerald-500 text-white rounded-xl text-xs font-bold hover:bg-emerald-600">✓ {t('print.mark_done')}</button>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* All Schedules */}
                      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
                        <table className="w-full text-sm">
                          <thead><tr className="bg-gray-50 border-b border-gray-100">
                            <th className="px-4 py-3 text-right font-bold text-gray-600">{t('print.printer')}</th>
                            <th className="px-4 py-3 text-right font-bold text-gray-600">{t('print.maint_type')}</th>
                            <th className="px-4 py-3 text-center font-bold text-gray-600">{t('print.interval')}</th>
                            <th className="px-4 py-3 text-center font-bold text-gray-600">{t('print.last_performed')}</th>
                            <th className="px-4 py-3 text-center font-bold text-gray-600">{t('print.next_due')}</th>
                            <th className="px-4 py-3 text-center font-bold text-gray-600">{t('print.vendor')}</th>
                            <th className="px-4 py-3 text-center font-bold text-gray-600">{t('print.actions')}</th>
                          </tr></thead>
                          <tbody>
                            {maintenanceSchedules.length === 0 ? (
                              <tr><td colSpan={7} className="px-4 py-12 text-center text-gray-400">{t('print.no_schedules')}</td></tr>
                            ) : maintenanceSchedules.map(s => (
                              <tr key={s.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                                <td className="px-4 py-3 font-semibold">{s.printer_name}</td>
                                <td className="px-4 py-3">{s.maintenance_type}</td>
                                <td className="px-4 py-3 text-center">{s.interval_days ? `${s.interval_days} ${t('print.days')}` : s.interval_pages ? `${Number(s.interval_pages).toLocaleString()} ${t('print.pages')}` : '—'}</td>
                                <td className="px-4 py-3 text-center text-xs">{s.last_performed ? new Date(s.last_performed).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US') : '—'}</td>
                                <td className="px-4 py-3 text-center text-xs">{s.next_due ? new Date(s.next_due).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US') : '—'}</td>
                                <td className="px-4 py-3 text-center text-xs">{s.vendor_name || '—'}</td>
                                <td className="px-4 py-3 text-center">
                                  <div className="flex items-center justify-center gap-1">
                                    <button onClick={() => handleCompleteSchedule(s.id)} className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-100 text-xs" title={t('print.mark_done')}>✓</button>
                                    <button onClick={() => { setScheduleForm(s); setShowScheduleModal(true); }} className="p-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 text-xs">✏️</button>
                                    <button onClick={() => handleDeleteSchedule(s.id)} className="p-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 text-xs">🗑️</button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

              {/* ── POLICIES TAB (Phase 19.6) ── */}
              {activeTab === 'policies' && (
                <motion.div key="policies" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <div className="flex items-center justify-between mb-6 bg-gray-50 p-3 rounded-xl border border-gray-100">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white shadow-sm rounded-lg flex items-center justify-center text-xl">📋</div>
                      <h3 className="text-md font-extrabold text-gray-800">{t('print.tab_policies')}</h3>
                    </div>
                    <button onClick={() => { setPolicyForm({ name: '', department_id: '', user_pattern: '', color_allowed: true, duplex_required: false, daily_page_limit: '', monthly_page_limit: '', allowed_hours_start: '', allowed_hours_end: '', is_active: true }); setShowPolicyModal(true); }} className="flex items-center gap-2 px-4 py-2 bg-violet-600 text-white rounded-xl text-sm font-bold hover:bg-violet-700 shadow-sm">
                      ＋ {t('print.add_policy')}
                    </button>
                  </div>

                  {policyLoading ? (
                    <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" /></div>
                  ) : (
                    <div className="space-y-6">
                      {/* Active Policies */}
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {printPolicies.length === 0 ? (
                          <div className="col-span-full text-center py-20 bg-gray-50/50 rounded-2xl border-2 border-dashed border-gray-200">
                            <span className="text-6xl">📋</span>
                            <p className="text-gray-500 text-md mt-4 font-semibold">{t('print.no_policies')}</p>
                          </div>
                        ) : printPolicies.map(p => (
                          <div key={p.id} className={`bg-white rounded-2xl border p-5 shadow-sm ${p.is_active ? 'border-gray-100' : 'border-gray-200 opacity-60'}`}>
                            <div className="flex items-center justify-between mb-3">
                              <h4 className="font-bold text-gray-800">{p.name}</h4>
                              <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${p.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>{p.is_active ? t('print.active') : t('print.inactive')}</span>
                            </div>
                            {p.department_name && <div className="text-xs text-gray-500 mb-1">📁 {p.department_name}</div>}
                            <div className="flex flex-wrap gap-2 mt-3">
                              {!p.color_allowed && <span className="px-2 py-0.5 bg-red-50 text-red-600 rounded-full text-xs font-bold">🚫 {t('print.no_color')}</span>}
                              {p.duplex_required && <span className="px-2 py-0.5 bg-blue-50 text-blue-600 rounded-full text-xs font-bold">📄 {t('print.duplex_req')}</span>}
                              {p.daily_page_limit && <span className="px-2 py-0.5 bg-amber-50 text-amber-600 rounded-full text-xs font-bold">📏 {p.daily_page_limit} {t('print.pages')}/{t('print.day')}</span>}
                              {p.monthly_page_limit && <span className="px-2 py-0.5 bg-violet-50 text-violet-600 rounded-full text-xs font-bold">📅 {p.monthly_page_limit} {t('print.pages')}/{t('print.month')}</span>}
                              {p.allowed_hours_start && <span className="px-2 py-0.5 bg-cyan-50 text-cyan-600 rounded-full text-xs font-bold">🕐 {p.allowed_hours_start?.slice(0,5)}–{p.allowed_hours_end?.slice(0,5)}</span>}
                            </div>
                            <div className="flex items-center gap-2 mt-4 pt-3 border-t border-gray-50">
                              <button onClick={() => { setPolicyForm(p); setShowPolicyModal(true); }} className="flex-1 text-center py-1.5 bg-blue-50 text-blue-600 rounded-xl text-xs font-bold hover:bg-blue-100">✏️ {t('print.edit')}</button>
                              <button onClick={() => handleDeletePolicy(p.id)} className="flex-1 text-center py-1.5 bg-red-50 text-red-600 rounded-xl text-xs font-bold hover:bg-red-100">🗑️ {t('print.delete')}</button>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Policy Violations */}
                      {policyViolations.length > 0 && (
                        <div>
                          <h4 className="text-sm font-bold text-red-600 uppercase tracking-wider mb-3">⚠️ {t('print.violations')} ({policyViolations.length})</h4>
                          <div className="bg-white rounded-2xl border border-red-100 overflow-hidden shadow-sm">
                            <table className="w-full text-sm">
                              <thead><tr className="bg-red-50 border-b border-red-100">
                                <th className="px-4 py-3 text-right font-bold text-red-700">{t('print.policy')}</th>
                                <th className="px-4 py-3 text-right font-bold text-red-700">{t('print.violation_type')}</th>
                                <th className="px-4 py-3 text-right font-bold text-red-700">{t('print.username')}</th>
                                <th className="px-4 py-3 text-center font-bold text-red-700">{t('print.value')}</th>
                                <th className="px-4 py-3 text-center font-bold text-red-700">{t('print.limit')}</th>
                              </tr></thead>
                              <tbody>
                                {policyViolations.slice(0, 20).map((v, i) => (
                                  <tr key={i} className="border-b border-red-50 hover:bg-red-50/30">
                                    <td className="px-4 py-2 font-semibold">{v.policy_name}</td>
                                    <td className="px-4 py-2">{v.type === 'daily_limit' ? t('print.daily_limit_exceeded') : t('print.color_violation')}</td>
                                    <td className="px-4 py-2">{v.username}</td>
                                    <td className="px-4 py-2 text-center font-bold text-red-600">{v.value}</td>
                                    <td className="px-4 py-2 text-center">{v.limit}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              )}

              {/* ── INCIDENTS TAB (Phase 19.4) ── */}
              {activeTab === 'incidents' && (
                <motion.div key="incidents" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <div className="flex items-center justify-between mb-6 bg-gray-50 p-3 rounded-xl border border-gray-100">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white shadow-sm rounded-lg flex items-center justify-center text-xl">🎫</div>
                      <h3 className="text-md font-extrabold text-gray-800">{t('print.tab_incidents')}</h3>
                    </div>
                    <button onClick={fetchPrinterTickets} className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm font-bold text-gray-600 hover:bg-gray-50 shadow-sm">
                      🔄 {t('print.refresh')}
                    </button>
                  </div>

                  {printerTickets.length === 0 ? (
                    <div className="text-center py-20 bg-gray-50/50 rounded-2xl border-2 border-dashed border-gray-200">
                      <span className="text-6xl">🎫</span>
                      <p className="text-gray-500 text-md mt-4 font-semibold">{t('print.no_incidents')}</p>
                      <p className="text-gray-400 text-sm mt-1">{t('print.no_incidents_hint')}</p>
                    </div>
                  ) : (
                    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
                      <table className="w-full text-sm">
                        <thead><tr className="bg-gray-50 border-b border-gray-100">
                          <th className="px-4 py-3 text-right font-bold text-gray-600">{t('print.ticket_number')}</th>
                          <th className="px-4 py-3 text-right font-bold text-gray-600">{t('print.title')}</th>
                          <th className="px-4 py-3 text-right font-bold text-gray-600">{t('print.printer')}</th>
                          <th className="px-4 py-3 text-center font-bold text-gray-600">{t('print.priority')}</th>
                          <th className="px-4 py-3 text-center font-bold text-gray-600">{t('print.status')}</th>
                          <th className="px-4 py-3 text-center font-bold text-gray-600">{t('print.date')}</th>
                        </tr></thead>
                        <tbody>
                          {printerTickets.map(tk => (
                            <tr key={tk.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                              <td className="px-4 py-3 font-mono text-xs text-violet-600 font-bold">{tk.ticket_number}</td>
                              <td className="px-4 py-3 font-semibold">{tk.title}</td>
                              <td className="px-4 py-3 text-gray-500">{tk.printer_name || '—'}</td>
                              <td className="px-4 py-3 text-center"><span className={`px-2 py-0.5 rounded-full text-xs font-bold ${tk.priority === 'high' || tk.priority === 'critical' ? 'bg-red-100 text-red-700' : tk.priority === 'medium' ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-600'}`}>{tk.priority}</span></td>
                              <td className="px-4 py-3 text-center"><span className={`px-2 py-0.5 rounded-full text-xs font-bold ${tk.status === 'resolved' || tk.status === 'closed' ? 'bg-emerald-100 text-emerald-700' : tk.status === 'new' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'}`}>{tk.status}</span></td>
                              <td className="px-4 py-3 text-center text-xs text-gray-500">{new Date(tk.created_at).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US')}</td>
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
      </div>

      {/* ── Add/Edit Printer Modal ── */}
      <AnimatePresence>
        {showModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShowModal(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <h3 className="text-lg font-bold text-gray-800">{editing ? t('print.edit_printer') : t('print.add_printer')}</h3>
                <button onClick={() => setShowModal(false)} className="p-2 hover:bg-gray-100 rounded-xl">✕</button>
              </div>
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.name')} *</label><input value={form.name || ''} onChange={e => setForm({...form, name: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.brand')}</label><input value={form.brand || ''} onChange={e => setForm({...form, brand: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.model')}</label><input value={form.model || ''} onChange={e => setForm({...form, model: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.serial')}</label><input value={form.serial_number || ''} onChange={e => setForm({...form, serial_number: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">IP</label><input value={form.ip_address || ''} onChange={e => setForm({...form, ip_address: e.target.value})} dir="ltr" className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.location')}</label><input value={form.location || ''} onChange={e => setForm({...form, location: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.department')}</label>
                    <select value={form.department_id} onChange={e => setForm({...form, department_id: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none">
                      <option value="">{t('print.select_department')}</option>
                      {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  </div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.type')}</label>
                    <select value={form.type} onChange={e => setForm({...form, type: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none">
                      <option value="laser">{t('print.type_laser')}</option>
                      <option value="inkjet">{t('print.type_inkjet')}</option>
                      <option value="thermal">{t('print.type_thermal')}</option>
                      <option value="dot_matrix">{t('print.type_dot_matrix')}</option>
                      <option value="multifunction">{t('print.type_multifunction')}</option>
                    </select>
                  </div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.connection')}</label>
                    <select value={form.connection_type} onChange={e => setForm({...form, connection_type: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none">
                      <option value="network">{t('print.conn_network')}</option>
                      <option value="usb">USB</option>
                      <option value="wireless">{t('print.conn_wireless')}</option>
                      <option value="bluetooth">Bluetooth</option>
                    </select>
                  </div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.status')}</label>
                    <select value={form.status} onChange={e => setForm({...form, status: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none">
                      <option value="active">{t('print.status_active')}</option>
                      <option value="inactive">{t('print.status_inactive')}</option>
                      <option value="maintenance">{t('print.status_maintenance')}</option>
                      <option value="retired">{t('print.status_retired')}</option>
                    </select>
                  </div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.purchase_date')}</label><input type="date" value={form.purchase_date?.slice(0, 10) || ''} onChange={e => setForm({...form, purchase_date: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.warranty_end')}</label><input type="date" value={form.warranty_end?.slice(0, 10) || ''} onChange={e => setForm({...form, warranty_end: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                </div>
                <div className="flex items-center gap-2">
                  <input type="checkbox" id="color_support" checked={form.color_support} onChange={e => setForm({...form, color_support: e.target.checked})} className="w-4 h-4 text-violet-600 rounded" />
                  <label htmlFor="color_support" className="text-sm text-gray-600">{t('print.color_support')}</label>
                </div>
                <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.notes')}</label>
                  <textarea value={form.notes || ''} onChange={e => setForm({...form, notes: e.target.value})} rows={2} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none resize-none" />
                </div>
              </div>
              <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
                <button onClick={() => setShowModal(false)} className="px-5 py-2.5 bg-gray-100 text-gray-600 rounded-xl font-bold text-sm hover:bg-gray-200">{t('print.cancel')}</button>
                <button onClick={handleSavePrinter} className="px-5 py-2.5 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-xl font-bold text-sm hover:opacity-90">{editing ? t('print.save_changes') : t('print.add_printer')}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Supply Modal ── */}
      <AnimatePresence>
        {showSupplyModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShowSupplyModal(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="bg-white rounded-2xl shadow-2xl max-w-lg w-full" onClick={e => e.stopPropagation()}>
              <div className="p-6 border-b border-gray-100"><h3 className="text-lg font-bold text-gray-800">{supplyForm.id ? t('print.edit_supply') : t('print.add_supply')}</h3></div>
              <div className="p-6 space-y-4">
                <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.printer')} *</label>
                  <select value={supplyForm.printer_id} onChange={e => setSupplyForm({...supplyForm, printer_id: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none">
                    <option value="">{t('print.select_printer')}</option>
                    {printers.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.supply_type')}</label>
                    <select value={supplyForm.supply_type} onChange={e => setSupplyForm({...supplyForm, supply_type: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none">
                      <option value="toner">{t('print.toner')}</option>
                      <option value="ink">{t('print.ink')}</option>
                      <option value="drum">{t('print.drum')}</option>
                      <option value="fuser">{t('print.fuser')}</option>
                      <option value="maintenance_kit">{t('print.maintenance_kit')}</option>
                    </select>
                  </div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.color')}</label>
                    <select value={supplyForm.color} onChange={e => setSupplyForm({...supplyForm, color: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none">
                      <option value="black">{t('print.color_black')}</option>
                      <option value="cyan">{t('print.color_cyan')}</option>
                      <option value="magenta">{t('print.color_magenta')}</option>
                      <option value="yellow">{t('print.color_yellow')}</option>
                    </select>
                  </div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.model_number')}</label><input value={supplyForm.model_number || ''} onChange={e => setSupplyForm({...supplyForm, model_number: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.level')} %</label><input type="number" min="0" max="100" value={supplyForm.current_level} onChange={e => setSupplyForm({...supplyForm, current_level: +e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.status')}</label>
                    <select value={supplyForm.status} onChange={e => setSupplyForm({...supplyForm, status: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none">
                      <option value="ok">{t('print.supply_ok')}</option>
                      <option value="low">{t('print.supply_low')}</option>
                      <option value="critical">{t('print.supply_critical')}</option>
                      <option value="empty">{t('print.supply_empty')}</option>
                      <option value="replaced">{t('print.supply_replaced')}</option>
                    </select>
                  </div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.cost')}</label><input type="number" step="0.01" value={supplyForm.cost || ''} onChange={e => setSupplyForm({...supplyForm, cost: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                </div>
              </div>
              <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
                <button onClick={() => setShowSupplyModal(false)} className="px-5 py-2.5 bg-gray-100 text-gray-600 rounded-xl font-bold text-sm">{t('print.cancel')}</button>
                <button onClick={handleSaveSupply} className="px-5 py-2.5 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-xl font-bold text-sm hover:opacity-90">{t('print.save')}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Quota Modal ── */}
      <AnimatePresence>
        {showQuotaModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShowQuotaModal(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="bg-white rounded-2xl shadow-2xl max-w-lg w-full" onClick={e => e.stopPropagation()}>
              <div className="p-6 border-b border-gray-100"><h3 className="text-lg font-bold text-gray-800">{quotaForm.id ? t('print.edit_quota') : t('print.add_quota')}</h3></div>
              <div className="p-6 space-y-4">
                <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.department')} *</label>
                  <select value={quotaForm.department_id} onChange={e => setQuotaForm({...quotaForm, department_id: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" disabled={!!quotaForm.id}>
                    <option value="">{t('print.select_department')}</option>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.monthly_limit')}</label><input type="number" min="0" value={quotaForm.monthly_limit} onChange={e => setQuotaForm({...quotaForm, monthly_limit: +e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.color_limit')}</label><input type="number" min="0" value={quotaForm.color_limit} onChange={e => setQuotaForm({...quotaForm, color_limit: +e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.alert_threshold')} %</label><input type="number" min="0" max="100" value={quotaForm.alert_threshold} onChange={e => setQuotaForm({...quotaForm, alert_threshold: +e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                  {quotaForm.id && (
                    <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.current_usage')}</label><input type="number" min="0" value={quotaForm.current_usage || 0} onChange={e => setQuotaForm({...quotaForm, current_usage: +e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                  )}
                </div>
              </div>
              <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
                <button onClick={() => setShowQuotaModal(false)} className="px-5 py-2.5 bg-gray-100 text-gray-600 rounded-xl font-bold text-sm">{t('print.cancel')}</button>
                <button onClick={handleSaveQuota} className="px-5 py-2.5 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-xl font-bold text-sm hover:opacity-90">{t('print.save')}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Printer Detail Modal ── */}
      <AnimatePresence>
        {showDetailModal && detailData && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShowDetailModal(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <h3 className="text-lg font-bold text-gray-800">🖨️ {detailData.name}</h3>
                <button onClick={() => setShowDetailModal(false)} className="p-2 hover:bg-gray-100 rounded-xl">✕</button>
              </div>
              <div className="p-6 space-y-6">
                {/* Info Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {[
                    [t('print.brand'), detailData.brand],
                    [t('print.model'), detailData.model],
                    [t('print.serial'), detailData.serial_number],
                    ['IP', detailData.ip_address],
                    [t('print.type'), typeLabels[detailData.type]],
                    [t('print.connection'), detailData.connection_type],
                    [t('print.location'), detailData.location],
                    [t('print.department'), detailData.department_name],
                    [t('print.total_pages'), Number(detailData.total_pages_printed || 0).toLocaleString()],
                  ].map(([label, val], i) => (
                    <div key={i}><div className="text-[10px] text-gray-400 font-bold uppercase">{label}</div><div className="text-sm font-semibold text-gray-800">{val || '—'}</div></div>
                  ))}
                </div>

                {/* Supplies */}
                {detailData.supplies?.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold text-gray-500 uppercase mb-3">{t('print.tab_supplies')}</h4>
                    <div className="grid grid-cols-2 gap-3">
                      {detailData.supplies.map(s => (
                        <div key={s.id} className="bg-gray-50 rounded-xl p-3">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-xs font-bold text-gray-700">{s.color} — {s.supply_type}</span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${supplyColors[s.status]}`}>{s.status}</span>
                          </div>
                          <UsageBar value={s.current_level} max={100} color="violet" />
                          <div className="text-[10px] text-gray-400 mt-1 text-end">{s.current_level}%</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Maintenance Log */}
                {detailData.maintenance_log?.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold text-gray-500 uppercase mb-3">{t('print.maintenance_log')}</h4>
                    <div className="space-y-2">
                      {detailData.maintenance_log.map(m => (
                        <div key={m.id} className="bg-gray-50 rounded-xl p-3 flex items-start gap-3">
                          <div className="w-8 h-8 rounded-lg bg-violet-100 text-violet-600 flex items-center justify-center text-xs font-bold">🔧</div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-semibold text-gray-800">{m.maintenance_type}</div>
                            <div className="text-xs text-gray-500">{m.description}</div>
                            <div className="text-[10px] text-gray-400 mt-1">{m.performed_by} — {new Date(m.performed_at).toLocaleDateString()}</div>
                          </div>
                          {m.cost && <div className="text-xs font-bold text-gray-600">{m.cost} EGP</div>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Add Maintenance Button */}
                <button onClick={() => { setMaintenanceForm({...emptyMaintenance, printer_id: detailData.id}); setShowMaintenanceModal(true); }}
                  className="w-full py-2.5 bg-violet-50 text-violet-700 rounded-xl text-sm font-bold hover:bg-violet-100 transition-colors">
                  🔧 {t('print.add_maintenance')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Maintenance Modal ── */}
      <AnimatePresence>
        {showMaintenanceModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShowMaintenanceModal(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="bg-white rounded-2xl shadow-2xl max-w-lg w-full" onClick={e => e.stopPropagation()}>
              <div className="p-6 border-b border-gray-100"><h3 className="text-lg font-bold text-gray-800">🔧 {t('print.add_maintenance')}</h3></div>
              <div className="p-6 space-y-4">
                <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.maintenance_type')} *</label>
                  <select value={maintenanceForm.maintenance_type} onChange={e => setMaintenanceForm({...maintenanceForm, maintenance_type: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none">
                    <option value="routine">{t('print.maint_routine')}</option>
                    <option value="repair">{t('print.maint_repair')}</option>
                    <option value="cleaning">{t('print.maint_cleaning')}</option>
                    <option value="parts_replacement">{t('print.maint_parts')}</option>
                    <option value="calibration">{t('print.maint_calibration')}</option>
                  </select>
                </div>
                <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.description')}</label><textarea value={maintenanceForm.description || ''} onChange={e => setMaintenanceForm({...maintenanceForm, description: e.target.value})} rows={3} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none resize-none" /></div>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.performed_by')}</label><input value={maintenanceForm.performed_by || ''} onChange={e => setMaintenanceForm({...maintenanceForm, performed_by: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.cost')}</label><input type="number" step="0.01" value={maintenanceForm.cost || ''} onChange={e => setMaintenanceForm({...maintenanceForm, cost: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                </div>
                <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.next_maintenance')}</label><input type="date" value={maintenanceForm.next_maintenance || ''} onChange={e => setMaintenanceForm({...maintenanceForm, next_maintenance: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
              </div>
              <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
                <button onClick={() => setShowMaintenanceModal(false)} className="px-5 py-2.5 bg-gray-100 text-gray-600 rounded-xl font-bold text-sm">{t('print.cancel')}</button>
                <button onClick={handleSaveMaintenance} className="px-5 py-2.5 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-xl font-bold text-sm hover:opacity-90">{t('print.save')}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Cost Settings Modal ── */}
      <AnimatePresence>
        {showCostModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShowCostModal(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="bg-white rounded-2xl shadow-2xl max-w-lg w-full" onClick={e => e.stopPropagation()}>
              <div className="p-6 border-b border-gray-100"><h3 className="text-lg font-bold text-gray-800">💲 {t('print.set_cost')}</h3></div>
              <div className="p-6 space-y-4">
                <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.printer')} *</label>
                  <select value={costForm.printer_id} onChange={e => setCostForm({...costForm, printer_id: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none">
                    <option value="">{t('print.select_printer')}</option>
                    {printers.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.bw_cost_page')}</label>
                    <input type="number" step="0.01" min="0" value={costForm.bw_cost_per_page} onChange={e => setCostForm({...costForm, bw_cost_per_page: e.target.value})}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" />
                  </div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.color_cost_page')}</label>
                    <input type="number" step="0.01" min="0" value={costForm.color_cost_per_page} onChange={e => setCostForm({...costForm, color_cost_per_page: e.target.value})}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" />
                  </div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.currency')}</label>
                    <select value={costForm.currency} onChange={e => setCostForm({...costForm, currency: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none">
                      <option value="EGP">EGP</option>
                      <option value="USD">USD</option>
                      <option value="SAR">SAR</option>
                      <option value="EUR">EUR</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
                <button onClick={() => setShowCostModal(false)} className="px-5 py-2.5 bg-gray-100 text-gray-600 rounded-xl font-bold text-sm">{t('print.cancel')}</button>
                <button onClick={handleSaveCostSettings} className="px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl font-bold text-sm hover:opacity-90">{t('print.save')}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Budget Modal ── */}
      <AnimatePresence>
        {showBudgetModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShowBudgetModal(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="bg-white rounded-2xl shadow-2xl max-w-lg w-full" onClick={e => e.stopPropagation()}>
              <div className="p-6 border-b border-gray-100"><h3 className="text-lg font-bold text-gray-800">📋 {t('print.set_budget')}</h3></div>
              <div className="p-6 space-y-4">
                <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.department')} *</label>
                  <select value={budgetForm.department_id} onChange={e => setBudgetForm({...budgetForm, department_id: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none">
                    <option value="">{t('print.select_department')}</option>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.monthly_budget')}</label>
                    <input type="number" step="0.01" min="0" value={budgetForm.monthly_budget} onChange={e => setBudgetForm({...budgetForm, monthly_budget: e.target.value})}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" />
                  </div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.currency')}</label>
                    <select value={budgetForm.currency} onChange={e => setBudgetForm({...budgetForm, currency: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none">
                      <option value="EGP">EGP</option>
                      <option value="USD">USD</option>
                      <option value="SAR">SAR</option>
                      <option value="EUR">EUR</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
                <button onClick={() => setShowBudgetModal(false)} className="px-5 py-2.5 bg-gray-100 text-gray-600 rounded-xl font-bold text-sm">{t('print.cancel')}</button>
                <button onClick={handleSaveBudget} className="px-5 py-2.5 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-xl font-bold text-sm hover:opacity-90">{t('print.save')}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── SNMP Config Modal ── */}
      <AnimatePresence>
        {showSnmpModal && snmpModalPrinter && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShowSnmpModal(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="bg-white rounded-2xl shadow-2xl max-w-lg w-full" onClick={e => e.stopPropagation()}>
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-gray-800">📡 {t('print.snmp_settings')}</h3>
                  <p className="text-sm text-gray-400 mt-0.5">{snmpModalPrinter.printer_name}</p>
                </div>
                <button onClick={() => setShowSnmpModal(false)} className="p-2 hover:bg-gray-100 rounded-xl">✕</button>
              </div>
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-gray-500 mb-1">Community String</label>
                    <input value={snmpForm.community} onChange={e => setSnmpForm({...snmpForm, community: e.target.value})} dir="ltr"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm font-mono focus:ring-2 focus:ring-violet-400 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1">SNMP Version</label>
                    <select value={snmpForm.snmp_version} onChange={e => setSnmpForm({...snmpForm, snmp_version: e.target.value})}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none">
                      <option value="v1">v1</option>
                      <option value="v2c">v2c</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1">SNMP Port</label>
                    <input type="number" value={snmpForm.port} onChange={e => setSnmpForm({...snmpForm, port: e.target.value})} dir="ltr"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm font-mono focus:ring-2 focus:ring-violet-400 focus:outline-none" />
                  </div>
                  <div className="col-span-2 flex items-center gap-3 bg-gray-50 p-3 rounded-xl border border-gray-100">
                    <input type="checkbox" id="ipp_enabled" checked={snmpForm.ipp_enabled} onChange={e => setSnmpForm({...snmpForm, ipp_enabled: e.target.checked})} className="w-4 h-4 accent-violet-600" />
                    <label htmlFor="ipp_enabled" className="text-sm font-semibold text-gray-700 cursor-pointer">{t('print.ipp_enabled')}</label>
                    {snmpForm.ipp_enabled && (
                      <input type="number" value={snmpForm.ipp_port} onChange={e => setSnmpForm({...snmpForm, ipp_port: e.target.value})} dir="ltr"
                        placeholder="631" className="ms-auto w-24 border border-gray-200 rounded-xl px-3 py-1.5 text-sm font-mono focus:ring-2 focus:ring-violet-400 focus:outline-none" />
                    )}
                  </div>
                  <div className="col-span-2 flex items-center gap-3 bg-gray-50 p-3 rounded-xl border border-gray-100">
                    <input type="checkbox" id="snmp_enabled" checked={snmpForm.enabled} onChange={e => setSnmpForm({...snmpForm, enabled: e.target.checked})} className="w-4 h-4 accent-violet-600" />
                    <label htmlFor="snmp_enabled" className="text-sm font-semibold text-gray-700 cursor-pointer">{t('print.monitoring_enabled')}</label>
                  </div>
                </div>

                {/* Test result */}
                {snmpTestResult && (
                  <div className={`p-4 rounded-xl border text-xs font-mono whitespace-pre-wrap ${snmpTestResult.snmp?.success ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-700'}`}>
                    {snmpTestResult.snmp?.success ? (
                      <>
                        <div className="font-bold text-emerald-700 mb-1">✅ {t('print.snmp_ok')}</div>
                        {snmpTestResult.snmp.sys_name && <div>SysName: {snmpTestResult.snmp.sys_name}</div>}
                        {snmpTestResult.snmp.sys_descr && <div className="truncate">SysDescr: {snmpTestResult.snmp.sys_descr}</div>}
                        {snmpTestResult.poll?.supplies?.length > 0 && (
                          <div className="mt-2">
                            <div className="font-bold mb-1">{t('print.toner_detected')}:</div>
                            {snmpTestResult.poll.supplies.map((s, i) => (
                              <div key={i}>{s.color}: {s.level_pct}%</div>
                            ))}
                          </div>
                        )}
                        {snmpTestResult.ipp && <div className="mt-1">{snmpTestResult.ipp.success ? `✅ IPP: ${snmpTestResult.ipp.printer_name || 'OK'}` : `⚠️ IPP: ${snmpTestResult.ipp.error || 'failed'}`}</div>}
                      </>
                    ) : (
                      <div>❌ {snmpTestResult.snmp?.error || snmpTestResult.error || t('print.snmp_failed')}</div>
                    )}
                  </div>
                )}
              </div>
              <div className="p-6 border-t border-gray-100 flex items-center gap-3">
                <button onClick={handleTestSnmp} disabled={testingSnmp}
                  className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-xl text-sm font-bold hover:bg-gray-200 disabled:opacity-50">
                  {testingSnmp ? <span className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" /> : '🔍'}
                  {t('print.test_connection')}
                </button>
                <div className="ms-auto flex gap-3">
                  <button onClick={() => setShowSnmpModal(false)} className="px-5 py-2.5 bg-gray-100 text-gray-600 rounded-xl font-bold text-sm">{t('print.cancel')}</button>
                  <button onClick={handleSaveSnmpConfig} className="px-5 py-2.5 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-xl font-bold text-sm hover:opacity-90">{t('print.save')}</button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Maintenance Schedule Modal (Phase 19.3) ── */}
      <AnimatePresence>
        {showScheduleModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShowScheduleModal(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <h3 className="text-lg font-bold text-gray-800">{scheduleForm.id ? t('print.edit_schedule') : t('print.add_schedule')}</h3>
                <button onClick={() => setShowScheduleModal(false)} className="p-2 hover:bg-gray-100 rounded-xl">✕</button>
              </div>
              <div className="p-6 space-y-4">
                <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.printer')} *</label>
                  <select value={scheduleForm.printer_id} onChange={e => setScheduleForm({...scheduleForm, printer_id: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm">
                    <option value="">{t('print.select_printer')}</option>
                    {printers.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.maint_type')} *</label>
                  <select value={scheduleForm.maintenance_type} onChange={e => setScheduleForm({...scheduleForm, maintenance_type: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm">
                    <option value="routine">{t('print.routine')}</option>
                    <option value="preventive">{t('print.preventive')}</option>
                    <option value="cleaning">{t('print.cleaning')}</option>
                    <option value="parts_replacement">{t('print.parts_replacement')}</option>
                    <option value="calibration">{t('print.calibration')}</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.interval_days')}</label>
                    <input type="number" value={scheduleForm.interval_days || ''} onChange={e => setScheduleForm({...scheduleForm, interval_days: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm" />
                  </div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.interval_pages')}</label>
                    <input type="number" value={scheduleForm.interval_pages || ''} onChange={e => setScheduleForm({...scheduleForm, interval_pages: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm" />
                  </div>
                </div>
                <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.vendor')}</label>
                  <select value={scheduleForm.vendor_id || ''} onChange={e => setScheduleForm({...scheduleForm, vendor_id: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm">
                    <option value="">{t('print.select_vendor')}</option>
                    {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                  </select>
                </div>
                <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.notes')}</label>
                  <textarea value={scheduleForm.notes || ''} onChange={e => setScheduleForm({...scheduleForm, notes: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm" rows={3} />
                </div>
              </div>
              <div className="p-6 border-t border-gray-100 flex items-center gap-3 justify-end">
                <button onClick={() => setShowScheduleModal(false)} className="px-5 py-2.5 bg-gray-100 text-gray-600 rounded-xl font-bold text-sm">{t('print.cancel')}</button>
                <button onClick={handleSaveSchedule} className="px-5 py-2.5 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-xl font-bold text-sm hover:opacity-90">{t('print.save')}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Print Policy Modal (Phase 19.6) ── */}
      <AnimatePresence>
        {showPolicyModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShowPolicyModal(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <h3 className="text-lg font-bold text-gray-800">{policyForm.id ? t('print.edit_policy') : t('print.add_policy')}</h3>
                <button onClick={() => setShowPolicyModal(false)} className="p-2 hover:bg-gray-100 rounded-xl">✕</button>
              </div>
              <div className="p-6 space-y-4">
                <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.policy_name')} *</label>
                  <input value={policyForm.name || ''} onChange={e => setPolicyForm({...policyForm, name: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm" />
                </div>
                <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.department')}</label>
                  <select value={policyForm.department_id || ''} onChange={e => setPolicyForm({...policyForm, department_id: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm">
                    <option value="">{t('print.all_departments')}</option>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.user_pattern')}</label>
                  <input value={policyForm.user_pattern || ''} onChange={e => setPolicyForm({...policyForm, user_pattern: e.target.value})} placeholder="e.g. admin, guest" className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.daily_limit')}</label>
                    <input type="number" value={policyForm.daily_page_limit || ''} onChange={e => setPolicyForm({...policyForm, daily_page_limit: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm" />
                  </div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.monthly_limit')}</label>
                    <input type="number" value={policyForm.monthly_page_limit || ''} onChange={e => setPolicyForm({...policyForm, monthly_page_limit: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.hours_start')}</label>
                    <input type="time" value={policyForm.allowed_hours_start || ''} onChange={e => setPolicyForm({...policyForm, allowed_hours_start: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm" />
                  </div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.hours_end')}</label>
                    <input type="time" value={policyForm.allowed_hours_end || ''} onChange={e => setPolicyForm({...policyForm, allowed_hours_end: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm" />
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={policyForm.color_allowed} onChange={e => setPolicyForm({...policyForm, color_allowed: e.target.checked})} className="rounded" />
                    <span className="text-sm font-semibold text-gray-600">{t('print.allow_color')}</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={policyForm.duplex_required} onChange={e => setPolicyForm({...policyForm, duplex_required: e.target.checked})} className="rounded" />
                    <span className="text-sm font-semibold text-gray-600">{t('print.require_duplex')}</span>
                  </label>
                </div>
              </div>
              <div className="p-6 border-t border-gray-100 flex items-center gap-3 justify-end">
                <button onClick={() => setShowPolicyModal(false)} className="px-5 py-2.5 bg-gray-100 text-gray-600 rounded-xl font-bold text-sm">{t('print.cancel')}</button>
                <button onClick={handleSavePolicy} className="px-5 py-2.5 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-xl font-bold text-sm hover:opacity-90">{t('print.save')}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default PrintManagement;

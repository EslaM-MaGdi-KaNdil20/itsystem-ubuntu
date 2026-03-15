import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toast, Toaster } from "react-hot-toast";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  FiActivity,
  FiAlertTriangle,
  FiBarChart2,
  FiCheckCircle,
  FiClock,
  FiDollarSign,
  FiDownload,
  FiEdit2,
  FiFileText,
  FiFilter,
  FiLayers,
  FiList,
  FiMonitor,
  FiPlus,
  FiPrinter,
  FiRefreshCw,
  FiSearch,
  FiSettings,
  FiTool,
  FiTrash2,
  FiUsers,
  FiWifi,
} from "react-icons/fi";
import { API_URL, handleAuthError } from "../../utils/api";
import { useLang } from "../../contexts/LanguageContext";
import { usePermissions } from "../../hooks/usePermissions";
import PageHeader from "../PageHeader";
import "./PrintManagement.css";

const CHART_COLORS = ["#1f6dad", "#0f4f8b", "#2a9d8f", "#f28705", "#4f46e5", "#d97706"];

const createEmptyPrinter = () => ({
  name: "",
  model: "",
  brand: "",
  serial_number: "",
  ip_address: "",
  location: "",
  department_id: "",
  type: "laser",
  color_support: false,
  connection_type: "network",
  status: "active",
  purchase_date: "",
  warranty_end: "",
  monthly_duty_cycle: "",
  notes: "",
});

const createEmptySupply = () => ({
  id: null,
  printer_id: "",
  supply_type: "toner",
  color: "black",
  model_number: "",
  current_level: 100,
  status: "ok",
  installed_at: "",
  expected_yield: "",
  pages_printed_since: "",
  cost: "",
  notes: "",
});

const createEmptyQuota = () => ({
  id: null,
  department_id: "",
  monthly_limit: 1000,
  color_limit: 200,
  alert_threshold: 80,
  status: "active",
});

const createEmptyCost = () => ({
  printer_id: "",
  bw_cost_per_page: 0.05,
  color_cost_per_page: 0.25,
  currency: "EGP",
});

const createEmptyBudget = () => ({
  department_id: "",
  monthly_budget: "",
  currency: "EGP",
});

const createEmptySchedule = () => ({
  id: null,
  printer_id: "",
  maintenance_type: "routine",
  interval_days: 90,
  interval_pages: "",
  vendor_id: "",
  notes: "",
  is_active: true,
});

const createEmptyPolicy = () => ({
  id: null,
  name: "",
  department_id: "",
  user_pattern: "",
  color_allowed: true,
  duplex_required: false,
  daily_page_limit: "",
  monthly_page_limit: "",
  allowed_hours_start: "",
  allowed_hours_end: "",
  is_active: true,
});

const createSnmpForm = () => ({
  community: "public",
  snmp_version: "v2c",
  port: 161,
  ipp_enabled: true,
  ipp_port: 631,
  enabled: true,
});

const toNumberOr = (value, fallback = null) => {
  if (value === "" || value === null || value === undefined) return fallback;
  const n = Number(value);
  return Number.isNaN(n) ? fallback : n;
};

const pct = (value, total) => {
  const v = Number(value) || 0;
  const t = Number(total) || 0;
  if (t <= 0) return 0;
  return Math.max(0, Math.min(Math.round((v / t) * 100), 100));
};

const normalizeList = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.rows)) return data.rows;
  return [];
};

const parseTonerLevels = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      return [];
    }
  }
  return [];
};

const statusToChip = (status = "") => {
  const s = String(status).toLowerCase();
  if (["active", "online", "ok", "resolved", "completed"].includes(s)) return "active";
  if (["maintenance", "warning", "low", "upcoming"].includes(s)) return "maintenance";
  if (["retired", "offline", "critical", "empty", "overdue", "closed"].includes(s)) return "retired";
  if (["open", "in_progress"].includes(s)) return "open";
  return "active";
};

const formatDate = (value, lang) => {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString(lang === "ar" ? "ar-EG" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const formatDateTime = (value, lang) => {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString(lang === "ar" ? "ar-EG" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatNumber = (value) => Number(value || 0).toLocaleString();

const formatMoney = (value, currency = "EGP") => {
  const n = Number(value || 0);
  return `${n.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${currency}`;
};

const Modal = ({ open, title, onClose, children, footer }) => {
  if (!open) return null;
  return (
    <div className="printx-modal-backdrop" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.98 }}
        transition={{ duration: 0.2 }}
        className="printx-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="printx-modal-head">
          <h3 className="printx-modal-title">{title}</h3>
          <button className="printx-action-btn" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="printx-modal-body">{children}</div>
        {footer ? <div className="printx-modal-foot">{footer}</div> : null}
      </motion.div>
    </div>
  );
};

const PrintManagement = () => {
  const { t, lang } = useLang();
  const { can } = usePermissions();
  const canManage = can("print_management_manage");

  const [activeTab, setActiveTab] = useState("dashboard");
  const [modal, setModal] = useState(null);

  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterType, setFilterType] = useState("");

  const [stats, setStats] = useState(null);
  const [execSummary, setExecSummary] = useState(null);
  const [printers, setPrinters] = useState([]);
  const [supplies, setSupplies] = useState([]);
  const [quotas, setQuotas] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [liveStatus, setLiveStatus] = useState([]);
  const [jobStats, setJobStats] = useState(null);
  const [jobList, setJobList] = useState([]);
  const [costSettings, setCostSettings] = useState([]);
  const [costByDept, setCostByDept] = useState([]);
  const [costByUser, setCostByUser] = useState([]);
  const [deptBudgets, setDeptBudgets] = useState([]);
  const [maintenanceSchedules, setMaintenanceSchedules] = useState([]);
  const [dueMaintenances, setDueMaintenances] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [printPolicies, setPrintPolicies] = useState([]);
  const [policyViolations, setPolicyViolations] = useState([]);
  const [printerTickets, setPrinterTickets] = useState([]);

  const [loading, setLoading] = useState({
    dashboard: false,
    printers: false,
    supplies: false,
    quotas: false,
    live: false,
    analytics: false,
    costs: false,
    maintenance: false,
    policies: false,
    incidents: false,
  });

  const [printerForm, setPrinterForm] = useState(createEmptyPrinter);
  const [editingPrinter, setEditingPrinter] = useState(null);

  const [supplyForm, setSupplyForm] = useState(createEmptySupply);
  const [editingSupply, setEditingSupply] = useState(null);

  const [quotaForm, setQuotaForm] = useState(createEmptyQuota);
  const [editingQuota, setEditingQuota] = useState(null);

  const [costForm, setCostForm] = useState(createEmptyCost);
  const [budgetForm, setBudgetForm] = useState(createEmptyBudget);

  const [scheduleForm, setScheduleForm] = useState(createEmptySchedule);
  const [editingSchedule, setEditingSchedule] = useState(null);

  const [policyForm, setPolicyForm] = useState(createEmptyPolicy);
  const [editingPolicy, setEditingPolicy] = useState(null);

  const [snmpPrinter, setSnmpPrinter] = useState(null);
  const [snmpForm, setSnmpForm] = useState(createSnmpForm);
  const [snmpTestResult, setSnmpTestResult] = useState(null);
  const [snmpTesting, setSnmpTesting] = useState(false);

  const setTabLoading = useCallback((key, value) => {
    setLoading((prev) => ({ ...prev, [key]: value }));
  }, []);

  const authFetch = useCallback(async (url, options = {}) => {
    const isFormData = options.body instanceof FormData;
    const response = await fetch(url, {
      ...options,
      credentials: "include",
      headers: {
        ...(isFormData ? {} : { "Content-Type": "application/json" }),
        ...(options.headers || {}),
      },
    });
    await handleAuthError(response);
    return response;
  }, []);

  const fetchJson = useCallback(
    async (endpoint, options = {}) => {
      const res = await authFetch(`${API_URL}${endpoint}`, options);
      if (res.status === 204) return null;
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || t("print.load_error", "Error loading data"));
      }
      return data;
    },
    [authFetch, t],
  );

  const fetchDepartments = useCallback(async () => {
    try {
      const data = await fetchJson("/departments");
      setDepartments(normalizeList(data));
    } catch {
      setDepartments([]);
    }
  }, [fetchJson]);

  const fetchStats = useCallback(async () => {
    const data = await fetchJson("/print-management/stats");
    setStats(data);
  }, [fetchJson]);

  const fetchExecutiveSummary = useCallback(async () => {
    const data = await fetchJson("/print-management/executive-summary");
    setExecSummary(data);
  }, [fetchJson]);

  const fetchPrinters = useCallback(async () => {
    setTabLoading("printers", true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (filterStatus) params.set("status", filterStatus);
      if (filterType) params.set("type", filterType);

      const data = await fetchJson(`/print-management?${params.toString()}`);
      setPrinters(normalizeList(data));
    } finally {
      setTabLoading("printers", false);
    }
  }, [fetchJson, search, filterStatus, filterType, setTabLoading]);

  const fetchSupplies = useCallback(async () => {
    setTabLoading("supplies", true);
    try {
      const data = await fetchJson("/print-management/supplies/all");
      setSupplies(normalizeList(data));
    } finally {
      setTabLoading("supplies", false);
    }
  }, [fetchJson, setTabLoading]);

  const fetchQuotas = useCallback(async () => {
    setTabLoading("quotas", true);
    try {
      const data = await fetchJson("/print-management/quotas/all");
      setQuotas(normalizeList(data));
    } finally {
      setTabLoading("quotas", false);
    }
  }, [fetchJson, setTabLoading]);

  const fetchLiveStatus = useCallback(async () => {
    setTabLoading("live", true);
    try {
      const data = await fetchJson("/print-management/monitoring/live-status");
      setLiveStatus(normalizeList(data));
    } finally {
      setTabLoading("live", false);
    }
  }, [fetchJson, setTabLoading]);

  const fetchAnalytics = useCallback(async () => {
    setTabLoading("analytics", true);
    try {
      const [statsData, jobsData] = await Promise.all([
        fetchJson("/print-management/monitoring/jobs/stats"),
        fetchJson("/print-management/monitoring/jobs?limit=20"),
      ]);
      setJobStats(statsData || null);
      setJobList(normalizeList(jobsData?.jobs || jobsData));
    } finally {
      setTabLoading("analytics", false);
    }
  }, [fetchJson, setTabLoading]);

  const fetchCosts = useCallback(async () => {
    setTabLoading("costs", true);
    try {
      const [settings, byDept, byUser, budgets] = await Promise.all([
        fetchJson("/print-management/cost/settings"),
        fetchJson("/print-management/cost/by-dept"),
        fetchJson("/print-management/cost/by-user"),
        fetchJson("/print-management/cost/budgets"),
      ]);
      setCostSettings(normalizeList(settings));
      setCostByDept(normalizeList(byDept));
      setCostByUser(normalizeList(byUser));
      setDeptBudgets(normalizeList(budgets));
    } finally {
      setTabLoading("costs", false);
    }
  }, [fetchJson, setTabLoading]);

  const fetchMaintenance = useCallback(async () => {
    setTabLoading("maintenance", true);
    try {
      const [schedules, due] = await Promise.all([
        fetchJson("/print-management/maintenance-schedules"),
        fetchJson("/print-management/maintenance-schedules/due"),
      ]);
      setMaintenanceSchedules(normalizeList(schedules));
      setDueMaintenances(normalizeList(due));

      try {
        const vendorsData = await fetchJson("/vendors");
        setVendors(normalizeList(vendorsData));
      } catch {
        setVendors([]);
      }
    } finally {
      setTabLoading("maintenance", false);
    }
  }, [fetchJson, setTabLoading]);

  const fetchPolicies = useCallback(async () => {
    setTabLoading("policies", true);
    try {
      const [policies, violations] = await Promise.all([
        fetchJson("/print-management/policies"),
        fetchJson("/print-management/policies/violations"),
      ]);
      setPrintPolicies(normalizeList(policies));
      setPolicyViolations(normalizeList(violations));
    } finally {
      setTabLoading("policies", false);
    }
  }, [fetchJson, setTabLoading]);

  const fetchIncidents = useCallback(async () => {
    setTabLoading("incidents", true);
    try {
      const tickets = await fetchJson("/print-management/tickets");
      setPrinterTickets(normalizeList(tickets));
    } finally {
      setTabLoading("incidents", false);
    }
  }, [fetchJson, setTabLoading]);

  const fetchDashboard = useCallback(async () => {
    setTabLoading("dashboard", true);
    try {
      await Promise.all([fetchStats(), fetchExecutiveSummary()]);
    } finally {
      setTabLoading("dashboard", false);
    }
  }, [fetchStats, fetchExecutiveSummary, setTabLoading]);

  const refreshAll = useCallback(async () => {
    try {
      await Promise.all([fetchStats(), fetchDepartments()]);
      switch (activeTab) {
        case "dashboard":
          await fetchDashboard();
          break;
        case "printers":
          await fetchPrinters();
          break;
        case "supplies":
          await fetchSupplies();
          break;
        case "quotas":
          await fetchQuotas();
          break;
        case "live":
          await fetchLiveStatus();
          break;
        case "analytics":
          await fetchAnalytics();
          break;
        case "costs":
          await fetchCosts();
          break;
        case "maintenance":
          await fetchMaintenance();
          break;
        case "policies":
          await fetchPolicies();
          break;
        case "incidents":
          await fetchIncidents();
          break;
        default:
          break;
      }
      toast.success(t("print.refresh", "Refresh"));
    } catch (e) {
      toast.error(e.message || t("print.load_error", "Error loading data"));
    }
  }, [
    activeTab,
    fetchAnalytics,
    fetchCosts,
    fetchDashboard,
    fetchDepartments,
    fetchIncidents,
    fetchLiveStatus,
    fetchMaintenance,
    fetchPolicies,
    fetchPrinters,
    fetchQuotas,
    fetchStats,
    fetchSupplies,
    t,
  ]);

  useEffect(() => {
    fetchDepartments();
    fetchStats();
    fetchPrinters();
  }, [fetchDepartments, fetchStats, fetchPrinters]);

  useEffect(() => {
    if (activeTab === "dashboard") fetchDashboard();
    if (activeTab === "supplies") fetchSupplies();
    if (activeTab === "quotas") fetchQuotas();
    if (activeTab === "live") fetchLiveStatus();
    if (activeTab === "analytics") fetchAnalytics();
    if (activeTab === "costs") fetchCosts();
    if (activeTab === "maintenance") fetchMaintenance();
    if (activeTab === "policies") fetchPolicies();
    if (activeTab === "incidents") fetchIncidents();
  }, [
    activeTab,
    fetchAnalytics,
    fetchCosts,
    fetchDashboard,
    fetchIncidents,
    fetchLiveStatus,
    fetchMaintenance,
    fetchPolicies,
    fetchQuotas,
    fetchSupplies,
  ]);

  useEffect(() => {
    if (activeTab === "printers") {
      fetchPrinters();
    }
  }, [activeTab, search, filterStatus, filterType, fetchPrinters]);

  useEffect(() => {
    if (activeTab !== "live") return undefined;
    const timer = setInterval(() => {
      fetchLiveStatus().catch(() => null);
    }, 30000);
    return () => clearInterval(timer);
  }, [activeTab, fetchLiveStatus]);

  const tabs = useMemo(
    () => [
      { id: "dashboard", label: t("print.tab_dashboard"), icon: FiActivity },
      { id: "printers", label: t("print.tab_printers"), icon: FiPrinter },
      { id: "supplies", label: t("print.tab_supplies"), icon: FiLayers },
      { id: "quotas", label: t("print.tab_quotas"), icon: FiFilter },
      { id: "live", label: t("print.tab_live"), icon: FiWifi },
      { id: "analytics", label: t("print.tab_analytics"), icon: FiBarChart2 },
      { id: "costs", label: t("print.tab_costs"), icon: FiDollarSign },
      { id: "maintenance", label: t("print.tab_maintenance"), icon: FiTool },
      { id: "policies", label: t("print.tab_policies"), icon: FiSettings },
      { id: "incidents", label: t("print.tab_incidents"), icon: FiFileText },
    ],
    [t],
  );

  const activeTabMeta = tabs.find((tab) => tab.id === activeTab);
  const ActiveTabIcon = activeTabMeta?.icon;

  const printersById = useMemo(() => {
    const map = new Map();
    printers.forEach((p) => map.set(Number(p.id), p));
    return map;
  }, [printers]);

  const livePrinterIds = useMemo(
    () => new Set(liveStatus.map((p) => Number(p.printer_id || p.id))),
    [liveStatus],
  );

  const unmonitoredPrinters = useMemo(
    () => printers.filter((p) => !livePrinterIds.has(Number(p.id))),
    [printers, livePrinterIds],
  );

  const handleDownloadReport = async (format, filters = null) => {
    try {
      const query = new URLSearchParams(filters || {});
      const suffix = query.toString() ? `?${query.toString()}` : "";
      const res = await authFetch(`${API_URL}/print-management/reports/${format}${suffix}`);
      if (!res.ok) {
        const error = await res.json().catch(() => ({}));
        throw new Error(error.error || "Export failed");
      }

      const blob = await res.blob();
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.href = url;
      link.download = `print-management-report.${format === "excel" ? "xlsx" : "pdf"}`;
      document.body.appendChild(link);
      link.click();
      URL.revokeObjectURL(url);
      link.remove();
    } catch (e) {
      toast.error(e.message || "Export failed");
    }
  };

  const handleSavePrinter = async () => {
    try {
      if (!printerForm.name.trim()) {
        toast.error(t("print.name_required"));
        return;
      }

      const payload = {
        ...printerForm,
        department_id: toNumberOr(printerForm.department_id),
        monthly_duty_cycle: toNumberOr(printerForm.monthly_duty_cycle),
      };

      const endpoint = editingPrinter
        ? `/print-management/${editingPrinter.id}`
        : "/print-management";
      const method = editingPrinter ? "PUT" : "POST";

      await fetchJson(endpoint, { method, body: JSON.stringify(payload) });
      toast.success(editingPrinter ? t("print.updated") : t("print.created"));
      setModal(null);
      setEditingPrinter(null);
      setPrinterForm(createEmptyPrinter());
      await Promise.all([fetchPrinters(), fetchStats()]);
    } catch (e) {
      toast.error(e.message || t("print.save_error"));
    }
  };

  const handleDeletePrinter = async (id) => {
    if (!window.confirm(t("print.confirm_delete"))) return;
    try {
      await fetchJson(`/print-management/${id}`, { method: "DELETE" });
      toast.success(t("print.deleted"));
      await Promise.all([fetchPrinters(), fetchStats()]);
    } catch (e) {
      toast.error(e.message || t("print.delete_error"));
    }
  };

  const openEditPrinter = (printer) => {
    setEditingPrinter(printer);
    setPrinterForm({
      ...createEmptyPrinter(),
      ...printer,
      department_id: printer.department_id || "",
      monthly_duty_cycle: printer.monthly_duty_cycle || "",
      purchase_date: printer.purchase_date ? String(printer.purchase_date).slice(0, 10) : "",
      warranty_end: printer.warranty_end ? String(printer.warranty_end).slice(0, 10) : "",
    });
    setModal("printer");
  };

  const handleSaveSupply = async () => {
    try {
      if (!supplyForm.printer_id) {
        toast.error(t("print.select_printer"));
        return;
      }
      const payload = {
        ...supplyForm,
        printer_id: toNumberOr(supplyForm.printer_id),
        current_level: toNumberOr(supplyForm.current_level, 0),
        expected_yield: toNumberOr(supplyForm.expected_yield),
        pages_printed_since: toNumberOr(supplyForm.pages_printed_since, 0),
        cost: toNumberOr(supplyForm.cost),
        installed_at: supplyForm.installed_at || null,
      };

      const endpoint = editingSupply
        ? `/print-management/supplies/${editingSupply.id}`
        : "/print-management/supplies";
      const method = editingSupply ? "PUT" : "POST";

      await fetchJson(endpoint, { method, body: JSON.stringify(payload) });
      toast.success(t("print.supply_saved"));
      setModal(null);
      setEditingSupply(null);
      setSupplyForm(createEmptySupply());
      await fetchSupplies();
    } catch (e) {
      toast.error(e.message || t("print.save_error"));
    }
  };

  const handleDeleteSupply = async (id) => {
    if (!window.confirm(t("print.confirm_delete"))) return;
    try {
      await fetchJson(`/print-management/supplies/${id}`, { method: "DELETE" });
      toast.success(t("print.deleted"));
      await fetchSupplies();
    } catch (e) {
      toast.error(e.message || t("print.delete_error"));
    }
  };

  const openEditSupply = (supply) => {
    setEditingSupply(supply);
    setSupplyForm({
      ...createEmptySupply(),
      ...supply,
      printer_id: supply.printer_id || "",
      installed_at: supply.installed_at ? String(supply.installed_at).slice(0, 10) : "",
      expected_yield: supply.expected_yield ?? "",
      pages_printed_since: supply.pages_printed_since ?? "",
      cost: supply.cost ?? "",
    });
    setModal("supply");
  };

  const handleSaveQuota = async () => {
    try {
      if (!quotaForm.department_id) {
        toast.error(t("print.select_department"));
        return;
      }
      const payload = {
        ...quotaForm,
        department_id: toNumberOr(quotaForm.department_id),
        monthly_limit: toNumberOr(quotaForm.monthly_limit, 0),
        color_limit: toNumberOr(quotaForm.color_limit, 0),
        alert_threshold: toNumberOr(quotaForm.alert_threshold, 80),
      };

      const endpoint = editingQuota
        ? `/print-management/quotas/${editingQuota.id}`
        : "/print-management/quotas";
      const method = editingQuota ? "PUT" : "POST";

      await fetchJson(endpoint, { method, body: JSON.stringify(payload) });
      toast.success(t("print.quota_saved"));
      setModal(null);
      setEditingQuota(null);
      setQuotaForm(createEmptyQuota());
      await Promise.all([fetchQuotas(), fetchStats()]);
    } catch (e) {
      toast.error(e.message || t("print.save_error"));
    }
  };

  const handleDeleteQuota = async (id) => {
    if (!window.confirm(t("print.confirm_delete"))) return;
    try {
      await fetchJson(`/print-management/quotas/${id}`, { method: "DELETE" });
      toast.success(t("print.deleted"));
      await fetchQuotas();
    } catch (e) {
      toast.error(e.message || t("print.delete_error"));
    }
  };

  const openEditQuota = (quota) => {
    setEditingQuota(quota);
    setQuotaForm({
      ...createEmptyQuota(),
      ...quota,
      department_id: quota.department_id || "",
    });
    setModal("quota");
  };

  const handleSaveCostSettings = async () => {
    try {
      if (!costForm.printer_id) {
        toast.error(t("print.select_printer"));
        return;
      }
      const payload = {
        bw_cost_per_page: toNumberOr(costForm.bw_cost_per_page, 0.05),
        color_cost_per_page: toNumberOr(costForm.color_cost_per_page, 0.25),
        currency: costForm.currency || "EGP",
      };

      await fetchJson(`/print-management/cost/settings/${costForm.printer_id}`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      toast.success(t("print.cost_saved"));
      setModal(null);
      setCostForm(createEmptyCost());
      await fetchCosts();
    } catch (e) {
      toast.error(e.message || t("print.save_error"));
    }
  };

  const handleSaveBudget = async () => {
    try {
      if (!budgetForm.department_id || !budgetForm.monthly_budget) {
        toast.error(t("print.fill_required"));
        return;
      }
      const payload = {
        department_id: toNumberOr(budgetForm.department_id),
        monthly_budget: toNumberOr(budgetForm.monthly_budget, 0),
        currency: budgetForm.currency || "EGP",
      };
      await fetchJson("/print-management/cost/budgets", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      toast.success(t("print.budget_saved"));
      setModal(null);
      setBudgetForm(createEmptyBudget());
      await fetchCosts();
    } catch (e) {
      toast.error(e.message || t("print.save_error"));
    }
  };

  const handleSaveSchedule = async () => {
    try {
      if (!scheduleForm.printer_id || !scheduleForm.maintenance_type) {
        toast.error(t("print.fill_required"));
        return;
      }

      const payload = {
        ...scheduleForm,
        id: editingSchedule?.id || null,
        printer_id: toNumberOr(scheduleForm.printer_id),
        interval_days: toNumberOr(scheduleForm.interval_days),
        interval_pages: toNumberOr(scheduleForm.interval_pages),
        vendor_id: toNumberOr(scheduleForm.vendor_id),
      };

      await fetchJson("/print-management/maintenance-schedules", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      toast.success(t("print.schedule_saved"));
      setModal(null);
      setEditingSchedule(null);
      setScheduleForm(createEmptySchedule());
      await fetchMaintenance();
    } catch (e) {
      toast.error(e.message || t("print.save_error"));
    }
  };

  const handleDeleteSchedule = async (id) => {
    if (!window.confirm(t("print.confirm_delete"))) return;
    try {
      await fetchJson(`/print-management/maintenance-schedules/${id}`, {
        method: "DELETE",
      });
      toast.success(t("print.deleted"));
      await fetchMaintenance();
    } catch (e) {
      toast.error(e.message || t("print.delete_error"));
    }
  };

  const handleCompleteSchedule = async (id) => {
    try {
      await fetchJson(`/print-management/maintenance-schedules/${id}/complete`, {
        method: "POST",
        body: JSON.stringify({ cost: 0 }),
      });
      toast.success(t("print.maintenance_completed"));
      await fetchMaintenance();
    } catch (e) {
      toast.error(e.message || t("print.save_error"));
    }
  };

  const openEditSchedule = (item) => {
    setEditingSchedule(item);
    setScheduleForm({
      ...createEmptySchedule(),
      ...item,
      printer_id: item.printer_id || "",
      interval_days: item.interval_days || "",
      interval_pages: item.interval_pages || "",
      vendor_id: item.vendor_id || "",
    });
    setModal("schedule");
  };

  const handleSavePolicy = async () => {
    try {
      if (!policyForm.name.trim()) {
        toast.error(t("print.policy_name_required"));
        return;
      }
      const payload = {
        ...policyForm,
        id: editingPolicy?.id || null,
        department_id: toNumberOr(policyForm.department_id),
        daily_page_limit: toNumberOr(policyForm.daily_page_limit),
        monthly_page_limit: toNumberOr(policyForm.monthly_page_limit),
      };

      await fetchJson("/print-management/policies", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      toast.success(t("print.policy_saved"));
      setModal(null);
      setEditingPolicy(null);
      setPolicyForm(createEmptyPolicy());
      await fetchPolicies();
    } catch (e) {
      toast.error(e.message || t("print.save_error"));
    }
  };

  const handleDeletePolicy = async (id) => {
    if (!window.confirm(t("print.confirm_delete"))) return;
    try {
      await fetchJson(`/print-management/policies/${id}`, { method: "DELETE" });
      toast.success(t("print.deleted"));
      await fetchPolicies();
    } catch (e) {
      toast.error(e.message || t("print.delete_error"));
    }
  };

  const openEditPolicy = (item) => {
    setEditingPolicy(item);
    setPolicyForm({
      ...createEmptyPolicy(),
      ...item,
      department_id: item.department_id || "",
      daily_page_limit: item.daily_page_limit || "",
      monthly_page_limit: item.monthly_page_limit || "",
    });
    setModal("policy");
  };

  const openSnmpModal = async (printerLike) => {
    const id = printerLike?.printer_id || printerLike?.id;
    setSnmpPrinter(printerLike);
    setSnmpForm(createSnmpForm());
    setSnmpTestResult(null);

    if (!id) {
      setModal("snmp");
      return;
    }

    try {
      const detail = await fetchJson(`/print-management/monitoring/live-status/${id}`);
      setSnmpForm({
        community: detail.community || "public",
        snmp_version: detail.snmp_version || "v2c",
        port: detail.port || 161,
        ipp_enabled: detail.ipp_enabled ?? true,
        ipp_port: detail.ipp_port || 631,
        enabled: true,
      });
    } catch {
      setSnmpForm(createSnmpForm());
    }

    setModal("snmp");
  };

  const handleSaveSnmp = async () => {
    try {
      if (!snmpPrinter) return;
      const id = snmpPrinter.printer_id || snmpPrinter.id;
      await fetchJson(`/print-management/monitoring/snmp-config/${id}`, {
        method: "POST",
        body: JSON.stringify({
          ...snmpForm,
          port: toNumberOr(snmpForm.port, 161),
          ipp_port: toNumberOr(snmpForm.ipp_port, 631),
        }),
      });
      toast.success(t("print.snmp_saved"));
      setModal(null);
      setSnmpPrinter(null);
      await fetchLiveStatus();
    } catch (e) {
      toast.error(e.message || t("print.save_error"));
    }
  };

  const handleTestSnmp = async () => {
    if (!snmpPrinter) return;
    setSnmpTesting(true);
    setSnmpTestResult(null);
    try {
      const id = snmpPrinter.printer_id || snmpPrinter.id;
      const data = await fetchJson(`/print-management/monitoring/test-snmp/${id}`, {
        method: "POST",
        body: JSON.stringify({
          ...snmpForm,
          port: toNumberOr(snmpForm.port, 161),
          ipp_port: toNumberOr(snmpForm.ipp_port, 631),
        }),
      });
      setSnmpTestResult(data);
      toast.success(
        data?.snmp?.success
          ? t("print.snmp_ok")
          : t("print.snmp_failed", "SNMP connection failed"),
      );
    } catch (e) {
      setSnmpTestResult({ error: e.message });
      toast.error(e.message || t("print.snmp_failed"));
    } finally {
      setSnmpTesting(false);
    }
  };

  const openCreateModal = () => {
    if (!canManage) return;
    if (activeTab === "printers") {
      setEditingPrinter(null);
      setPrinterForm(createEmptyPrinter());
      setModal("printer");
      return;
    }
    if (activeTab === "supplies") {
      setEditingSupply(null);
      setSupplyForm(createEmptySupply());
      setModal("supply");
      return;
    }
    if (activeTab === "quotas") {
      setEditingQuota(null);
      setQuotaForm(createEmptyQuota());
      setModal("quota");
      return;
    }
    if (activeTab === "costs") {
      setCostForm(createEmptyCost());
      setModal("cost");
      return;
    }
    if (activeTab === "maintenance") {
      setEditingSchedule(null);
      setScheduleForm(createEmptySchedule());
      setModal("schedule");
      return;
    }
    if (activeTab === "policies") {
      setEditingPolicy(null);
      setPolicyForm(createEmptyPolicy());
      setModal("policy");
    }
  };

  const primaryActionLabel = useMemo(() => {
    if (!canManage) return null;
    if (activeTab === "printers") return t("print.add_printer");
    if (activeTab === "supplies") return t("print.add_supply");
    if (activeTab === "quotas") return t("print.add_quota");
    if (activeTab === "costs") return t("print.set_cost");
    if (activeTab === "maintenance") return t("print.add_schedule");
    if (activeTab === "policies") return t("print.add_policy");
    return null;
  }, [activeTab, canManage, t]);

  const overviewCards = useMemo(
    () => [
      {
        key: "fleet",
        label: t("print.total_printers"),
        value: formatNumber(stats?.total),
        sub: `${formatNumber(stats?.active)} ${t("print.active_printers")}`,
        icon: FiPrinter,
        tone: "teal",
      },
      {
        key: "jobs",
        label: t("print.dash_jobs_month"),
        value: formatNumber(execSummary?.this_month?.total_jobs),
        sub: `${formatNumber(execSummary?.this_month?.total_pages)} ${t("print.pages_total")}`,
        icon: FiFileText,
        tone: "cyan",
      },
      {
        key: "cost",
        label: t("print.dash_cost_month"),
        value: formatMoney(execSummary?.this_month?.total_cost, "EGP"),
        sub: t("print.cost_by_dept"),
        icon: FiDollarSign,
        tone: "violet",
      },
      {
        key: "supplies",
        label: t("print.low_supplies"),
        value: formatNumber(execSummary?.low_supplies?.length || 0),
        sub: t("print.dash_low_supplies"),
        icon: FiAlertTriangle,
        tone: "amber",
      },
    ],
    [execSummary, stats, t],
  );

  const dashboardCards = [
    {
      key: "total",
      label: t("print.total_printers"),
      value: formatNumber(stats?.total),
      trend: null,
    },
    {
      key: "active",
      label: t("print.active_printers"),
      value: formatNumber(stats?.active),
      trend: null,
    },
    {
      key: "pages",
      label: t("print.dash_pages_month"),
      value: formatNumber(execSummary?.this_month?.total_pages),
      trend: execSummary?.change?.pages_pct,
    },
    {
      key: "cost",
      label: t("print.dash_cost_month"),
      value: formatMoney(execSummary?.this_month?.total_cost, "EGP"),
      trend: execSummary?.change?.cost_pct,
    },
    {
      key: "jobs",
      label: t("print.dash_jobs_month"),
      value: formatNumber(execSummary?.this_month?.total_jobs),
      trend: execSummary?.change?.jobs_pct,
    },
    {
      key: "low",
      label: t("print.low_supplies"),
      value: formatNumber(execSummary?.low_supplies?.length || 0),
      trend: null,
    },
  ];

  const renderLoadingOrEmpty = (isLoading, hasItems, emptyText) => {
    if (isLoading) {
      return <div className="printx-empty">{t("common.loading", "Loading...")}</div>;
    }
    if (!hasItems) {
      return <div className="printx-empty">{emptyText}</div>;
    }
    return null;
  };

  const renderDashboard = () => {
    const empty = renderLoadingOrEmpty(
      loading.dashboard,
      dashboardCards.some((c) => Number(String(c.value).replace(/\D/g, "")) > 0) || !!stats,
      t("print.no_dashboard_data"),
    );
    if (empty) return empty;

    return (
      <>
        <div className="printx-grid-cards">
          {dashboardCards.map((card) => (
            <article className="printx-kpi" key={card.key}>
              <p className="printx-kpi-label">{card.label}</p>
              <p className="printx-kpi-value">{card.value}</p>
              {typeof card.trend === "number" ? (
                <p className={`printx-kpi-trend ${card.trend >= 0 ? "up" : "down"}`}>
                  {card.trend >= 0 ? "+" : ""}
                  {card.trend}% {t("print.dash_vs_last")}
                </p>
              ) : (
                <p className="printx-kpi-trend">&nbsp;</p>
              )}
            </article>
          ))}
        </div>

        <div className="printx-row-2">
          <section className="printx-panel">
            <header className="printx-panel-head">
              <div>
                <h3 className="printx-panel-title">
                  <FiPrinter /> {t("print.dash_fleet_health")}
                </h3>
                <p className="printx-panel-sub">{t("print.total_printers")}</p>
              </div>
            </header>
            <div className="printx-panel-body" style={{ height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={[
                      {
                        name: t("print.active_printers"),
                        value: Number(execSummary?.printers?.active || 0),
                      },
                      {
                        name: t("print.in_maintenance"),
                        value: Number(execSummary?.printers?.maintenance || 0),
                      },
                      {
                        name: t("print.status_retired"),
                        value: Number(execSummary?.printers?.retired || 0),
                      },
                    ]}
                    cx="50%"
                    cy="50%"
                    outerRadius={88}
                    dataKey="value"
                    label
                  >
                    {CHART_COLORS.slice(0, 3).map((color) => (
                      <Cell key={color} fill={color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="printx-panel">
            <header className="printx-panel-head">
              <div>
                <h3 className="printx-panel-title">
                  <FiBarChart2 /> {t("print.dash_top_depts")}
                </h3>
                <p className="printx-panel-sub">{t("print.cost_by_dept")}</p>
              </div>
            </header>
            <div className="printx-panel-body" style={{ height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={(execSummary?.top_departments || []).map((row) => ({
                    name: row.department_name,
                    cost: Number(row.total_cost || 0),
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="cost" radius={[8, 8, 0, 0]} fill="#1f6dad" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>

        <div className="printx-row-2">
          <section className="printx-panel">
            <header className="printx-panel-head">
              <div>
                <h3 className="printx-panel-title">
                  <FiAlertTriangle /> {t("print.dash_low_supplies")}
                </h3>
              </div>
            </header>
            <div className="printx-panel-body">
              {execSummary?.low_supplies?.length ? (
                <div className="printx-metrics-list">
                  {execSummary.low_supplies.slice(0, 8).map((item, idx) => (
                    <div key={`${item.printer_id}-${item.color}-${idx}`} className="printx-metric">
                      <span>
                        <strong>{item.printer_name}</strong> - {item.color}
                      </span>
                      <span>{item.level}%</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="printx-empty">{t("print.dash_all_supplies_ok")}</div>
              )}
            </div>
          </section>

          <section className="printx-panel">
            <header className="printx-panel-head">
              <div>
                <h3 className="printx-panel-title">
                  <FiClock /> {t("print.dash_unused_printers")}
                </h3>
              </div>
            </header>
            <div className="printx-panel-body">
              {execSummary?.unused_printers?.length ? (
                <div className="printx-metrics-list">
                  {execSummary.unused_printers.map((item, idx) => (
                    <div key={`${item.name}-${idx}`} className="printx-metric">
                      <span>
                        <strong>{item.name}</strong> {item.department_name ? `(${item.department_name})` : ""}
                      </span>
                      <span>{item.location || t("print.dash_no_jobs")}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="printx-empty">{t("print.dash_all_used")}</div>
              )}
            </div>
          </section>
        </div>
      </>
    );
  };

  const renderPrinters = () => {
    const empty = renderLoadingOrEmpty(loading.printers, printers.length > 0, t("print.no_printers"));

    return (
      <>
        <div className="printx-controls">
          <div style={{ position: "relative" }}>
            <FiSearch style={{ position: "absolute", top: 12, insetInlineStart: 11, color: "#5d6a7f" }} />
            <input
              className="printx-field"
              style={{ paddingInlineStart: 36 }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("print.search_placeholder")}
            />
          </div>
          <select
            className="printx-select"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="">{t("print.all_statuses")}</option>
            <option value="active">{t("print.status_active")}</option>
            <option value="maintenance">{t("print.status_maintenance")}</option>
            <option value="retired">{t("print.status_retired")}</option>
          </select>
          <select
            className="printx-select"
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
          >
            <option value="">{t("print.all_types")}</option>
            <option value="laser">{t("print.type_laser")}</option>
            <option value="inkjet">{t("print.type_inkjet")}</option>
            <option value="thermal">{t("print.type_thermal")}</option>
            <option value="multifunction">{t("print.type_multifunction")}</option>
          </select>
          <button className="printx-btn-soft" onClick={() => fetchPrinters()}>
            <FiRefreshCw /> {t("print.refresh")}
          </button>
        </div>

        {empty || (
          <div className="printx-table-wrap">
            <table className="printx-table">
              <thead>
                <tr>
                  <th>{t("print.name")}</th>
                  <th>{t("print.department")}</th>
                  <th>{t("print.type")}</th>
                  <th>{t("print.status")}</th>
                  <th>{t("print.location")}</th>
                  <th>IP</th>
                  <th>{t("print.last_activity", "Last Activity")}</th>
                  <th>{t("print.total_pages")}</th>
                  <th>{t("print.actions")}</th>
                </tr>
              </thead>
              <tbody>
                {printers.map((printer) => (
                  <tr key={printer.id}>
                    <td>
                      <strong>{printer.name}</strong>
                      <div style={{ color: "#5d6a7f", fontSize: "0.75rem" }}>
                        {printer.brand || "-"} {printer.model || ""}
                      </div>
                    </td>
                    <td>{printer.department_name || "-"}</td>
                    <td>{printer.type || "-"}</td>
                    <td>
                      <span className={`printx-chip ${statusToChip(printer.status)}`}>
                        {printer.status || "-"}
                      </span>
                    </td>
                    <td>{printer.location || "-"}</td>
                    <td>{printer.ip_address || "-"}</td>
                    <td style={{ whiteSpace: "normal", minWidth: 210 }}>
                      <div>{formatDateTime(printer.last_activity_at, lang)}</div>
                      {printer.last_activity_user && (
                        <div style={{ color: "#6b7280", fontSize: "0.73rem" }}>
                          {printer.last_activity_user}
                          {printer.last_activity_client_host ? ` · ${printer.last_activity_client_host}` : ""}
                        </div>
                      )}
                    </td>
                    <td>{formatNumber(printer.total_pages_printed)}</td>
                    <td>
                      <div className="printx-actions">
                        <button
                          className="printx-action-btn"
                          onClick={() => openSnmpModal(printer)}
                          title={t("print.snmp_settings")}
                        >
                          <FiWifi />
                        </button>
                        {canManage && (
                          <>
                            <button
                              className="printx-action-btn"
                              onClick={() => openEditPrinter(printer)}
                              title={t("print.edit")}
                            >
                              <FiEdit2 />
                            </button>
                            <button
                              className="printx-action-btn danger"
                              onClick={() => handleDeletePrinter(printer.id)}
                              title={t("print.delete")}
                            >
                              <FiTrash2 />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </>
    );
  };

  const renderSupplies = () => {
    const empty = renderLoadingOrEmpty(loading.supplies, supplies.length > 0, t("print.no_supplies"));

    return (
      <>
        {empty || (
          <div className="printx-table-wrap">
            <table className="printx-table">
              <thead>
                <tr>
                  <th>{t("print.printer")}</th>
                  <th>{t("print.supply_type")}</th>
                  <th>{t("print.color")}</th>
                  <th>{t("print.model_number")}</th>
                  <th>{t("print.level")}</th>
                  <th>{t("print.status")}</th>
                  <th>{t("print.cost")}</th>
                  <th>{t("print.actions")}</th>
                </tr>
              </thead>
              <tbody>
                {supplies.map((supply) => (
                  <tr key={supply.id}>
                    <td>{supply.printer_name}</td>
                    <td>{supply.supply_type}</td>
                    <td>{supply.color || "-"}</td>
                    <td>{supply.model_number || "-"}</td>
                    <td>
                      <div className="printx-progress" style={{ width: 110 }}>
                        <span style={{ width: `${Math.max(0, Math.min(Number(supply.current_level || 0), 100))}%` }} />
                      </div>
                      <div style={{ fontSize: "0.72rem", marginTop: 4 }}>{supply.current_level || 0}%</div>
                    </td>
                    <td>
                      <span className={`printx-chip ${statusToChip(supply.status)}`}>{supply.status}</span>
                    </td>
                    <td>{supply.cost ? formatMoney(supply.cost, "EGP") : "-"}</td>
                    <td>
                      <div className="printx-actions">
                        {canManage && (
                          <>
                            <button
                              className="printx-action-btn"
                              onClick={() => openEditSupply(supply)}
                              title={t("print.edit")}
                            >
                              <FiEdit2 />
                            </button>
                            <button
                              className="printx-action-btn danger"
                              onClick={() => handleDeleteSupply(supply.id)}
                              title={t("print.delete")}
                            >
                              <FiTrash2 />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </>
    );
  };

  const renderQuotas = () => {
    const empty = renderLoadingOrEmpty(loading.quotas, quotas.length > 0, t("print.no_quotas"));

    return (
      <>
        {empty || (
          <div className="printx-table-wrap">
            <table className="printx-table">
              <thead>
                <tr>
                  <th>{t("print.department")}</th>
                  <th>{t("print.monthly_limit")}</th>
                  <th>{t("print.current_usage")}</th>
                  <th>{t("print.color_usage")}</th>
                  <th>{t("print.alert_threshold")}</th>
                  <th>{t("print.status")}</th>
                  <th>{t("print.actions")}</th>
                </tr>
              </thead>
              <tbody>
                {quotas.map((quota) => (
                  <tr key={quota.id}>
                    <td>{quota.department_name}</td>
                    <td>{formatNumber(quota.monthly_limit)}</td>
                    <td>
                      <div className="printx-progress" style={{ width: 140 }}>
                        <span style={{ width: `${Math.min(Number(quota.usage_percent || 0), 100)}%` }} />
                      </div>
                      <div style={{ fontSize: "0.72rem", marginTop: 4 }}>
                        {formatNumber(quota.current_usage)} ({quota.usage_percent || 0}%)
                      </div>
                    </td>
                    <td>
                      <div className="printx-progress" style={{ width: 140 }}>
                        <span style={{ width: `${Math.min(Number(quota.color_usage_percent || 0), 100)}%` }} />
                      </div>
                      <div style={{ fontSize: "0.72rem", marginTop: 4 }}>
                        {formatNumber(quota.color_usage)} ({quota.color_usage_percent || 0}%)
                      </div>
                    </td>
                    <td>{quota.alert_threshold}%</td>
                    <td>
                      <span className={`printx-chip ${statusToChip(quota.status)}`}>{quota.status}</span>
                    </td>
                    <td>
                      {canManage ? (
                        <div className="printx-actions">
                          <button
                            className="printx-action-btn"
                            onClick={() => openEditQuota(quota)}
                            title={t("print.edit")}
                          >
                            <FiEdit2 />
                          </button>
                          <button
                            className="printx-action-btn danger"
                            onClick={() => handleDeleteQuota(quota.id)}
                            title={t("print.delete")}
                          >
                            <FiTrash2 />
                          </button>
                        </div>
                      ) : (
                        "-"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </>
    );
  };

  const renderLive = () => {
    const empty = renderLoadingOrEmpty(loading.live, liveStatus.length > 0, t("print.no_live_data"));

    return (
      <>
        <p className="printx-note">{t("print.live_subtitle")}</p>
        {empty || (
          <div className="printx-row-3">
            {liveStatus.map((item) => {
              const toners = parseTonerLevels(item.toner_levels);
              const displayToners = [...toners]
                .filter((t) => !(String(t?.description || "").toLowerCase().includes("waste")))
                .sort((a, b) => {
                  const typeRank = (t) => (["toner", "ink", "inkcartridge", "tonercartridge"].includes(String(t?.type || "").toLowerCase()) ? 0 : 1);
                  const colorRank = { black: 0, cyan: 1, magenta: 2, yellow: 3 };
                  const tr = typeRank(a) - typeRank(b);
                  if (tr !== 0) return tr;
                  const ca = colorRank[String(a?.color || "").toLowerCase()] ?? 9;
                  const cb = colorRank[String(b?.color || "").toLowerCase()] ?? 9;
                  if (ca !== cb) return ca - cb;
                  return String(a?.description || "").localeCompare(String(b?.description || ""));
                })
                .slice(0, 4);
              return (
                <article className="printx-live-card" key={`live-${item.printer_id}`}>
                  <div className="printx-live-meta">
                    <div>
                      <h4 className="printx-live-name">{item.printer_name}</h4>
                      <p className="printx-live-sub">
                        {item.ip_address || "-"} {item.department_name ? `· ${item.department_name}` : ""}
                      </p>
                    </div>
                    <span className={`printx-chip ${item.reachable ? "online" : "offline"}`}>
                      {item.reachable ? t("print.online") : t("print.offline")}
                    </span>
                  </div>

                  <div className="printx-metric">
                    <span>{t("print.pages_total")}</span>
                    <strong>{formatNumber(item.page_count)}</strong>
                  </div>

                  {displayToners.length ? (
                    <div className="printx-metrics-list">
                      {displayToners.map((toner, idx) => {
                        const levelKnown = toner.level_known !== false && toner.level_pct !== null && toner.level_pct !== undefined;
                        const levelPct = levelKnown ? Math.max(0, Math.min(Number(toner.level_pct || 0), 100)) : 0;
                        return (
                          <div className="printx-toner-row" key={`${item.printer_id}-${idx}`}>
                            <span>{toner.color || toner.type || "-"}</span>
                            <div className="printx-progress">
                              <span style={{ width: `${levelPct}%` }} />
                            </div>
                            <span>{levelKnown ? `${levelPct}%` : t("print.level_unknown", "غير معروف")}</span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="printx-empty">{t("print.no_toner_data")}</div>
                  )}

                  <button className="printx-btn-soft" onClick={() => openSnmpModal(item)}>
                    <FiSettings /> {t("print.snmp_settings")}
                  </button>
                </article>
              );
            })}
          </div>
        )}

        {unmonitoredPrinters.length > 0 && (
          <section className="printx-panel" style={{ marginTop: 12 }}>
            <header className="printx-panel-head">
              <h3 className="printx-panel-title">
                <FiAlertTriangle /> {t("print.unmonitored_printers")}
              </h3>
            </header>
            <div className="printx-panel-body">
              <div className="printx-mini-grid">
                {unmonitoredPrinters.slice(0, 12).map((p) => (
                  <div className="printx-live-card" key={`nmon-${p.id}`}>
                    <div>
                      <strong>{p.name}</strong>
                      <div style={{ fontSize: "0.74rem", color: "#5d6a7f" }}>{p.ip_address || "-"}</div>
                    </div>
                    <button className="printx-btn-soft" onClick={() => openSnmpModal(p)}>
                      <FiWifi /> {t("print.setup_snmp")}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </>
    );
  };

  const renderAnalytics = () => {
    const empty = renderLoadingOrEmpty(loading.analytics, !!jobStats, t("print.no_analytics"));

    return (
      <>
        {empty || (
          <div className="printx-sections">
            <div className="printx-row-2">
              <section className="printx-panel">
                <header className="printx-panel-head">
                  <h3 className="printx-panel-title">
                    <FiUsers /> {t("print.top_users")}
                  </h3>
                </header>
                <div className="printx-panel-body" style={{ height: 300 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={(jobStats?.top_users || []).map((u) => ({
                        name: u.username,
                        pages: Number(u.total_pages || 0),
                      }))}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="pages" fill="#1f6dad" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>

              <section className="printx-panel">
                <header className="printx-panel-head">
                  <h3 className="printx-panel-title">
                    <FiBarChart2 /> {t("print.daily_trend")}
                  </h3>
                </header>
                <div className="printx-panel-body" style={{ height: 300 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={[...(jobStats?.daily_trend || [])]
                        .reverse()
                        .map((d) => ({ day: String(d.day).slice(5), pages: Number(d.pages || 0) }))}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="pages" stroke="#f28705" strokeWidth={3} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </section>
            </div>

            <section className="printx-panel">
              <header className="printx-panel-head">
                <h3 className="printx-panel-title">
                  <FiList /> {t("print.recent_jobs")}
                </h3>
              </header>
              <div className="printx-panel-body">
                {jobList.length ? (
                  <div className="printx-table-wrap">
                    <table className="printx-table">
                      <thead>
                        <tr>
                          <th>{t("print.printer_name")}</th>
                          <th>{t("print.job_id", "Job ID")}</th>
                          <th>{t("print.user")}</th>
                          <th>{t("print.device", "Device")}</th>
                          <th>{t("print.document")}</th>
                          <th>{t("print.copies", "Copies")}</th>
                          <th>{t("print.pages")}</th>
                          <th>{t("print.color_pages")}</th>
                          <th>{t("print.status", "Status")}</th>
                          <th>{t("print.completed_at")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {jobList.map((job) => (
                          <tr key={job.id}>
                            <td>{job.printer_name || "-"}</td>
                            <td>{job.job_id || "-"}</td>
                            <td>{job.username || "-"}</td>
                            <td>{job.client_host || "-"}</td>
                            <td>{job.document_name || "-"}</td>
                            <td>{formatNumber(job.copies || 1)}</td>
                            <td>{formatNumber(job.pages)}</td>
                            <td>{formatNumber(job.color_pages)}</td>
                            <td>{job.job_status || "-"}</td>
                            <td>{formatDateTime(job.completed_at, lang)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="printx-empty">{t("print.no_analytics")}</div>
                )}
              </div>
            </section>
          </div>
        )}
      </>
    );
  };

  const renderCosts = () => {
    const empty = renderLoadingOrEmpty(
      loading.costs,
      costByDept.length > 0 || costSettings.length > 0 || deptBudgets.length > 0,
      t("print.no_cost_data"),
    );

    return (
      <>
        <div className="printx-head-actions" style={{ marginBottom: 12 }}>
          {canManage && (
            <>
              <button className="printx-btn" onClick={() => setModal("cost")}>
                <FiDollarSign /> {t("print.set_cost")}
              </button>
              <button className="printx-btn-soft" onClick={() => setModal("budget")}>
                <FiLayers /> {t("print.set_budget")}
              </button>
            </>
          )}
        </div>

        {empty || (
          <div className="printx-sections">
            <div className="printx-row-2">
              <section className="printx-panel">
                <header className="printx-panel-head">
                  <h3 className="printx-panel-title">{t("print.cost_by_dept")}</h3>
                </header>
                <div className="printx-panel-body" style={{ height: 280 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={costByDept.slice(0, 12).map((item) => ({
                        name: item.department_name,
                        cost: Number(item.total_cost || 0),
                      }))}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="cost" fill="#1f6dad" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>

              <section className="printx-panel">
                <header className="printx-panel-head">
                  <h3 className="printx-panel-title">{t("print.cost_by_user")}</h3>
                </header>
                <div className="printx-panel-body" style={{ height: 280 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={costByUser.slice(0, 12).map((item) => ({
                        name: item.username,
                        cost: Number(item.total_cost || 0),
                      }))}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="cost" fill="#f28705" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>
            </div>

            <section className="printx-panel">
              <header className="printx-panel-head">
                <h3 className="printx-panel-title">{t("print.dept_budgets")}</h3>
              </header>
              <div className="printx-panel-body">
                {deptBudgets.length ? (
                  <div className="printx-table-wrap">
                    <table className="printx-table">
                      <thead>
                        <tr>
                          <th>{t("print.department")}</th>
                          <th>{t("print.monthly_budget")}</th>
                          <th>{t("print.budget_spent")}</th>
                          <th>{t("print.current_usage")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {deptBudgets.map((budget) => (
                          <tr key={budget.id}>
                            <td>{budget.department_name}</td>
                            <td>{formatMoney(budget.monthly_budget, budget.currency || "EGP")}</td>
                            <td>{formatMoney(budget.spent, budget.currency || "EGP")}</td>
                            <td style={{ minWidth: 180 }}>
                              <div className="printx-progress">
                                <span style={{ width: `${Math.min(Number(budget.usage_percent || 0), 100)}%` }} />
                              </div>
                              <div style={{ fontSize: "0.72rem", marginTop: 4 }}>{budget.usage_percent || 0}%</div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="printx-empty">{t("print.no_cost_data")}</div>
                )}
              </div>
            </section>
          </div>
        )}
      </>
    );
  };

  const renderMaintenance = () => {
    const empty = renderLoadingOrEmpty(
      loading.maintenance,
      maintenanceSchedules.length > 0 || dueMaintenances.length > 0,
      t("print.no_schedules"),
    );

    return (
      <>
        {empty || (
          <div className="printx-sections">
            <section className="printx-panel">
              <header className="printx-panel-head">
                <h3 className="printx-panel-title">{t("print.due_maintenances")}</h3>
              </header>
              <div className="printx-panel-body">
                {dueMaintenances.length ? (
                  <div className="printx-table-wrap">
                    <table className="printx-table">
                      <thead>
                        <tr>
                          <th>{t("print.printer")}</th>
                          <th>{t("print.maint_type")}</th>
                          <th>{t("print.due_date")}</th>
                          <th>{t("print.vendor")}</th>
                          <th>{t("print.status")}</th>
                          {canManage && <th>{t("print.actions")}</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {dueMaintenances.map((item) => (
                          <tr key={`due-${item.id}`}>
                            <td>{item.printer_name}</td>
                            <td>{item.maintenance_type}</td>
                            <td>{formatDate(item.next_due, lang)}</td>
                            <td>{item.vendor_name || "-"}</td>
                            <td>
                              <span className={`printx-chip ${statusToChip(item.urgency)}`}>
                                {item.urgency}
                              </span>
                            </td>
                            {canManage && (
                              <td>
                                <button
                                  className="printx-btn-soft"
                                  onClick={() => handleCompleteSchedule(item.id)}
                                >
                                  <FiCheckCircle /> {t("print.mark_done")}
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="printx-empty">{t("print.no_schedules")}</div>
                )}
              </div>
            </section>

            <section className="printx-panel">
              <header className="printx-panel-head">
                <h3 className="printx-panel-title">{t("print.tab_maintenance")}</h3>
              </header>
              <div className="printx-panel-body">
                {maintenanceSchedules.length ? (
                  <div className="printx-table-wrap">
                    <table className="printx-table">
                      <thead>
                        <tr>
                          <th>{t("print.printer")}</th>
                          <th>{t("print.maint_type")}</th>
                          <th>{t("print.interval_days")}</th>
                          <th>{t("print.interval_pages")}</th>
                          <th>{t("print.next_due")}</th>
                          <th>{t("print.vendor")}</th>
                          <th>{t("print.status")}</th>
                          {canManage && <th>{t("print.actions")}</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {maintenanceSchedules.map((item) => (
                          <tr key={`sc-${item.id}`}>
                            <td>{item.printer_name}</td>
                            <td>{item.maintenance_type}</td>
                            <td>{item.interval_days || "-"}</td>
                            <td>{item.interval_pages || "-"}</td>
                            <td>{formatDate(item.next_due, lang)}</td>
                            <td>{item.vendor_name || "-"}</td>
                            <td>
                              <span className={`printx-chip ${statusToChip(item.is_active ? "active" : "inactive")}`}>
                                {item.is_active ? t("print.active") : t("print.inactive")}
                              </span>
                            </td>
                            {canManage && (
                              <td>
                                <div className="printx-actions">
                                  <button
                                    className="printx-action-btn"
                                    onClick={() => openEditSchedule(item)}
                                  >
                                    <FiEdit2 />
                                  </button>
                                  <button
                                    className="printx-action-btn danger"
                                    onClick={() => handleDeleteSchedule(item.id)}
                                  >
                                    <FiTrash2 />
                                  </button>
                                </div>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="printx-empty">{t("print.no_schedules")}</div>
                )}
              </div>
            </section>
          </div>
        )}
      </>
    );
  };

  const renderPolicies = () => {
    const empty = renderLoadingOrEmpty(
      loading.policies,
      printPolicies.length > 0 || policyViolations.length > 0,
      t("print.no_policies"),
    );

    return (
      <>
        {empty || (
          <div className="printx-sections">
            <section className="printx-panel">
              <header className="printx-panel-head">
                <h3 className="printx-panel-title">{t("print.tab_policies")}</h3>
              </header>
              <div className="printx-panel-body">
                {printPolicies.length ? (
                  <div className="printx-table-wrap">
                    <table className="printx-table">
                      <thead>
                        <tr>
                          <th>{t("print.policy_name")}</th>
                          <th>{t("print.department")}</th>
                          <th>{t("print.daily_limit")}</th>
                          <th>{t("print.monthly_limit")}</th>
                          <th>{t("print.no_color")}</th>
                          <th>{t("print.duplex_req")}</th>
                          <th>{t("print.status")}</th>
                          {canManage && <th>{t("print.actions")}</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {printPolicies.map((policy) => (
                          <tr key={policy.id}>
                            <td>{policy.name}</td>
                            <td>{policy.department_name || t("print.all_departments")}</td>
                            <td>{policy.daily_page_limit || "-"}</td>
                            <td>{policy.monthly_page_limit || "-"}</td>
                            <td>{policy.color_allowed ? "No" : "Yes"}</td>
                            <td>{policy.duplex_required ? "Yes" : "No"}</td>
                            <td>
                              <span className={`printx-chip ${statusToChip(policy.is_active ? "active" : "inactive")}`}>
                                {policy.is_active ? t("print.active") : t("print.inactive")}
                              </span>
                            </td>
                            {canManage && (
                              <td>
                                <div className="printx-actions">
                                  <button
                                    className="printx-action-btn"
                                    onClick={() => openEditPolicy(policy)}
                                  >
                                    <FiEdit2 />
                                  </button>
                                  <button
                                    className="printx-action-btn danger"
                                    onClick={() => handleDeletePolicy(policy.id)}
                                  >
                                    <FiTrash2 />
                                  </button>
                                </div>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="printx-empty">{t("print.no_policies")}</div>
                )}
              </div>
            </section>

            <section className="printx-panel">
              <header className="printx-panel-head">
                <h3 className="printx-panel-title">{t("print.violations")}</h3>
              </header>
              <div className="printx-panel-body">
                {policyViolations.length ? (
                  <div className="printx-table-wrap">
                    <table className="printx-table">
                      <thead>
                        <tr>
                          <th>{t("print.policy")}</th>
                          <th>{t("print.username")}</th>
                          <th>{t("print.violation_type")}</th>
                          <th>{t("print.value")}</th>
                          <th>{t("print.limit")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {policyViolations.map((item, idx) => (
                          <tr key={`vio-${idx}`}>
                            <td>{item.policy_name}</td>
                            <td>{item.username || "-"}</td>
                            <td>
                              {item.type === "daily_limit"
                                ? t("print.daily_limit_exceeded")
                                : t("print.color_violation")}
                            </td>
                            <td>{item.value || "-"}</td>
                            <td>{item.limit || "-"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="printx-empty">{t("print.no_data_yet")}</div>
                )}
              </div>
            </section>
          </div>
        )}
      </>
    );
  };

  const renderIncidents = () => {
    const empty = renderLoadingOrEmpty(
      loading.incidents,
      printerTickets.length > 0,
      t("print.no_incidents"),
    );

    return (
      <>
        {empty || (
          <div className="printx-table-wrap">
            <table className="printx-table">
              <thead>
                <tr>
                  <th>{t("print.ticket_number")}</th>
                  <th>{t("print.col_title")}</th>
                  <th>{t("print.printer")}</th>
                  <th>{t("print.status")}</th>
                  <th>{t("print.priority")}</th>
                  <th>{t("print.date")}</th>
                </tr>
              </thead>
              <tbody>
                {printerTickets.map((ticket) => (
                  <tr key={ticket.id}>
                    <td>{ticket.ticket_number || ticket.id}</td>
                    <td>{ticket.title}</td>
                    <td>{ticket.printer_name || "-"}</td>
                    <td>
                      <span className={`printx-chip ${statusToChip(ticket.status)}`}>{ticket.status}</span>
                    </td>
                    <td>{ticket.priority || "-"}</td>
                    <td>{formatDate(ticket.created_at, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </>
    );
  };

  const tabContent = () => {
    if (activeTab === "dashboard") return renderDashboard();
    if (activeTab === "printers") return renderPrinters();
    if (activeTab === "supplies") return renderSupplies();
    if (activeTab === "quotas") return renderQuotas();
    if (activeTab === "live") return renderLive();
    if (activeTab === "analytics") return renderAnalytics();
    if (activeTab === "costs") return renderCosts();
    if (activeTab === "maintenance") return renderMaintenance();
    if (activeTab === "policies") return renderPolicies();
    if (activeTab === "incidents") return renderIncidents();
    return null;
  };

  return (
    <div className="printx-shell" data-tab={activeTab} dir={lang === "ar" ? "rtl" : "ltr"}>
      <Toaster position="top-center" toastOptions={{ duration: 3000 }} />

      <div className="printx-wrap">
        <PageHeader
          title={t("print.title")}
          subtitle={t("print.subtitle")}
          icon={<FiPrinter className="w-7 h-7" />}
        >
          <div className="printx-head-actions printx-head-actions--page">
            <button className="printx-btn-soft" onClick={refreshAll}>
              <FiRefreshCw /> {t("print.refresh")}
            </button>
            <button className="printx-btn-soft" onClick={() => handleDownloadReport("excel")}>
              <FiDownload /> {t("print.export_excel")}
            </button>
            <button className="printx-btn-soft" onClick={() => handleDownloadReport("pdf")}>
              <FiDownload /> {t("print.export_pdf")}
            </button>
            <button
              className="printx-btn-soft"
              onClick={() => {
                const start = new Date();
                start.setHours(0, 0, 0, 0);
                const end = new Date();
                end.setHours(23, 59, 59, 999);
                handleDownloadReport("excel", {
                  from: start.toISOString(),
                  to: end.toISOString(),
                });
              }}
            >
              <FiFileText /> {t("print.daily_report", "Daily Report")}
            </button>
            {primaryActionLabel && (
              <button className="printx-btn" onClick={openCreateModal}>
                <FiPlus /> {primaryActionLabel}
              </button>
            )}
          </div>
        </PageHeader>

        <div className="printx-overview-grid">
          {overviewCards.map((card, idx) => {
            const Icon = card.icon;
            return (
              <motion.article
                key={card.key}
                className={`printx-overview-card printx-overview-card--${card.tone}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.06 }}
              >
                <div className="printx-overview-meta">
                  <p className="printx-overview-value">{card.value}</p>
                  <p className="printx-overview-label">{card.label}</p>
                  <p className="printx-overview-sub">{card.sub}</p>
                </div>
                <div className="printx-overview-icon">
                  <Icon />
                </div>
              </motion.article>
            );
          })}
        </div>

        <div className="printx-stage">
          <div className="printx-tabs">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  className={`printx-tab ${activeTab === tab.id ? "active" : ""}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <Icon />
                  {tab.label}
                  {activeTab === tab.id && <motion.div layoutId="printxTabIndicator" className="printx-tab-indicator" />}
                </button>
              );
            })}
          </div>

          {activeTabMeta && (
            <section className="printx-panel printx-tab-intro">
              <div className="printx-panel-head">
                <div>
                  <h3 className="printx-panel-title">
                    {ActiveTabIcon ? <ActiveTabIcon /> : null} {activeTabMeta.label}
                  </h3>
                  <p className="printx-panel-sub">
                    {activeTab === "dashboard" && t("print.desc_dashboard")}
                    {activeTab === "printers" && t("print.desc_printers")}
                    {activeTab === "supplies" && t("print.desc_supplies")}
                    {activeTab === "quotas" && t("print.desc_quotas")}
                    {activeTab === "live" && t("print.desc_live")}
                    {activeTab === "analytics" && t("print.desc_analytics")}
                    {activeTab === "costs" && t("print.desc_costs")}
                    {activeTab === "maintenance" && t("print.desc_maintenance")}
                    {activeTab === "policies" && t("print.desc_policies")}
                    {activeTab === "incidents" && t("print.desc_incidents")}
                  </p>
                </div>
              </div>
            </section>
          )}

          <div className="printx-stage-content">
            <AnimatePresence mode="wait">
              <motion.section
                key={activeTab}
                className="printx-sections"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.18 }}
              >
                {tabContent()}
              </motion.section>
            </AnimatePresence>
          </div>
        </div>
      </div>

      <Modal
        open={modal === "printer"}
        title={editingPrinter ? t("print.edit_printer") : t("print.add_printer")}
        onClose={() => setModal(null)}
        footer={
          <>
            <button className="printx-btn-soft" onClick={() => setModal(null)}>
              {t("print.cancel")}
            </button>
            <button className="printx-btn" onClick={handleSavePrinter}>
              {editingPrinter ? t("print.save_changes") : t("print.save")}
            </button>
          </>
        }
      >
        <div className="printx-modal-grid">
          <div>
            <p className="printx-label">{t("print.name")}</p>
            <input
              className="printx-field"
              value={printerForm.name}
              onChange={(e) => setPrinterForm((prev) => ({ ...prev, name: e.target.value }))}
            />
          </div>
          <div>
            <p className="printx-label">{t("print.department")}</p>
            <select
              className="printx-select"
              value={printerForm.department_id}
              onChange={(e) =>
                setPrinterForm((prev) => ({ ...prev, department_id: e.target.value }))
              }
            >
              <option value="">{t("print.select_department")}</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <p className="printx-label">{t("print.brand")}</p>
            <input
              className="printx-field"
              value={printerForm.brand}
              onChange={(e) => setPrinterForm((prev) => ({ ...prev, brand: e.target.value }))}
            />
          </div>
          <div>
            <p className="printx-label">{t("print.model")}</p>
            <input
              className="printx-field"
              value={printerForm.model}
              onChange={(e) => setPrinterForm((prev) => ({ ...prev, model: e.target.value }))}
            />
          </div>

          <div>
            <p className="printx-label">{t("print.serial")}</p>
            <input
              className="printx-field"
              value={printerForm.serial_number}
              onChange={(e) =>
                setPrinterForm((prev) => ({ ...prev, serial_number: e.target.value }))
              }
            />
          </div>
          <div>
            <p className="printx-label">IP</p>
            <input
              className="printx-field"
              value={printerForm.ip_address}
              onChange={(e) => setPrinterForm((prev) => ({ ...prev, ip_address: e.target.value }))}
            />
          </div>

          <div>
            <p className="printx-label">{t("print.type")}</p>
            <select
              className="printx-select"
              value={printerForm.type}
              onChange={(e) => setPrinterForm((prev) => ({ ...prev, type: e.target.value }))}
            >
              <option value="laser">{t("print.type_laser")}</option>
              <option value="inkjet">{t("print.type_inkjet")}</option>
              <option value="thermal">{t("print.type_thermal")}</option>
              <option value="dot_matrix">{t("print.type_dot_matrix")}</option>
              <option value="multifunction">{t("print.type_multifunction")}</option>
            </select>
          </div>
          <div>
            <p className="printx-label">{t("print.connection")}</p>
            <select
              className="printx-select"
              value={printerForm.connection_type}
              onChange={(e) =>
                setPrinterForm((prev) => ({ ...prev, connection_type: e.target.value }))
              }
            >
              <option value="network">{t("print.conn_network")}</option>
              <option value="wireless">{t("print.conn_wireless")}</option>
              <option value="usb">USB</option>
            </select>
          </div>

          <div>
            <p className="printx-label">{t("print.status")}</p>
            <select
              className="printx-select"
              value={printerForm.status}
              onChange={(e) => setPrinterForm((prev) => ({ ...prev, status: e.target.value }))}
            >
              <option value="active">{t("print.status_active")}</option>
              <option value="maintenance">{t("print.status_maintenance")}</option>
              <option value="retired">{t("print.status_retired")}</option>
            </select>
          </div>
          <div>
            <p className="printx-label">{t("print.location")}</p>
            <input
              className="printx-field"
              value={printerForm.location}
              onChange={(e) => setPrinterForm((prev) => ({ ...prev, location: e.target.value }))}
            />
          </div>

          <div>
            <p className="printx-label">{t("print.purchase_date")}</p>
            <input
              className="printx-field"
              type="date"
              value={printerForm.purchase_date}
              onChange={(e) =>
                setPrinterForm((prev) => ({ ...prev, purchase_date: e.target.value }))
              }
            />
          </div>
          <div>
            <p className="printx-label">{t("print.warranty_end")}</p>
            <input
              className="printx-field"
              type="date"
              value={printerForm.warranty_end}
              onChange={(e) =>
                setPrinterForm((prev) => ({ ...prev, warranty_end: e.target.value }))
              }
            />
          </div>

          <div>
            <p className="printx-label">Duty Cycle</p>
            <input
              className="printx-field"
              type="number"
              value={printerForm.monthly_duty_cycle}
              onChange={(e) =>
                setPrinterForm((prev) => ({ ...prev, monthly_duty_cycle: e.target.value }))
              }
            />
          </div>
          <div className="printx-check" style={{ paddingTop: 28 }}>
            <input
              type="checkbox"
              checked={printerForm.color_support}
              onChange={(e) =>
                setPrinterForm((prev) => ({ ...prev, color_support: e.target.checked }))
              }
            />
            {t("print.color_support")}
          </div>

          <div className="full">
            <p className="printx-label">{t("print.notes")}</p>
            <textarea
              className="printx-textarea"
              value={printerForm.notes}
              onChange={(e) => setPrinterForm((prev) => ({ ...prev, notes: e.target.value }))}
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={modal === "supply"}
        title={editingSupply ? t("print.edit_supply") : t("print.add_supply")}
        onClose={() => setModal(null)}
        footer={
          <>
            <button className="printx-btn-soft" onClick={() => setModal(null)}>
              {t("print.cancel")}
            </button>
            <button className="printx-btn" onClick={handleSaveSupply}>
              {t("print.save")}
            </button>
          </>
        }
      >
        <div className="printx-modal-grid">
          <div>
            <p className="printx-label">{t("print.printer")}</p>
            <select
              className="printx-select"
              value={supplyForm.printer_id}
              onChange={(e) =>
                setSupplyForm((prev) => ({ ...prev, printer_id: e.target.value }))
              }
            >
              <option value="">{t("print.select_printer")}</option>
              {printers.map((printer) => (
                <option key={printer.id} value={printer.id}>
                  {printer.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <p className="printx-label">{t("print.supply_type")}</p>
            <select
              className="printx-select"
              value={supplyForm.supply_type}
              onChange={(e) =>
                setSupplyForm((prev) => ({ ...prev, supply_type: e.target.value }))
              }
            >
              <option value="toner">{t("print.toner")}</option>
              <option value="ink">{t("print.ink")}</option>
              <option value="drum">{t("print.drum")}</option>
              <option value="fuser">{t("print.fuser")}</option>
              <option value="maintenance_kit">{t("print.maintenance_kit")}</option>
            </select>
          </div>

          <div>
            <p className="printx-label">{t("print.color")}</p>
            <select
              className="printx-select"
              value={supplyForm.color}
              onChange={(e) => setSupplyForm((prev) => ({ ...prev, color: e.target.value }))}
            >
              <option value="black">{t("print.color_black")}</option>
              <option value="cyan">{t("print.color_cyan")}</option>
              <option value="magenta">{t("print.color_magenta")}</option>
              <option value="yellow">{t("print.color_yellow")}</option>
            </select>
          </div>
          <div>
            <p className="printx-label">{t("print.model_number")}</p>
            <input
              className="printx-field"
              value={supplyForm.model_number}
              onChange={(e) =>
                setSupplyForm((prev) => ({ ...prev, model_number: e.target.value }))
              }
            />
          </div>

          <div>
            <p className="printx-label">{t("print.level")}</p>
            <input
              className="printx-field"
              type="number"
              min="0"
              max="100"
              value={supplyForm.current_level}
              onChange={(e) =>
                setSupplyForm((prev) => ({ ...prev, current_level: e.target.value }))
              }
            />
          </div>
          <div>
            <p className="printx-label">{t("print.status")}</p>
            <select
              className="printx-select"
              value={supplyForm.status}
              onChange={(e) => setSupplyForm((prev) => ({ ...prev, status: e.target.value }))}
            >
              <option value="ok">{t("print.supply_ok")}</option>
              <option value="low">{t("print.supply_low")}</option>
              <option value="critical">{t("print.supply_critical")}</option>
              <option value="empty">{t("print.supply_empty")}</option>
              <option value="replaced">{t("print.supply_replaced")}</option>
            </select>
          </div>

          <div>
            <p className="printx-label">{t("print.cost")}</p>
            <input
              className="printx-field"
              type="number"
              step="0.01"
              value={supplyForm.cost}
              onChange={(e) => setSupplyForm((prev) => ({ ...prev, cost: e.target.value }))}
            />
          </div>
          <div>
            <p className="printx-label">Installed</p>
            <input
              className="printx-field"
              type="date"
              value={supplyForm.installed_at}
              onChange={(e) =>
                setSupplyForm((prev) => ({ ...prev, installed_at: e.target.value }))
              }
            />
          </div>

          <div className="full">
            <p className="printx-label">{t("print.notes")}</p>
            <textarea
              className="printx-textarea"
              value={supplyForm.notes}
              onChange={(e) => setSupplyForm((prev) => ({ ...prev, notes: e.target.value }))}
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={modal === "quota"}
        title={editingQuota ? t("print.edit_quota") : t("print.add_quota")}
        onClose={() => setModal(null)}
        footer={
          <>
            <button className="printx-btn-soft" onClick={() => setModal(null)}>
              {t("print.cancel")}
            </button>
            <button className="printx-btn" onClick={handleSaveQuota}>
              {t("print.save")}
            </button>
          </>
        }
      >
        <div className="printx-modal-grid">
          <div className="full">
            <p className="printx-label">{t("print.department")}</p>
            <select
              className="printx-select"
              value={quotaForm.department_id}
              onChange={(e) =>
                setQuotaForm((prev) => ({ ...prev, department_id: e.target.value }))
              }
            >
              <option value="">{t("print.select_department")}</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <p className="printx-label">{t("print.monthly_limit")}</p>
            <input
              className="printx-field"
              type="number"
              value={quotaForm.monthly_limit}
              onChange={(e) =>
                setQuotaForm((prev) => ({ ...prev, monthly_limit: e.target.value }))
              }
            />
          </div>
          <div>
            <p className="printx-label">{t("print.color_limit")}</p>
            <input
              className="printx-field"
              type="number"
              value={quotaForm.color_limit}
              onChange={(e) =>
                setQuotaForm((prev) => ({ ...prev, color_limit: e.target.value }))
              }
            />
          </div>

          <div>
            <p className="printx-label">{t("print.alert_threshold")}</p>
            <input
              className="printx-field"
              type="number"
              min="0"
              max="100"
              value={quotaForm.alert_threshold}
              onChange={(e) =>
                setQuotaForm((prev) => ({ ...prev, alert_threshold: e.target.value }))
              }
            />
          </div>
          <div>
            <p className="printx-label">{t("print.status")}</p>
            <select
              className="printx-select"
              value={quotaForm.status}
              onChange={(e) => setQuotaForm((prev) => ({ ...prev, status: e.target.value }))}
            >
              <option value="active">{t("print.active")}</option>
              <option value="exceeded">{t("print.quota_exceeded")}</option>
              <option value="inactive">{t("print.inactive")}</option>
            </select>
          </div>
        </div>
      </Modal>

      <Modal
        open={modal === "cost"}
        title={t("print.set_cost")}
        onClose={() => setModal(null)}
        footer={
          <>
            <button className="printx-btn-soft" onClick={() => setModal(null)}>
              {t("print.cancel")}
            </button>
            <button className="printx-btn" onClick={handleSaveCostSettings}>
              {t("print.save")}
            </button>
          </>
        }
      >
        <div className="printx-modal-grid">
          <div className="full">
            <p className="printx-label">{t("print.select_printer")}</p>
            <select
              className="printx-select"
              value={costForm.printer_id}
              onChange={(e) => setCostForm((prev) => ({ ...prev, printer_id: e.target.value }))}
            >
              <option value="">{t("print.select_printer")}</option>
              {printers.map((printer) => (
                <option key={printer.id} value={printer.id}>
                  {printer.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <p className="printx-label">{t("print.bw_cost_page")}</p>
            <input
              className="printx-field"
              type="number"
              step="0.01"
              value={costForm.bw_cost_per_page}
              onChange={(e) =>
                setCostForm((prev) => ({ ...prev, bw_cost_per_page: e.target.value }))
              }
            />
          </div>
          <div>
            <p className="printx-label">{t("print.color_cost_page")}</p>
            <input
              className="printx-field"
              type="number"
              step="0.01"
              value={costForm.color_cost_per_page}
              onChange={(e) =>
                setCostForm((prev) => ({ ...prev, color_cost_per_page: e.target.value }))
              }
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={modal === "budget"}
        title={t("print.set_budget")}
        onClose={() => setModal(null)}
        footer={
          <>
            <button className="printx-btn-soft" onClick={() => setModal(null)}>
              {t("print.cancel")}
            </button>
            <button className="printx-btn" onClick={handleSaveBudget}>
              {t("print.save")}
            </button>
          </>
        }
      >
        <div className="printx-modal-grid">
          <div>
            <p className="printx-label">{t("print.department")}</p>
            <select
              className="printx-select"
              value={budgetForm.department_id}
              onChange={(e) =>
                setBudgetForm((prev) => ({ ...prev, department_id: e.target.value }))
              }
            >
              <option value="">{t("print.select_department")}</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <p className="printx-label">{t("print.monthly_budget")}</p>
            <input
              className="printx-field"
              type="number"
              step="0.01"
              value={budgetForm.monthly_budget}
              onChange={(e) =>
                setBudgetForm((prev) => ({ ...prev, monthly_budget: e.target.value }))
              }
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={modal === "schedule"}
        title={editingSchedule ? t("print.edit_schedule") : t("print.add_schedule")}
        onClose={() => setModal(null)}
        footer={
          <>
            <button className="printx-btn-soft" onClick={() => setModal(null)}>
              {t("print.cancel")}
            </button>
            <button className="printx-btn" onClick={handleSaveSchedule}>
              {t("print.save")}
            </button>
          </>
        }
      >
        <div className="printx-modal-grid">
          <div>
            <p className="printx-label">{t("print.printer")}</p>
            <select
              className="printx-select"
              value={scheduleForm.printer_id}
              onChange={(e) =>
                setScheduleForm((prev) => ({ ...prev, printer_id: e.target.value }))
              }
            >
              <option value="">{t("print.select_printer")}</option>
              {printers.map((printer) => (
                <option key={printer.id} value={printer.id}>
                  {printer.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <p className="printx-label">{t("print.maint_type")}</p>
            <select
              className="printx-select"
              value={scheduleForm.maintenance_type}
              onChange={(e) =>
                setScheduleForm((prev) => ({ ...prev, maintenance_type: e.target.value }))
              }
            >
              <option value="routine">{t("print.routine")}</option>
              <option value="preventive">{t("print.preventive")}</option>
              <option value="cleaning">{t("print.cleaning")}</option>
              <option value="parts_replacement">{t("print.parts_replacement")}</option>
              <option value="calibration">{t("print.calibration")}</option>
            </select>
          </div>

          <div>
            <p className="printx-label">{t("print.interval_days")}</p>
            <input
              className="printx-field"
              type="number"
              value={scheduleForm.interval_days}
              onChange={(e) =>
                setScheduleForm((prev) => ({ ...prev, interval_days: e.target.value }))
              }
            />
          </div>
          <div>
            <p className="printx-label">{t("print.interval_pages")}</p>
            <input
              className="printx-field"
              type="number"
              value={scheduleForm.interval_pages}
              onChange={(e) =>
                setScheduleForm((prev) => ({ ...prev, interval_pages: e.target.value }))
              }
            />
          </div>

          <div>
            <p className="printx-label">{t("print.vendor")}</p>
            <select
              className="printx-select"
              value={scheduleForm.vendor_id}
              onChange={(e) =>
                setScheduleForm((prev) => ({ ...prev, vendor_id: e.target.value }))
              }
            >
              <option value="">{t("print.select_vendor")}</option>
              {vendors.map((vendor) => (
                <option key={vendor.id} value={vendor.id}>
                  {vendor.name}
                </option>
              ))}
            </select>
          </div>
          <div className="printx-check" style={{ paddingTop: 28 }}>
            <input
              type="checkbox"
              checked={scheduleForm.is_active}
              onChange={(e) =>
                setScheduleForm((prev) => ({ ...prev, is_active: e.target.checked }))
              }
            />
            {t("print.active")}
          </div>

          <div className="full">
            <p className="printx-label">{t("print.notes")}</p>
            <textarea
              className="printx-textarea"
              value={scheduleForm.notes}
              onChange={(e) => setScheduleForm((prev) => ({ ...prev, notes: e.target.value }))}
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={modal === "policy"}
        title={editingPolicy ? t("print.edit_policy") : t("print.add_policy")}
        onClose={() => setModal(null)}
        footer={
          <>
            <button className="printx-btn-soft" onClick={() => setModal(null)}>
              {t("print.cancel")}
            </button>
            <button className="printx-btn" onClick={handleSavePolicy}>
              {t("print.save")}
            </button>
          </>
        }
      >
        <div className="printx-modal-grid">
          <div className="full">
            <p className="printx-label">{t("print.policy_name")}</p>
            <input
              className="printx-field"
              value={policyForm.name}
              onChange={(e) => setPolicyForm((prev) => ({ ...prev, name: e.target.value }))}
            />
          </div>

          <div>
            <p className="printx-label">{t("print.department")}</p>
            <select
              className="printx-select"
              value={policyForm.department_id}
              onChange={(e) =>
                setPolicyForm((prev) => ({ ...prev, department_id: e.target.value }))
              }
            >
              <option value="">{t("print.all_departments")}</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <p className="printx-label">{t("print.user_pattern")}</p>
            <input
              className="printx-field"
              value={policyForm.user_pattern}
              onChange={(e) =>
                setPolicyForm((prev) => ({ ...prev, user_pattern: e.target.value }))
              }
            />
          </div>

          <div>
            <p className="printx-label">{t("print.daily_limit")}</p>
            <input
              className="printx-field"
              type="number"
              value={policyForm.daily_page_limit}
              onChange={(e) =>
                setPolicyForm((prev) => ({ ...prev, daily_page_limit: e.target.value }))
              }
            />
          </div>
          <div>
            <p className="printx-label">{t("print.monthly_limit")}</p>
            <input
              className="printx-field"
              type="number"
              value={policyForm.monthly_page_limit}
              onChange={(e) =>
                setPolicyForm((prev) => ({ ...prev, monthly_page_limit: e.target.value }))
              }
            />
          </div>

          <div>
            <p className="printx-label">{t("print.hours_start")}</p>
            <input
              className="printx-field"
              type="time"
              value={policyForm.allowed_hours_start}
              onChange={(e) =>
                setPolicyForm((prev) => ({ ...prev, allowed_hours_start: e.target.value }))
              }
            />
          </div>
          <div>
            <p className="printx-label">{t("print.hours_end")}</p>
            <input
              className="printx-field"
              type="time"
              value={policyForm.allowed_hours_end}
              onChange={(e) =>
                setPolicyForm((prev) => ({ ...prev, allowed_hours_end: e.target.value }))
              }
            />
          </div>

          <div className="printx-check">
            <input
              type="checkbox"
              checked={policyForm.color_allowed}
              onChange={(e) =>
                setPolicyForm((prev) => ({ ...prev, color_allowed: e.target.checked }))
              }
            />
            {t("print.allow_color")}
          </div>
          <div className="printx-check">
            <input
              type="checkbox"
              checked={policyForm.duplex_required}
              onChange={(e) =>
                setPolicyForm((prev) => ({ ...prev, duplex_required: e.target.checked }))
              }
            />
            {t("print.require_duplex")}
          </div>

          <div className="printx-check">
            <input
              type="checkbox"
              checked={policyForm.is_active}
              onChange={(e) =>
                setPolicyForm((prev) => ({ ...prev, is_active: e.target.checked }))
              }
            />
            {t("print.active")}
          </div>
        </div>
      </Modal>

      <Modal
        open={modal === "snmp"}
        title={t("print.snmp_settings")}
        onClose={() => {
          setModal(null);
          setSnmpPrinter(null);
          setSnmpTestResult(null);
        }}
        footer={
          <>
            <button className="printx-btn-soft" onClick={handleTestSnmp} disabled={snmpTesting}>
              <FiActivity /> {t("print.test_connection")}
            </button>
            {canManage && (
              <button className="printx-btn" onClick={handleSaveSnmp}>
                {t("print.save")}
              </button>
            )}
          </>
        }
      >
        <p className="printx-note" style={{ marginBottom: 12 }}>
          {snmpPrinter?.name || snmpPrinter?.printer_name || t("print.printer")} - {snmpPrinter?.ip_address || "-"}
        </p>

        <div className="printx-modal-grid">
          <div>
            <p className="printx-label">Community</p>
            <input
              className="printx-field"
              value={snmpForm.community}
              onChange={(e) => setSnmpForm((prev) => ({ ...prev, community: e.target.value }))}
            />
          </div>
          <div>
            <p className="printx-label">SNMP Version</p>
            <select
              className="printx-select"
              value={snmpForm.snmp_version}
              onChange={(e) =>
                setSnmpForm((prev) => ({ ...prev, snmp_version: e.target.value }))
              }
            >
              <option value="v1">v1</option>
              <option value="v2c">v2c</option>
            </select>
          </div>

          <div>
            <p className="printx-label">Port</p>
            <input
              className="printx-field"
              type="number"
              value={snmpForm.port}
              onChange={(e) => setSnmpForm((prev) => ({ ...prev, port: e.target.value }))}
            />
          </div>
          <div>
            <p className="printx-label">IPP Port</p>
            <input
              className="printx-field"
              type="number"
              value={snmpForm.ipp_port}
              onChange={(e) => setSnmpForm((prev) => ({ ...prev, ipp_port: e.target.value }))}
            />
          </div>

          <div className="printx-check">
            <input
              type="checkbox"
              checked={snmpForm.enabled}
              onChange={(e) => setSnmpForm((prev) => ({ ...prev, enabled: e.target.checked }))}
            />
            {t("print.monitoring_enabled")}
          </div>
          <div className="printx-check">
            <input
              type="checkbox"
              checked={snmpForm.ipp_enabled}
              onChange={(e) => setSnmpForm((prev) => ({ ...prev, ipp_enabled: e.target.checked }))}
            />
            {t("print.ipp_enabled")}
          </div>
        </div>

        {snmpTestResult && (
          <div className="printx-note" style={{ marginTop: 14 }}>
            {snmpTestResult.error
              ? snmpTestResult.error
              : JSON.stringify(
                  {
                    snmp: snmpTestResult.snmp,
                    ipp: snmpTestResult.ipp,
                    poll: snmpTestResult.poll,
                  },
                  null,
                  2,
                )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default PrintManagement;

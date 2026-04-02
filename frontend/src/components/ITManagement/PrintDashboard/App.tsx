import { useEffect, useState } from "react";
import {
  Activity, AlertTriangle, BarChart2, DollarSign, FileText,
  Filter, Layers, Plus, FileBarChart2, RefreshCw, Settings,
  Wrench, Wifi, Printer,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import { API_URL, handleAuthError } from "../../../utils/api";
import { useLang } from "../../../contexts/LanguageContext";

import { DashboardTab }      from "./components/DashboardTab";
import { LiveMonitoringTab } from "./components/LiveMonitoringTab";
import { PrintersTab }       from "./components/PrintersTab";
import { SuppliesTab }       from "./components/SuppliesTab";
import { AnalyticsTab }      from "./components/AnalyticsTab";
import { CostsTab }          from "./components/CostsTab";
import { QuotasTab }         from "./components/QuotasTab";
import { MaintenanceTab }    from "./components/MaintenanceTab";
import { PoliciesTab }       from "./components/PoliciesTab";
import { IncidentsTab }      from "./components/IncidentsTab";

import type { PrintStats, Department, Printer as PrinterType } from "./types";

// ────────────────────────────────────────────────────────────
// Helpers
// ────────────────────────────────────────────────────────────
export const API = `${API_URL}/print-management`;
export const authFetch = (url: string, opts: RequestInit = {}) =>
  fetch(url, { credentials: "include", headers: { "Content-Type": "application/json" }, ...opts });

export async function fetchJson<T = unknown>(path: string, opts: RequestInit = {}): Promise<T> {
  const res = await authFetch(`${API}${path}`, opts);
  if (res.status === 401 || res.status === 403) { handleAuthError(res); throw new Error("Unauthorized"); }
  if (!res.ok) { const err = await res.json().catch(() => ({})) as any; throw new Error(err.error || "Request failed"); }
  return res.json() as Promise<T>;
}

// ────────────────────────────────────────────────────────────
// Tabs config
// ────────────────────────────────────────────────────────────
type TabId = "dashboard"| "printers"| "supplies"| "live"| "analytics"| "costs"| "quotas"| "maintenance"| "policies"| "incidents";

// ────────────────────────────────────────────────────────────
// Main Component
// ────────────────────────────────────────────────────────────
export default function App() {
  const { t } = useLang();
  const [activeTab, setActiveTab] = useState<TabId>("dashboard");
  const [stats,       setStats]       = useState<PrintStats | null>(null);
  const [printers,    setPrinters]    = useState<PrinterType[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [refreshKey,  setRefreshKey]  = useState(0);

  const TABS: { id: TabId; label: string; icon: React.ElementType }[] = [
    { id: "dashboard",   label: t("print.tab_dashboard"),   icon: Activity },
    { id: "printers",    label: t("print.tab_printers"),    icon: Printer },
    { id: "supplies",    label: t("print.tab_supplies"),    icon: Layers },
    { id: "live",        label: t("print.tab_live"),        icon: Wifi },
    { id: "analytics",  label: t("print.tab_analytics"),   icon: BarChart2 },
    { id: "costs",       label: t("print.tab_costs"),       icon: DollarSign },
    { id: "quotas",      label: t("print.tab_quotas"),      icon: Filter },
    { id: "maintenance", label: t("print.tab_maintenance"), icon: Wrench },
    { id: "policies",    label: t("print.tab_policies"),    icon: Settings },
    { id: "incidents",   label: t("print.tab_incidents"),   icon: FileText },
  ];

  const loadGlobals = async () => {
    try {
      const [s, p, d] = await Promise.all([
        fetchJson<PrintStats>("/stats"),
        fetchJson<PrinterType[]>(""),
        fetch(`${API_URL}/departments`, { credentials: "include" }).then(r => r.json()),
      ]);
      setStats(s);
      setPrinters(Array.isArray(p) ? p : (p as any).data ?? []);
      setDepartments(Array.isArray(d) ? d : (d as any).data ?? []);
    } catch (e: any) {
      toast.error(e.message || t("print.load_error"));
    }
  };

  useEffect(() => { loadGlobals(); }, []);

  const refresh = () => { loadGlobals(); setRefreshKey(k => k + 1); };

  const handleAddPrinter = () => {
    setActiveTab("printers");
    // Signal to PrintersTab to open add modal via refreshKey parity trick
    setRefreshKey(k => k + 100);
  };

  const handleExecReport = async () => {
    try {
      const res = await authFetch(`${API}/reports/excel`);
      if (!res.ok) throw new Error(t("print.export_failed"));
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "print-report.xlsx";
      document.body.appendChild(a); a.click(); a.remove();
    } catch (e: any) {
      toast.error(e.message || t("print.export_failed"));
    }
  };

  const tabProps = { departments, printers, refreshKey, onDataChange: loadGlobals };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0f172a] text-slate-900 dark:text-white transition-colors duration-300">
      <Toaster position="top-right" />

      {/* ── Header ── */}
      <header className="border-b border-slate-200 dark:border-white/5 bg-white/80 dark:bg-slate-900/50 backdrop-blur-xl">
        <div className="max-w-[1600px] mx-auto px-6 py-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 via-cyan-500 to-teal-500 dark:from-blue-400 dark:via-cyan-400 dark:to-teal-400 bg-clip-text text-transparent">
                {t("print.title")}
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                {t("print.header_subtitle")}
              </p>
            </div>

            {/* KPI strip */}
            {stats && (
              <div className="hidden lg:flex items-center gap-6 text-sm">
                <div className="text-center">
                  <p className="text-xl font-bold text-slate-900 dark:text-white">{stats.total}</p>
                  <p className="text-slate-500 dark:text-slate-400">{t("print.kpi_total")}</p>
                </div>
                <div className="w-px h-8 bg-slate-200 dark:bg-white/10" />
                <div className="text-center">
                  <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{stats.active}</p>
                  <p className="text-slate-500 dark:text-slate-400">{t("print.status_active")}</p>
                </div>
                <div className="w-px h-8 bg-slate-200 dark:bg-white/10" />
                <div className="text-center">
                  <p className="text-xl font-bold text-amber-600 dark:text-amber-400">{stats.low_supplies + stats.critical_supplies}</p>
                  <p className="text-slate-500 dark:text-slate-400">{t("print.kpi_low_ink")}</p>
                </div>
                <div className="w-px h-8 bg-slate-200 dark:bg-white/10" />
                <div className="text-center">
                  <p className="text-xl font-bold text-red-600 dark:text-red-400">{stats.maintenance}</p>
                  <p className="text-slate-500 dark:text-slate-400">{t("print.in_maintenance")}</p>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center gap-2">
              <button onClick={handleAddPrinter}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-white/10 text-sm font-medium text-slate-700 dark:text-white transition-all shadow-sm">
                <Plus className="w-4 h-4" /><span>{t("print.add_printer")}</span>
              </button>
              <button onClick={handleExecReport}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-white/10 text-sm font-medium text-slate-700 dark:text-white transition-all shadow-sm">
                <FileBarChart2 className="w-4 h-4" /><span>{t("print.btn_export")}</span>
              </button>
              <button onClick={refresh}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-all shadow-lg shadow-blue-500/25">
                <RefreshCw className="w-4 h-4" /><span>{t("print.refresh")}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ── Tabs ── */}
      <nav className="border-b border-slate-200 dark:border-white/5 bg-white/60 dark:bg-slate-900/40 backdrop-blur-xl sticky top-0 z-40 overflow-x-auto">
        <div className="max-w-[1600px] mx-auto px-6">
          <div className="flex items-center">
            {TABS.map(tab => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                  className={`relative flex items-center gap-2 px-5 py-4 text-sm font-medium whitespace-nowrap transition-all duration-200 ${
                    active
                      ? "text-blue-600 dark:text-white"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}>
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                  {active && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-blue-500 via-cyan-400 to-teal-400" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* ── Content ── */}
      <main className="max-w-[1600px] mx-auto px-6 py-6">
        {activeTab === "dashboard"   && <DashboardTab   {...tabProps} stats={stats} />}
        {activeTab === "printers"    && <PrintersTab    {...tabProps} />}
        {activeTab === "supplies"    && <SuppliesTab    {...tabProps} />}
        {activeTab === "live"        && <LiveMonitoringTab {...tabProps} />}
        {activeTab === "analytics"   && <AnalyticsTab   {...tabProps} />}
        {activeTab === "costs"       && <CostsTab       {...tabProps} />}
        {activeTab === "quotas"      && <QuotasTab      {...tabProps} />}
        {activeTab === "maintenance" && <MaintenanceTab {...tabProps} />}
        {activeTab === "policies"    && <PoliciesTab    {...tabProps} />}
        {activeTab === "incidents"   && <IncidentsTab   {...tabProps} />}
      </main>
    </div>
  );
}

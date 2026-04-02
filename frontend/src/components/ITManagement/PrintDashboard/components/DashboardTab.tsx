import { useEffect, useState } from "react";
import { Activity, Printer, AlertTriangle, TrendingUp, Users, FileText } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, PieChart, Pie, Cell } from "recharts";
import { fetchJson } from "../App";
import { useLang } from "../../../../contexts/LanguageContext";
import type { PrintStats, ExecSummary, Department, Printer as PrinterType } from "../types";

const PIE_COLORS = ["#3b82f6", "#10b981", "#a855f7", "#f59e0b", "#ec4899"];

interface Props {
  stats: PrintStats | null;
  departments: Department[];
  printers: PrinterType[];
  refreshKey: number;
  onDataChange: () => void;
}

export function DashboardTab({ stats, printers, refreshKey }: Props) {
  const { t } = useLang();
  const [exec, setExec] = useState<ExecSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetchJson<ExecSummary>("/executive-summary")
      .then(setExec)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [refreshKey]);

  if (loading && !exec) {
    return <div className="flex items-center justify-center py-20"><div className="w-8 h-8 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" /></div>;
  }

  const cur = exec?.current_month;
  const prev = exec?.previous_month;
  const jobTrend = prev?.jobs ? (((cur?.jobs || 0) - prev.jobs) / prev.jobs * 100).toFixed(1) : null;
  const costTrend = prev?.cost ? (((cur?.cost || 0) - prev.cost) / prev.cost * 100).toFixed(1) : null;

  const kpis = [
    { title: t("print.kpi_total_jobs"), value: (cur?.jobs || 0).toLocaleString(), icon: FileText, trend: jobTrend ? `${Number(jobTrend) > 0 ? "+" : ""}${jobTrend}%` : undefined, color: "blue" as const },
    { title: t("print.total_pages"), value: (cur?.pages || 0).toLocaleString(), icon: Activity, color: "emerald" as const },
    { title: t("print.active_users"), value: String(cur?.active_users || 0), icon: Users, color: "purple" as const },
    { title: t("print.kpi_monthly_cost"), value: `$${(Number(cur?.cost) || 0).toFixed(2)}`, icon: TrendingUp, trend: costTrend ? `${Number(costTrend) > 0 ? "+" : ""}${costTrend}%` : undefined, color: "amber" as const },
  ];

  const colorMap = {
    blue:    { glow: "rgba(59,130,246,0.15)", iconBg: "bg-blue-100 dark:bg-blue-500/10", iconColor: "text-blue-600 dark:text-blue-400", trendColor: "text-blue-600" },
    emerald: { glow: "rgba(16,185,129,0.15)", iconBg: "bg-emerald-100 dark:bg-emerald-500/10", iconColor: "text-emerald-600 dark:text-emerald-400", trendColor: "text-emerald-600" },
    purple:  { glow: "rgba(168,85,247,0.15)", iconBg: "bg-purple-100 dark:bg-purple-500/10", iconColor: "text-purple-600 dark:text-purple-400", trendColor: "text-purple-600" },
    amber:   { glow: "rgba(245,158,11,0.15)", iconBg: "bg-amber-100 dark:bg-amber-500/10", iconColor: "text-amber-600 dark:text-amber-400", trendColor: "text-amber-600" },
  };

  // Build daily trend chart from top_departments
  const deptData = (exec?.top_departments || []).map(d => ({
    name: d.department_name || "Unknown",
    value: Number(d.cost) || Number(d.pages) || 0,
  }));

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map(kpi => {
          const Icon = kpi.icon;
          const c = colorMap[kpi.color];
          return (
            <div key={kpi.title} className="relative overflow-hidden rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 backdrop-blur-xl p-6 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-all shadow-sm">
              <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full blur-3xl opacity-30" style={{ backgroundColor: c.glow }} />
              <div className="relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className={`p-3 rounded-xl ${c.iconBg}`}><Icon className={`w-6 h-6 ${c.iconColor}`} /></div>
                  {kpi.trend && <span className={`text-sm font-semibold ${c.trendColor}`}>{kpi.trend}</span>}
                </div>
                <p className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">{kpi.value}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400 font-medium mt-1">{kpi.title}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Fleet Status */}
        <div className="rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 backdrop-blur-xl p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-1">{t("print.fleet_status")}</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">{t("print.fleet_overview")}</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: t("print.stat_total"), val: stats?.total || 0, cls: "text-slate-900 dark:text-white" },
              { label: t("print.status_active"), val: stats?.active || 0, cls: "text-emerald-600 dark:text-emerald-400" },
              { label: t("print.status_maintenance"), val: stats?.maintenance || 0, cls: "text-amber-600 dark:text-amber-400" },
              { label: t("print.status_retired"), val: stats?.retired || 0, cls: "text-red-600 dark:text-red-400" },
            ].map(s => (
              <div key={s.label} className="text-center p-4 rounded-xl bg-slate-50 dark:bg-slate-700/30">
                <p className={`text-2xl font-bold ${s.cls}`}>{s.val}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Cost by Department */}
        {deptData.length > 0 && (
          <div className="rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 backdrop-blur-xl p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-1">{t("print.dash_top_depts")}</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">{t("print.by_volume_month")}</p>
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={deptData} cx="50%" cy="50%" innerRadius={50} outerRadius={90} paddingAngle={2} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                  {deptData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v: number) => v.toLocaleString()} contentStyle={{ backgroundColor: "rgba(255,255,255,0.95)", border: "1px solid rgba(148,163,184,0.2)", borderRadius: "12px", padding: "12px" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Low Supplies + Unused Printers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Low Supplies */}
        <div className="rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 backdrop-blur-xl overflow-hidden shadow-sm">
          <div className="p-6 border-b border-slate-200 dark:border-white/5">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" /> {t("print.low_supplies")}
            </h3>
          </div>
          <div className="p-4">
            {(exec?.low_supplies || []).length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-8">{t("print.all_supplies_healthy")}</p>
            ) : (
              <div className="space-y-3">
                {exec!.low_supplies.map((s, i) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-700/30">
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">{s.printer_name}</p>
                      <p className="text-xs text-slate-500">{s.supply_type} — {s.color_name || t("print.color_black")}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                        <div className={`h-full rounded-full ${s.level_percent < 10 ? "bg-red-500" : "bg-amber-500"}`} style={{ width: `${s.level_percent}%` }} />
                      </div>
                      <span className={`text-xs font-semibold ${s.level_percent < 10 ? "text-red-500" : "text-amber-500"}`}>{s.level_percent}%</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Unused Printers */}
        <div className="rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 backdrop-blur-xl overflow-hidden shadow-sm">
          <div className="p-6 border-b border-slate-200 dark:border-white/5">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Printer className="w-5 h-5 text-slate-400" /> {t("print.dash_unused_printers")}
            </h3>
          </div>
          <div className="p-4">
            {(exec?.unused_printers || []).length === 0 ? (
              <p className="text-sm text-emerald-600 dark:text-emerald-400 text-center py-8">{t("print.dash_all_used")}</p>
            ) : (
              <div className="space-y-2">
                {exec!.unused_printers.map(p => (
                  <div key={p.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-700/30">
                    <p className="text-sm font-medium text-slate-900 dark:text-white">{p.name}</p>
                    <span className="text-xs text-slate-500">{p.department_name || "—"}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Printer Types Breakdown */}
      {stats && stats.by_type.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 backdrop-blur-xl p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">{t("print.printers_by_type")}</h3>
          <div className="flex flex-wrap gap-4">
            {stats.by_type.map(t_entry => (
              <div key={t_entry.printer_type} className="px-5 py-3 rounded-xl bg-slate-50 dark:bg-slate-700/30 text-center">
                <p className="text-xl font-bold text-slate-900 dark:text-white">{t_entry.count}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">{t_entry.printer_type?.replace("_", " ") || "Other"}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

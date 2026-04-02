import { useEffect, useState, useCallback } from "react";
import { BarChart2, Users, FileText, Palette } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from "recharts";
import { fetchJson, API, authFetch } from "../App";
import { useLang } from "../../../../contexts/LanguageContext";
import { API_URL } from "../../../../utils/api";
import type { JobStats, PrintJob, Department, Printer } from "../types";

interface Props {
  departments: Department[];
  printers: Printer[];
  refreshKey: number;
  onDataChange: () => void;
}

export function AnalyticsTab({ refreshKey }: Props) {
  const { t } = useLang();
  const [stats, setStats] = useState<JobStats | null>(null);
  const [jobs, setJobs] = useState<PrintJob[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [s, j] = await Promise.all([
        fetchJson<JobStats>("/monitoring/jobs/stats"),
        fetchJson<any>("/monitoring/jobs?limit=20"),
      ]);
      setStats(s);
      setJobs(Array.isArray(j) ? j : j.data ?? []);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load, refreshKey]);

  if (loading && !stats) {
    return <div className="flex items-center justify-center py-20"><div className="w-8 h-8 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" /></div>;
  }

  if (!stats) {
    return (
      <div className="text-center py-16">
        <BarChart2 className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
        <p className="text-slate-500">{t("print.no_analytics")}</p>
      </div>
    );
  }

  const colorBw = [
    { name: t("print.color"), value: stats.color_vs_bw?.color || 0, color: "#a855f7" },
    { name: t("print.bw_label"), value: stats.color_vs_bw?.bw || 0, color: "#64748b" },
  ].filter(d => d.value > 0);

  return (
    <div className="space-y-6">
      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: t("print.kpi_total_jobs"), value: stats.total_jobs?.toLocaleString() || "0", icon: FileText, cls: "text-blue-600 dark:text-blue-400" },
          { label: t("print.total_pages"), value: stats.total_pages?.toLocaleString() || "0", icon: BarChart2, cls: "text-emerald-600 dark:text-emerald-400" },
          { label: t("print.active_users"), value: stats.active_users || 0, icon: Users, cls: "text-purple-600 dark:text-purple-400" },
        ].map(k => (
          <div key={k.label} className="rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 p-5 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-700/30">
              <k.icon className={`w-6 h-6 ${k.cls}`} />
            </div>
            <div>
              <p className={`text-2xl font-bold ${k.cls}`}>{k.value}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">{k.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Trend */}
        {stats.daily_trend && stats.daily_trend.length > 0 && (
          <div className="rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-1">{t("print.daily_trend")}</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">{t("print.pages_per_day")}</p>
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={stats.daily_trend}>
                <defs>
                  <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                <XAxis dataKey="formatted_day" stroke="#64748b" style={{ fontSize: "11px" }} tickLine={false} />
                <YAxis stroke="#64748b" style={{ fontSize: "11px" }} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: "rgba(255,255,255,0.95)", border: "1px solid rgba(148,163,184,0.2)", borderRadius: "12px", padding: "12px" }} />
                <Area type="monotone" dataKey="pages" stroke="#3b82f6" strokeWidth={2} fill="url(#trendGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Color vs B&W */}
        {colorBw.length > 0 && (
          <div className="rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-1">{t("print.color_vs_bw")}</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">{t("print.job_distribution")}</p>
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={colorBw} cx="50%" cy="50%" innerRadius={50} outerRadius={90} paddingAngle={3} dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                  {colorBw.map((d, i) => <Cell key={i} fill={d.color} />)}
                </Pie>
                <Tooltip formatter={(v: number) => v.toLocaleString()} contentStyle={{ backgroundColor: "rgba(255,255,255,0.95)", borderRadius: "12px" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Top Users */}
      {stats.top_users && stats.top_users.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">{t("print.top_users")}</h3>
          <ResponsiveContainer width="100%" height={Math.max(200, stats.top_users.length * 45)}>
            <BarChart data={stats.top_users} layout="vertical" margin={{ left: 80 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" horizontal={false} />
              <XAxis type="number" stroke="#64748b" style={{ fontSize: "11px" }} />
              <YAxis dataKey="username" type="category" stroke="#64748b" style={{ fontSize: "11px" }} width={80} />
              <Tooltip contentStyle={{ backgroundColor: "rgba(255,255,255,0.95)", borderRadius: "12px" }} />
              <Bar dataKey="total_pages" fill="#3b82f6" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Recent Jobs */}
      {jobs.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 backdrop-blur-xl overflow-hidden shadow-sm">
          <div className="p-6 border-b border-slate-200 dark:border-white/5">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{t("print.recent_jobs")}</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/5">
                  {[
                    t("print.user"), t("print.document"), t("print.printer_name"),
                    t("print.pages"), t("print.color"), t("print.status_col"), t("print.date_col"),
                  ].map(h => (
                    <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {jobs.map(j => (
                  <tr key={j.id} className="hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                    <td className="px-5 py-3 text-sm font-medium text-slate-900 dark:text-white">{j.username}</td>
                    <td className="px-5 py-3 text-sm text-slate-600 dark:text-slate-300 max-w-[200px] truncate">{j.document_name || "—"}</td>
                    <td className="px-5 py-3 text-sm text-slate-600 dark:text-slate-300">{j.printer_name || `#${j.printer_id}`}</td>
                    <td className="px-5 py-3 text-sm text-slate-600 dark:text-slate-300">{j.pages}</td>
                    <td className="px-5 py-3">
                      {j.color_pages > 0 ? (
                        <span className="inline-flex items-center gap-1 text-xs"><Palette className="w-3 h-3 text-purple-500" /> {j.color_pages}</span>
                      ) : <span className="text-xs text-slate-400">{t("print.bw_label")}</span>}
                    </td>
                    <td className="px-5 py-3">
                      <span className={`text-xs font-medium ${j.job_status === "completed" ? "text-emerald-600" : "text-amber-600"}`}>{j.job_status}</span>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-500">{j.started_at ? new Date(j.started_at).toLocaleString() : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

import { useEffect, useState, useCallback } from "react";
import { BarChart2, Users, FileText, Palette, Filter, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from "recharts";
import { fetchJson, API, authFetch } from "../App";
import { useLang } from "../../../../contexts/LanguageContext";
import type { JobStats, PrintJob, Department, Printer } from "../types";

interface Props {
  departments: Department[];
  printers: Printer[];
  refreshKey: number;
  onDataChange: () => void;
}

const PAGE_SIZE = 20;

export function AnalyticsTab({ refreshKey, printers }: Props) {
  const { t } = useLang();
  const [stats, setStats] = useState<JobStats | null>(null);
  const [jobs, setJobs] = useState<PrintJob[]>([]);
  const [totalJobs, setTotalJobs] = useState(0);
  const [loading, setLoading] = useState(true);
  const [jobsLoading, setJobsLoading] = useState(false);

  // Filter state
  const [showFilters, setShowFilters] = useState(false);
  const [printerFilter, setPrinterFilter] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [pendingPrinter, setPendingPrinter] = useState("");
  const [pendingUser, setPendingUser] = useState("");
  const [pendingStart, setPendingStart] = useState("");
  const [pendingEnd, setPendingEnd] = useState("");

  // Pagination
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(totalJobs / PAGE_SIZE));

  const loadStats = useCallback(async () => {
    setLoading(true);
    try {
      const s = await fetchJson<JobStats>("/monitoring/jobs/stats");
      setStats(s);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, []);

  const loadJobs = useCallback(async () => {
    setJobsLoading(true);
    try {
      const offset = (page - 1) * PAGE_SIZE;
      const params = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(offset) });
      if (printerFilter) params.set("printer_id", printerFilter);
      if (userSearch) params.set("search", userSearch);
      if (startDate) params.set("start_date", startDate);
      if (endDate) params.set("end_date", endDate);
      const j = await fetchJson<any>(`/monitoring/jobs?${params}`);
      if (Array.isArray(j)) {
        setJobs(j);
        setTotalJobs(j.length < PAGE_SIZE ? offset + j.length : offset + PAGE_SIZE + 1);
      } else {
        setJobs(j.data ?? j.jobs ?? []);
        setTotalJobs(j.total ?? j.totalItems ?? (j.data ?? j.jobs ?? []).length);
      }
    } catch { /* ignore */ }
    finally { setJobsLoading(false); }
  }, [page, printerFilter, userSearch, startDate, endDate]);

  useEffect(() => { loadStats(); }, [loadStats, refreshKey]);
  useEffect(() => { loadJobs(); }, [loadJobs, refreshKey]);

  const applyFilters = () => {
    setPrinterFilter(pendingPrinter);
    setUserSearch(pendingUser);
    setStartDate(pendingStart);
    setEndDate(pendingEnd);
    setPage(1);
  };
  const clearFilters = () => {
    const empty = "";
    setPrinterFilter(empty); setUserSearch(empty); setStartDate(empty); setEndDate(empty);
    setPendingPrinter(empty); setPendingUser(empty); setPendingStart(empty); setPendingEnd(empty);
    setPage(1);
  };
  const hasFilters = !!(printerFilter || userSearch || startDate || endDate);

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

      {/* Jobs Table with Filters */}
      <div className="rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 backdrop-blur-xl overflow-hidden shadow-sm">
        {/* Table header + filter toggle */}
        <div className="p-5 border-b border-slate-200 dark:border-white/5 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">{t("print.recent_jobs")}</h3>
            {totalJobs > 0 && (
              <p className="text-xs text-slate-400 mt-0.5">{totalJobs.toLocaleString()} {t("print.kpi_total_jobs")}</p>
            )}
          </div>
          <button onClick={() => setShowFilters(f => !f)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm font-medium border transition-all ${
              showFilters || hasFilters
                ? "bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-500/20"
                : "bg-slate-50 dark:bg-slate-700/30 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:border-blue-300"
            }`}>
            <Filter className="w-3.5 h-3.5" />
            فلتر
            {hasFilters && <span className="w-2 h-2 rounded-full bg-amber-400" />}
          </button>
        </div>

        {/* Filter panel */}
        {showFilters && (
          <div className="p-4 border-b border-slate-200 dark:border-white/5 bg-slate-50/60 dark:bg-slate-900/40">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Printer filter */}
              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wide mb-1.5">الطابعة</label>
                <select value={pendingPrinter} onChange={e => setPendingPrinter(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-sm border bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-500/30">
                  <option value="">كل الطابعات</option>
                  {(printers || []).map(p => (
                    <option key={p.id} value={p.id}>{p.name || `#${p.id}`}</option>
                  ))}
                </select>
              </div>
              {/* User search */}
              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wide mb-1.5">المستخدم</label>
                <div className="relative">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
                  <input value={pendingUser} onChange={e => setPendingUser(e.target.value)} placeholder="ابحث بالاسم…"
                    className="w-full pr-9 pl-3 py-2 rounded-xl text-sm border bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-blue-500/30" />
                </div>
              </div>
              {/* Start date */}
              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wide mb-1.5">من تاريخ</label>
                <input type="date" value={pendingStart} onChange={e => setPendingStart(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-sm border bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-500/30" />
              </div>
              {/* End date */}
              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wide mb-1.5">إلى تاريخ</label>
                <input type="date" value={pendingEnd} onChange={e => setPendingEnd(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-sm border bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-500/30" />
              </div>
            </div>
            <div className="flex items-center gap-2 mt-3">
              <button onClick={applyFilters} className="px-4 py-1.5 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-500 transition-colors">تطبيق</button>
              {hasFilters && (
                <button onClick={clearFilters} className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-sm text-slate-500 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                  <X className="w-3.5 h-3.5" /> مسح
                </button>
              )}
            </div>
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto">
          {jobsLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-6 h-6 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
            </div>
          ) : jobs.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-sm">لا توجد وظائف طباعة</div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/5">
                  {[t("print.user"), t("print.document"), t("print.printer_name"), t("print.pages"), t("print.color"), t("print.status_col"), t("print.date_col")].map(h => (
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
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-slate-200 dark:border-white/5">
            <p className="text-xs text-slate-400">صفحة {page} من {totalPages}</p>
            <div className="flex items-center gap-1.5">
              <button disabled={page <= 1} onClick={() => setPage(p => p - 1)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                <ChevronRight className="w-4 h-4" />
              </button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const start = Math.max(1, Math.min(page - 2, totalPages - 4));
                const p = start + i;
                return (
                  <button key={p} onClick={() => setPage(p)}
                    className={`w-7 h-7 rounded-lg text-xs font-bold transition-all ${p === page ? "bg-blue-600 text-white" : "text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700"}`}>
                    {p}
                  </button>
                );
              })}
              <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

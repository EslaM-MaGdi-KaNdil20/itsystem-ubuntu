import { useState } from 'react';
import { motion } from 'framer-motion';
import { Toaster } from 'react-hot-toast';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer,
} from 'recharts';
import { useApiQuery } from '../hooks/useApi';
import { useLang } from '../contexts/LanguageContext';
import PageHeader from './PageHeader';

// ── colour palette ──────────────────────────────────────────────────────────
const COLORS  = ['#6366f1','#0ea5e9','#10b981','#f59e0b','#ef4444','#8b5cf6','#ec4899','#14b8a6'];
const STATUS_C = { open:'#f59e0b', resolved:'#10b981', closed:'#6366f1' };
const PRIORITY_C = { urgent:'#ef4444', high:'#f59e0b', medium:'#6366f1', low:'#10b981' };

// ── small helpers ────────────────────────────────────────────────────────────
function KPI({ label, value, sub, color = 'indigo', delay = 0 }) {
  const bg = { indigo:'from-indigo-500 to-indigo-600', emerald:'from-emerald-500 to-emerald-600',
                amber:'from-amber-500 to-amber-600', rose:'from-rose-500 to-rose-600',
                sky:'from-sky-500 to-sky-600', violet:'from-violet-500 to-violet-600' };
  return (
    <motion.div initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} transition={{ delay }}
      className={`bg-gradient-to-br ${bg[color] || bg.indigo} rounded-2xl p-5 text-white shadow`}>
      <p className="text-xs font-medium opacity-80 mb-1">{label}</p>
      <p className="text-3xl font-bold">{value ?? '—'}</p>
      {sub && <p className="text-xs opacity-70 mt-1">{sub}</p>}
    </motion.div>
  );
}

function Card({ title, children, className = '' }) {
  return (
    <div className={`bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-5 ${className}`}>
      {title && <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-4">{title}</h3>}
      {children}
    </div>
  );
}

// ── Custom tooltip ────────────────────────────────────────────────────────
function ChartTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-900/95 text-white text-xs rounded-xl p-3 shadow-xl border border-white/10">
      <p className="font-semibold mb-1.5">{label}</p>
      {payload.map((p, i) => (
        <p key={i} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
          {p.name}: <span className="font-bold ml-1">{p.value}</span>
        </p>
      ))}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════
// Tab 1 — Ticket Reports
// ════════════════════════════════════════════════════════════════════
function TicketsTab() {
  const { data, isLoading } = useApiQuery('reports-tickets', '/reports/tickets/trend');
  if (isLoading) return <Spinner />;
  if (!data) return null;

  const { monthly = [], by_category = [], by_priority = [], summary = {} } = data;

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPI label="إجمالي التذاكر" value={summary.total} color="indigo" delay={0} />
        <KPI label="مفتوحة حالياً" value={summary.open} color="amber" delay={0.05} />
        <KPI label="محلولة / مغلقة" value={summary.resolved} color="emerald" delay={0.1} />
        <KPI label="متوسط الحل (ساعة)" value={summary.avg_resolution_hours ?? '—'} color="sky" delay={0.15} />
      </div>

      {/* Monthly Trend */}
      <Card title="تريند التذاكر الشهري (آخر 12 شهر)">
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={monthly} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="gTotal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gResolved" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.3} />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <Tooltip content={<ChartTip />} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Area type="monotone" dataKey="total" name="إجمالي" stroke="#6366f1" fill="url(#gTotal)" strokeWidth={2} dot={false} />
            <Area type="monotone" dataKey="resolved" name="محلولة" stroke="#10b981" fill="url(#gResolved)" strokeWidth={2} dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </Card>

      {/* By Category + Priority */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card title="التذاكر حسب التصنيف">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={by_category} layout="vertical" margin={{ left: 10, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.3} />
              <XAxis type="number" tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis type="category" dataKey="category" tick={{ fontSize: 11, fill: '#94a3b8' }} width={90} />
              <Tooltip content={<ChartTip />} />
              <Bar dataKey="count" name="العدد" radius={[0, 6, 6, 0]}>
                {by_category.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="توزيع الأولويات">
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={by_priority} dataKey="count" nameKey="priority" cx="50%" cy="50%"
                innerRadius={60} outerRadius={100} paddingAngle={3} label={({ priority, percent }) =>
                  `${priority} ${(percent * 100).toFixed(0)}%`}>
                {by_priority.map((entry, i) => (
                  <Cell key={i} fill={PRIORITY_C[entry.priority] || COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={<ChartTip />} />
            </PieChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════
// Tab 2 — SLA
// ════════════════════════════════════════════════════════════════════
function SLATab() {
  const { data, isLoading } = useApiQuery('reports-sla', '/reports/sla');
  if (isLoading) return <Spinner />;
  if (!data) return null;

  const { monthly = [], overall = {} } = data;
  const totalSla = overall.total_sla || 1;
  const breachPct = Math.round(((overall.response_breaches + overall.resolution_breaches) / totalSla) * 100);
  const compliancePct = 100 - breachPct;

  const monthlyWithRate = monthly.map(m => ({
    ...m,
    rate: m.total > 0 ? Math.round((m.met / m.total) * 100) : 100,
  }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPI label="معدل الامتثال" value={`${compliancePct}%`} color={compliancePct >= 80 ? 'emerald' : compliancePct >= 60 ? 'amber' : 'rose'} delay={0} />
        <KPI label="خروقات الاستجابة" value={overall.response_breaches} color="rose" delay={0.05} />
        <KPI label="خروقات الحل" value={overall.resolution_breaches} color="amber" delay={0.1} />
        <KPI label="متصاعدة" value={overall.escalated} color="violet" delay={0.15} />
      </div>

      {/* Compliance Trend */}
      <Card title="تريند امتثال SLA الشهري">
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={monthlyWithRate} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.3} />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94a3b8' }} unit="%" />
            <Tooltip content={<ChartTip />} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Line type="monotone" dataKey="rate" name="امتثال %" stroke="#10b981" strokeWidth={2.5} dot={{ r: 4, fill: '#10b981' }} />
            <Line type="monotone" dataKey="breached" name="خروقات" stroke="#ef4444" strokeWidth={2} dot={{ r: 3, fill: '#ef4444' }} />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      {/* Avg Times */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card title="أوقات الاستجابة والحل">
          <div className="space-y-4 mt-2">
            {[
              { label: 'متوسط وقت الاستجابة', value: overall.avg_response_min, unit: 'دقيقة' },
              { label: 'متوسط وقت الحل', value: overall.avg_resolution_min, unit: 'دقيقة' },
            ].map((item, i) => (
              <div key={i}>
                <div className="flex justify-between text-sm text-slate-600 dark:text-slate-300 mb-1.5">
                  <span>{item.label}</span>
                  <span className="font-semibold">{item.value ?? '—'} {item.unit}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-700">
                  <div className="h-full rounded-full bg-indigo-500 transition-all"
                    style={{ width: `${Math.min((item.value || 0) / 120 * 100, 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card title="ملخص SLA">
          <div className="flex items-center justify-center h-40">
            <div className="relative flex items-center justify-center w-32 h-32">
              <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                <circle cx="60" cy="60" r="50" fill="none" stroke="#1e293b" strokeWidth="12" />
                <circle cx="60" cy="60" r="50" fill="none"
                  stroke={compliancePct >= 80 ? '#10b981' : compliancePct >= 60 ? '#f59e0b' : '#ef4444'}
                  strokeWidth="12" strokeDasharray={`${2 * Math.PI * 50}`}
                  strokeDashoffset={`${2 * Math.PI * 50 * (1 - compliancePct / 100)}`}
                  strokeLinecap="round" className="transition-all duration-700" />
              </svg>
              <div className="absolute text-center">
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{compliancePct}%</p>
                <p className="text-[10px] text-slate-500">امتثال</p>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════
// Tab 3 — Team Performance
// ════════════════════════════════════════════════════════════════════
function TeamTab() {
  const { data: team = [], isLoading } = useApiQuery('reports-team', '/reports/team');
  if (isLoading) return <Spinner />;

  const maxResolved = Math.max(...team.map(t => t.resolved || 0), 1);

  return (
    <div className="space-y-6">
      {/* Bar chart */}
      <Card title="أداء الفريق — التذاكر المحلولة">
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={team.slice(0, 10)} margin={{ top: 4, right: 8, left: -20, bottom: 40 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.3} />
            <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} angle={-30} textAnchor="end" />
            <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <Tooltip content={<ChartTip />} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="resolved" name="محلولة" radius={[6, 6, 0, 0]}>
              {team.slice(0, 10).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
            </Bar>
            <Bar dataKey="open" name="مفتوحة" fill="#f1f5f9" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      {/* Table */}
      <Card title="تفاصيل أداء كل فني">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-500 text-xs">
                <th className="pb-3 text-right font-medium">الفني</th>
                <th className="pb-3 text-center font-medium">الإجمالي</th>
                <th className="pb-3 text-center font-medium">محلولة</th>
                <th className="pb-3 text-center font-medium">مفتوحة</th>
                <th className="pb-3 text-center font-medium">متوسط الحل</th>
                <th className="pb-3 text-center font-medium">CSAT</th>
                <th className="pb-3 text-center font-medium">تقدم</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
              {team.map((row, i) => {
                const resolvedPct = row.total > 0 ? Math.round((row.resolved / row.total) * 100) : 0;
                return (
                  <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                    <td className="py-3 pr-1 font-medium text-slate-800 dark:text-slate-200">{row.name}</td>
                    <td className="py-3 text-center text-slate-600 dark:text-slate-400">{row.total}</td>
                    <td className="py-3 text-center">
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{row.resolved}</span>
                    </td>
                    <td className="py-3 text-center">
                      <span className={row.open > 0 ? 'text-amber-500 font-medium' : 'text-slate-400'}>{row.open}</span>
                    </td>
                    <td className="py-3 text-center text-slate-500">
                      {row.avg_resolution_hours != null ? `${row.avg_resolution_hours}h` : '—'}
                    </td>
                    <td className="py-3 text-center">
                      {row.avg_csat ? (
                        <span className="flex items-center justify-center gap-1">
                          <span className="text-amber-400">★</span>
                          <span className="font-semibold text-slate-700 dark:text-slate-200">{row.avg_csat}</span>
                        </span>
                      ) : <span className="text-slate-400">—</span>}
                    </td>
                    <td className="py-3 text-center">
                      <div className="w-20 mx-auto">
                        <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-700">
                          <div className="h-full rounded-full bg-indigo-500 transition-all" style={{ width: `${resolvedPct}%` }} />
                        </div>
                        <p className="text-[10px] text-slate-400 mt-0.5">{resolvedPct}%</p>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════
// Tab 4 — Assets
// ════════════════════════════════════════════════════════════════════
function AssetsTab() {
  const { data, isLoading } = useApiQuery('reports-assets', '/reports/assets');
  if (isLoading) return <Spinner />;
  if (!data) return null;

  const { by_type = [], by_department = [], maintenance_trend = [], summary = {} } = data;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPI label="إجمالي الأجهزة" value={summary.total} color="indigo" delay={0} />
        <KPI label="نشطة" value={summary.active} color="emerald" delay={0.05} />
        <KPI label="في الصيانة" value={summary.in_maintenance} color="amber" delay={0.1} />
        <KPI label="ضمان ينتهي قريباً" value={summary.expiring_warranty} color="rose" delay={0.15} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card title="الأجهزة حسب النوع">
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={by_type} dataKey="count" nameKey="type" cx="50%" cy="50%"
                innerRadius={55} outerRadius={100} paddingAngle={3}
                label={({ type, percent }) => `${type?.slice(0, 10)} ${(percent * 100).toFixed(0)}%`}>
                {by_type.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip content={<ChartTip />} />
            </PieChart>
          </ResponsiveContainer>
        </Card>

        <Card title="الأجهزة حسب القسم (أعلى 12)">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={by_department} layout="vertical" margin={{ left: 10, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.3} />
              <XAxis type="number" tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis type="category" dataKey="department" tick={{ fontSize: 10, fill: '#94a3b8' }} width={100} />
              <Tooltip content={<ChartTip />} />
              <Bar dataKey="count" name="عدد الأجهزة" radius={[0, 6, 6, 0]}>
                {by_department.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {maintenance_trend.length > 0 && (
        <Card title="تريند الصيانة الشهري (آخر 12 شهر)">
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={maintenance_trend} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.3} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <Tooltip content={<ChartTip />} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar yAxisId="left" dataKey="count" name="عدد الصيانة" fill="#6366f1" radius={[4, 4, 0, 0]} />
              <Line yAxisId="right" type="monotone" dataKey="total_cost" name="التكلفة" stroke="#f59e0b" strokeWidth={2} dot={false} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════
// Tab 5 — CSAT
// ════════════════════════════════════════════════════════════════════
function CSATTab() {
  const { data, isLoading } = useApiQuery('reports-csat', '/reports/csat');
  if (isLoading) return <Spinner />;
  if (!data) return null;

  const { monthly = [], distribution = [], overall = {} } = data;
  const EMOJIS = ['', '😞', '😐', '🙂', '😊', '🤩'];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPI label="إجمالي التقييمات" value={overall.total} color="indigo" delay={0} />
        <KPI label="متوسط التقييم" value={overall.avg_rating ? `${overall.avg_rating} ★` : '—'} color="amber" delay={0.05} />
        <KPI label="تقييمات إيجابية (≥4)" value={overall.positive} color="emerald" delay={0.1} />
        <KPI label="تقييمات سلبية (≤2)" value={overall.negative} color="rose" delay={0.15} />
      </div>

      {monthly.length > 0 && (
        <Card title="تريند متوسط التقييم الشهري">
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={monthly} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.3} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <Tooltip content={<ChartTip />} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="avg_rating" name="متوسط التقييم" stroke="#f59e0b" strokeWidth={2.5} dot={{ r: 4, fill: '#f59e0b' }} />
              <Line type="monotone" dataKey="count" name="عدد التقييمات" stroke="#6366f1" strokeWidth={2} dot={{ r: 3, fill: '#6366f1' }} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      )}

      {distribution.length > 0 && (
        <Card title="توزيع التقييمات">
          <div className="space-y-3 max-w-lg">
            {[5,4,3,2,1].map(star => {
              const entry = distribution.find(d => d.rating === star);
              const count = entry?.count || 0;
              const total = overall.total || 1;
              const pct = Math.round((count / total) * 100);
              return (
                <div key={star} className="flex items-center gap-3">
                  <span className="text-lg w-8 text-center">{EMOJIS[star]}</span>
                  <div className="flex-1 h-4 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                    <div className="h-full rounded-full bg-amber-400 transition-all duration-500" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 w-8 text-right">{count}</span>
                  <span className="text-xs text-slate-400 w-8">{pct}%</span>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}

// ── Spinner ────────────────────────────────────────────────────────────────
function Spinner() {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="w-10 h-10 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════
// Main Reports component
// ════════════════════════════════════════════════════════════════════
const TABS = [
  { id: 'tickets', label: '🎫 التذاكر', component: TicketsTab },
  { id: 'sla',     label: '⏱ SLA',     component: SLATab     },
  { id: 'team',    label: '👥 الفريق',  component: TeamTab    },
  { id: 'assets',  label: '🖥 الأجهزة', component: AssetsTab  },
  { id: 'csat',    label: '⭐ CSAT',    component: CSATTab    },
];

const Reports = () => {
  const { t } = useLang();
  const [activeTab, setActiveTab] = useState('tickets');

  const ActiveComponent = TABS.find(tab => tab.id === activeTab)?.component || TicketsTab;

  return (
    <div className="p-6 max-w-7xl mx-auto" dir="rtl">
      <Toaster position="top-center" />

      <PageHeader title="داشبورد التقارير المتقدم" subtitle="تقارير تفاعلية شاملة — التذاكر، SLA، الفريق، الأجهزة، CSAT" />

      {/* Tab bar */}
      <div className="flex gap-1 bg-slate-100 dark:bg-slate-800/60 rounded-2xl p-1.5 mb-6 overflow-x-auto">
        {TABS.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`flex-shrink-0 px-5 py-2.5 rounded-xl text-sm font-medium transition-all ${
              activeTab === tab.id
                ? 'bg-white dark:bg-slate-700 text-indigo-700 dark:text-indigo-300 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
            }`}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <motion.div key={activeTab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
        <ActiveComponent />
      </motion.div>
    </div>
  );
};

export default Reports;

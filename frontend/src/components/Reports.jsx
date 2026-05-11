import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer, ComposedChart,
} from 'recharts';
import { useApiQuery } from '../hooks/useApi';
import { useTheme } from '../contexts/ThemeContext';
import { useLang } from '../contexts/LanguageContext';

const C = ['#6366f1','#0ea5e9','#10b981','#f59e0b','#ef4444','#8b5cf6','#ec4899','#14b8a6','#f97316','#06b6d4'];
const PRIORITY_C = { urgent:'#ef4444', high:'#f59e0b', medium:'#6366f1', low:'#10b981' };

const TR = {
  ar: {
    s_overview:'نظرة عامة', s_overview_sub:'ملخص شامل للسيستم',
    s_tickets:'التذاكر & SLA', s_tickets_sub:'أداء الدعم والامتثال',
    s_team:'أداء الفريق', s_team_sub:'إحصائيات الفنيين',
    s_assets:'الأجهزة', s_assets_sub:'الأصول والصيانة',
    s_csat:'CSAT', s_csat_sub:'رضا العملاء',
    s_licenses:'الليسنزات', s_licenses_sub:'الترخيصات والانتهاء',
    loading:'جاري التحميل…', no_data:'لا توجد بيانات',
    nav_title:'التقارير', last_update:'آخر تحديث',
    total_tickets:'إجمالي التذاكر', open_now:'مفتوحة الآن',
    sla_compliance:'امتثال SLA', resp_breaches:'خرق استجابة',
    total_devices:'إجمالي الأجهزة', in_maintenance:'في الصيانة',
    avg_csat:'متوسط CSAT', ratings:'تقييم',
    technicians:'عدد الفنيين', top:'أعلى',
    expiring_lic:'ليسنزات تنتهي قريباً', products:'منتج',
    ticket_trend_6m:'تريند التذاكر — آخر 6 أشهر', total_vs_resolved:'إجمالي vs محلولة',
    devices_by_type:'توزيع الأجهزة حسب النوع',
    top_techs:'أبرز الفنيين أداءً', top5_resolved:'أعلى 5 فنيين في التذاكر المحلولة',
    total:'إجمالي', resolved:'محلولة',
    tickets_hdr_title:'التذاكر & SLA', tickets_hdr_sub:'تحليل شامل لأداء الدعم الفني والامتثال',
    ticket_stats:'إحصائيات التذاكر',
    open_now2:'مفتوحة حالياً', resolved_closed:'محلولة + مغلقة', avg_resolution_h:'متوسط الحل (ساعة)',
    monthly_trend:'تريند التذاكر الشهري', last12:'آخر 12 شهر — إجمالي vs محلولة',
    by_category:'التذاكر حسب التصنيف', priority_dist:'توزيع الأولويات', count:'عدد',
    sla_indicators:'مؤشرات SLA',
    compliance_rate:'معدل الامتثال', resp_breach:'خروقات الاستجابة',
    res_breach:'خروقات الحل', escalated:'متصاعدة',
    sla_trend:'تريند امتثال SLA', compliance_monthly:'الامتثال والخروقات شهرياً',
    breaches:'خروقات', compliance_pct:'امتثال %',
    sla_gauge:'مقياس الامتثال', sla_compliance_label:'امتثال SLA',
    avg_response:'متوسط الاستجابة', avg_resolution:'متوسط الحل', min:'د',
    team_hdr_title:'أداء الفريق', team_hdr_sub:'إحصائيات تفصيلية لكل فني',
    team_techs:'عدد الفنيين', total_resolved:'إجمالي المحلولة',
    team_avg_csat:'متوسط CSAT للفريق', avg_sla_breaks:'متوسط SLA Breaks',
    team_comparison:'مقارنة أداء الفنيين', top10_chart:'أعلى 10 — محلولة vs مفتوحة',
    open:'مفتوحة',
    team_table:'جدول تفاصيل الفريق',
    tbl_tech:'الفني', tbl_total:'الإجمالي', tbl_resolved:'محلولة',
    tbl_open:'مفتوحة', tbl_avg_res:'متوسط الحل', tbl_completion:'الإنجاز',
    assets_hdr_title:'الأجهزة والأصول', assets_hdr_sub:'تحليل الأجهزة والصيانة حسب النوع والقسم',
    active:'نشطة', pct_total:'من الإجمالي', expiring_warranty:'ضمان ينتهي قريباً',
    devices_by_dept:'أعلى الأقسام في عدد الأجهزة', devices_count:'عدد الأجهزة',
    maintenance_trend:'تريند الصيانة الشهري', maintenance_trend_sub:'عدد الصيانات وإجمالي التكلفة — آخر 12 شهر',
    maint_count:'عدد الصيانة', cost:'التكلفة',
    csat_hdr_title:'رضا العملاء — CSAT', csat_hdr_sub:'تقييمات المستخدمين على تذاكر الدعم الفني',
    total_ratings:'إجمالي التقييمات', avg_rating:'متوسط التقييم',
    positive:'إيجابية (≥4 نجوم)', negative:'سلبية (≤2 نجوم)',
    rating_trend:'تريند متوسط التقييم الشهري', rating_trend_sub:'تطور رضا العملاء مع الوقت',
    rating_dist:'توزيع التقييمات بالتفصيل',
    rating_count:'عدد التقييمات', avg_rating_label:'متوسط التقييم',
    lic_hdr_title:'الليسنزات', lic_hdr_sub:'حالة الترخيصات والانتهاء والتوزيع',
    total_products:'إجمالي المنتجات', total_seats:'إجمالي المقاعد',
    assigned_seats:'مقاعد مُعيَّنة', used:'مستخدمة', expire_60d:'تنتهي خلال 60 يوم',
    lic_by_type:'توزيع الليسنزات حسب النوع',
    seats_status:'توزيع المقاعد والحالة',
    avail_seats:'مقاعد متاحة', active_lic:'ليسنزات نشطة', expired_lic:'منتهية الصلاحية',
    expiring_soon:'ليسنزات تنتهي قريباً', expiring_soon_sub:'خلال 60 يوم — تحتاج متابعة فورية',
    expired:'منتهي', days:'يوم',
  },
  en: {
    s_overview:'Overview', s_overview_sub:'System-wide summary',
    s_tickets:'Tickets & SLA', s_tickets_sub:'Support performance & compliance',
    s_team:'Team Performance', s_team_sub:'Technician statistics',
    s_assets:'Devices', s_assets_sub:'Assets & maintenance',
    s_csat:'CSAT', s_csat_sub:'Customer satisfaction',
    s_licenses:'Licenses', s_licenses_sub:'Licensing & expiry',
    loading:'Loading…', no_data:'No data available',
    nav_title:'Reports', last_update:'Last Update',
    total_tickets:'Total Tickets', open_now:'open now',
    sla_compliance:'SLA Compliance', resp_breaches:'response breach',
    total_devices:'Total Devices', in_maintenance:'in maintenance',
    avg_csat:'Avg CSAT', ratings:'ratings',
    technicians:'Technicians', top:'Top',
    expiring_lic:'Licenses Expiring', products:'products',
    ticket_trend_6m:'Ticket Trend — Last 6 Months', total_vs_resolved:'Total vs Resolved',
    devices_by_type:'Devices by Type',
    top_techs:'Top Technicians', top5_resolved:'Top 5 by resolved tickets',
    total:'Total', resolved:'Resolved',
    tickets_hdr_title:'Tickets & SLA', tickets_hdr_sub:'Comprehensive support performance & compliance analysis',
    ticket_stats:'Ticket Statistics',
    open_now2:'Open Now', resolved_closed:'Resolved + Closed', avg_resolution_h:'Avg Resolution (hrs)',
    monthly_trend:'Monthly Ticket Trend', last12:'Last 12 months — Total vs Resolved',
    by_category:'Tickets by Category', priority_dist:'Priority Distribution', count:'Count',
    sla_indicators:'SLA Indicators',
    compliance_rate:'Compliance Rate', resp_breach:'Response Breaches',
    res_breach:'Resolution Breaches', escalated:'Escalated',
    sla_trend:'SLA Compliance Trend', compliance_monthly:'Compliance & breaches per month',
    breaches:'Breaches', compliance_pct:'Compliance %',
    sla_gauge:'Compliance Gauge', sla_compliance_label:'SLA Compliance',
    avg_response:'Avg Response', avg_resolution:'Avg Resolution', min:'m',
    team_hdr_title:'Team Performance', team_hdr_sub:'Detailed statistics per technician',
    team_techs:'Technicians', total_resolved:'Total Resolved',
    team_avg_csat:'Team Avg CSAT', avg_sla_breaks:'Avg SLA Breaks',
    team_comparison:'Technician Comparison', top10_chart:'Top 10 — Resolved vs Open',
    open:'Open',
    team_table:'Team Details Table',
    tbl_tech:'Technician', tbl_total:'Total', tbl_resolved:'Resolved',
    tbl_open:'Open', tbl_avg_res:'Avg Resolution', tbl_completion:'Completion',
    assets_hdr_title:'Devices & Assets', assets_hdr_sub:'Device & maintenance analysis by type and department',
    active:'Active', pct_total:'of total', expiring_warranty:'Warranty Expiring',
    devices_by_dept:'Top Departments by Device Count', devices_count:'Device Count',
    maintenance_trend:'Monthly Maintenance Trend', maintenance_trend_sub:'Maintenance count & total cost — last 12 months',
    maint_count:'Maintenance Count', cost:'Cost',
    csat_hdr_title:'Customer Satisfaction — CSAT', csat_hdr_sub:'User ratings on support tickets',
    total_ratings:'Total Ratings', avg_rating:'Avg Rating',
    positive:'Positive (≥4 stars)', negative:'Negative (≤2 stars)',
    rating_trend:'Monthly Avg Rating Trend', rating_trend_sub:'Customer satisfaction over time',
    rating_dist:'Rating Distribution',
    rating_count:'Rating Count', avg_rating_label:'Avg Rating',
    lic_hdr_title:'Licenses', lic_hdr_sub:'License status, expiry & distribution',
    total_products:'Total Products', total_seats:'Total Seats',
    assigned_seats:'Assigned Seats', used:'used', expire_60d:'Expiring in 60 days',
    lic_by_type:'Licenses by Type',
    seats_status:'Seats & Status Distribution',
    avail_seats:'Available Seats', active_lic:'Active Licenses', expired_lic:'Expired',
    expiring_soon:'Licenses Expiring Soon', expiring_soon_sub:'Within 60 days — needs immediate attention',
    expired:'Expired', days:'days',
  },
};

function getSections(tr) {
  return [
    { id:'overview', label:tr.s_overview, sublabel:tr.s_overview_sub, color:'indigo',
      icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg> },
    { id:'tickets', label:tr.s_tickets, sublabel:tr.s_tickets_sub, color:'violet',
      icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5"><path d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z"/></svg> },
    { id:'team', label:tr.s_team, sublabel:tr.s_team_sub, color:'sky',
      icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5"><path d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg> },
    { id:'assets', label:tr.s_assets, sublabel:tr.s_assets_sub, color:'emerald',
      icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg> },
    { id:'csat', label:tr.s_csat, sublabel:tr.s_csat_sub, color:'amber',
      icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5"><path d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"/></svg> },
    { id:'licenses', label:tr.s_licenses, sublabel:tr.s_licenses_sub, color:'rose',
      icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5"><path d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"/></svg> },
  ];
}

const CM = {
  indigo:  { bg:'bg-indigo-500/10',  text:'text-indigo-600 dark:text-indigo-400',  border:'border-indigo-500/25',  icon:'text-indigo-500',  activeBg:'bg-indigo-600',  dot:'#6366f1'  },
  violet:  { bg:'bg-violet-500/10',  text:'text-violet-600 dark:text-violet-400',  border:'border-violet-500/25',  icon:'text-violet-500',  activeBg:'bg-violet-600',  dot:'#8b5cf6'  },
  sky:     { bg:'bg-sky-500/10',     text:'text-sky-600 dark:text-sky-400',         border:'border-sky-500/25',     icon:'text-sky-500',     activeBg:'bg-sky-600',     dot:'#0ea5e9'  },
  emerald: { bg:'bg-emerald-500/10', text:'text-emerald-600 dark:text-emerald-400', border:'border-emerald-500/25', icon:'text-emerald-500', activeBg:'bg-emerald-600', dot:'#10b981'  },
  amber:   { bg:'bg-amber-500/10',   text:'text-amber-600 dark:text-amber-400',     border:'border-amber-500/25',   icon:'text-amber-500',   activeBg:'bg-amber-600',   dot:'#f59e0b'  },
  rose:    { bg:'bg-rose-500/10',    text:'text-rose-600 dark:text-rose-400',       border:'border-rose-500/25',    icon:'text-rose-500',    activeBg:'bg-rose-600',    dot:'#f43f5e'  },
};

/* ── primitives ── */
function Spinner() {
  const { lang } = useLang();
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-3">
      <div className="w-10 h-10 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin"/>
      <p className="text-sm text-slate-400">{TR[lang].loading}</p>
    </div>
  );
}
function EmptyState({ msg }) {
  const { lang } = useLang();
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-2 text-slate-400">
      <svg className="w-12 h-12 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
      </svg>
      <p className="text-sm">{msg ?? TR[lang].no_data}</p>
    </div>
  );
}
function ChartTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-900/96 text-white text-xs rounded-xl p-3 shadow-2xl border border-white/10 min-w-[130px]">
      <p className="font-bold mb-2 text-slate-300">{label}</p>
      {payload.map((p,i) => (
        <div key={i} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full" style={{background:p.color}}/>
            <span className="text-slate-400">{p.name}</span>
          </span>
          <span className="font-bold">{p.value}</span>
        </div>
      ))}
    </div>
  );
}
function SectionHdr({ title, subtitle, color='indigo' }) {
  const cm = CM[color];
  return (
    <div className="flex items-center gap-3 mb-6">
      <div className={`w-1 h-10 rounded-full ${cm.activeBg}`}/>
      <div>
        <h2 className="text-lg font-extrabold text-slate-800 dark:text-slate-100">{title}</h2>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
    </div>
  );
}
function StatCard({ icon, label, value, sub, color='indigo' }) {
  const cm = CM[color];
  return (
    <div className={`relative bg-white dark:bg-slate-800/80 rounded-2xl border ${cm.border} p-5 shadow-sm hover:shadow-md transition-shadow overflow-hidden`}>
      <div className={`absolute -top-5 -right-5 w-20 h-20 rounded-full ${cm.bg} blur-xl pointer-events-none`}/>
      <div className="relative">
        <div className={`w-9 h-9 rounded-xl ${cm.bg} flex items-center justify-center mb-3 ${cm.icon}`}>{icon}</div>
        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mb-1">{label}</p>
        <p className="text-2xl font-extrabold text-slate-800 dark:text-slate-100 leading-none">{value ?? '—'}</p>
        {sub && <p className="text-[11px] text-slate-400 mt-1.5">{sub}</p>}
      </div>
    </div>
  );
}
function ChartCard({ title, subtitle, children, className='' }) {
  return (
    <div className={`bg-white dark:bg-slate-800/80 rounded-2xl border border-slate-200/70 dark:border-slate-700/50 shadow-sm p-5 ${className}`}>
      {(title||subtitle) && (
        <div className="mb-4">
          {title && <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">{title}</h3>}
          {subtitle && <p className="text-[11px] text-slate-400 mt-0.5">{subtitle}</p>}
        </div>
      )}
      {children}
    </div>
  );
}

/* ── icon shortcuts ── */
const Ico = {
  ticket:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><path d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z"/></svg>,
  clock:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>,
  check:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>,
  bolt:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><path d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>,
  warn:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>,
  up:      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><path d="M5 10l7-7m0 0l7 7m-7-7v18"/></svg>,
  monitor: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>,
  tool:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><circle cx="12" cy="12" r="3"/></svg>,
  star:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><path d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"/></svg>,
  users:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><path d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>,
  key:     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><path d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"/></svg>,
  seat:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><path d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2"/></svg>,
  person:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>,
  thumb:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><path d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5"/></svg>,
  thumbd:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><path d="M10 14H5.236a2 2 0 01-1.789-2.894l3.5-7A2 2 0 018.736 3h4.018a2 2 0 01.485.06l3.76.94m-7 10v5a2 2 0 002 2h.096c.5 0 .905-.405.905-.904 0-.715.211-1.413.608-2.008L17 13V4m-7 10h2m5-10h2a2 2 0 012 2v6a2 2 0 01-2 2h-2.5"/></svg>,
  list:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>,
};

/* ═══════════════════════════════════════════════
   OVERVIEW
═══════════════════════════════════════════════ */
function OverviewSection() {
  const { lang } = useLang();
  const tr = TR[lang];
  const { data: td } = useApiQuery('ov-t', '/reports/tickets/trend');
  const { data: sd } = useApiQuery('ov-s', '/reports/sla');
  const { data: tm } = useApiQuery('ov-tm', '/reports/team');
  const { data: ad } = useApiQuery('ov-a', '/reports/assets');
  const { data: cd } = useApiQuery('ov-c', '/reports/csat');
  const { data: ld } = useApiQuery('ov-l', '/licenses/stats');

  const slaO = sd?.overall || {};
  const totalSla = slaO.total_sla || 1;
  const compPct = Math.max(0, 100 - Math.round(((slaO.response_breaches||0)+(slaO.resolution_breaches||0))/totalSla*100));
  const monthly6 = td?.monthly?.slice(-6) || [];

  const kpis = [
    { icon:Ico.ticket, label:tr.total_tickets, value:td?.summary?.total, sub:`${td?.summary?.open??0} ${tr.open_now}`, color:'violet' },
    { icon:Ico.check,  label:tr.sla_compliance, value:`${compPct}%`, sub:`${slaO.response_breaches??0} ${tr.resp_breaches}`, color:compPct>=80?'emerald':compPct>=60?'amber':'rose' },
    { icon:Ico.monitor,label:tr.total_devices, value:ad?.summary?.total, sub:`${ad?.summary?.in_maintenance??0} ${tr.in_maintenance}`, color:'emerald' },
    { icon:Ico.star,   label:tr.avg_csat, value:cd?.overall?.avg_rating?`${cd.overall.avg_rating} ★`:'—', sub:`${cd?.overall?.total??0} ${tr.ratings}`, color:'amber' },
    { icon:Ico.users,  label:tr.technicians, value:tm?.length, sub:`${tr.top}: ${tm?.[0]?.name?.split(' ')[0]??'—'}`, color:'sky' },
    { icon:Ico.key,    label:tr.expiring_lic, value:(ld?.expired??0)+(ld?.expiring_soon??0), sub:`${ld?.total_products??0} ${tr.products}`, color:((ld?.expired??0)+(ld?.expiring_soon??0))>0?'rose':'emerald' },
  ];

  return (
    <div className="space-y-8">
      <SectionHdr title={tr.s_overview} subtitle={tr.s_overview_sub} color="indigo"/>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {kpis.map((k,i)=>(
          <motion.div key={i} initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} transition={{delay:i*0.07}}>
            <StatCard {...k}/>
          </motion.div>
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <ChartCard title={tr.ticket_trend_6m} subtitle={tr.total_vs_resolved}>
          {monthly6.length?(
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={monthly6} margin={{top:4,right:4,left:-24,bottom:0}}>
                <defs>
                  <linearGradient id="gOT" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.2}/><stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/></linearGradient>
                  <linearGradient id="gOR" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/><stop offset="95%" stopColor="#10b981" stopOpacity={0}/></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.12}/>
                <XAxis dataKey="month" tick={{fontSize:10,fill:'#94a3b8'}}/>
                <YAxis tick={{fontSize:10,fill:'#94a3b8'}}/>
                <Tooltip content={<ChartTip/>}/>
                <Legend iconType="circle" iconSize={8} wrapperStyle={{fontSize:11}}/>
                <Area type="monotone" dataKey="total" name={tr.total} stroke="#8b5cf6" fill="url(#gOT)" strokeWidth={2.5} dot={false}/>
                <Area type="monotone" dataKey="resolved" name={tr.resolved} stroke="#10b981" fill="url(#gOR)" strokeWidth={2.5} dot={false}/>
              </AreaChart>
            </ResponsiveContainer>
          ):<EmptyState/>}
        </ChartCard>
        <ChartCard title={tr.devices_by_type}>
          {ad?.by_type?.length?(
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={ad.by_type} dataKey="count" nameKey="type" cx="50%" cy="50%" innerRadius={55} outerRadius={88} paddingAngle={3}>
                  {ad.by_type.map((_,i)=><Cell key={i} fill={C[i%C.length]}/>)}
                </Pie>
                <Tooltip content={<ChartTip/>}/>
                <Legend iconType="circle" iconSize={8} wrapperStyle={{fontSize:11}}/>
              </PieChart>
            </ResponsiveContainer>
          ):<EmptyState/>}
        </ChartCard>
      </div>
      {tm?.length>0&&(
        <ChartCard title={tr.top_techs} subtitle={tr.top5_resolved}>
          <div className="space-y-3 mt-1">
            {tm.slice(0,5).map((t,i)=>{
              const pct=Math.round((t.resolved/(tm[0]?.resolved||1))*100);
              const rc=['text-amber-400','text-slate-400','text-orange-600','text-slate-500','text-slate-500'];
              return(
                <div key={i} className="flex items-center gap-3">
                  <span className={`text-sm font-bold w-5 text-center ${rc[i]}`}>{i+1}</span>
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-200 w-28 truncate">{t.name}</span>
                  <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                    <motion.div className="h-full rounded-full bg-indigo-500" initial={{width:0}} animate={{width:`${pct}%`}} transition={{delay:i*0.08,duration:0.6}}/>
                  </div>
                  <span className="text-sm font-bold text-slate-700 dark:text-slate-200 w-8 text-left">{t.resolved}</span>
                  {t.avg_csat&&<span className="text-xs text-amber-500 font-semibold w-12 text-left">★ {t.avg_csat}</span>}
                </div>
              );
            })}
          </div>
        </ChartCard>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════
   TICKETS & SLA
═══════════════════════════════════════════════ */
function TicketsSLASection() {
  const { lang } = useLang();
  const tr = TR[lang];
  const {data:td,isLoading:tl}=useApiQuery('sec-t','/reports/tickets/trend');
  const {data:sd,isLoading:sl}=useApiQuery('sec-s','/reports/sla');
  if(tl||sl) return <Spinner/>;
  const {monthly=[],by_category=[],by_priority=[],summary={}}=td||{};
  const slaO=sd?.overall||{};
  const slaM=(sd?.monthly||[]).map(m=>({...m,rate:m.total>0?Math.round((m.met/m.total)*100):100}));
  const totalSla=slaO.total_sla||1;
  const compPct=Math.max(0,100-Math.round(((slaO.response_breaches||0)+(slaO.resolution_breaches||0))/totalSla*100));

  return(
    <div className="space-y-8">
      <SectionHdr title={tr.tickets_hdr_title} subtitle={tr.tickets_hdr_sub} color="violet"/>
      <div>
        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3">{tr.ticket_stats}</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            {icon:Ico.ticket,label:tr.total_tickets,value:summary.total,color:'violet'},
            {icon:Ico.clock, label:tr.open_now2, value:summary.open, color:'amber'},
            {icon:Ico.check, label:tr.resolved_closed,value:summary.resolved,color:'emerald'},
            {icon:Ico.bolt,  label:tr.avg_resolution_h,value:summary.avg_resolution_hours??'—',color:'sky'},
          ].map((k,i)=><StatCard key={i} {...k}/>)}
        </div>
      </div>
      <ChartCard title={tr.monthly_trend} subtitle={tr.last12}>
        {monthly.length?(
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={monthly} margin={{top:4,right:4,left:-20,bottom:0}}>
              <defs>
                <linearGradient id="gVT" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.2}/><stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/></linearGradient>
                <linearGradient id="gVR" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/><stop offset="95%" stopColor="#10b981" stopOpacity={0}/></linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.12}/>
              <XAxis dataKey="month" tick={{fontSize:11,fill:'#94a3b8'}}/>
              <YAxis tick={{fontSize:11,fill:'#94a3b8'}}/>
              <Tooltip content={<ChartTip/>}/>
              <Legend iconType="circle" iconSize={8} wrapperStyle={{fontSize:11}}/>
              <Area type="monotone" dataKey="total" name={tr.total} stroke="#8b5cf6" fill="url(#gVT)" strokeWidth={2.5} dot={false}/>
              <Area type="monotone" dataKey="resolved" name={tr.resolved} stroke="#10b981" fill="url(#gVR)" strokeWidth={2.5} dot={false}/>
            </AreaChart>
          </ResponsiveContainer>
        ):<EmptyState/>}
      </ChartCard>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <ChartCard title={tr.by_category}>
          {by_category.length?(
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={by_category} layout="vertical" margin={{left:8,right:16}}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.12}/>
                <XAxis type="number" tick={{fontSize:10,fill:'#94a3b8'}}/>
                <YAxis type="category" dataKey="category" tick={{fontSize:10,fill:'#94a3b8'}} width={90}/>
                <Tooltip content={<ChartTip/>}/>
                <Bar dataKey="count" name={tr.count} radius={[0,6,6,0]}>{by_category.map((_,i)=><Cell key={i} fill={C[i%C.length]}/>)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          ):<EmptyState/>}
        </ChartCard>
        <ChartCard title={tr.priority_dist}>
          {by_priority.length?(
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={by_priority} dataKey="count" nameKey="priority" cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={3}
                  label={({priority,percent})=>`${priority} ${(percent*100).toFixed(0)}%`} labelLine={false}>
                  {by_priority.map((e,i)=><Cell key={i} fill={PRIORITY_C[e.priority]||C[i%C.length]}/>)}
                </Pie>
                <Tooltip content={<ChartTip/>}/>
              </PieChart>
            </ResponsiveContainer>
          ):<EmptyState/>}
        </ChartCard>
      </div>
      <div className="h-px bg-slate-200 dark:bg-slate-700/50"/>
      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{tr.sla_indicators}</p>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {icon:Ico.check,label:tr.compliance_rate,value:`${compPct}%`,color:compPct>=80?'emerald':compPct>=60?'amber':'rose'},
          {icon:Ico.warn, label:tr.resp_breach,value:slaO.response_breaches,color:'rose'},
          {icon:Ico.warn, label:tr.res_breach,value:slaO.resolution_breaches,color:'amber'},
          {icon:Ico.up,   label:tr.escalated,value:slaO.escalated,color:'violet'},
        ].map((k,i)=><StatCard key={i} {...k}/>)}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <ChartCard title={tr.sla_trend} subtitle={tr.compliance_monthly} className="md:col-span-2">
          {slaM.length?(
            <ResponsiveContainer width="100%" height={240}>
              <ComposedChart data={slaM} margin={{top:4,right:4,left:-20,bottom:0}}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.12}/>
                <XAxis dataKey="month" tick={{fontSize:10,fill:'#94a3b8'}}/>
                <YAxis yAxisId="l" domain={[0,100]} tick={{fontSize:10,fill:'#94a3b8'}} unit="%"/>
                <YAxis yAxisId="r" orientation="right" tick={{fontSize:10,fill:'#94a3b8'}}/>
                <Tooltip content={<ChartTip/>}/>
                <Legend iconType="circle" iconSize={8} wrapperStyle={{fontSize:11}}/>
                <Bar yAxisId="r" dataKey="breached" name={tr.breaches} fill="#ef444430" radius={[4,4,0,0]}/>
                <Line yAxisId="l" type="monotone" dataKey="rate" name={tr.compliance_pct} stroke="#10b981" strokeWidth={2.5} dot={{r:3,fill:'#10b981'}}/>
              </ComposedChart>
            </ResponsiveContainer>
          ):<EmptyState/>}
        </ChartCard>
        <ChartCard title={tr.sla_gauge}>
          <div className="flex flex-col items-center justify-center h-full py-4">
            <div className="relative w-36 h-36">
              <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                <circle cx="60" cy="60" r="50" fill="none" strokeWidth="12" className="stroke-slate-100 dark:stroke-slate-700"/>
                <circle cx="60" cy="60" r="50" fill="none" strokeWidth="12"
                  stroke={compPct>=80?'#10b981':compPct>=60?'#f59e0b':'#ef4444'}
                  strokeDasharray={`${2*Math.PI*50}`}
                  strokeDashoffset={`${2*Math.PI*50*(1-compPct/100)}`}
                  strokeLinecap="round" className="transition-all duration-1000"/>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-extrabold text-slate-800 dark:text-white">{compPct}%</span>
                <span className="text-[10px] text-slate-400">{tr.sla_compliance_label}</span>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 w-full text-center text-xs">
              <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-2">
                <p className="text-slate-400">{tr.avg_response}</p>
                <p className="font-bold text-slate-700 dark:text-slate-200">{slaO.avg_response_min??'—'} {tr.min}</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-2">
                <p className="text-slate-400">{tr.avg_resolution}</p>
                <p className="font-bold text-slate-700 dark:text-slate-200">{slaO.avg_resolution_min??'—'} {tr.min}</p>
              </div>
            </div>
          </div>
        </ChartCard>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════
   TEAM
═══════════════════════════════════════════════ */
function TeamSection() {
  const { lang } = useLang();
  const tr = TR[lang];
  const {data:team=[],isLoading}=useApiQuery('sec-tm','/reports/team');
  if(isLoading) return <Spinner/>;
  const avgCsat=(()=>{const r=team.filter(t=>t.avg_csat);return r.length?(r.reduce((s,t)=>s+parseFloat(t.avg_csat),0)/r.length).toFixed(1)+'★':null;})();

  return(
    <div className="space-y-8">
      <SectionHdr title={tr.team_hdr_title} subtitle={tr.team_hdr_sub} color="sky"/>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {icon:Ico.users, label:tr.team_techs,value:team.length,color:'sky'},
          {icon:Ico.check, label:tr.total_resolved,value:team.reduce((s,t)=>s+(t.resolved||0),0),color:'emerald'},
          {icon:Ico.star,  label:tr.team_avg_csat,value:avgCsat??'—',color:'amber'},
          {icon:Ico.warn,  label:tr.avg_sla_breaks,value:team.length?Math.round(team.reduce((s,t)=>s+(t.sla_breaches||0),0)/team.length):'—',color:'rose'},
        ].map((k,i)=><StatCard key={i} {...k}/>)}
      </div>
      <ChartCard title={tr.team_comparison} subtitle={tr.top10_chart}>
        {team.length?(
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={team.slice(0,10)} margin={{top:4,right:4,left:-20,bottom:50}}>
              <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.12}/>
              <XAxis dataKey="name" tick={{fontSize:9,fill:'#94a3b8'}} angle={-35} textAnchor="end" interval={0}/>
              <YAxis tick={{fontSize:10,fill:'#94a3b8'}}/>
              <Tooltip content={<ChartTip/>}/>
              <Legend iconType="circle" iconSize={8} wrapperStyle={{fontSize:11}}/>
              <Bar dataKey="resolved" name={tr.tbl_resolved} radius={[5,5,0,0]}>{team.slice(0,10).map((_,i)=><Cell key={i} fill={C[i%C.length]}/>)}</Bar>
              <Bar dataKey="open" name={tr.open} fill="#e2e8f050" radius={[5,5,0,0]}/>
            </BarChart>
          </ResponsiveContainer>
        ):<EmptyState/>}
      </ChartCard>
      <ChartCard title={tr.team_table}>
        <div className="overflow-x-auto -mx-1">
          <table className="w-full text-sm min-w-[640px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700">
                {['#',tr.tbl_tech,tr.tbl_total,tr.tbl_resolved,tr.tbl_open,tr.tbl_avg_res,'SLA Breaks','CSAT',tr.tbl_completion].map(h=>(
                  <th key={h} className="pb-3 pt-1 px-2 text-right text-[11px] font-bold text-slate-400 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {team.map((row,i)=>{
                const pct=row.total>0?Math.round((row.resolved/row.total)*100):0;
                return(
                  <tr key={i} className="border-b border-slate-100 dark:border-slate-700/40 hover:bg-slate-50 dark:hover:bg-slate-700/20 transition-colors">
                    <td className="py-3 px-2 text-slate-400 text-xs font-mono">{String(i+1).padStart(2,'0')}</td>
                    <td className="py-3 px-2 font-semibold text-slate-800 dark:text-slate-100 max-w-[120px] truncate">{row.name}</td>
                    <td className="py-3 px-2 text-center text-slate-500">{row.total}</td>
                    <td className="py-3 px-2 text-center font-bold text-emerald-600 dark:text-emerald-400">{row.resolved}</td>
                    <td className="py-3 px-2 text-center"><span className={row.open>0?'text-amber-500 font-semibold':'text-slate-300'}>{row.open}</span></td>
                    <td className="py-3 px-2 text-center text-slate-500 text-xs">{row.avg_resolution_hours!=null?`${row.avg_resolution_hours}h`:'—'}</td>
                    <td className="py-3 px-2 text-center"><span className={row.sla_breaches>0?'text-rose-500 font-semibold':'text-slate-300'}>{row.sla_breaches??0}</span></td>
                    <td className="py-3 px-2 text-center">{row.avg_csat?<span className="text-amber-400 font-bold text-xs">★ {row.avg_csat}</span>:<span className="text-slate-300">—</span>}</td>
                    <td className="py-3 px-2">
                      <div className="flex items-center gap-2 min-w-[80px]">
                        <div className="flex-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                          <div className="h-full rounded-full bg-indigo-500" style={{width:`${pct}%`}}/>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono w-7">{pct}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </ChartCard>
    </div>
  );
}

/* ═══════════════════════════════════════════════
   ASSETS
═══════════════════════════════════════════════ */
function AssetsSection() {
  const { lang } = useLang();
  const tr = TR[lang];
  const {data,isLoading}=useApiQuery('sec-a','/reports/assets');
  if(isLoading) return <Spinner/>;
  const {by_type=[],by_department=[],maintenance_trend=[],summary={}}=data||{};
  return(
    <div className="space-y-8">
      <SectionHdr title={tr.assets_hdr_title} subtitle={tr.assets_hdr_sub} color="emerald"/>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {icon:Ico.monitor,label:tr.total_devices,value:summary.total,color:'emerald'},
          {icon:Ico.check,  label:tr.active,value:summary.active,sub:summary.total?`${Math.round((summary.active/summary.total)*100)}% ${tr.pct_total}`:undefined,color:'sky'},
          {icon:Ico.tool,   label:tr.in_maintenance,value:summary.in_maintenance,color:'amber'},
          {icon:Ico.warn,   label:tr.expiring_warranty,value:summary.expiring_warranty,color:'rose'},
        ].map((k,i)=><StatCard key={i} {...k}/>)}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <ChartCard title={tr.devices_by_type}>
          {by_type.length?(
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={by_type} dataKey="count" nameKey="type" cx="50%" cy="50%" innerRadius={60} outerRadius={105} paddingAngle={3}>
                  {by_type.map((_,i)=><Cell key={i} fill={C[i%C.length]}/>)}
                </Pie>
                <Tooltip content={<ChartTip/>}/>
                <Legend iconType="circle" iconSize={8} wrapperStyle={{fontSize:11}}/>
              </PieChart>
            </ResponsiveContainer>
          ):<EmptyState/>}
        </ChartCard>
        <ChartCard title={tr.devices_by_dept}>
          {by_department.length?(
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={by_department.slice(0,10)} layout="vertical" margin={{left:8,right:16}}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.12}/>
                <XAxis type="number" tick={{fontSize:10,fill:'#94a3b8'}}/>
                <YAxis type="category" dataKey="department" tick={{fontSize:10,fill:'#94a3b8'}} width={100}/>
                <Tooltip content={<ChartTip/>}/>
                <Bar dataKey="count" name={tr.devices_count} radius={[0,6,6,0]}>{by_department.slice(0,10).map((_,i)=><Cell key={i} fill={C[i%C.length]}/>)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          ):<EmptyState/>}
        </ChartCard>
      </div>
      {maintenance_trend.length>0&&(
        <ChartCard title={tr.maintenance_trend} subtitle={tr.maintenance_trend_sub}>
          <ResponsiveContainer width="100%" height={260}>
            <ComposedChart data={maintenance_trend} margin={{top:4,right:4,left:-20,bottom:0}}>
              <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.12}/>
              <XAxis dataKey="month" tick={{fontSize:10,fill:'#94a3b8'}}/>
              <YAxis yAxisId="l" tick={{fontSize:10,fill:'#94a3b8'}}/>
              <YAxis yAxisId="r" orientation="right" tick={{fontSize:10,fill:'#94a3b8'}}/>
              <Tooltip content={<ChartTip/>}/>
              <Legend iconType="circle" iconSize={8} wrapperStyle={{fontSize:11}}/>
              <Bar yAxisId="l" dataKey="count" name={tr.maint_count} fill="#10b981" fillOpacity={0.8} radius={[4,4,0,0]}/>
              <Line yAxisId="r" type="monotone" dataKey="total_cost" name={tr.cost} stroke="#f59e0b" strokeWidth={2.5} dot={{r:3,fill:'#f59e0b'}}/>
            </ComposedChart>
          </ResponsiveContainer>
        </ChartCard>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════
   CSAT
═══════════════════════════════════════════════ */
function CSATSection() {
  const { lang } = useLang();
  const tr = TR[lang];
  const {data,isLoading}=useApiQuery('sec-c','/reports/csat');
  if(isLoading) return <Spinner/>;
  const {monthly=[],distribution=[],overall={}}=data||{};
  const EMOJIS={5:'🤩',4:'😊',3:'🙂',2:'😐',1:'😞'};
  const STAR_C={5:'#10b981',4:'#6366f1',3:'#f59e0b',2:'#f97316',1:'#ef4444'};
  return(
    <div className="space-y-8">
      <SectionHdr title={tr.csat_hdr_title} subtitle={tr.csat_hdr_sub} color="amber"/>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {icon:Ico.list, label:tr.total_ratings,value:overall.total,color:'amber'},
          {icon:Ico.star, label:tr.avg_rating,value:overall.avg_rating?`${overall.avg_rating} ★`:'—',color:overall.avg_rating>=4?'emerald':overall.avg_rating>=3?'amber':'rose'},
          {icon:Ico.thumb,label:tr.positive,value:overall.positive,sub:overall.total?`${Math.round((overall.positive/overall.total)*100)}%`:undefined,color:'emerald'},
          {icon:Ico.thumbd,label:tr.negative,value:overall.negative,color:'rose'},
        ].map((k,i)=><StatCard key={i} {...k}/>)}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <ChartCard title={tr.rating_trend} subtitle={tr.rating_trend_sub}>
          {monthly.length?(
            <ResponsiveContainer width="100%" height={260}>
              <ComposedChart data={monthly} margin={{top:4,right:4,left:-20,bottom:0}}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.12}/>
                <XAxis dataKey="month" tick={{fontSize:10,fill:'#94a3b8'}}/>
                <YAxis yAxisId="r" domain={[1,5]} ticks={[1,2,3,4,5]} tick={{fontSize:10,fill:'#94a3b8'}}/>
                <YAxis yAxisId="c" orientation="right" tick={{fontSize:10,fill:'#94a3b8'}}/>
                <Tooltip content={<ChartTip/>}/>
                <Legend iconType="circle" iconSize={8} wrapperStyle={{fontSize:11}}/>
                <Bar yAxisId="c" dataKey="count" name={tr.rating_count} fill="#6366f120" radius={[4,4,0,0]}/>
                <Line yAxisId="r" type="monotone" dataKey="avg_rating" name={tr.avg_rating_label} stroke="#f59e0b" strokeWidth={2.5} dot={{r:4,fill:'#f59e0b'}}/>
              </ComposedChart>
            </ResponsiveContainer>
          ):<EmptyState/>}
        </ChartCard>
        <ChartCard title={tr.rating_dist}>
          {distribution.length?(
            <div className="space-y-4 py-2">
              {[5,4,3,2,1].map(star=>{
                const entry=distribution.find(d=>d.rating===star);
                const count=entry?.count||0;
                const pct=Math.round((count/(overall.total||1))*100);
                return(
                  <div key={star} className="flex items-center gap-3">
                    <span className="text-xl w-7 text-center">{EMOJIS[star]}</span>
                    <div className="flex-1 flex items-center gap-2">
                      <div className="flex-1 h-3 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                        <motion.div className="h-full rounded-full" style={{backgroundColor:STAR_C[star]}}
                          initial={{width:0}} animate={{width:`${pct}%`}} transition={{delay:(5-star)*0.08,duration:0.7}}/>
                      </div>
                      <span className="text-sm font-bold text-slate-700 dark:text-slate-200 w-6 text-left">{count}</span>
                      <span className="text-xs text-slate-400 w-8 text-left">{pct}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          ):<EmptyState/>}
        </ChartCard>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════
   LICENSES
═══════════════════════════════════════════════ */
function LicensesSection() {
  const { lang } = useLang();
  const tr = TR[lang];
  const {data,isLoading}=useApiQuery('sec-l','/licenses/stats');
  const {data:licList=[],isLoading:ll}=useApiQuery('sec-ll','/licenses?expiring=soon');
  if(isLoading||ll) return <Spinner/>;
  const byType=data?.by_type||[];
  const expiring=(licList||[]).filter(l=>{
    if(!l.expiry_date) return false;
    const d=Math.ceil((new Date(l.expiry_date)-new Date())/86400000);
    return d>=0&&d<=60;
  });
  return(
    <div className="space-y-8">
      <SectionHdr title={tr.lic_hdr_title} subtitle={tr.lic_hdr_sub} color="rose"/>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {icon:Ico.key,   label:tr.total_products,value:data?.total_products,color:'rose'},
          {icon:Ico.seat,  label:tr.total_seats,value:data?.total_seats,color:'indigo'},
          {icon:Ico.person,label:tr.assigned_seats,value:data?.assigned_seats,sub:data?.total_seats?`${Math.round((data.assigned_seats/data.total_seats)*100)}% ${tr.used}`:undefined,color:'amber'},
          {icon:Ico.clock, label:tr.expire_60d,value:(data?.expired||0)+(data?.expiring_soon||0),color:((data?.expired||0)+(data?.expiring_soon||0))>0?'rose':'emerald'},
        ].map((k,i)=><StatCard key={i} {...k}/>)}
      </div>
      {byType.length>0&&(
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <ChartCard title={tr.lic_by_type}>
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={byType} dataKey="count" nameKey="type" cx="50%" cy="50%" innerRadius={55} outerRadius={100} paddingAngle={3}
                  label={({type,percent})=>`${type} ${(percent*100).toFixed(0)}%`} labelLine={false}>
                  {byType.map((_,i)=><Cell key={i} fill={C[i%C.length]}/>)}
                </Pie>
                <Tooltip content={<ChartTip/>}/>
                <Legend iconType="circle" iconSize={8} wrapperStyle={{fontSize:11}}/>
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>
          <ChartCard title={tr.seats_status}>
            <div className="space-y-4 mt-2">
              {[
                {label:tr.avail_seats,value:(data?.total_seats||0)-(data?.assigned_seats||0),max:data?.total_seats||1,color:'#10b981'},
                {label:tr.assigned_seats,value:data?.assigned_seats||0,max:data?.total_seats||1,color:'#6366f1'},
                {label:tr.active_lic,value:(data?.total_products||0)-(data?.expired||0),max:data?.total_products||1,color:'#0ea5e9'},
                {label:tr.expired_lic,value:data?.expired||0,max:data?.total_products||1,color:'#ef4444'},
              ].map((item,i)=>(
                <div key={i}>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-500 dark:text-slate-400">{item.label}</span>
                    <span className="font-bold text-slate-700 dark:text-slate-200">{item.value}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                    <motion.div className="h-full rounded-full" style={{backgroundColor:item.color}}
                      initial={{width:0}} animate={{width:`${Math.round((item.value/item.max)*100)}%`}} transition={{delay:i*0.1,duration:0.7}}/>
                  </div>
                </div>
              ))}
            </div>
          </ChartCard>
        </div>
      )}
      {expiring.length>0&&(
        <ChartCard title={tr.expiring_soon} subtitle={tr.expiring_soon_sub}>
          <div className="space-y-2 mt-1">
            {expiring.slice(0,8).map((l,i)=>{
              const days=Math.ceil((new Date(l.expiry_date)-new Date())/86400000);
              const uc=days<=7?'text-rose-600 bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-800'
                :days<=30?'text-amber-600 bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800'
                :'text-indigo-600 bg-indigo-50 dark:bg-indigo-900/20 border-indigo-200 dark:border-indigo-800';
              return(
                <div key={i} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-700/50 bg-slate-50/50 dark:bg-slate-700/20">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-rose-500/10 flex items-center justify-center text-rose-500">{Ico.key}</div>
                    <div>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{l.name}</p>
                      <p className="text-xs text-slate-400">{l.vendor} · {new Date(l.expiry_date).toLocaleDateString(lang==='ar'?'ar-EG':'en-GB')}</p>
                    </div>
                  </div>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${uc}`}>{days<=0?tr.expired:`${days} ${tr.days}`}</span>
                </div>
              );
            })}
          </div>
        </ChartCard>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════
   MAIN
═══════════════════════════════════════════════ */
const SECTION_MAP={overview:OverviewSection,tickets:TicketsSLASection,team:TeamSection,assets:AssetsSection,csat:CSATSection,licenses:LicensesSection};

export default function Reports() {
  const {darkMode}=useTheme();
  const { lang } = useLang();
  const tr = TR[lang];
  const SECTIONS = getSections(tr);
  const [active,setActive]=useState('overview');
  const ActiveSection=SECTION_MAP[active]||OverviewSection;
  const cur=SECTIONS.find(s=>s.id===active);
  const cm=CM[cur?.color||'indigo'];

  return(
    <div dir={lang==='ar'?'rtl':'ltr'} className={`flex h-full min-h-screen ${darkMode?'bg-slate-950':'bg-slate-50/80'}`}>
      {/* Sidebar nav */}
      <aside className={`hidden lg:flex flex-col w-56 flex-shrink-0 border-l ${lang!=='ar'?'order-last':''} ${darkMode?'bg-slate-900 border-slate-800':'bg-white border-slate-200/70'} py-6 px-2.5`}>
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 px-2 mb-4">{tr.nav_title}</p>
        <div className="space-y-0.5">
          {SECTIONS.map(sec=>{
            const isA=active===sec.id;
            const scm=CM[sec.color];
            return(
              <button key={sec.id} onClick={()=>setActive(sec.id)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl w-full ${lang==='ar'?'text-right':'text-left'} transition-all duration-150 group ${
                  isA?`${scm.bg} ${scm.text} font-semibold`:darkMode?'text-slate-400 hover:bg-slate-800 hover:text-slate-200':'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                }`}>
                <span className={`flex-shrink-0 ${isA?scm.icon:darkMode?'text-slate-500 group-hover:text-slate-300':'text-slate-400 group-hover:text-slate-600'}`}>{sec.icon}</span>
                <div className="flex-1 overflow-hidden">
                  <p className="text-[13px] leading-tight truncate">{sec.label}</p>
                  <p className={`text-[10px] truncate mt-0.5 ${isA?'opacity-70':'text-slate-400'}`}>{sec.sublabel}</p>
                </div>
                {isA&&<span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${scm.activeBg}`}/>}
              </button>
            );
          })}
        </div>
        <div className={`mx-1 mt-auto pt-4 border-t ${darkMode?'border-slate-800':'border-slate-100'}`}>
          <div className={`p-3 rounded-xl text-xs ${darkMode?'bg-slate-800/60':'bg-slate-50'}`}>
            <p className={`font-bold mb-1 ${darkMode?'text-slate-300':'text-slate-600'}`}>{tr.last_update}</p>
            <p className="text-slate-400">{new Date().toLocaleTimeString(lang==='ar'?'ar-EG':'en-GB',{hour:'2-digit',minute:'2-digit'})}</p>
            <p className="text-slate-400">{new Date().toLocaleDateString(lang==='ar'?'ar-EG':'en-GB')}</p>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Topbar */}
        <div className={`flex-shrink-0 border-b px-6 py-3.5 flex items-center justify-between gap-4 ${darkMode?'bg-slate-900/80 border-slate-800':'bg-white/80 border-slate-200/70'} backdrop-blur-sm`}>
          <div className="flex items-center gap-3">
            <span className={`w-8 h-8 rounded-xl flex items-center justify-center ${cm.bg} ${cm.icon}`}>{cur?.icon}</span>
            <div>
              <h1 className={`font-extrabold text-[15px] leading-tight ${darkMode?'text-white':'text-slate-800'}`}>{cur?.label}</h1>
              <p className="text-[11px] text-slate-400">{cur?.sublabel}</p>
            </div>
          </div>
          {/* Mobile nav */}
          <div className="flex lg:hidden gap-1 overflow-x-auto max-w-[60vw]">
            {SECTIONS.map(sec=>{
              const isA=active===sec.id;
              const scm=CM[sec.color];
              return(
                <button key={sec.id} onClick={()=>setActive(sec.id)}
                  className={`flex-shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${isA?`${scm.bg} ${scm.text}`:darkMode?'text-slate-400':'text-slate-500'}`}>
                  <span className={isA?scm.icon:'opacity-60'}>{sec.icon}</span>
                  <span className="hidden sm:inline">{sec.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <AnimatePresence mode="wait">
            <motion.div key={active} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-6}} transition={{duration:0.18}}>
              <ActiveSection/>
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, RadialBarChart, RadialBar
} from 'recharts';
import { useTheme } from '../contexts/ThemeContext';
import { useLang } from '../contexts/LanguageContext';
import { useApiQuery } from '../hooks/useApi';
import PageHeader from './PageHeader';

/* ═══════════════════════ ICONS ═══════════════════════ */
const I = {
  Devices: (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8m-4-4v4"/></svg>,
  Users: (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>,
  Ticket: (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z"/></svg>,
  Wrench: (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/></svg>,
  Package: (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/><path d="M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12"/></svg>,
  Wallet: (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12V7H5a2 2 0 010-4h14v4"/><path d="M3 5v14a2 2 0 002 2h16v-5"/><path d="M18 12a2 2 0 100 4 2 2 0 000-4z"/></svg>,
  Tasks: (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg>,
  Alert: (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
  Trend: (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>,
  Plus: (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  Refresh: (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 11-2.12-9.36L23 10"/></svg>,
  Shield: (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
  Settings: (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>,
  Report: (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>,
  Box: (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/></svg>,
  Clock: (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  ArrowUp: (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>,
  Close: (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  Dept: (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"/></svg>,
  External: (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>,
  Server: (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>,
  Key: (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 11-7.778 7.778 5.5 5.5 0 017.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>,
  Mail: (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>,
  Globe: (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/></svg>,
  Heart: (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>,
  Activity: (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>,
  Camera: (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>,
};

/* ═══════════════════════ COLORS ═══════════════════════ */
const CHART_COLORS = ['#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#14b8a6'];
const PIE_COLORS = ['#6366f1', '#22d3ee', '#f59e0b', '#ef4444', '#10b981', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#64748b'];

/* ═══════════════════════ CUSTOM TOOLTIP ═══════════════════════ */
const CustomTooltip = ({ active, payload, label, suffix = '', locale = 'ar-EG' }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-xl border border-slate-700/50 text-xs">
      <p className="text-slate-400 font-medium mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} className="font-semibold" style={{ color: p.color || '#fff' }}>
          {p.name}: {typeof p.value === 'number' ? p.value.toLocaleString(locale) : p.value} {suffix}
        </p>
      ))}
    </div>
  );
};

/* ═══════════════════════ MAIN COMPONENT ═══════════════════════ */
export default function Dashboard() {
  const navigate = useNavigate();
  const { darkMode } = useTheme();
  const { t, lang } = useLang();
  const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
  const { data: stats, isLoading: loading, refetch, isFetching: refreshing } = useApiQuery('dashboard', '/dashboard/stats');
  const [isReportsModalOpen, setIsReportsModalOpen] = useState(false);

  const totalMonthlyCost = useMemo(() => {
    if (!stats) return 0;
    return parseFloat(stats.subscriptions?.monthly_cost || 0) + (parseFloat(stats.subscriptions?.yearly_cost || 0) / 12);
  }, [stats]);

  const ticketResolution = useMemo(() => {
    if (!stats?.tickets?.total_tickets) return 0;
    return Math.round((parseInt(stats.tickets.resolved_tickets || 0) / parseInt(stats.tickets.total_tickets)) * 100);
  }, [stats]);

  const currentDate = new Date().toLocaleDateString(locale, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  /* ═══════════════ LOADING STATE ═══════════════ */
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-50">
        <div className="text-center">
          <div className="relative w-16 h-16 mx-auto mb-4">
            <div className="absolute inset-0 rounded-full border-4 border-indigo-100"></div>
            <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-indigo-600 animate-spin"></div>
          </div>
          <p className="text-slate-500 text-sm font-medium animate-pulse">{t('dashboard.loading_dashboard')}</p>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  /* ═══════════════ KPI CARDS DATA ═══════════════ */
  const kpiCards = [
    {
      title: t('dashboard.total_devices'), value: stats.devices?.total_devices || 0,
      sub: `${stats.devices?.active_devices || 0} ${t('common.active')}`, subIcon: 'up',
      icon: I.Devices, gradient: 'from-indigo-500 to-indigo-600', light: 'bg-indigo-50 text-indigo-600',
      ring: 'ring-indigo-500/20', path: '/devices',
    },
    {
      title: t('dashboard.employees_title'), value: stats.employees?.total_employees || 0,
      sub: `${stats.employees?.active_employees || 0} ${t('common.active')}`, subIcon: 'up',
      icon: I.Users, gradient: 'from-cyan-500 to-teal-500', light: 'bg-cyan-50 text-cyan-600',
      ring: 'ring-cyan-500/20', path: '/employees',
    },
    {
      title: t('dashboard.open_tickets'), value: stats.tickets?.open_tickets || 0,
      sub: stats.tickets?.urgent_open > 0 ? `${stats.tickets.urgent_open} ${t('dashboard.urgent')}` : `${stats.tickets?.today_tickets || 0} ${t('dashboard.today')}`,
      subIcon: stats.tickets?.urgent_open > 0 ? 'alert' : 'neutral',
      icon: I.Ticket, gradient: 'from-violet-500 to-purple-600', light: 'bg-violet-50 text-violet-600',
      ring: 'ring-violet-500/20', path: '/tickets',
    },
    {
      title: t('dashboard.maintenance_requests'), value: (parseInt(stats.maintenance?.pending_maintenance || 0) + parseInt(stats.maintenance?.in_progress_maintenance || 0)),
      sub: `${stats.maintenance?.completed_maintenance || 0} ${t('dashboard.completed_count')}`, subIcon: 'neutral',
      icon: I.Wrench, gradient: 'from-amber-500 to-orange-500', light: 'bg-amber-50 text-amber-600',
      ring: 'ring-amber-500/20', path: '/maintenance',
    },
    {
      title: t('dashboard.subscriptions_title'), value: stats.subscriptions?.active_subscriptions || 0,
      sub: stats.subscriptions?.expiring_soon > 0 ? `${stats.subscriptions.expiring_soon} ${t('dashboard.expiring_soon')}` : t('dashboard.all_active'),
      subIcon: stats.subscriptions?.expiring_soon > 0 ? 'alert' : 'up',
      icon: I.Package, gradient: 'from-emerald-500 to-green-500', light: 'bg-emerald-50 text-emerald-600',
      ring: 'ring-emerald-500/20', path: '/it/subscriptions',
    },
    {
      title: t('dashboard.monthly_cost'), value: `${Math.round(totalMonthlyCost).toLocaleString(locale)}`,
      sub: t('dashboard.egp_estimated'), subIcon: 'neutral',
      icon: I.Wallet, gradient: 'from-rose-500 to-pink-500', light: 'bg-rose-50 text-rose-600',
      ring: 'ring-rose-500/20', path: '/it/subscriptions',
    },
  ];

  /* ═══════════════ TASK RADIAL DATA ═══════════════ */
  const taskTotal = stats.tasks?.total || 0;
  const taskDone = stats.tasks?.done || 0;
  const taskPct = taskTotal > 0 ? Math.round((taskDone / taskTotal) * 100) : 0;

  return (
    <div className="p-4 lg:p-6 space-y-6 max-w-[1800px] mx-auto min-h-screen bg-slate-50/80" dir={lang === 'ar' ? 'rtl' : 'ltr'}>

      {/* ═══════════════ HEADER ═══════════════ */}
      <PageHeader title={t('nav.dashboard')} subtitle={t('dashboard.subtitle')}>
          <motion.button
            whileTap={{ rotate: 180 }}
            onClick={() => refetch()}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl shadow-sm hover:bg-slate-50 transition-all text-sm font-medium text-slate-600 disabled:opacity-50"
          >
            <I.Refresh className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            {t('common.refresh')}
          </motion.button>
          <button
            onClick={() => setIsReportsModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl shadow-sm hover:bg-indigo-700 transition-all text-sm font-medium"
          >
            <I.Report className="w-4 h-4" />
            {t('dashboard.reports')}
          </button>
      </PageHeader>

      {/* ═══════════════ KPI CARDS ═══════════════ */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpiCards.map((card, idx) => (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            onClick={() => navigate(card.path)}
            className={`relative bg-white rounded-2xl p-4 cursor-pointer group border border-slate-100 shadow-sm hover:shadow-md hover:border-slate-200 transition-all duration-300 ring-0 hover:ring-2 ${card.ring}`}
          >
            {/* Gradient accent line */}
            <div className={`absolute top-0 left-4 right-4 h-0.5 bg-gradient-to-r ${card.gradient} rounded-b opacity-0 group-hover:opacity-100 transition-opacity`} />
            
            <div className="flex items-center justify-between mb-3">
              <div className={`w-10 h-10 rounded-xl ${card.light} flex items-center justify-center transition-transform group-hover:scale-110`}>
                <card.icon className="w-5 h-5" />
              </div>
              <div className={`flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${
                card.subIcon === 'alert' ? 'text-red-600 bg-red-50' :
                card.subIcon === 'up' ? 'text-emerald-600 bg-emerald-50' :
                'text-slate-500 bg-slate-50'
              }`}>
                {card.subIcon === 'alert' && <I.Alert className="w-3 h-3" />}
                {card.subIcon === 'up' && <I.ArrowUp className="w-3 h-3" />}
                {card.sub}
              </div>
            </div>
            <div className="text-2xl font-bold text-slate-900">{typeof card.value === 'number' ? card.value.toLocaleString(locale) : card.value}</div>
            <div className="text-xs text-slate-500 font-medium mt-0.5">{card.title}</div>
          </motion.div>
        ))}
      </div>

      {/* ═══════════════ NVR / CAMERA WIDGET ═══════════════ */}
      {stats.nvr?.total_nvr > 0 && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
          onClick={() => navigate('/camera-monitoring')}
          className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 cursor-pointer hover:shadow-md hover:border-slate-200 transition-all duration-300 group ring-0 hover:ring-2 ring-teal-500/20">
          <div className="flex items-center justify-between flex-wrap gap-3">
            {/* Left: icon + title */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center transition-transform group-hover:scale-110">
                <I.Camera className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-700">{t('nav.camera_monitoring') || 'Camera Monitoring'}</p>
                <p className="text-xs text-slate-400">{stats.nvr.total_nvr} NVR</p>
              </div>
            </div>
            {/* Right: pill stats */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_4px_rgba(16,185,129,.8)]" />
                {stats.nvr.online_cameras || 0} {t('nvr.connected') || 'Online'}
              </span>
              {(stats.nvr.offline_cameras > 0) && (
                <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-100">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                  {stats.nvr.offline_cameras} {t('nvr.disconnected') || 'Offline'}
                </span>
              )}
              {(stats.nvr.active_alerts > 0) && (
                <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-100">
                  <I.Alert className="w-3 h-3" />
                  {stats.nvr.active_alerts} {t('nvr.alert') || 'Alert'}
                </span>
              )}
              <span className="text-xs text-slate-400 px-2">
                {stats.nvr.total_cameras || 0} {t('nvr.cameras_tab') || 'cameras'}
              </span>
            </div>
          </div>
        </motion.div>
      )}

      {/* ═══════════════ TICKET RESOLUTION BAR ═══════════════ */}
      {stats.tickets?.total_tickets > 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 lg:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 flex items-center justify-center">
                <I.Ticket className="w-5 h-5 text-indigo-600" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-800">{t('dashboard.ticket_resolution')}</h3>
                <p className="text-xs text-slate-400">{stats.tickets.resolved_tickets || 0} {t('dashboard.of_count')} {stats.tickets.total_tickets} {t('dashboard.ticket_unit')}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-xs">
              {[
                { l: t('dashboard.tickets_open'), v: stats.tickets.open_tickets, c: 'text-amber-600 bg-amber-50' },
                { l: t('dashboard.tickets_in_progress'), v: stats.tickets.in_progress_tickets, c: 'text-blue-600 bg-blue-50' },
                { l: t('dashboard.tickets_resolved'), v: stats.tickets.resolved_tickets, c: 'text-emerald-600 bg-emerald-50' },
              ].map(item => (
                <span key={item.l} className={`${item.c} px-2.5 py-1 rounded-lg font-semibold`}>{item.l}: {item.v || 0}</span>
              ))}
            </div>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <motion.div initial={{ width: 0 }} animate={{ width: `${ticketResolution}%` }}
              transition={{ duration: 1.2, ease: 'easeOut' }}
              className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full" />
          </div>
          <p className="text-end text-xs font-bold text-slate-600 mt-1.5">{ticketResolution}%</p>
        </motion.div>
      )}

      {/* ═══════════════ SYSTEM HEALTH + IT INFRASTRUCTURE ═══════════════ */}
      <div className="grid grid-cols-12 gap-4">
        {/* Health Score */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="col-span-12 sm:col-span-6 lg:col-span-3 bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-3">
            <I.Activity className="w-4 h-4 text-slate-400" />
            <h3 className="font-semibold text-slate-800 text-sm">{t('dashboard.system_health')}</h3>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative w-20 h-20 shrink-0">
              <ResponsiveContainer width={80} height={80} minWidth={0}>
                <RadialBarChart cx="50%" cy="50%" innerRadius="70%" outerRadius="100%" startAngle={90} endAngle={-270}
                  data={[{ value: stats.health_score || 0, fill: (stats.health_score || 0) >= 80 ? '#10b981' : (stats.health_score || 0) >= 50 ? '#f59e0b' : '#ef4444' }]}>
                  <RadialBar dataKey="value" cornerRadius={10} background={{ fill: '#e2e8f0' }} max={100} />
                </RadialBarChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className={`text-lg font-bold ${(stats.health_score || 0) >= 80 ? 'text-emerald-600' : (stats.health_score || 0) >= 50 ? 'text-amber-600' : 'text-red-600'}`}>
                  {stats.health_score || 0}
                </span>
              </div>
            </div>
            <div className="text-xs text-slate-500 space-y-1">
              <p className={`font-semibold text-sm ${(stats.health_score || 0) >= 80 ? 'text-emerald-600' : (stats.health_score || 0) >= 50 ? 'text-amber-600' : 'text-red-600'}`}>
                {(stats.health_score || 0) >= 80 ? t('dashboard.excellent') : (stats.health_score || 0) >= 50 ? t('dashboard.needs_attention') : t('dashboard.critical')}
              </p>
              {stats.tickets?.urgent_open > 0 && <p>• {stats.tickets.urgent_open} {t('dashboard.urgent_ticket')}</p>}
              {stats.servers?.offline > 0 && <p>• {stats.servers.offline} {t('dashboard.server_down')}</p>}
              {stats.licenses?.expired > 0 && <p>• {stats.licenses.expired} {t('dashboard.license_expired')}</p>}
              {(stats.health_score || 0) >= 80 && <p>{t('dashboard.all_systems_normal')}</p>}
            </div>
          </div>
        </motion.div>

        {/* IT Infrastructure mini cards */}
        {[
          {
            title: t('dashboard.servers_label'), icon: I.Server, path: '/it/servers',
            value: stats.servers?.total || 0,
            sub: stats.servers?.online > 0 ? `${stats.servers.online} ${t('dashboard.connected')}` : t('dashboard.none_available'),
            alert: stats.servers?.offline > 0 ? `${stats.servers.offline} ${t('dashboard.disconnected')}` : null,
            gradient: 'from-blue-500 to-blue-600', light: 'bg-blue-50 text-blue-600',
          },
          {
            title: t('dashboard.licenses_label'), icon: I.Key, path: '/licenses',
            value: stats.licenses?.total || 0,
            sub: `${stats.licenses?.active || 0} ${t('common.active')}`,
            alert: stats.licenses?.expired > 0 ? `${stats.licenses.expired} ${t('dashboard.expired')}` : stats.licenses?.expiring_soon > 0 ? `${stats.licenses.expiring_soon} ${t('dashboard.expiring_soon_label')}` : null,
            gradient: 'from-purple-500 to-purple-600', light: 'bg-purple-50 text-purple-600',
          },
          {
            title: t('dashboard.email_label'), icon: I.Mail, path: '/it/email-accounts',
            value: stats.email_accounts?.total || 0,
            sub: `${stats.email_accounts?.active || 0} ${t('common.active')}`,
            alert: stats.email_accounts?.near_full > 0 ? `${stats.email_accounts.near_full} ${t('dashboard.full')}` : null,
            gradient: 'from-teal-500 to-teal-600', light: 'bg-teal-50 text-teal-600',
          },
        ].map((card, idx) => (
          <motion.div key={card.title} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 + idx * 0.05 }}
            onClick={() => navigate(card.path)}
            className="col-span-12 sm:col-span-6 lg:col-span-3 bg-white rounded-2xl border border-slate-100 shadow-sm p-5 cursor-pointer hover:shadow-md hover:border-slate-200 transition-all group">
            <div className="flex items-center justify-between mb-3">
              <div className={`w-10 h-10 rounded-xl ${card.light} flex items-center justify-center transition-transform group-hover:scale-110`}>
                <card.icon className="w-5 h-5" />
              </div>
              {card.alert && (
                <span className="flex items-center gap-1 text-[11px] font-semibold text-red-600 bg-red-50 px-2 py-0.5 rounded-full">
                  <I.Alert className="w-3 h-3" /> {card.alert}
                </span>
              )}
            </div>
            <div className="text-2xl font-bold text-slate-900">{card.value}</div>
            <div className="flex items-center justify-between mt-0.5">
              <span className="text-xs text-slate-500 font-medium">{card.title}</span>
              <span className="text-xs text-emerald-600 font-medium">{card.sub}</span>
            </div>
          </motion.div>
        ))}
      </div>

      {/* ═══════════════ MAIN GRID ═══════════════ */}
      <div className="grid grid-cols-12 gap-4 lg:gap-6">

        {/* ── Devices by Type (Pie) ── */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="col-span-12 lg:col-span-4 bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-800 text-sm">{t('dashboard.device_distribution')}</h3>
            <button onClick={() => navigate('/devices')} className="text-xs text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-1">
              {t('dashboard.view_all')} <I.External className="w-3 h-3" />
            </button>
          </div>

          {stats.devices?.by_type?.some(t => parseInt(t.count) > 0) ? (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={stats.devices.by_type.filter(t => parseInt(t.count) > 0).map((t, i) => ({ name: t.type, value: parseInt(t.count), fill: PIE_COLORS[i % PIE_COLORS.length] }))}
                    cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value" strokeWidth={0}>
                    {stats.devices.by_type.filter(t => parseInt(t.count) > 0).map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip suffix={t('dashboard.device_unit')} locale={locale} />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5 justify-center mt-2">
                {stats.devices.by_type.filter(t => parseInt(t.count) > 0).slice(0, 6).map((t, i) => (
                  <div key={i} className="flex items-center gap-1.5 text-xs text-slate-600">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                    {t.type} ({t.count})
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-48 text-slate-400 text-sm">{t('common.no_data')}</div>
          )}
        </motion.div>

        {/* ── Device Status + Maintenance Cards ── */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="col-span-12 lg:col-span-4 space-y-4">
          
          {/* Device Status */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <h3 className="font-semibold text-slate-800 text-sm mb-4">{t('dashboard.device_status')}</h3>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: t('dashboard.active_status'), value: stats.devices?.active_devices || 0, color: 'bg-emerald-500', bg: 'bg-emerald-50 text-emerald-700' },
                { label: t('dashboard.maintenance_status'), value: stats.devices?.maintenance_devices || 0, color: 'bg-amber-500', bg: 'bg-amber-50 text-amber-700' },
                { label: t('dashboard.retired'), value: stats.devices?.retired_devices || 0, color: 'bg-slate-400', bg: 'bg-slate-50 text-slate-600' },
              ].map(s => (
                <div key={s.label} className={`${s.bg} rounded-xl p-3 text-center`}>
                  <div className="text-xl font-bold">{s.value}</div>
                  <div className="text-[11px] font-semibold mt-0.5">{s.label}</div>
                  <div className={`w-full h-1 ${s.color} rounded-full mt-2 opacity-40`} />
                </div>
              ))}
            </div>
          </div>

          {/* Maintenance summary */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-slate-800 text-sm">{t('dashboard.maintenance_title')}</h3>
              <button onClick={() => navigate('/maintenance')} className="text-xs text-indigo-600 hover:text-indigo-700 font-medium">{t('dashboard.maintenance_log')}</button>
            </div>
            <div className="space-y-3">
              {[
                { label: t('dashboard.status_pending'), value: stats.maintenance?.pending_maintenance || 0, color: 'bg-amber-500' },
                { label: t('dashboard.status_in_progress'), value: stats.maintenance?.in_progress_maintenance || 0, color: 'bg-blue-500' },
                { label: t('dashboard.status_completed'), value: stats.maintenance?.completed_maintenance || 0, color: 'bg-emerald-500' },
              ].map(m => {
                const total = parseInt(stats.maintenance?.total_maintenance || 1);
                const pct = Math.round((parseInt(m.value) / total) * 100) || 0;
                return (
                  <div key={m.label}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-600 font-medium">{m.label}</span>
                      <span className="text-slate-800 font-bold">{m.value}</span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full ${m.color} rounded-full transition-all duration-700`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.div>

        {/* ── Quick Actions + Tasks ── */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="col-span-12 lg:col-span-4 space-y-4">

          {/* Quick Actions */}
          <div className="bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 rounded-2xl p-5 text-white shadow-lg shadow-indigo-500/20">
            <h3 className="font-semibold text-sm mb-3 flex items-center gap-2 text-indigo-100">
              <I.Trend className="w-4 h-4" /> {t('dashboard.quick_access')}
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {[
                { icon: I.Plus, label: t('dashboard.new_device'), path: '/devices' },
                { icon: I.Users, label: t('dashboard.new_employee'), path: '/employees' },
                { icon: I.Wrench, label: t('dashboard.maintenance_request'), path: '/maintenance' },
                { icon: I.Box, label: t('dashboard.inventory_btn'), path: '/inventory' },
                { icon: I.Report, label: t('dashboard.reports_btn'), action: () => setIsReportsModalOpen(true) },
                { icon: I.Settings, label: t('dashboard.settings_btn'), path: '/settings' },
              ].map(btn => (
                <button key={btn.label} onClick={btn.action || (() => navigate(btn.path))}
                  className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 transition-all text-center">
                  <btn.icon className="w-5 h-5" />
                  <span className="text-[11px] font-medium leading-tight">{btn.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Task Summary */}
          {stats.tasks && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-slate-800 text-sm">{t('dashboard.tasks_title')}</h3>
                <button onClick={() => navigate('/tasks')} className="text-xs text-indigo-600 hover:text-indigo-700 font-medium">{t('dashboard.view_all')}</button>
              </div>
              <div className="flex items-center gap-4">
                {/* Radial progress */}
                <div className="relative w-20 h-20 shrink-0">
                  <ResponsiveContainer width={80} height={80} minWidth={0}>
                    <RadialBarChart cx="50%" cy="50%" innerRadius="70%" outerRadius="100%" startAngle={90} endAngle={-270}
                      data={[{ value: taskPct, fill: '#6366f1' }]}>
                      <RadialBar dataKey="value" cornerRadius={10} background={{ fill: '#e2e8f0' }} />
                    </RadialBarChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-sm font-bold text-slate-800">{taskPct}%</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 flex-1">
                  {[
                    { l: t('dashboard.todo'), v: stats.tasks.todo, c: 'text-slate-600' },
                    { l: t('dashboard.in_progress'), v: stats.tasks.in_progress, c: 'text-blue-600' },
                    { l: t('dashboard.review'), v: stats.tasks.review, c: 'text-amber-600' },
                    { l: t('dashboard.done'), v: stats.tasks.done, c: 'text-emerald-600' },
                  ].map(task => (
                    <div key={task.l} className="text-center p-1.5 rounded-lg bg-slate-50">
                      <div className={`text-base font-bold ${task.c}`}>{task.v}</div>
                      <div className="text-[10px] text-slate-500 font-medium">{task.l}</div>
                    </div>
                  ))}
                </div>
              </div>
              {stats.tasks.overdue > 0 && (
                <div className="mt-3 flex items-center gap-2 p-2 bg-red-50 rounded-xl text-red-600 text-xs font-semibold border border-red-100">
                  <I.Alert className="w-3.5 h-3.5" />
                  {stats.tasks.overdue} {t('dashboard.overdue_task')}
                </div>
              )}
            </div>
          )}
        </motion.div>

        {/* ═══════════════ CHARTS ROW ═══════════════ */}

        {/* Tickets Trend (Area) */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
          className="col-span-12 lg:col-span-8 bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-1">
            <h3 className="font-semibold text-slate-800 text-sm">{t('dashboard.monthly_support_tickets')}</h3>
            <div className="flex gap-3 text-xs">
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-indigo-500" /> {t('dashboard.total_label')}</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> {t('dashboard.resolved_label')}</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={stats.charts?.tickets_monthly || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="gTickets" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity={0.15} />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gResolved" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.15} />
                  <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="month_label" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip content={<CustomTooltip locale={locale} />} />
              <Area type="monotone" dataKey="total" stroke="#6366f1" strokeWidth={2.5} fill="url(#gTickets)" name={t('dashboard.total_label')} dot={{ r: 3, fill: '#6366f1' }} activeDot={{ r: 5 }} />
              <Area type="monotone" dataKey="resolved" stroke="#10b981" strokeWidth={2.5} fill="url(#gResolved)" name={t('dashboard.resolved_label')} dot={{ r: 3, fill: '#10b981' }} activeDot={{ r: 5 }} />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Recent Activity */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="col-span-12 lg:col-span-4 bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <h3 className="font-semibold text-slate-800 text-sm mb-4 flex items-center gap-2">
            <I.Clock className="w-4 h-4 text-slate-400" /> {t('dashboard.recent_activity')}
          </h3>
          <div className="space-y-0">
            {stats.recent_activities?.length > 0 ? stats.recent_activities.slice(0, 6).map((a, i) => (
              <div key={i} className="flex items-start gap-3 py-3 border-b border-slate-50 last:border-0 group">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                  a.type === 'device' ? 'bg-indigo-50 text-indigo-500' :
                  a.type === 'employee' ? 'bg-cyan-50 text-cyan-500' :
                  a.type === 'maintenance' ? 'bg-amber-50 text-amber-500' :
                  'bg-slate-50 text-slate-500'
                }`}>
                  {a.type === 'device' ? <I.Devices className="w-3.5 h-3.5" /> :
                   a.type === 'employee' ? <I.Users className="w-3.5 h-3.5" /> :
                   <I.Wrench className="w-3.5 h-3.5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-slate-700 font-medium leading-relaxed line-clamp-2">{a.description}</p>
                  <p className="text-[10px] text-slate-400 mt-1">
                    {new Date(a.timestamp).toLocaleDateString(locale)} • {new Date(a.timestamp).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            )) : (
              <p className="text-slate-400 text-xs text-center py-8">{t('dashboard.no_recent_activity')}</p>
            )}
          </div>
        </motion.div>

        {/* Devices Monthly (Bar) */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}
          className="col-span-12 lg:col-span-6 bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <h3 className="font-semibold text-slate-800 text-sm mb-1">{t('dashboard.devices_added_monthly')}</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={stats.charts?.devices_monthly || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" />
                  <stop offset="100%" stopColor="#818cf8" />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="month_label" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip content={<CustomTooltip suffix={t('dashboard.device_unit')} locale={locale} />} />
              <Bar dataKey="count" name={t('dashboard.devices_count')} radius={[6, 6, 0, 0]} maxBarSize={40}>
                {(stats.charts?.devices_monthly || []).map((_, i) => (
                  <Cell key={i} fill="url(#barGradient)" />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Maintenance Monthly (Bar) */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
          className="col-span-12 lg:col-span-6 bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-1">
            <h3 className="font-semibold text-slate-800 text-sm">{t('dashboard.monthly_maintenance')}</h3>
            <div className="flex gap-3 text-xs">
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> {t('dashboard.requests_label')}</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-200" /> {t('dashboard.cost_label')}</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={stats.charts?.maintenance_monthly || []} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="month_label" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
              <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip locale={locale} />} />
              <Bar yAxisId="left" dataKey="count" name={t('dashboard.requests_label')} fill="#f59e0b" radius={[6, 6, 0, 0]} maxBarSize={35} />
              <Bar yAxisId="right" dataKey="cost" name={t('dashboard.cost_egp')} fill="#fde68a" radius={[6, 6, 0, 0]} maxBarSize={35} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Employees by Dept (Horizontal Bar) */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}
          className="col-span-12 lg:col-span-6 bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <h3 className="font-semibold text-slate-800 text-sm mb-1">{t('dashboard.employees_by_dept')}</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={stats.charts?.emp_by_dept || []} margin={{ top: 10, right: 10, left: -20, bottom: 40 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="dept" tick={{ fontSize: 10, fill: '#475569' }} axisLine={false} tickLine={false} angle={-30} textAnchor="end" interval={0} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip content={<CustomTooltip suffix={t('dashboard.employee_unit')} locale={locale} />} />
              <Bar dataKey="count" name={t('dashboard.employees_unit')} radius={[6, 6, 0, 0]} maxBarSize={36}>
                {(stats.charts?.emp_by_dept || []).map((_, i) => (
                  <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Alerts + Inventory */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
          className="col-span-12 lg:col-span-6 space-y-4">

          {/* Inventory */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-slate-800 text-sm">{t('dashboard.inventory_title')}</h3>
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${
                stats.inventory?.low_stock_items > 0 ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'
              }`}>
                {stats.inventory?.low_stock_items > 0 ? `${stats.inventory.low_stock_items} ${t('dashboard.low_stock')}` : t('dashboard.stock_good')}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-50 rounded-xl p-3 text-center">
                <div className="text-2xl font-bold text-slate-800">{stats.inventory?.total_products || 0}</div>
                <div className="text-[11px] text-slate-500 font-medium">{t('dashboard.total_products')}</div>
              </div>
              <div className="bg-slate-50 rounded-xl p-3 text-center">
                <div className="text-2xl font-bold text-slate-800">{parseInt(stats.inventory?.total_quantity || 0).toLocaleString(locale)}</div>
                <div className="text-[11px] text-slate-500 font-medium">{t('dashboard.total_quantity')}</div>
              </div>
            </div>
          </div>

          {/* Warranty Expiring */}
          {stats.charts?.warranty_expiring?.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <h3 className="font-semibold text-slate-800 text-sm mb-3 flex items-center gap-2">
                <I.Shield className="w-4 h-4 text-amber-500" /> {t('dashboard.warranty_expiring')}
              </h3>
              <div className="space-y-2">
                {stats.charts.warranty_expiring.map(d => (
                  <div key={d.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-800 truncate">{d.name}</div>
                      <div className="text-[10px] text-slate-400">{d.asset_tag} · {d.device_type}</div>
                    </div>
                    <span className={`text-[11px] font-bold px-2.5 py-1 rounded-lg whitespace-nowrap ${
                      d.days_left <= 7 ? 'bg-red-50 text-red-600 ring-1 ring-red-200' :
                      d.days_left <= 30 ? 'bg-amber-50 text-amber-600 ring-1 ring-amber-200' :
                      'bg-yellow-50 text-yellow-700 ring-1 ring-yellow-200'
                    }`}>
                      {d.days_left} {t('dashboard.days')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </motion.div>

        {/* ═══════════════ RECENT TICKETS ═══════════════ */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }}
          className="col-span-12 lg:col-span-6 bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-800 text-sm flex items-center gap-2">
              <I.Ticket className="w-4 h-4 text-violet-500" /> {t('dashboard.recent_tickets')}
            </h3>
            <div className="flex items-center gap-3">
              {stats.tickets?.avg_resolution_hours > 0 && (
                <span className="text-[11px] text-slate-500 flex items-center gap-1">
                  <I.Clock className="w-3 h-3" /> {t('dashboard.avg_resolution')}: {stats.tickets.avg_resolution_hours} {t('dashboard.hours')}
                </span>
              )}
              <button onClick={() => navigate('/tickets')} className="text-xs text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-1">
                {t('dashboard.view_all')} <I.External className="w-3 h-3" />
              </button>
            </div>
          </div>
          <div className="space-y-2">
            {stats.tickets?.recent?.length > 0 ? stats.tickets.recent.map(tk => {
              const statusMap = {
                new: { label: t('dashboard.status_new'), bg: 'bg-blue-50 text-blue-700' },
                open: { label: t('dashboard.status_open'), bg: 'bg-amber-50 text-amber-700' },
                in_progress: { label: t('dashboard.tickets_in_progress'), bg: 'bg-indigo-50 text-indigo-700' },
                resolved: { label: t('dashboard.tickets_resolved'), bg: 'bg-emerald-50 text-emerald-700' },
                closed: { label: t('dashboard.status_closed'), bg: 'bg-slate-100 text-slate-600' },
              };
              const priorityMap = {
                urgent: { color: 'text-red-500' },
                high: { color: 'text-orange-500' },
                medium: { color: 'text-amber-500' },
                low: { color: 'text-slate-400' },
              };
              const s = statusMap[tk.status] || { label: tk.status, bg: 'bg-slate-50 text-slate-600' };
              const pr = priorityMap[tk.priority] || { color: 'text-slate-400' };
              return (
                <div key={tk.id} onClick={() => navigate('/tickets')} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer group">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`text-xs font-mono font-bold ${pr.color}`}>#{tk.ticket_number}</span>
                    <span className="text-xs font-medium text-slate-700 truncate max-w-[200px]">{tk.title}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${s.bg}`}>{s.label}</span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(tk.created_at).toLocaleDateString(locale, { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                </div>
              );
            }) : (
              <p className="text-slate-400 text-xs text-center py-6">{t('dashboard.no_tickets')}</p>
            )}
          </div>
        </motion.div>

        {/* ═══════════════ SUB COST BREAKDOWN + TOP DEVICE DEPTS ═══════════════ */}
        {stats.charts?.sub_cost_breakdown?.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}
            className="col-span-12 lg:col-span-6 bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <h3 className="font-semibold text-slate-800 text-sm mb-1 flex items-center gap-2">
              <I.Wallet className="w-4 h-4 text-rose-500" /> {t('dashboard.sub_cost_breakdown')}
            </h3>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={stats.charts.sub_cost_breakdown.map((s, i) => ({ name: s.name, value: parseFloat(s.total_cost), fill: PIE_COLORS[i % PIE_COLORS.length] }))}
                  cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value" strokeWidth={0}>
                  {stats.charts.sub_cost_breakdown.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip suffix={t('dashboard.egp')} locale={locale} />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 justify-center mt-2">
              {stats.charts.sub_cost_breakdown.slice(0, 6).map((s, i) => (
                <div key={i} className="flex items-center gap-1.5 text-xs text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                  {s.name} ({parseFloat(s.total_cost).toLocaleString(locale)} {t('dashboard.egp')})
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {stats.charts?.top_device_depts?.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.65 }}
            className="col-span-12 lg:col-span-6 bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <h3 className="font-semibold text-slate-800 text-sm mb-1 flex items-center gap-2">
              <I.Dept className="w-4 h-4 text-indigo-500" /> {t('dashboard.top_depts')}
            </h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={stats.charts.top_device_depts} layout="vertical" margin={{ top: 5, right: 30, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <YAxis type="category" dataKey="dept" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} width={100} />
                <Tooltip content={<CustomTooltip suffix={t('dashboard.device_unit')} locale={locale} />} />
                <Bar dataKey="device_count" name={t('dashboard.devices_count')} radius={[0, 6, 6, 0]} maxBarSize={24}>
                  {stats.charts.top_device_depts.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </motion.div>
        )}

      </div>

      {/* ═══════════════ REPORTS MODAL ═══════════════ */}
      <AnimatePresence>
        {isReportsModalOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl p-6 max-w-lg w-full shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="flex justify-between items-center mb-5">
                <h2 className="text-lg font-bold text-slate-900">{t('dashboard.reports_available')}</h2>
                <button onClick={() => setIsReportsModalOpen(false)}
                  className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors text-slate-400 hover:text-slate-600">
                  <I.Close className="w-5 h-5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { title: t('dashboard.report_inventory'), desc: t('dashboard.report_inventory_desc'), icon: I.Box, color: 'indigo', path: '/inventory-report' },
                  { title: t('dashboard.report_devices'), desc: t('dashboard.report_devices_desc'), icon: I.Devices, color: 'cyan', path: '/devices' },
                  { title: t('dashboard.report_employees'), desc: t('dashboard.report_employees_desc'), icon: I.Users, color: 'emerald', path: '/employees' },
                  { title: t('dashboard.report_assignments'), desc: t('dashboard.report_assignments_desc'), icon: I.Report, color: 'amber', path: '/assignments' },
                  { title: t('dashboard.report_maintenance'), desc: t('dashboard.report_maintenance_desc'), icon: I.Wrench, color: 'rose', path: '/maintenance' },
                  { title: t('dashboard.report_departments'), desc: t('dashboard.report_departments_desc'), icon: I.Dept, color: 'violet', path: '/departments' },
                ].map(r => {
                  const colorMap = {
                    indigo: 'bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white',
                    cyan: 'bg-cyan-50 text-cyan-600 group-hover:bg-cyan-600 group-hover:text-white',
                    emerald: 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white',
                    amber: 'bg-amber-50 text-amber-600 group-hover:bg-amber-600 group-hover:text-white',
                    rose: 'bg-rose-50 text-rose-600 group-hover:bg-rose-600 group-hover:text-white',
                    violet: 'bg-violet-50 text-violet-600 group-hover:bg-violet-600 group-hover:text-white',
                  };
                  return (
                    <button key={r.title} onClick={() => { setIsReportsModalOpen(false); navigate(r.path); }}
                      className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 hover:border-indigo-200 hover:shadow-sm transition-all text-start group">
                      <div className={`p-2.5 rounded-xl transition-colors ${colorMap[r.color]}`}>
                        <r.icon className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-slate-800 group-hover:text-indigo-600 transition-colors">{r.title}</div>
                        <div className="text-[11px] text-slate-400">{r.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

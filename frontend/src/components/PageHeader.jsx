import { useLang } from '../contexts/LanguageContext';
import { motion } from 'framer-motion';
import { useLocation } from 'react-router-dom';

/* ─────────────── route → section mapping ─────────────── */
const SECTIONS = {
  '/dashboard':              'dashboard',
  '/devices':                'assets',
  '/assignments':            'assets',
  '/maintenance':            'assets',
  '/maintenance-schedules':  'assets',
  '/departments':            'assets',
  '/employees':              'assets',
  '/products':               'inventory',
  '/categories':             'inventory',
  '/inventory':              'inventory',
  '/accessory-stock':        'inventory',
  '/it/subscriptions':       'it',
  '/it/servers':             'it',
  '/it/password-vault':      'it',
  '/it/network-ips':         'it',
  '/it/email-accounts':      'it',
  '/it/user-guides':         'it',
  '/it/proxmox':             'monitoring',
  '/wireless':               'monitoring',
  '/email-broadcast':        'it',
  '/licenses':               'it',
  '/vendors':                'it',
  '/tickets':                'other',
  '/tasks':                  'other',
  '/activity-logs':          'other',
  '/settings':               'other',
  '/users':                  'other',
  '/active-directory':       'it',
  '/ad-computers':           'it',
  '/attendance':             'assets',
  '/voip':                   'it',
  '/print-management':       'monitoring',
  '/switches':               'monitoring',
  '/onboarding':             'assets',
};

const SECTION_META = {
  dashboard: {
    gradient: 'from-indigo-600 via-blue-600 to-cyan-500',
    glow: 'shadow-indigo-500/20',
    bg: 'bg-indigo-500/8',
    text: 'text-indigo-700',
    border: 'border-indigo-200/60',
    dot: 'bg-indigo-500',
    iconBg: 'from-indigo-500 to-blue-600',
    ring: 'ring-indigo-500/20',
    orbA: 'bg-indigo-400/15',
    orbB: 'bg-blue-400/10',
  },
  assets: {
    gradient: 'from-emerald-600 via-teal-500 to-cyan-400',
    glow: 'shadow-emerald-500/20',
    bg: 'bg-emerald-500/8',
    text: 'text-emerald-700',
    border: 'border-emerald-200/60',
    dot: 'bg-emerald-500',
    iconBg: 'from-emerald-500 to-teal-600',
    ring: 'ring-emerald-500/20',
    orbA: 'bg-emerald-400/15',
    orbB: 'bg-teal-400/10',
  },
  inventory: {
    gradient: 'from-amber-500 via-orange-500 to-rose-400',
    glow: 'shadow-amber-500/20',
    bg: 'bg-amber-500/8',
    text: 'text-amber-700',
    border: 'border-amber-200/60',
    dot: 'bg-amber-500',
    iconBg: 'from-amber-500 to-orange-600',
    ring: 'ring-amber-500/20',
    orbA: 'bg-amber-400/15',
    orbB: 'bg-orange-400/10',
  },
  it: {
    gradient: 'from-violet-600 via-purple-500 to-fuchsia-400',
    glow: 'shadow-violet-500/20',
    bg: 'bg-violet-500/8',
    text: 'text-violet-700',
    border: 'border-violet-200/60',
    dot: 'bg-violet-500',
    iconBg: 'from-violet-500 to-purple-600',
    ring: 'ring-violet-500/20',
    orbA: 'bg-violet-400/15',
    orbB: 'bg-purple-400/10',
  },
  monitoring: {
    gradient: 'from-teal-600 via-emerald-600 to-green-500',
    glow: 'shadow-teal-500/20',
    bg: 'bg-teal-500/8',
    text: 'text-teal-700',
    border: 'border-teal-200/60',
    dot: 'bg-teal-500',
    iconBg: 'from-teal-500 to-emerald-600',
    ring: 'ring-teal-500/20',
    orbA: 'bg-teal-400/15',
    orbB: 'bg-emerald-400/10',
  },
  other: {
    gradient: 'from-slate-600 via-gray-500 to-zinc-400',
    glow: 'shadow-slate-500/15',
    bg: 'bg-slate-500/8',
    text: 'text-slate-600',
    border: 'border-slate-200/60',
    dot: 'bg-slate-500',
    iconBg: 'from-slate-500 to-gray-600',
    ring: 'ring-slate-500/20',
    orbA: 'bg-slate-400/15',
    orbB: 'bg-gray-400/10',
  },
};

const SECTION_LABELS = {
  dashboard: { en: 'Dashboard',        ar: 'لوحة التحكم' },
  assets:    { en: 'Asset Management',  ar: 'إدارة الأصول' },
  inventory: { en: 'Inventory',         ar: 'المخزون' },
  it:        { en: 'IT Management',     ar: 'إدارة IT' },
  monitoring:{ en: 'Monitoring',        ar: 'المراقبة' },
  other:     { en: 'System',            ar: 'النظام' },
};

/**
 * PageHeader — premium unified header for all pages
 *
 * @param {string}    title    – translated page title
 * @param {string}    subtitle – translated page subtitle / description
 * @param {ReactNode} icon     – optional icon element (24×24)
 * @param {ReactNode} children – action buttons (right side)
 */
export default function PageHeader({ title, subtitle, icon, children }) {
  const { lang } = useLang();
  const { pathname } = useLocation();

  const sectionKey   = SECTIONS[pathname] || 'other';
  const meta         = SECTION_META[sectionKey];
  const sectionLabel = SECTION_LABELS[sectionKey]?.[lang] || SECTION_LABELS.other[lang];
  const isRTL        = lang === 'ar';

  const now = new Date();
  const dateStr = now.toLocaleDateString(isRTL ? 'ar-EG' : 'en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="mb-8"
    >
      <div className={`relative rounded-2xl border ${meta.border} bg-white shadow-lg ${meta.glow}`}>

        {/* ── Decorative orbs (clipped to their own container) ── */}
        <div className="absolute inset-0 rounded-2xl overflow-hidden pointer-events-none">
          <div className={`absolute ${isRTL ? '-left-16' : '-right-16'} -top-16 w-56 h-56 rounded-full ${meta.orbA} blur-3xl`} />
          <div className={`absolute ${isRTL ? '-right-8' : '-left-8'} -bottom-12 w-40 h-40 rounded-full ${meta.orbB} blur-2xl`} />
        </div>

        {/* ── Top gradient strip ── */}
        <div className={`h-1 bg-gradient-to-r ${meta.gradient} rounded-t-2xl`} />

        {/* ── Content ── */}
        <div className="relative px-6 py-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">

            {/* ── Left: Info ── */}
            <div className="flex items-center gap-4 min-w-0">

              {/* Icon box with glow ring */}
              {icon && (
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.15, duration: 0.35 }}
                  className={`hidden sm:flex shrink-0 w-14 h-14 rounded-2xl bg-gradient-to-br ${meta.iconBg} items-center justify-center text-white shadow-xl ${meta.glow} ring-4 ${meta.ring}`}
                >
                  {icon}
                </motion.div>
              )}

              <div className="min-w-0 space-y-1.5">
                {/* Breadcrumb row */}
                <div className="flex items-center gap-2">
                  <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${meta.text} ${meta.bg} px-2.5 py-1 rounded-lg`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${meta.dot} animate-pulse`} />
                    {sectionLabel}
                  </span>
                  <svg className={`w-3.5 h-3.5 text-slate-300 ${isRTL ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                  </svg>
                  <span className="text-[11px] font-semibold text-slate-400 truncate">{title}</span>
                </div>

                {/* Title */}
                <h1 className="text-2xl sm:text-[1.65rem] font-extrabold text-slate-800 tracking-tight leading-none">
                  {title}
                </h1>

                {/* Subtitle + date */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  {subtitle && (
                    <p className="text-[13px] text-slate-500 font-medium leading-snug">{subtitle}</p>
                  )}
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
                    <div className={`w-1 h-1 rounded-full ${meta.dot} opacity-40`} />
                    <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    {dateStr}
                  </div>
                </div>
              </div>
            </div>

            {/* ── Right: Action buttons ── */}
            {children && (
              <motion.div
                initial={{ opacity: 0, x: isRTL ? -12 : 12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2, duration: 0.35 }}
                className="flex flex-wrap items-center gap-2.5 shrink-0"
              >
                {children}
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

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
  '/it/proxmox':             'it',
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
  '/onboarding':             'assets',
};

const SECTION_META = {
  dashboard:  { gradient: 'from-indigo-500 to-blue-600',    bg: 'bg-indigo-50',  text: 'text-indigo-600',  border: 'border-indigo-200', dot: 'bg-indigo-500' },
  assets:     { gradient: 'from-emerald-500 to-teal-600',   bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-200', dot: 'bg-emerald-500' },
  inventory:  { gradient: 'from-amber-500 to-orange-600',   bg: 'bg-amber-50',   text: 'text-amber-600',   border: 'border-amber-200', dot: 'bg-amber-500' },
  it:         { gradient: 'from-violet-500 to-purple-600',   bg: 'bg-violet-50',  text: 'text-violet-600',  border: 'border-violet-200', dot: 'bg-violet-500' },
  other:      { gradient: 'from-slate-500 to-gray-600',      bg: 'bg-slate-50',   text: 'text-slate-600',   border: 'border-slate-200', dot: 'bg-slate-500' },
};

const SECTION_LABELS = {
  dashboard:  { en: 'Dashboard',        ar: 'لوحة التحكم' },
  assets:     { en: 'Asset Management',  ar: 'إدارة الأصول' },
  inventory:  { en: 'Inventory',         ar: 'المخزون' },
  it:         { en: 'IT Management',     ar: 'إدارة IT' },
  other:      { en: 'System',            ar: 'النظام' },
};

/* ─────────────── Chevron separator ─────────────── */
const Chevron = ({ className }) => (
  <svg className={`w-4 h-4 ${className || ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
  </svg>
);

/* ─────────────── Calendar icon ─────────────── */
const CalendarIcon = () => (
  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
  </svg>
);

/**
 * PageHeader — unified professional header for all pages
 *
 * @param {string}    title    – translated page title
 * @param {string}    subtitle – translated page subtitle / description
 * @param {ReactNode} icon     – optional icon element (24×24)
 * @param {ReactNode} children – action buttons (right side)
 */
export default function PageHeader({ title, subtitle, icon, children }) {
  const { lang } = useLang();
  const { pathname } = useLocation();

  const sectionKey = SECTIONS[pathname] || 'other';
  const meta       = SECTION_META[sectionKey];
  const sectionLabel = SECTION_LABELS[sectionKey]?.[lang] || SECTION_LABELS.other[lang];

  const now = new Date();
  const dateStr = now.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="mb-6"
    >
      {/* ── Glass card ── */}
      <div className="relative overflow-hidden bg-white/80 backdrop-blur-sm rounded-2xl border border-slate-200/60 shadow-sm">
        {/* Gradient accent bar */}
        <div className={`absolute top-0 ${lang === 'ar' ? 'right-0' : 'left-0'} w-1 h-full bg-gradient-to-b ${meta.gradient} rounded-full`} />

        <div className={`${lang === 'ar' ? 'pr-5 pl-5' : 'pl-5 pr-5'} py-4`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {/* Left — Info */}
            <div className="flex items-start gap-4 min-w-0">
              {/* Icon box */}
              {icon && (
                <div className={`hidden sm:flex shrink-0 w-12 h-12 rounded-xl bg-gradient-to-br ${meta.gradient} items-center justify-center text-white shadow-lg shadow-${sectionKey === 'assets' ? 'emerald' : sectionKey === 'it' ? 'violet' : sectionKey === 'inventory' ? 'amber' : 'indigo'}-500/20`}>
                  {icon}
                </div>
              )}

              <div className="min-w-0">
                {/* Breadcrumb */}
                <div className="flex items-center gap-1.5 mb-1.5">
                  <span className={`inline-flex items-center gap-1 text-xs font-semibold ${meta.text} ${meta.bg} px-2 py-0.5 rounded-full ${meta.border} border`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                    {sectionLabel}
                  </span>
                  <Chevron className={`text-slate-300 ${lang === 'ar' ? 'rotate-180' : ''}`} />
                  <span className="text-xs font-medium text-slate-400 truncate">{title}</span>
                </div>

                {/* Title */}
                <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight leading-tight truncate">
                  {title}
                </h1>

                {/* Subtitle + Date row */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1">
                  {subtitle && (
                    <p className="text-sm text-slate-500 font-medium">{subtitle}</p>
                  )}
                  <span className="hidden sm:inline text-slate-300">|</span>
                  <span className="flex items-center gap-1 text-[11px] text-slate-400 font-medium">
                    <CalendarIcon />
                    {dateStr}
                  </span>
                </div>
              </div>
            </div>

            {/* Right — Action buttons */}
            {children && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {children}
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

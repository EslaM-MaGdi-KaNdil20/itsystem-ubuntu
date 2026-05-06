import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../contexts/ThemeContext';
import { apiGet } from '../utils/api';

/* ─── type config ─── */
const TYPE_CONFIG = {
  tickets: {
    label: 'تذاكر الدعم',
    color: 'text-violet-500',
    bg: 'bg-violet-500/10',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
        <path d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z"/>
      </svg>
    ),
    getTitle: (r) => `#${r.ticket_number} — ${r.title}`,
    getSub:   (r) => `${r.priority || ''} · ${r.status || ''}`,
    getUrl:   (r) => `/tickets`,
  },
  employees: {
    label: 'الموظفين',
    color: 'text-sky-500',
    bg: 'bg-sky-500/10',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
        <path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/>
      </svg>
    ),
    getTitle: (r) => r.full_name,
    getSub:   (r) => [r.job_title, r.department].filter(Boolean).join(' · '),
    getUrl:   (r) => `/employees/${r.id}`,
  },
  devices: {
    label: 'الأجهزة',
    color: 'text-emerald-500',
    bg: 'bg-emerald-500/10',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
        <rect x="2" y="3" width="20" height="14" rx="2"/>
        <path d="M8 21h8M12 17v4"/>
      </svg>
    ),
    getTitle: (r) => `${r.brand || ''} ${r.model || ''}`.trim() || r.asset_tag,
    getSub:   (r) => [r.device_type_ar || r.device_type, r.asset_tag, r.serial_number].filter(Boolean).join(' · '),
    getUrl:   (r) => `/device/${r.id}`,
  },
  licenses: {
    label: 'الليسنزات',
    color: 'text-rose-500',
    bg: 'bg-rose-500/10',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
        <path d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"/>
      </svg>
    ),
    getTitle: (r) => r.name,
    getSub:   (r) => [r.vendor, r.type].filter(Boolean).join(' · '),
    getUrl:   () => `/licenses`,
  },
  tasks: {
    label: 'المهام',
    color: 'text-amber-500',
    bg: 'bg-amber-500/10',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
        <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"/>
      </svg>
    ),
    getTitle: (r) => r.title,
    getSub:   (r) => [r.priority, r.status].filter(Boolean).join(' · '),
    getUrl:   () => `/tasks`,
  },
};

const TOTAL_TYPES = Object.keys(TYPE_CONFIG);

function useDebounce(value, delay) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default function GlobalSearch({ darkMode: dmProp }) {
  const { darkMode: dmCtx } = useTheme();
  const dark = dmProp !== undefined ? dmProp : dmCtx;
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({});
  const [loading, setLoading] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  const debouncedQ = useDebounce(query, 280);

  /* ─── Keyboard shortcut: Ctrl+K / Cmd+K ─── */
  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setOpen(true);
      }
      if (e.key === 'Escape') {
        setOpen(false);
        setQuery('');
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  /* ─── Auto-focus when opened ─── */
  useEffect(() => {
    if (open) {
      setActiveIdx(-1);
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery('');
      setResults({});
    }
  }, [open]);

  /* ─── Search ─── */
  useEffect(() => {
    if (!debouncedQ || debouncedQ.length < 2) { setResults({}); return; }
    let cancelled = false;
    setLoading(true);
    apiGet(`/search?q=${encodeURIComponent(debouncedQ)}`)
      .then(data => { if (!cancelled) setResults(data || {}); })
      .catch(() => { if (!cancelled) setResults({}); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [debouncedQ]);

  /* ─── Flat list for keyboard nav ─── */
  const flatItems = TOTAL_TYPES.flatMap(type =>
    (results[type] || []).map(r => ({ type, r }))
  );

  /* ─── Keyboard nav inside results ─── */
  const handleKey = (e) => {
    if (!flatItems.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx(i => Math.min(i + 1, flatItems.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx(i => Math.max(i - 1, -1));
    } else if (e.key === 'Enter' && activeIdx >= 0) {
      e.preventDefault();
      const { type, r } = flatItems[activeIdx];
      goTo(type, r);
    }
  };

  const goTo = useCallback((type, r) => {
    const url = TYPE_CONFIG[type].getUrl(r);
    setOpen(false);
    setQuery('');
    navigate(url);
  }, [navigate]);

  const hasResults = TOTAL_TYPES.some(t => (results[t] || []).length > 0);
  let globalIdx = -1;

  return (
    <>
      {/* ─── Trigger button in topbar ─── */}
      <button
        onClick={() => setOpen(true)}
        className={`group flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-all duration-200 ${
          dark
            ? 'bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-700/80 ring-1 ring-slate-700/50'
            : 'bg-slate-50 text-slate-400 hover:text-slate-700 hover:bg-slate-100 ring-1 ring-slate-200/60'
        }`}
        title="بحث شامل (Ctrl+K)"
      >
        <svg className="w-[15px] h-[15px] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
        </svg>
        <span className="hidden sm:inline">بحث…</span>
        <kbd className={`hidden sm:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
          dark ? 'bg-slate-700 text-slate-400' : 'bg-white text-slate-400 ring-1 ring-slate-200'
        }`}>⌘K</kbd>
      </button>

      {/* ─── Overlay ─── */}
      <AnimatePresence>
        {open && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="fixed inset-0 z-[200] bg-slate-900/60 backdrop-blur-sm"
              onClick={() => setOpen(false)}
            />

            {/* Panel */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: -12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -12 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className={`fixed top-[10vh] left-1/2 -translate-x-1/2 z-[201] w-full max-w-2xl mx-4 rounded-2xl shadow-2xl border overflow-hidden ${
                dark ? 'bg-slate-900 border-slate-700/60' : 'bg-white border-slate-200/80'
              }`}
              dir="rtl"
            >
              {/* Search input */}
              <div className={`flex items-center gap-3 px-4 py-3.5 border-b ${dark ? 'border-slate-700/60' : 'border-slate-100'}`}>
                <svg className={`w-5 h-5 flex-shrink-0 ${loading ? 'animate-spin text-indigo-500' : dark ? 'text-slate-500' : 'text-slate-400'}`}
                  fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {loading
                    ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                    : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
                  }
                </svg>
                <input
                  ref={inputRef}
                  value={query}
                  onChange={e => { setQuery(e.target.value); setActiveIdx(-1); }}
                  onKeyDown={handleKey}
                  placeholder="ابحث في التذاكر، الموظفين، الأجهزة، الليسنزات…"
                  className={`flex-1 bg-transparent outline-none text-sm font-medium placeholder:text-slate-400 ${
                    dark ? 'text-slate-100' : 'text-slate-800'
                  }`}
                />
                {query && (
                  <button onClick={() => { setQuery(''); setResults({}); inputRef.current?.focus(); }}
                    className={`p-1 rounded-lg ${dark ? 'hover:bg-slate-700 text-slate-500' : 'hover:bg-slate-100 text-slate-400'}`}>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/>
                    </svg>
                  </button>
                )}
                <kbd className={`hidden sm:inline-flex flex-shrink-0 items-center gap-0.5 px-2 py-1 rounded-lg text-[11px] font-mono ${
                  dark ? 'bg-slate-800 text-slate-500 ring-1 ring-slate-700' : 'bg-slate-50 text-slate-400 ring-1 ring-slate-200'
                }`}>Esc</kbd>
              </div>

              {/* Results */}
              <div ref={listRef} className="max-h-[55vh] overflow-y-auto">
                {!query || query.length < 2 ? (
                  <div className={`flex flex-col items-center justify-center py-12 gap-2 ${dark ? 'text-slate-600' : 'text-slate-300'}`}>
                    <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
                    </svg>
                    <p className="text-sm font-medium">ابدأ الكتابة للبحث…</p>
                    <p className={`text-xs ${dark ? 'text-slate-700' : 'text-slate-400'}`}>يبحث في التذاكر · الموظفين · الأجهزة · الليسنزات · المهام</p>
                  </div>
                ) : loading && !hasResults ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="w-8 h-8 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin"/>
                  </div>
                ) : hasResults ? (
                  <div className="p-2">
                    {TOTAL_TYPES.map(type => {
                      const rows = results[type] || [];
                      if (!rows.length) return null;
                      const cfg = TYPE_CONFIG[type];
                      return (
                        <div key={type} className="mb-2">
                          {/* Section header */}
                          <div className={`flex items-center gap-2 px-3 py-1.5 mb-0.5`}>
                            <span className={`${cfg.color} ${cfg.bg} p-1 rounded-md`}>{cfg.icon}</span>
                            <span className={`text-[11px] font-bold uppercase tracking-widest ${dark ? 'text-slate-500' : 'text-slate-400'}`}>{cfg.label}</span>
                          </div>
                          {rows.map(r => {
                            globalIdx++;
                            const idx = globalIdx;
                            const isActive = activeIdx === idx;
                            return (
                              <button
                                key={r.id}
                                onClick={() => goTo(type, r)}
                                onMouseEnter={() => setActiveIdx(idx)}
                                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-right transition-colors ${
                                  isActive
                                    ? dark ? 'bg-indigo-500/15 ring-1 ring-indigo-500/30' : 'bg-indigo-50 ring-1 ring-indigo-200'
                                    : dark ? 'hover:bg-slate-800/60' : 'hover:bg-slate-50'
                                }`}
                              >
                                <span className={`flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-xl ${cfg.bg} ${cfg.color}`}>
                                  {cfg.icon}
                                </span>
                                <div className="flex-1 min-w-0 text-right">
                                  <p className={`text-sm font-semibold truncate ${dark ? 'text-slate-100' : 'text-slate-800'}`}>
                                    {cfg.getTitle(r)}
                                  </p>
                                  {cfg.getSub(r) && (
                                    <p className={`text-xs truncate ${dark ? 'text-slate-500' : 'text-slate-400'}`}>
                                      {cfg.getSub(r)}
                                    </p>
                                  )}
                                </div>
                                <svg className={`w-4 h-4 flex-shrink-0 ${dark ? 'text-slate-600' : 'text-slate-300'}`}
                                  fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/>
                                </svg>
                              </button>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className={`flex flex-col items-center justify-center py-12 gap-2 ${dark ? 'text-slate-600' : 'text-slate-300'}`}>
                    <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                    </svg>
                    <p className="text-sm font-medium">لا توجد نتائج لـ "{query}"</p>
                  </div>
                )}
              </div>

              {/* Footer */}
              {hasResults && (
                <div className={`flex items-center justify-between px-4 py-2.5 border-t text-[11px] ${
                  dark ? 'border-slate-700/60 text-slate-600' : 'border-slate-100 text-slate-400'
                }`}>
                  <span>{TOTAL_TYPES.reduce((s, t) => s + (results[t]?.length || 0), 0)} نتيجة</span>
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <kbd className={`px-1.5 py-0.5 rounded font-mono ${dark ? 'bg-slate-800 text-slate-500' : 'bg-slate-100 text-slate-500'}`}>↑↓</kbd>
                      تنقل
                    </span>
                    <span className="flex items-center gap-1">
                      <kbd className={`px-1.5 py-0.5 rounded font-mono ${dark ? 'bg-slate-800 text-slate-500' : 'bg-slate-100 text-slate-500'}`}>↵</kbd>
                      فتح
                    </span>
                    <span className="flex items-center gap-1">
                      <kbd className={`px-1.5 py-0.5 rounded font-mono ${dark ? 'bg-slate-800 text-slate-500' : 'bg-slate-100 text-slate-500'}`}>Esc</kbd>
                      إغلاق
                    </span>
                  </div>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

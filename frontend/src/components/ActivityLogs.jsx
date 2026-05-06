import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useApiQuery } from '../hooks/useApi';
import { useTheme } from '../contexts/ThemeContext';

const ACTION_CFG = {
  create:   { label:'إنشاء',     bg:'bg-emerald-500/10', text:'text-emerald-600 dark:text-emerald-400', dot:'bg-emerald-500', icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="w-3.5 h-3.5"><path d="M12 5v14m-7-7h14"/></svg> },
  update:   { label:'تعديل',     bg:'bg-blue-500/10',    text:'text-blue-600 dark:text-blue-400',       dot:'bg-blue-500',   icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="w-3.5 h-3.5"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg> },
  delete:   { label:'حذف',       bg:'bg-rose-500/10',    text:'text-rose-600 dark:text-rose-400',       dot:'bg-rose-500',   icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="w-3.5 h-3.5"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg> },
  view:     { label:'عرض',       bg:'bg-slate-500/10',   text:'text-slate-500 dark:text-slate-400',     dot:'bg-slate-400',  icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="w-3.5 h-3.5"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg> },
  export:   { label:'تصدير',     bg:'bg-violet-500/10',  text:'text-violet-600 dark:text-violet-400',   dot:'bg-violet-500', icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="w-3.5 h-3.5"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg> },
  import:   { label:'استيراد',   bg:'bg-amber-500/10',   text:'text-amber-600 dark:text-amber-400',     dot:'bg-amber-500',  icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="w-3.5 h-3.5"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12"/></svg> },
  login:    { label:'دخول',      bg:'bg-indigo-500/10',  text:'text-indigo-600 dark:text-indigo-400',   dot:'bg-indigo-500', icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="w-3.5 h-3.5"><path d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l5-5-5-5M15 12H3"/></svg> },
  logout:   { label:'خروج',      bg:'bg-slate-500/10',   text:'text-slate-500 dark:text-slate-400',     dot:'bg-slate-400',  icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="w-3.5 h-3.5"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/></svg> },
  assign:   { label:'تعيين',     bg:'bg-teal-500/10',    text:'text-teal-600 dark:text-teal-400',       dot:'bg-teal-500',   icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="w-3.5 h-3.5"><path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/></svg> },
  unassign: { label:'إلغاء تعيين', bg:'bg-orange-500/10', text:'text-orange-600 dark:text-orange-400', dot:'bg-orange-500', icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="w-3.5 h-3.5"><path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="17" y1="11" x2="23" y2="17"/><line x1="23" y1="11" x2="17" y2="17"/></svg> },
};

const ENTITY_LABELS = {
  device:'جهاز', employee:'موظف', department:'قسم', maintenance:'صيانة',
  subscription:'اشتراك', server:'سيرفر', product:'منتج', inventory:'مخزون',
  password:'كلمة مرور', network_ip:'عنوان IP', email_account:'حساب إيميل',
  user:'مستخدم', assignment:'تعيين', accessory:'ملحق', category:'تصنيف',
  activity_log:'سجل نشاط',
};

function getRelative(dateStr) {
  const d = new Date(dateStr), now = new Date();
  const diff = now - d;
  const m = Math.floor(diff/60000), h = Math.floor(diff/3600000), days = Math.floor(diff/86400000);
  if (m < 1)  return 'الآن';
  if (m < 60) return `منذ ${m} د`;
  if (h < 24) return `منذ ${h} س`;
  if (days === 1) return 'أمس';
  if (days < 7)  return `منذ ${days} أيام`;
  return d.toLocaleDateString('ar-EG', { day:'numeric', month:'short', year:'numeric' });
}

function getDateGroup(dateStr) {
  const d = new Date(dateStr), now = new Date();
  const diff = Math.floor((now - d)/86400000);
  if (diff === 0) return 'اليوم';
  if (diff === 1) return 'أمس';
  if (diff < 7)  return `منذ ${diff} أيام`;
  return d.toLocaleDateString('ar-EG', { day:'numeric', month:'long', year:'numeric' });
}

function Spinner() {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-3">
      <div className="w-10 h-10 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin"/>
      <p className="text-sm text-slate-400">جاري التحميل…</p>
    </div>
  );
}

export default function ActivityLogs() {
  const { darkMode } = useTheme();
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({ search:'', action:'', entity_type:'', start_date:'', end_date:'' });
  const [pending, setPending] = useState({ search:'', action:'', entity_type:'', start_date:'', end_date:'' });

  const params = new URLSearchParams({ page, limit:40, ...Object.fromEntries(Object.entries(filters).filter(([,v])=>v)) }).toString();
  const { data: logsData, isLoading, refetch } = useApiQuery(['activity-logs', page, filters], `/activity-logs?${params}`);
  const { data: stats } = useApiQuery('activity-logs-stats', '/activity-logs/stats?days=30');

  const logs = logsData?.logs || [];
  const pagination = logsData?.pagination || { page:1, totalPages:1, totalItems:0 };

  const grouped = useMemo(() => {
    const map = new Map();
    logs.forEach(log => {
      const key = getDateGroup(log.created_at);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(log);
    });
    return [...map.entries()];
  }, [logs]);

  const actionStats = stats?.actionStats || [];
  const todayCount = stats?.dailyStats?.[0]?.count || 0;
  const hasActive = Object.values(filters).some(v=>v);

  const apply = () => { setFilters({...pending}); setPage(1); };
  const clear = () => { const e={search:'',action:'',entity_type:'',start_date:'',end_date:''}; setFilters(e); setPending(e); setPage(1); };

  return (
    <div dir="rtl" className={`min-h-screen p-6 ${darkMode?'bg-slate-950':'bg-slate-50/80'}`}>
      <div className="max-w-5xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/25">
              <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
            </div>
            <div>
              <h1 className={`text-xl font-extrabold ${darkMode?'text-slate-100':'text-slate-800'}`}>سجل النشاطات</h1>
              <p className="text-xs text-slate-400 mt-0.5">تتبع كل العمليات في النظام</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={()=>refetch()} className={`p-2 rounded-xl transition-all ${darkMode?'bg-slate-800 hover:bg-slate-700 text-slate-400':'bg-white border border-slate-200 hover:border-indigo-300 text-slate-500'}`}>
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M3 12a9 9 0 019-9 9.75 9.75 0 016.74 2.74L21 8M21 3v5h-5M21 12a9 9 0 01-9 9 9.75 9.75 0 01-6.74-2.74L3 16M3 21v-5h5"/></svg>
            </button>
            <button onClick={()=>setShowFilters(f=>!f)}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all ${showFilters||hasActive?'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20':darkMode?'bg-slate-800 text-slate-400':'bg-white border border-slate-200 text-slate-600 hover:border-indigo-300'}`}>
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
              فلترة {hasActive && <span className="w-2 h-2 rounded-full bg-amber-400"/>}
            </button>
          </div>
        </div>

        {/* Stats pills */}
        <div className="flex flex-wrap gap-2">
          {[
            { label:'اليوم', value:todayCount, bg:'bg-indigo-500/8 border-indigo-200 dark:border-indigo-800/40', dot:'bg-indigo-500', text:'text-indigo-600 dark:text-indigo-400' },
            ...['create','update','delete','login'].map(a=>{
              const cfg = ACTION_CFG[a];
              const found = actionStats.find(s=>s.action===a);
              return { label:cfg.label, value:found?.count||0, bg:`${cfg.bg} border-transparent`, dot:cfg.dot, text:cfg.text };
            }),
            { label:'إجمالي', value:pagination.totalItems, bg:'bg-slate-500/8 border-transparent', dot:'bg-slate-400', text:'text-slate-500' },
          ].map((p,i)=>(
            <div key={i} className={`flex items-center gap-2 px-3 py-2 rounded-xl border ${p.bg}`}>
              <span className={`w-2 h-2 rounded-full ${p.dot}`}/>
              <span className={`text-sm font-bold ${p.text}`}>{typeof p.value==='number'?p.value.toLocaleString():p.value}</span>
              <span className="text-xs text-slate-400">{p.label}</span>
            </div>
          ))}
        </div>

        {/* Filters */}
        <AnimatePresence>
          {showFilters && (
            <motion.div initial={{opacity:0,y:-8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}} transition={{duration:0.15}}
              className={`rounded-2xl border p-4 space-y-4 ${darkMode?'bg-slate-900 border-slate-700/60':'bg-white border-slate-200/80'}`}>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wide mb-1.5">بحث</label>
                  <input value={pending.search} onChange={e=>setPending(p=>({...p,search:e.target.value}))} placeholder="اسم المستخدم، الكيان…"
                    className={`w-full px-3 py-2 rounded-xl text-sm border outline-none focus:ring-2 focus:ring-indigo-500/30 ${darkMode?'bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-500':'bg-slate-50 border-slate-200'}`}/>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wide mb-1.5">نوع العملية</label>
                  <select value={pending.action} onChange={e=>setPending(p=>({...p,action:e.target.value}))}
                    className={`w-full px-3 py-2 rounded-xl text-sm border outline-none focus:ring-2 focus:ring-indigo-500/30 ${darkMode?'bg-slate-800 border-slate-700 text-slate-100':'bg-slate-50 border-slate-200'}`}>
                    <option value="">كل العمليات</option>
                    {Object.entries(ACTION_CFG).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wide mb-1.5">نوع الكيان</label>
                  <select value={pending.entity_type} onChange={e=>setPending(p=>({...p,entity_type:e.target.value}))}
                    className={`w-full px-3 py-2 rounded-xl text-sm border outline-none focus:ring-2 focus:ring-indigo-500/30 ${darkMode?'bg-slate-800 border-slate-700 text-slate-100':'bg-slate-50 border-slate-200'}`}>
                    <option value="">كل الكيانات</option>
                    {Object.entries(ENTITY_LABELS).map(([k,v])=><option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wide mb-1.5">من تاريخ</label>
                  <input type="date" value={pending.start_date} onChange={e=>setPending(p=>({...p,start_date:e.target.value}))}
                    className={`w-full px-3 py-2 rounded-xl text-sm border outline-none focus:ring-2 focus:ring-indigo-500/30 ${darkMode?'bg-slate-800 border-slate-700 text-slate-100':'bg-slate-50 border-slate-200'}`}/>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wide mb-1.5">إلى تاريخ</label>
                  <input type="date" value={pending.end_date} onChange={e=>setPending(p=>({...p,end_date:e.target.value}))}
                    className={`w-full px-3 py-2 rounded-xl text-sm border outline-none focus:ring-2 focus:ring-indigo-500/30 ${darkMode?'bg-slate-800 border-slate-700 text-slate-100':'bg-slate-50 border-slate-200'}`}/>
                </div>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button onClick={apply} className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-500 transition-colors">تطبيق</button>
                {hasActive && <button onClick={clear} className={`px-4 py-2 rounded-xl text-sm font-medium ${darkMode?'bg-slate-800 text-slate-400':'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>مسح الفلترة</button>}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Timeline */}
        {isLoading ? <Spinner/> : logs.length===0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3 text-slate-400">
            <svg className="w-14 h-14 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
            <p className="text-sm">لا توجد نشاطات</p>
          </div>
        ) : (
          <div className="space-y-6">
            {grouped.map(([dateLabel, entries]) => (
              <div key={dateLabel}>
                {/* Date separator */}
                <div className="flex items-center gap-3 mb-4">
                  <div className={`h-px flex-1 ${darkMode?'bg-slate-800':'bg-slate-200/80'}`}/>
                  <span className={`text-[11px] font-bold px-3 py-1.5 rounded-full border ${
                    dateLabel==='اليوم' ? 'bg-indigo-600 text-white border-indigo-500'
                    : darkMode ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-white text-slate-400 border-slate-200'
                  }`}>{dateLabel}</span>
                  <div className={`h-px flex-1 ${darkMode?'bg-slate-800':'bg-slate-200/80'}`}/>
                </div>

                {/* Entries */}
                <div className="relative">
                  <div className={`absolute top-0 bottom-0 w-px ${darkMode?'bg-slate-800':'bg-slate-200'}`} style={{right:'1.4rem'}}/>
                  <div className="space-y-1">
                    {entries.map((log, i) => {
                      const cfg = ACTION_CFG[log.action] || ACTION_CFG.view;
                      return (
                        <motion.div key={log.id} initial={{opacity:0,x:6}} animate={{opacity:1,x:0}} transition={{delay:i*0.02}}
                          className={`flex items-start gap-3 pr-10 pl-2 py-2.5 rounded-xl transition-colors ${darkMode?'hover:bg-slate-800/50':'hover:bg-white hover:shadow-sm'}`}>
                          {/* Node */}
                          <div className={`absolute flex items-center justify-center w-7 h-7 rounded-full border-2 z-10 ${cfg.bg} ${cfg.text} ${darkMode?'border-slate-950 bg-slate-900':'border-slate-50 bg-white'}`} style={{right:'0.75rem',top:'0.55rem'}}>
                            {cfg.icon}
                          </div>
                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                              <span className={`text-[11px] font-bold px-2 py-0.5 rounded-lg ${cfg.bg} ${cfg.text}`}>{cfg.label}</span>
                              {log.entity_type && (
                                <span className={`text-[11px] px-2 py-0.5 rounded-lg ${darkMode?'bg-slate-800 text-slate-400':'bg-slate-100 text-slate-500'}`}>
                                  {ENTITY_LABELS[log.entity_type]||log.entity_type}
                                </span>
                              )}
                              {log.entity_name && (
                                <span className={`text-xs font-semibold truncate max-w-[200px] ${darkMode?'text-slate-200':'text-slate-700'}`}>{log.entity_name}</span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="flex items-center gap-1 text-xs text-slate-400">
                                <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z"/></svg>
                                {log.user_name||'مجهول'}
                              </span>
                              {log.ip_address && (
                                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${darkMode?'bg-slate-800 text-slate-500':'bg-slate-100 text-slate-400'}`}>
                                  {log.ip_address.split(',')[0].trim()}
                                </span>
                              )}
                              {log.details && (
                                <span className="text-[11px] text-slate-400 truncate max-w-[240px]">
                                  {typeof log.details==='string'?log.details:JSON.stringify(log.details).substring(0,60)}
                                </span>
                              )}
                            </div>
                          </div>
                          {/* Time */}
                          <div className="flex-shrink-0 text-right">
                            <p className="text-[11px] text-slate-400 font-medium whitespace-nowrap">{getRelative(log.created_at)}</p>
                            <p className="text-[10px] text-slate-500 mt-0.5">{new Date(log.created_at).toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit'})}</p>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className={`flex items-center justify-between pt-4 border-t ${darkMode?'border-slate-800':'border-slate-200/80'}`}>
            <p className="text-xs text-slate-400">صفحة {pagination.page} من {pagination.totalPages} · {pagination.totalItems.toLocaleString()} سجل</p>
            <div className="flex items-center gap-1.5">
              <button disabled={page<=1} onClick={()=>setPage(p=>p-1)} className={`p-2 rounded-xl transition-all disabled:opacity-30 ${darkMode?'bg-slate-800 hover:bg-slate-700 text-slate-400':'bg-white border border-slate-200 hover:border-indigo-300 text-slate-500'}`}>
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M9 5l7 7-7 7"/></svg>
              </button>
              {Array.from({length:Math.min(5,pagination.totalPages)},(_,i)=>{
                const start=Math.max(1,Math.min(page-2,pagination.totalPages-4));
                const p=start+i;
                return (
                  <button key={p} onClick={()=>setPage(p)} className={`w-8 h-8 rounded-xl text-xs font-bold transition-all ${p===page?'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20':darkMode?'bg-slate-800 text-slate-400 hover:bg-slate-700':'bg-white border border-slate-200 text-slate-500 hover:border-indigo-300'}`}>{p}</button>
                );
              })}
              <button disabled={page>=pagination.totalPages} onClick={()=>setPage(p=>p+1)} className={`p-2 rounded-xl transition-all disabled:opacity-30 ${darkMode?'bg-slate-800 hover:bg-slate-700 text-slate-400':'bg-white border border-slate-200 hover:border-indigo-300 text-slate-500'}`}>
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M15 5l-7 7 7 7"/></svg>
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

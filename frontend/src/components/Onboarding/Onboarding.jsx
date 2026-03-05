import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';

const API = `${window.location.protocol}//${window.location.hostname}:3000/api`;
const hdr = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` });
const apiFetch = (url, opts = {}) => fetch(`${API}${url}`, { ...opts, headers: hdr() });

// ── Status config ─────────────────────────────────────────────
const STEP_STATUS = {
  completed: { label: 'تم',       bg: 'bg-emerald-500/10', text: 'text-emerald-600', dot: 'bg-emerald-500' },
  failed:    { label: 'فشل',      bg: 'bg-rose-500/10',    text: 'text-rose-600',    dot: 'bg-rose-500'    },
  manual:    { label: 'يدوي',     bg: 'bg-amber-500/10',   text: 'text-amber-600',   dot: 'bg-amber-500'   },
  skipped:   { label: 'متخطي',   bg: 'bg-slate-500/10',   text: 'text-slate-500',   dot: 'bg-slate-400'   },
  pending:   { label: 'معلق',     bg: 'bg-indigo-500/10',  text: 'text-indigo-600',  dot: 'bg-indigo-500'  },
};
const REQ_STATUS = {
  completed: { label: 'مكتمل',   color: 'bg-emerald-100 text-emerald-700 ring-emerald-500/30' },
  partial:   { label: 'جزئي',    color: 'bg-amber-100 text-amber-700 ring-amber-500/30' },
  failed:    { label: 'فشل',      color: 'bg-rose-100 text-rose-700 ring-rose-500/30' },
  pending:   { label: 'معلق',     color: 'bg-indigo-100 text-indigo-700 ring-indigo-500/30' },
};

// ── Shared UI Components ──────────────────────────────────────────
const InputField = ({ label, icon, renderRight, ...props }) => (
  <div className="relative group">
    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">{label}</label>
    <div className="relative flex items-center">
      {icon && (
        <div className="absolute left-3 text-slate-400 group-focus-within:text-indigo-500 transition-colors pointer-events-none">
          {icon}
        </div>
      )}
      <input
        {...props}
        className={`w-full bg-white border border-slate-200 text-slate-800 text-sm rounded-xl px-4 py-2.5 outline-none transition-all duration-300 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 placeholder-slate-300 shadow-sm hover:border-slate-300 ${icon ? 'pl-9' : ''} ${props.className || ''}`}
      />
      {renderRight && <div className="absolute right-3 top-1/2 -translate-y-1/2">{renderRight}</div>}
    </div>
  </div>
);

// ── Settings Form ─────────────────────────────────────────────────
function SettingsTab() {
  const [settings, setSettings] = useState([]);
  const [vals, setVals]         = useState({});
  const [saving, setSaving]     = useState(false);

  useEffect(() => {
    apiFetch('/onboarding/settings').then(r => r.json()).then(rows => {
      setSettings(rows);
      setVals(Object.fromEntries(rows.map(r => [r.key, r.value || ''])));
    });
  }, []);

  const save = async (category) => {
    setSaving(category);
    const subset = settings.filter(s => s.category === category).map(s => ({ key: s.key, value: vals[s.key] || '' }));
    try {
      await apiFetch('/onboarding/settings', { method: 'PUT', body: JSON.stringify({ settings: subset }) });
      toast.success('تم الحفظ بنجاح');
    } catch { toast.error('خطأ في الحفظ'); }
    setSaving(false);
  };

  const SECTIONS = [
    { key: 'email',   title: 'Email Format & Welcome',icon: '✉️', gradient: 'from-indigo-500/5 to-blue-500/5', border: 'border-indigo-200/60', text: 'text-indigo-700', btn: 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200' },
    { key: 'general', title: 'إعدادات عامة',          icon: '⚙️', gradient: 'from-slate-500/5 to-gray-500/5', border: 'border-slate-200/60', text: 'text-slate-700', btn: 'bg-slate-700 hover:bg-slate-800 shadow-slate-200'   },
  ];

  const cpanelConfigNote = (
    <div className="col-span-full rounded-3xl border border-sky-200/60 bg-gradient-to-br from-sky-500/5 to-cyan-500/5 p-6 flex items-start gap-5 shadow-xl shadow-slate-200/20">
      <div className="w-10 h-10 rounded-xl bg-white border border-sky-200/60 shadow-sm flex items-center justify-center text-xl flex-shrink-0">📧</div>
      <div>
        <h3 className="font-black text-sky-700 mb-1">cPanel / Email Server</h3>
        <p className="text-sm text-slate-600 leading-relaxed">
          إعدادات الـ cPanel (السيرفر، اليوزر، الـ API Token، والدومين) موجودة في صفحة
          <strong className="text-sky-600 mx-1">IT Management ← حسابات البريد ← إعدادات الاستضافة</strong>
          — الـ Onboarding بيستخدمها تلقائياً لإنشاء الإيميلات.
        </p>
        <a href="#" onClick={e => { e.preventDefault(); window.location.hash = '/it/email-accounts'; }}
          className="inline-flex items-center gap-2 mt-3 text-sm font-bold text-sky-700 hover:text-sky-900 transition-colors">
          ذهاب إلى إعدادات البريد →
        </a>
      </div>
    </div>
  );

  const adConfigNote = (
    <div className="col-span-full rounded-3xl border border-purple-200/60 bg-gradient-to-br from-purple-500/5 to-fuchsia-500/5 p-6 flex items-start gap-5 shadow-xl shadow-slate-200/20">
      <div className="w-10 h-10 rounded-xl bg-white border border-purple-200/60 shadow-sm flex items-center justify-center text-xl flex-shrink-0">🏛️</div>
      <div>
        <h3 className="font-black text-purple-700 mb-1">Active Directory</h3>
        <p className="text-sm text-slate-600 leading-relaxed">
          إعدادات الـ AD (السيرفر، الدومين، و Admin) موجودة في صفحة
          <strong className="text-indigo-600 mx-1">IT Management ← Active Directory ← إعدادات</strong>
          — الـ Onboarding بيستخدمها تلقائياً. 
          بس
         <strong> الـ OU الافتراضي و Default Groups</strong> يمكن تحديدهم هناك كمان.
          ولـ OU خاص بكل قسم يمكن تحديده من صفحة <strong>الأقسام</strong>.
        </p>
        <a href="#" onClick={e => { e.preventDefault(); window.location.hash = '/it/active-directory'; }}
          className="inline-flex items-center gap-2 mt-3 text-sm font-bold text-purple-700 hover:text-purple-900 transition-colors">
          ذهاب إلى إعدادات AD →
        </a>
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 max-w-7xl mx-auto">
      {adConfigNote}
      {cpanelConfigNote}
      {SECTIONS.map((sec, idx) => {
        const items = settings.filter(s => s.category === sec.key);
        if (!items.length) return null;
        return (
          <motion.div key={sec.key} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.1 }}
            className={`relative rounded-3xl border ${sec.border} bg-white shadow-xl shadow-slate-200/20 overflow-hidden flex flex-col`}>
            
            <div className={`absolute inset-0 bg-gradient-to-br ${sec.gradient} pointer-events-none`} />
            
            <div className="relative px-6 py-5 border-b border-white/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/40 backdrop-blur-sm">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl bg-white border ${sec.border} shadow-sm flex items-center justify-center text-xl`}>
                  {sec.icon}
                </div>
                <div>
                  <h3 className={`font-black tracking-tight ${sec.text}`}>{sec.title}</h3>
                  <p className="text-xs text-slate-500 font-medium">{items.length} إعدادات متوفرة</p>
                </div>
              </div>
              <button onClick={() => save(sec.key)} disabled={saving === sec.key}
                className={`px-5 py-2.5 text-white text-sm font-bold rounded-xl shadow-lg transition-all active:scale-95 ${sec.btn} ${saving === sec.key ? 'opacity-70 cursor-not-allowed' : ''}`}>
                {saving === sec.key ? 'جاري الحفظ...' : 'حفظ التغييرات'}
              </button>
            </div>

            <div className="relative p-6 flex-1 space-y-5">
              {items.map(s => (
                <div key={s.key} className="group">
                  <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wide">{s.label}</label>
                  {s.setting_type === 'password' ? (
                    <input type="password" value={vals[s.key] || ''} onChange={e => setVals(v => ({...v, [s.key]: e.target.value}))}
                      placeholder={s.description}
                      className="w-full px-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all shadow-sm font-mono tracking-widest placeholder-slate-300" dir="ltr" />
                  ) : s.setting_type === 'boolean' ? (
                    <label className="flex items-center gap-3 cursor-pointer mt-2 p-3 bg-white border border-slate-100 rounded-xl hover:border-slate-200 transition-colors shadow-sm">
                      <div className={`relative w-12 h-6 rounded-full transition-colors duration-300 shadow-inner ${vals[s.key] === 'true' ? 'bg-emerald-500' : 'bg-slate-300'}`}
                        onClick={() => setVals(v => ({...v, [s.key]: vals[s.key] === 'true' ? 'false' : 'true'}))}>
                        <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all duration-300 ${vals[s.key] === 'true' ? 'left-7' : 'left-1'}`} />
                      </div>
                      <span className="text-sm font-medium text-slate-700">{s.description}</span>
                    </label>
                  ) : s.setting_type === 'textarea' ? (
                    <textarea value={vals[s.key] || ''} onChange={e => setVals(v => ({...v, [s.key]: e.target.value}))}
                      rows={4} placeholder={s.description}
                      className="w-full px-4 py-3 text-sm bg-white border border-slate-200 rounded-xl focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all shadow-sm resize-none" dir="auto" />
                  ) : (
                    <input type="text" value={vals[s.key] || ''} onChange={e => setVals(v => ({...v, [s.key]: e.target.value}))}
                      placeholder={s.description}
                      className="w-full px-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all shadow-sm placeholder-slate-300" dir="auto" />
                  )}
                  {s.description && s.setting_type !== 'boolean' && (
                    <p className="text-[11px] text-slate-400 mt-2 pr-1 leading-relaxed whitespace-pre-line">{s.description}</p>
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

// ── Request Details Modal ─────────────────────────────────────────
function RequestModal({ req, onClose }) {
  const steps = req?.steps || [];
  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 sm:p-6" dir="rtl">
      <motion.div initial={{ scale: 0.95, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0, y: 20 }}
        className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden border border-white/20">
        
        <div className="relative px-6 py-8 overflow-hidden flex-shrink-0">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-600 to-purple-700" />
          <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/3 w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none" />
          
          <div className="relative flex items-start justify-between z-10">
            <div className="flex gap-4 items-center">
              <div className="w-14 h-14 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center text-3xl shadow-inner border border-white/30">👤</div>
              <div>
                <p className="text-indigo-100 text-xs font-bold tracking-widest uppercase mb-1 drop-shadow-sm">Onboarding #{req.id}</p>
                <h3 className="text-white font-black text-2xl drop-shadow-md">{req.employee_name}</h3>
                {req.dept_name && <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full bg-white/20 text-indigo-50 text-[10px] font-bold backdrop-blur-sm">{req.dept_name}</span>}
              </div>
            </div>
            <button onClick={onClose} className="w-10 h-10 bg-black/20 hover:bg-black/40 text-white rounded-xl transition-colors flex items-center justify-center">✕</button>
          </div>
        </div>

        <div className="overflow-y-auto p-6 flex-1 custom-scrollbar bg-slate-50/50">
          <h4 className="text-sm font-black text-slate-800 mb-5 relative flex items-center">
            <span className="bg-white pr-4 relative z-10">سجل الخطوات</span>
            <div className="absolute left-0 right-0 h-px bg-slate-200 top-1/2" />
          </h4>
          
          <div className="relative">
            <div className="absolute top-4 bottom-4 right-[19px] w-0.5 bg-slate-100" />
            <div className="space-y-6 relative">
              {steps.map((step, i) => {
                const sc = STEP_STATUS[step.status] || STEP_STATUS.pending;
                return (
                  <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                    key={i} className="flex gap-4 relative group">
                    <div className={`w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center border-4 border-white ${sc.bg} z-10 shadow-sm relative`}>
                      <div className={`w-2.5 h-2.5 rounded-full ${sc.dot}`} />
                    </div>
                    
                    <div className={`flex-1 rounded-2xl p-4 border bg-white shadow-sm transition-shadow group-hover:shadow-md ${step.status === 'failed' ? 'border-rose-100 shadow-rose-100/50' : 'border-slate-100'}`}>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-bold text-slate-800 text-sm">{step.label}</span>
                        <span className={`text-[10px] px-2.5 py-1 rounded-full font-bold uppercase tracking-wider ${sc.bg} ${sc.text}`}>{sc.label}</span>
                      </div>
                      {step.result && (
                        <p className={`text-xs mt-2 p-2.5 rounded-lg font-mono leading-relaxed ${step.status === 'failed' ? 'bg-rose-50 text-rose-700' : 'bg-slate-50 text-slate-600'}`}>{step.result}</p>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

// ── History Tab ───────────────────────────────────────────────────
function HistoryTab() {
  const [requests, setRequests] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    apiFetch('/onboarding/requests')
      .then(r => r.json())
      .then(rows => {
        const parsed = (Array.isArray(rows) ? rows : []).map(r => ({
          ...r,
          steps: typeof r.steps === 'string' ? JSON.parse(r.steps) : (Array.isArray(r.steps) ? r.steps : []),
        }));
        setRequests(parsed);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
      <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin shadow-lg" />
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto">
      <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/40 border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="px-6 py-4 text-right font-bold text-slate-500 text-xs uppercase tracking-wider w-20">#</th>
                <th className="px-6 py-4 text-right font-bold text-slate-500 text-xs uppercase tracking-wider">الموظف</th>
                <th className="px-6 py-4 text-right font-bold text-slate-500 text-xs uppercase tracking-wider">القسم</th>
                <th className="px-6 py-4 text-right font-bold text-slate-500 text-xs uppercase tracking-wider">الحالة</th>
                <th className="px-6 py-4 text-right font-bold text-slate-500 text-xs uppercase tracking-wider text-center">التقدم</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {requests.length === 0 && (
                <tr><td colSpan={5} className="text-center py-16 text-slate-400 font-medium">لا توجد عمليات مسجلة بعد</td></tr>
              )}
              {requests.map(r => {
                const sc = REQ_STATUS[r.status] || REQ_STATUS.pending;
                const progress = r.steps?.length ? Math.round((r.steps.filter(s => s.status === 'completed').length / r.steps.length)*100) : 0;
                
                return (
                  <tr key={r.id} className="hover:bg-slate-50/80 cursor-pointer transition-colors group" onClick={() => setSelected(r)}>
                    <td className="px-6 py-4 text-slate-400 font-mono text-xs group-hover:text-indigo-500">#{r.id}</td>
                    <td className="px-6 py-4 font-black text-slate-800">{r.employee_name}</td>
                    <td className="px-6 py-4 font-medium text-slate-700">{r.dept_name || '—'}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ring-1 ring-inset ${sc.color}`}>
                        {sc.label}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full transition-all duration-1000 ${progress === 100 ? 'bg-emerald-500' : 'bg-indigo-500'}`} style={{ width: `${progress}%` }} />
                        </div>
                        <span className="text-xs font-bold text-slate-500 w-8 text-right">{progress}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <AnimatePresence>
        {selected && <RequestModal req={selected} onClose={() => setSelected(null)} />}
      </AnimatePresence>
    </div>
  );
}

// ── Wizard Tab ────────────────────────────────────────────────────
function WizardTab({ onDone }) {
  const [step, setStep]     = useState(1);
  const [depts, setDepts]   = useState([]);
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);

  const [form, setForm] = useState({
    full_name: '', employee_code: '', job_title: '', department_id: '',
    phone: '', extension: '', hire_date: '', personal_email: '', notes: '',
    username: '', work_email: '', password: '', ad_groups_override: '',
  });
  const f = (k, v) => setForm(p => ({ ...p, [k]: v }));

  useEffect(() => {
    fetch(`${API}/departments`, { headers: hdr() }).then(r => r.json()).then(setDepts).catch(() => {});
  }, []);

  useEffect(() => {
    if (!form.full_name || form.full_name.split(' ').length < 2) return;
    const timer = setTimeout(() => {
      apiFetch(`/onboarding/preview?full_name=${encodeURIComponent(form.full_name)}`).then(r => r.json()).then(p => {
        setPreview(p);
        if (!form.work_email) f('work_email', p.email);
        if (!form.username)   f('username',   p.username);
        if (!form.password)   f('password',   p.password);
        if (!form.ad_groups_override) f('ad_groups_override', p.ad_groups || '');
      }).catch(() => {});
    }, 600);
    return () => clearTimeout(timer);
  }, [form.full_name]);

  const execute = async () => {
    setRunning(true);
    try {
      const body = {
        full_name:        form.full_name,
        employee_code:    form.employee_code,
        job_title:        form.job_title,
        department_id:    form.department_id || undefined,
        phone:            form.phone,
        extension:        form.extension,
        hire_date:        form.hire_date || undefined,
        personal_email:   form.personal_email,
        work_email:       form.work_email,
        notes:            form.notes,
        username:         form.username,
        password:         form.password,
        ad_groups_override: form.ad_groups_override,
      };
      const r = await apiFetch('/onboarding/execute', { method: 'POST', body: JSON.stringify(body) });
      const data = await r.json();
      if (!r.ok) { toast.error(data.error); setRunning(false); return; }
      setResult(data);
      onDone?.();
    } catch (e) { toast.error(e.message); }
    setRunning(false);
  };

  // ── RESULT SCREEN ──
  if (result) {
    const failed = result.steps.filter(s => s.status === 'failed');
    return (
      <div className="max-w-3xl mx-auto">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white rounded-3xl shadow-2xl p-8 sm:p-12 border border-slate-100 relative overflow-hidden text-center z-10">
          <div className={`absolute top-0 inset-x-0 h-32 ${failed.length ? 'bg-gradient-to-b from-rose-50 to-white' : 'bg-gradient-to-b from-emerald-50 to-white'} -z-10`} />
          <div className="inline-flex w-24 h-24 rounded-full bg-white shadow-xl items-center justify-center text-5xl mb-6 relative">
            <div className={`absolute inset-0 rounded-full animate-ping opacity-20 ${failed.length ? 'bg-rose-400' : 'bg-emerald-400'}`} />
            {failed.length > 0 ? '⚠️' : '🎯'}
          </div>
          <h2 className="text-3xl font-black text-slate-800 mb-3">{failed.length > 0 ? 'اكتملت العملية جزئياً' : 'تم الـ Onboarding بنجاح!'}</h2>
          <p className="text-slate-500 font-medium mb-10 text-lg">تم الانتهاء من تجهيز حسابات <span className="text-indigo-600 font-bold">{form.full_name}</span></p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10 text-right">
            {result.steps.map((step, i) => {
              const sc = STEP_STATUS[step.status] || STEP_STATUS.pending;
              return (
                <div key={i} className={`rounded-2xl p-4 border bg-white shadow-sm flex items-start gap-4 transition-all hover:-translate-y-1 hover:shadow-md ${step.status === 'failed' ? 'border-rose-200' : 'border-slate-100 hover:border-indigo-100'}`}>
                  <div className={`w-10 h-10 rounded-xl flex-shrink-0 flex items-center justify-center ${sc.bg} ${sc.text} text-xl flex-shrink-0`}>
                    {step.status === 'completed' ? '✓' : step.status === 'failed' ? '✕' : step.status === 'manual' ? '🤚' : '—'}
                  </div>
                  <div>
                    <h5 className="font-bold text-slate-800 text-sm mb-1">{step.label}</h5>
                    <p className="text-xs text-slate-500 leading-snug">{step.result || sc.label}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <button onClick={() => { setResult(null); setStep(1); setForm({ full_name:'',employee_code:'',job_title:'',department_id:'',phone:'',extension:'',hire_date:'',personal_email:'',notes:'',username:'',work_email:'',password:'',ad_groups_override:'' }); setPreview(null); }}
            className={`px-8 py-3.5 rounded-xl font-bold text-white shadow-xl hover:opacity-90 active:scale-95 transition-all text-lg ${failed.length ? 'bg-slate-800' : 'bg-gradient-to-r from-indigo-600 to-purple-600'}`}>
            ➕ بدء Onboarding لموظف آخر
          </button>
        </motion.div>
      </div>
    );
  }

  // ── WIZARD UI ──
  const STEPS_CFG = [
    { n: 1, title: 'البيانات الشخصية', icon: '👤' },
    { n: 2, title: 'الحسابات (IT)', icon: '🔑' },
    { n: 3, title: 'اعتماد', icon: '🚀' },
  ];

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-10 px-4 md:px-12 relative mt-4">
        <div className="absolute top-1/2 left-4 md:left-12 right-4 md:right-12 h-1 bg-slate-200 -translate-y-1/2 rounded-full overflow-hidden z-0">
          <div className="h-full bg-indigo-500 transition-all duration-700 ease-out" style={{ width: `${((step - 1) / (STEPS_CFG.length - 1)) * 100}%` }} />
        </div>
        <div className="relative z-10 flex justify-between">
          {STEPS_CFG.map((s) => {
            const active = step >= s.n;
            const current = step === s.n;
            return (
              <div key={s.n} className="flex flex-col items-center gap-3">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl transition-all duration-500 ${
                  active ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/40 scale-110' : 'bg-white text-slate-400 border-2 border-slate-200 shadow-sm'
                }`}>
                  {s.icon}
                </div>
                <span className={`text-[11px] md:text-xs font-black uppercase tracking-wider transition-colors absolute -bottom-6 w-32 text-center flex justify-center ${current ? 'text-indigo-700' : active ? 'text-slate-700' : 'text-slate-400'}`}>
                  {s.title}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/30 border border-slate-100 p-6 md:p-10 min-h-[400px] mt-8">
        <AnimatePresence mode="wait">
          
          {step === 1 && (
            <motion.div key="s1" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.3 }} className="space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <InputField label="الاسم الكامل *" value={form.full_name} onChange={e => f('full_name', e.target.value)} placeholder="مثال: أحمد محمد علي" autoFocus />
                  {preview && <p className="text-xs text-indigo-500 font-bold mt-2 ml-2">متوقع: {preview.email}</p>}
                </div>
                <InputField label="كود الموظف" value={form.employee_code} onChange={e => f('employee_code', e.target.value)} placeholder="EMP-001" dir="ltr" />
                
                <div className="relative group">
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">القسم</label>
                  <select value={form.department_id} onChange={e => f('department_id', e.target.value)}
                    className="w-full bg-white border border-slate-200 text-slate-800 text-sm rounded-xl px-4 py-2.5 outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 shadow-sm appearance-none cursor-pointer">
                    <option value="">-- اختر القسم --</option>
                    {depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>

                <InputField label="المسمى الوظيفي" value={form.job_title} onChange={e => f('job_title', e.target.value)} />
                <InputField label="رقم الهاتف" value={form.phone} onChange={e => f('phone', e.target.value)} dir="ltr" />
                <div className="md:col-span-2">
                  <InputField label="الإيميل الشخصي (لإرسال رسالة الترحيب) *" type="email" value={form.personal_email} onChange={e => f('personal_email', e.target.value)} placeholder="example@gmail.com" dir="ltr" autoComplete="off" name="personal_email_onboarding" />
                  <p className="text-xs text-slate-400 mt-1.5 mr-1">سيُرسل عليه بيانات الدخول قبل إنشاء الإيميل الوظيفي</p>
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-slate-100">
                <button onClick={() => { if (!form.full_name) { toast.error('يرجى إدخال اسم الموظف'); return; } setStep(2); }}
                  className="px-8 py-3 bg-indigo-600 text-white rounded-xl font-bold shadow-lg shadow-indigo-500/30 hover:bg-indigo-700 transition-all w-full md:w-auto">
                  متابعة للحسابات ←
                </button>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div key="s2" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.3 }} className="space-y-6">
              
              <div className="bg-indigo-50 rounded-2xl p-5 border border-indigo-100 text-indigo-800 flex gap-4">
                <div className="text-3xl">🤖</div>
                <div>
                  <h4 className="font-bold mb-1">توليد تلقائي</h4>
                  <p className="text-xs leading-relaxed opacity-80">تم اقتراح البيانات التالية. يمكنك تعديلها.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <InputField label="Username" value={form.username} onChange={e => f('username', e.target.value)} dir="ltr" className="font-mono text-indigo-700 font-bold" />
                <InputField label="Work Email" type="email" value={form.work_email} onChange={e => f('work_email', e.target.value)} dir="ltr" className="font-mono text-indigo-700 font-bold" autoComplete="off" name="work_email_onboarding" />
                <div className="md:col-span-2">
                  <InputField label="كلمة المرور الابتدائية" value={form.password} onChange={e => f('password', e.target.value)} dir="ltr" className="font-mono bg-amber-50" />
                </div>
              </div>

              <div className="flex justify-between pt-4 border-t border-slate-100">
                <button onClick={() => setStep(1)} className="px-6 py-3 border-2 border-slate-200 text-slate-600 rounded-xl font-bold hover:bg-slate-50 transition">رجوع</button>
                <button onClick={() => setStep(3)} className="px-8 py-3 bg-indigo-600 text-white rounded-xl font-bold shadow-lg shadow-indigo-500/30 hover:bg-indigo-700 transition-all">مراجعة ←</button>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div key="s3" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.3 }} className="space-y-8">
              
              <div className="text-center mb-8">
                <h3 className="text-2xl font-black text-slate-800 mb-2">تأكيد البيانات</h3>
                <p className="text-slate-500">سيتم إنشاء الحسابات تلقائياً.</p>
              </div>

              <div className="bg-slate-50 rounded-3xl p-6 md:p-8 border border-slate-100">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6">
                  {[{ label: 'الاسم', val: form.full_name }, { label: 'الإيميل الشخصي', val: form.personal_email, mono: true }, { label: 'Username', val: form.username, mono: true }, { label: 'Work Email', val: form.work_email, mono: true }].map((item, i) => (
                    <div key={i} className="flex flex-col border-b border-slate-200/60 pb-3">
                      <span className="text-[10px] uppercase font-bold text-slate-400 mb-1">{item.label}</span>
                      <span className={`text-sm text-slate-800 font-medium ${item.mono ? 'font-mono' : ''}`}>{item.val || '—'}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-between items-center pt-6">
                <button onClick={() => setStep(2)} className="px-6 py-3 border-2 border-slate-200 text-slate-600 rounded-xl font-bold hover:bg-slate-50 transition">تعديل</button>
                <button onClick={execute} disabled={running} className="px-12 py-3.5 bg-emerald-500 text-white rounded-xl font-black text-lg shadow-xl shadow-emerald-500/30 hover:scale-105 active:scale-95 transition-all">
                  {running ? 'جاري المعالجة...' : '🚀 تنفيذ'}
                </button>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
// Main Page Layout
// ══════════════════════════════════════════════════════════════
export default function Onboarding() {
  const [tab, setTab] = useState('wizard');
  const [historyKey, setHistoryKey] = useState(0);

  const TABS = [
    { key: 'wizard',   label: 'مُعالج جديد', icon: '✨' },
    { key: 'history',  label: 'سجل العمليات', icon: '📋' },
    { key: 'settings', label: 'السياسات والإعدادات', icon: '⚙️' },
  ];

  return (
    <div className="min-h-full bg-slate-50/50 p-4 md:p-8" dir="rtl">
      
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] right-[-5%] w-96 h-96 bg-indigo-400/10 rounded-full blur-[100px]" />
        <div className="absolute bottom-[-10%] left-[-5%] w-96 h-96 bg-teal-400/10 rounded-full blur-[100px]" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto flex flex-col h-full">
        
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center text-3xl shadow-lg shadow-indigo-600/30 text-white rotate-3 hover:rotate-0 transition-transform">
              🤝
            </div>
            <div>
              <p className="text-indigo-600 font-black tracking-widest text-xs uppercase mb-1 drop-shadow-sm">IT Automation</p>
              <h1 className="text-3xl font-black text-slate-800 tracking-tight">Onboarding System</h1>
              <p className="text-slate-500 font-medium mt-1">تجهيز حسابات الموظفين الجدد تلقائياً في دقائق.</p>
            </div>
          </div>

          <div className="bg-white p-1.5 rounded-2xl shadow-sm border border-slate-100 flex gap-1">
            {TABS.map(t => (
              <button key={t.key} onClick={() => setTab(t.key)}
                className={`relative px-6 py-2.5 rounded-xl text-sm font-bold transition-all duration-300 z-10 flex items-center gap-2 ${
                  tab === t.key ? 'text-indigo-700' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                }`}>
                {tab === t.key && (
                  <motion.div layoutId="activeTabOnboarding" className="absolute inset-0 bg-indigo-50 rounded-xl -z-10" transition={{ type: "spring", stiffness: 300, damping: 30 }} />
                )}
                <span>{t.icon}</span> {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1">
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
              {tab === 'wizard'   && <WizardTab onDone={() => { setHistoryKey(k => k + 1); }} />}
              {tab === 'history'  && <HistoryTab key={historyKey} />}
              {tab === 'settings' && <SettingsTab />}
            </motion.div>
          </AnimatePresence>
        </div>

      </div>
    </div>
  );
}

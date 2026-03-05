import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { useLang } from '../../contexts/LanguageContext';

const API = `${window.location.protocol}//${window.location.hostname}:3000/api`;
const hdr = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` });
const apiFetch = (url, opts = {}) => fetch(`${API}${url}`, { ...opts, headers: hdr() });

// ── Status config ─────────────────────────────────────────────
const STEP_STATUS = {
  completed: { label: 'تم',       bg: 'bg-green-100',  text: 'text-green-700',  dot: 'bg-green-500'  },
  failed:    { label: 'فشل',      bg: 'bg-red-100',    text: 'text-red-700',    dot: 'bg-red-500'    },
  manual:    { label: 'يدوي',     bg: 'bg-orange-100', text: 'text-orange-700', dot: 'bg-orange-400' },
  skipped:   { label: 'متخطي',   bg: 'bg-gray-100',   text: 'text-gray-500',   dot: 'bg-gray-300'   },
  pending:   { label: 'معلق',     bg: 'bg-blue-100',   text: 'text-blue-700',   dot: 'bg-blue-400'   },
};
const REQ_STATUS = {
  completed: { label: 'مكتمل',   color: 'bg-green-100 text-green-700' },
  partial:   { label: 'جزئي',    color: 'bg-orange-100 text-orange-700' },
  failed:    { label: 'فشل',      color: 'bg-red-100 text-red-700' },
  pending:   { label: 'معلق',     color: 'bg-blue-100 text-blue-700' },
};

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
      toast.success('تم الحفظ');
    } catch { toast.error('خطأ في الحفظ'); }
    setSaving(false);
  };

  const SECTIONS = [
    { key: 'ad',      title: 'Active Directory',      icon: '🏛️', color: 'purple' },
    { key: 'cpanel',  title: 'cPanel / Email Server', icon: '📧', color: 'sky'    },
    { key: 'email',   title: 'Email Format & Welcome',icon: '✉️',  color: 'indigo' },
    { key: 'general', title: 'إعدادات عامة',          icon: '⚙️', color: 'gray'   },
  ];
  const COLOR = { purple:'border-purple-200 bg-purple-50', sky:'border-sky-200 bg-sky-50', indigo:'border-indigo-200 bg-indigo-50', gray:'border-gray-200 bg-gray-50' };
  const BTN   = { purple:'bg-purple-600 hover:bg-purple-700', sky:'bg-sky-600 hover:bg-sky-700', indigo:'bg-indigo-600 hover:bg-indigo-700', gray:'bg-gray-600 hover:bg-gray-700' };

  return (
    <div className="space-y-6">
      {SECTIONS.map(sec => {
        const items = settings.filter(s => s.category === sec.key);
        if (!items.length) return null;
        return (
          <div key={sec.key} className={`rounded-2xl border p-5 ${COLOR[sec.color]}`}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="text-xl">{sec.icon}</span>
                <h3 className="font-bold text-gray-800">{sec.title}</h3>
                <span className="text-xs text-gray-400">({items.length} إعداد)</span>
              </div>
              <button onClick={() => save(sec.key)} disabled={saving === sec.key}
                className={`px-4 py-1.5 text-white text-sm rounded-lg transition ${BTN[sec.color]}`}>
                {saving === sec.key ? '⏳ حفظ...' : '💾 حفظ'}
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {items.map(s => (
                <div key={s.key}>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">{s.label}</label>
                  {s.setting_type === 'password' ? (
                    <input type="password" value={vals[s.key] || ''} onChange={e => setVals(v => ({...v, [s.key]: e.target.value}))}
                      placeholder={s.description}
                      className="w-full px-3 py-2 text-sm border border-white/70 rounded-xl outline-none focus:ring-2 focus:ring-offset-0 focus:ring-blue-300 bg-white shadow-sm font-mono" dir="ltr" />
                  ) : s.setting_type === 'boolean' ? (
                    <label className="flex items-center gap-2 cursor-pointer mt-1">
                      <div className={`relative w-10 h-6 rounded-full transition-colors ${vals[s.key] === 'true' ? 'bg-green-500' : 'bg-gray-300'}`}
                        onClick={() => setVals(v => ({...v, [s.key]: vals[s.key] === 'true' ? 'false' : 'true'}))}>
                        <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all ${vals[s.key] === 'true' ? 'left-5' : 'left-1'}`} />
                      </div>
                      <span className="text-sm text-gray-600">{s.description}</span>
                    </label>
                  ) : s.setting_type === 'textarea' ? (
                    <textarea value={vals[s.key] || ''} onChange={e => setVals(v => ({...v, [s.key]: e.target.value}))}
                      rows={3} placeholder={s.description}
                      className="w-full px-3 py-2 text-sm border border-white/70 rounded-xl outline-none focus:ring-2 focus:ring-blue-300 bg-white shadow-sm resize-none" dir="auto" />
                  ) : (
                    <input type="text" value={vals[s.key] || ''} onChange={e => setVals(v => ({...v, [s.key]: e.target.value}))}
                      placeholder={s.description}
                      className="w-full px-3 py-2 text-sm border border-white/70 rounded-xl outline-none focus:ring-2 focus:ring-blue-300 bg-white shadow-sm" dir="auto" />
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Request Details Modal ─────────────────────────────────────────
function RequestModal({ req, onClose }) {
  const steps = req?.steps || [];
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" dir="rtl">
      <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden">
        <div className="bg-gradient-to-r from-green-600 to-teal-600 px-5 py-4 flex items-center justify-between">
          <div>
            <p className="text-white/70 text-xs">Onboarding Request #{req.id}</p>
            <h3 className="text-white font-bold">{req.employee_name}</h3>
          </div>
          <button onClick={onClose} className="w-8 h-8 bg-white/20 hover:bg-white/30 rounded-lg text-white flex items-center justify-center">✕</button>
        </div>
        <div className="overflow-y-auto p-5 space-y-3">
          {steps.map((step, i) => {
            const sc = STEP_STATUS[step.status] || STEP_STATUS.pending;
            return (
              <div key={i} className={`rounded-xl border p-3 ${sc.bg}`}>
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full flex-shrink-0 ${sc.dot}`} />
                  <span className="font-medium text-sm text-gray-800 flex-1">{step.label}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${sc.bg} ${sc.text}`}>{sc.label}</span>
                </div>
                {step.result && <p className="text-xs text-gray-500 mt-1 mr-4 font-mono">{step.result}</p>}
              </div>
            );
          })}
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
    apiFetch('/onboarding/requests').then(r => r.json()).then(d => { setRequests(d); setLoading(false); });
  }, []);

  if (loading) return <div className="flex items-center justify-center py-16"><div className="w-8 h-8 border-4 border-green-500 border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <>
      <div className="overflow-x-auto rounded-2xl border border-gray-100 shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 text-xs">
            <tr>
              <th className="px-4 py-3 text-right">#</th>
              <th className="px-4 py-3 text-right">الموظف</th>
              <th className="px-4 py-3 text-right">القسم</th>
              <th className="px-4 py-3 text-right">الحالة</th>
              <th className="px-4 py-3 text-right">التاريخ</th>
              <th className="px-4 py-3 text-right">الخطوات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {requests.length === 0 && (
              <tr><td colSpan={6} className="text-center py-12 text-gray-400">لا توجد عمليات Onboarding بعد</td></tr>
            )}
            {requests.map(r => {
              const sc = REQ_STATUS[r.status] || REQ_STATUS.pending;
              const steps = r.steps || [];
              const done = steps.filter(s => s.status === 'completed').length;
              return (
                <tr key={r.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => setSelected(r)}>
                  <td className="px-4 py-3 text-gray-400 font-mono text-xs">#{r.id}</td>
                  <td className="px-4 py-3 font-semibold text-gray-800">{r.employee_name}</td>
                  <td className="px-4 py-3 text-gray-500">{r.dept_name || '—'}</td>
                  <td className="px-4 py-3"><span className={`px-2 py-1 rounded-full text-xs font-semibold ${sc.color}`}>{sc.label}</span></td>
                  <td className="px-4 py-3 text-gray-400 text-xs">{new Date(r.created_at).toLocaleDateString('ar-EG')}</td>
                  <td className="px-4 py-3 text-gray-500 text-xs">{done}/{steps.length} ✓</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <AnimatePresence>
        {selected && <RequestModal req={selected} onClose={() => setSelected(null)} />}
      </AnimatePresence>
    </>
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
    phone: '', extension: '', hire_date: '', email: '', notes: '',
    // Step 2
    username: '', work_email: '', password: '', ad_groups_override: '',
  });
  const f = (k, v) => setForm(p => ({ ...p, [k]: v }));

  useEffect(() => {
    fetch(`${API}/departments`, { headers: hdr() }).then(r => r.json()).then(setDepts).catch(() => {});
  }, []);

  // Auto-preview when name changes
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
        full_name: form.full_name, employee_code: form.employee_code,
        job_title: form.job_title, department_id: form.department_id || undefined,
        phone: form.phone, extension: form.extension,
        hire_date: form.hire_date || undefined,
        email: form.email, notes: form.notes,
        username: form.username, email: form.work_email,
        password: form.password,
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

  // ── RESULT SCREEN ─────────────────────────────────────────────
  if (result) {
    const done = result.steps.filter(s => s.status === 'completed').length;
    const manuals = result.steps.filter(s => s.status === 'manual');
    const failed  = result.steps.filter(s => s.status === 'failed');
    return (
      <div className="max-w-2xl mx-auto">
        <div className={`rounded-2xl p-6 text-center mb-6 ${failed.length > 0 ? 'bg-orange-50 border border-orange-200' : 'bg-green-50 border border-green-200'}`}>
          <div className="text-5xl mb-3">{failed.length > 0 ? '⚠️' : '🎉'}</div>
          <h3 className="text-xl font-bold text-gray-800 mb-1">
            {failed.length > 0 ? 'أُنجز جزئياً' : 'تم الـ Onboarding بنجاح!'}
          </h3>
          <p className="text-gray-500 text-sm">{done} من {result.steps.length} خطوة مكتملة • {manuals.length} خطوة يدوية متبقية</p>
        </div>

        <div className="space-y-2">
          {result.steps.map((step, i) => {
            const sc = STEP_STATUS[step.status] || STEP_STATUS.pending;
            return (
              <div key={i} className={`rounded-xl border p-3 ${sc.bg}`}>
                <div className="flex items-center gap-2">
                  <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${sc.dot}`} />
                  <span className="font-medium text-sm text-gray-800 flex-1">{step.label}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${sc.text} font-semibold`}>{sc.label}</span>
                </div>
                {step.result && <p className="text-xs text-gray-400 mt-0.5 mr-5 leading-relaxed">{step.result}</p>}
              </div>
            );
          })}
        </div>

        {manuals.length > 0 && (
          <div className="mt-4 p-4 bg-orange-50 border border-orange-200 rounded-xl">
            <p className="text-sm font-bold text-orange-700 mb-2">📋 الخطوات اليدوية المتبقية:</p>
            <ul className="space-y-1">
              {manuals.map((s, i) => <li key={i} className="text-xs text-orange-600">• {s.label}: <span className="text-gray-500">{s.result}</span></li>)}
            </ul>
          </div>
        )}

        <div className="flex gap-3 mt-6">
          <button onClick={() => { setResult(null); setStep(1); setForm({ full_name:'',employee_code:'',job_title:'',department_id:'',phone:'',extension:'',hire_date:'',email:'',notes:'',username:'',work_email:'',password:'',ad_groups_override:'' }); setPreview(null); }}
            className="flex-1 py-2.5 bg-green-600 text-white rounded-xl font-semibold hover:bg-green-700 transition">
            ➕ موظف جديد
          </button>
          <button onClick={() => { }} className="flex-1 py-2.5 border border-gray-300 text-gray-600 rounded-xl hover:bg-gray-50 transition">
            📋 عرض في السجل
          </button>
        </div>
      </div>
    );
  }

  // ── STEPS INDICATOR ───────────────────────────────────────────
  const STEPS = [
    { n: 1, label: 'بيانات الموظف' },
    { n: 2, label: 'الحساب والأذونات' },
    { n: 3, label: 'مراجعة وتنفيذ' },
  ];

  return (
    <div className="max-w-2xl mx-auto">
      {/* Steps indicator */}
      <div className="flex items-center justify-between mb-8 px-4">
        {STEPS.map((s, i) => (
          <div key={s.n} className="flex items-center flex-1">
            <div className="flex flex-col items-center gap-1">
              <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-all ${
                step > s.n ? 'bg-green-500 border-green-500 text-white' :
                step === s.n ? 'bg-green-600 border-green-600 text-white shadow-lg shadow-green-200' :
                'bg-white border-gray-200 text-gray-400'
              }`}>{step > s.n ? '✓' : s.n}</div>
              <span className={`text-xs text-center leading-tight ${step === s.n ? 'text-green-700 font-bold' : 'text-gray-400'}`}>{s.label}</span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`flex-1 h-0.5 mb-5 mx-2 rounded transition-colors ${step > s.n ? 'bg-green-400' : 'bg-gray-200'}`} />
            )}
          </div>
        ))}
      </div>

      {/* ── Step 1 ── */}
      <AnimatePresence mode="wait">
        {step === 1 && (
          <motion.div key="s1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
            className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-gray-600 mb-1">الاسم الكامل *</label>
                <input value={form.full_name} onChange={e => f('full_name', e.target.value)} required
                  placeholder="الاسم الأول واللقب"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-green-300 outline-none" />
                {preview && (
                  <p className="text-xs text-green-600 mt-1 font-mono">
                    👁️ سيُنشأ: {preview.email} / {preview.username}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">كود الموظف</label>
                <input value={form.employee_code} onChange={e => f('employee_code', e.target.value)}
                  placeholder="EMP-001"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-green-300 outline-none" dir="ltr" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">المسمى الوظيفي</label>
                <input value={form.job_title} onChange={e => f('job_title', e.target.value)}
                  placeholder="مثال: Software Engineer"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-green-300 outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">القسم</label>
                <select value={form.department_id} onChange={e => f('department_id', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-green-300 outline-none bg-white">
                  <option value="">-- بدون قسم --</option>
                  {depts.map(d => <option key={d.id} value={d.id}>{d.name_ar}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">تاريخ التعيين</label>
                <input type="date" value={form.hire_date} onChange={e => f('hire_date', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-green-300 outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">رقم الهاتف</label>
                <input value={form.phone} onChange={e => f('phone', e.target.value)}
                  placeholder="+20..."
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-green-300 outline-none" dir="ltr" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">التحويلة (Extension)</label>
                <input value={form.extension} onChange={e => f('extension', e.target.value)}
                  placeholder="101"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-green-300 outline-none" dir="ltr" />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-gray-600 mb-1">الإيميل الشخصي (لإرسال رسالة الترحيب)</label>
                <input type="email" value={form.email} onChange={e => f('email', e.target.value)}
                  placeholder="personal@gmail.com"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-green-300 outline-none" dir="ltr" />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-gray-600 mb-1">ملاحظات</label>
                <textarea value={form.notes} onChange={e => f('notes', e.target.value)} rows={2}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-green-300 outline-none resize-none" />
              </div>
            </div>
            <div className="flex justify-end">
              <button onClick={() => { if (!form.full_name) { toast.error('أدخل اسم الموظف'); return; } setStep(2); }}
                className="px-8 py-2.5 bg-green-600 text-white rounded-xl font-semibold hover:bg-green-700 transition">
                التالي ← 
              </button>
            </div>
          </motion.div>
        )}

        {/* ── Step 2 ── */}
        {step === 2 && (
          <motion.div key="s2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
            className="space-y-4">
            <div className="p-3 bg-green-50 border border-green-200 rounded-xl text-xs text-green-700">
              ℹ️ القيم التالية تم توليدها تلقائياً من الإعدادات — يمكنك تعديلها.
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">اسم المستخدم (Username)</label>
                <input value={form.username} onChange={e => f('username', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-green-300 outline-none font-mono" dir="ltr" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">إيميل العمل</label>
                <input type="email" value={form.work_email} onChange={e => f('work_email', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-green-300 outline-none font-mono" dir="ltr" />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-gray-600 mb-1">كلمة المرور المؤقتة</label>
                <input value={form.password} onChange={e => f('password', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-green-300 outline-none font-mono" dir="ltr" />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  مجموعات AD (افصل بفاصلة)
                  {preview?.ad_groups && <span className="text-gray-400 font-normal"> — افتراضي: {preview.ad_groups}</span>}
                </label>
                <input value={form.ad_groups_override} onChange={e => f('ad_groups_override', e.target.value)}
                  placeholder="Domain Users, IT Staff, VPN Users"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-green-300 outline-none font-mono" dir="ltr" />
              </div>
            </div>

            {/* Preview card */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <p className="text-xs font-bold text-gray-500 mb-3 uppercase">معاينة الحساب</p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  ['👤 Username',     form.username  || '—'],
                  ['📧 Work Email',   form.work_email || '—'],
                  ['🔑 Password',     form.password  || '—'],
                  ['🏛️ AD Groups',    form.ad_groups_override || preview?.ad_groups || '—'],
                  ['📁 AD OU',        preview?.ad_ou || 'غير محدد'],
                ].map(([k, v]) => (
                  <div key={k}>
                    <span className="text-gray-400">{k}: </span>
                    <span className="font-mono text-gray-700">{v}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setStep(1)} className="px-6 py-2.5 border border-gray-300 rounded-xl text-sm hover:bg-gray-50 transition">← رجوع</button>
              <button onClick={() => setStep(3)} className="flex-1 py-2.5 bg-green-600 text-white rounded-xl font-semibold hover:bg-green-700 transition">التالي ←</button>
            </div>
          </motion.div>
        )}

        {/* ── Step 3: Confirm ── */}
        {step === 3 && (
          <motion.div key="s3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
            className="space-y-4">
            <div className="bg-gradient-to-br from-green-50 to-teal-50 border border-green-200 rounded-2xl p-5">
              <h4 className="font-bold text-gray-800 mb-4 text-lg">📋 مراجعة قبل التنفيذ</h4>
              <div className="grid grid-cols-2 gap-3 text-sm">
                {[
                  ['👤 الاسم',          form.full_name],
                  ['💼 الوظيفة',        form.job_title || '—'],
                  ['🏢 القسم',          depts.find(d => d.id == form.department_id)?.name_ar || '—'],
                  ['📅 التعيين',        form.hire_date || '—'],
                  ['🔑 Username',       form.username],
                  ['📧 Work Email',     form.work_email],
                  ['🔒 Temp Password',  form.password],
                  ['🏛️ AD Groups',      form.ad_groups_override || '—'],
                ].map(([k, v]) => (
                  <div key={k} className="flex gap-2">
                    <span className="text-gray-500 flex-shrink-0">{k}:</span>
                    <span className="font-medium text-gray-800 font-mono text-xs break-all">{v}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-xs text-blue-700">
              ℹ️ النظام سيحاول تنفيذ الخطوات التلقائية حسب الإعدادات. الخطوات غير المُكتملة ستُحفظ كـ "يدوي" لتنفيذها لاحقاً.
            </div>

            <div className="flex gap-3">
              <button onClick={() => setStep(2)} className="px-6 py-2.5 border border-gray-300 rounded-xl text-sm hover:bg-gray-50 transition">← رجوع</button>
              <button onClick={execute} disabled={running}
                className="flex-1 py-2.5 bg-gradient-to-r from-green-600 to-teal-600 text-white rounded-xl font-bold hover:opacity-90 transition shadow-md shadow-green-200">
                {running ? '⏳ جاري التنفيذ...' : '🚀 تنفيذ Onboarding'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
// Main Page
// ══════════════════════════════════════════════════════════════
export default function Onboarding() {
  const { lang } = useLang();
  const [tab, setTab]         = useState('wizard');
  const [historyKey, setHistoryKey] = useState(0);

  const TABS = [
    { key: 'wizard',   label: '🧙 Onboarding جديد', en: 'New Onboarding' },
    { key: 'history',  label: '📋 السجل',            en: 'History'        },
    { key: 'settings', label: '⚙️ الإعدادات',        en: 'Settings'       },
  ];

  return (
    <div className="p-6 min-h-full" dir="rtl">
      {/* ── Header ── */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-green-500 to-teal-600 flex items-center justify-center text-2xl shadow-md">
            🆕
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Onboarding System</h1>
            <p className="text-sm text-gray-500">استقبال الموظفين الجدد وتجهيز حساباتهم تلقائياً</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-bold rounded-full">Beta</span>
        </div>
      </div>

      {/* ── Tabs ── */}
      <div className="flex gap-2 mb-6 bg-gray-100 p-1 rounded-2xl w-fit">
        {TABS.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`px-5 py-2 rounded-xl text-sm font-semibold transition-all ${
              tab === t.key ? 'bg-white shadow text-gray-800' : 'text-gray-500 hover:text-gray-700'
            }`}>
            {lang === 'ar' ? t.label : t.en}
          </button>
        ))}
      </div>

      {/* ── Content ── */}
      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
          {tab === 'wizard'   && <WizardTab onDone={() => setHistoryKey(k => k + 1)} />}
          {tab === 'history'  && <HistoryTab key={historyKey} />}
          {tab === 'settings' && <SettingsTab />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

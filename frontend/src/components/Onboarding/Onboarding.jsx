import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { FiUser, FiKey, FiCheckCircle, FiSettings, FiList, FiCheck, FiX, FiShield, FiMail, FiGlobe } from 'react-icons/fi';
import PageHeader from '../PageHeader';
import { useLang } from '../../contexts/LanguageContext';

const API = `/api`;
const hdr = () => ({ 'Content-Type': 'application/json' });
const apiFetch = (url, opts = {}) => fetch(`${API}${url}`, { ...opts, credentials: 'include', headers: hdr() });

// ── Status config ─────────────────────────────────────────────
const STEP_STATUS = {
  completed: { bg: 'bg-emerald-500/10', text: 'text-emerald-500', dot: 'bg-emerald-500', border: 'border-emerald-500/20' },
  failed:    { bg: 'bg-rose-500/10',    text: 'text-rose-500',    dot: 'bg-rose-500',    border: 'border-rose-500/20' },
  manual:    { bg: 'bg-amber-500/10',   text: 'text-amber-500',   dot: 'bg-amber-500',   border: 'border-amber-500/20' },
  skipped:   { bg: 'bg-slate-500/10',   text: 'text-slate-400',   dot: 'bg-slate-400',   border: 'border-slate-500/20' },
  pending:   { bg: 'bg-indigo-500/10',  text: 'text-indigo-500',  dot: 'bg-indigo-500',  border: 'border-indigo-500/20' },
};
const REQ_STATUS = {
  completed: { color: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' },
  partial:   { color: 'bg-amber-500/10 text-amber-600 border-amber-500/20' },
  failed:    { color: 'bg-rose-500/10 text-rose-600 border-rose-500/20' },
  pending:   { color: 'bg-indigo-500/10 text-indigo-600 border-indigo-500/20' },
};

// ── Shared UI Components ──────────────────────────────────────────
const InputField = ({ label, icon, renderRight, ...props }) => (
  <div className="relative group">
    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 ml-1">{label}</label>
    <div className="relative flex items-center">
      {icon && (
        <div className="absolute left-4 text-slate-400 group-focus-within:text-indigo-500 transition-colors pointer-events-none">
          {icon}
        </div>
      )}
      <input
        {...props}
        className={`w-full bg-white/50 backdrop-blur-sm border border-slate-200/60 text-slate-800 text-sm rounded-2xl px-4 py-3 outline-none transition-all duration-300 focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500/50 hover:border-slate-300/80 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.05)] ${icon ? 'pl-11' : ''} ${props.className || ''}`}
      />
      {renderRight && <div className="absolute right-3 top-1/2 -translate-y-1/2">{renderRight}</div>}
    </div>
  </div>
);

// ── Templates Tab ─────────────────────────────────────────────────
function TemplatesTab() {
  const { t } = useLang();
  const [templates, setTemplates] = useState([]);
  const [depts, setDepts]         = useState([]);
  const [editing, setEditing]     = useState(null); // null | {} | {id,...}
  const [loading, setLoading]     = useState(true);
  const [saving, setSaving]       = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([
      apiFetch('/onboarding/templates').then(r => r.json()),
      apiFetch('/departments').then(r => r.json()),
    ]).then(([tpls, deps]) => {
      setTemplates(Array.isArray(tpls) ? tpls : []);
      setDepts(Array.isArray(deps) ? deps : []);
      setLoading(false);
    }).catch(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!editing?.name) return toast.error(t('onboarding.template_name') + ' مطلوب');
    setSaving(true);
    try {
      const method = editing.id ? 'PUT' : 'POST';
      const url = editing.id ? `/onboarding/templates/${editing.id}` : '/onboarding/templates';
      await apiFetch(url, { method, body: JSON.stringify(editing) });
      toast.success(t('onboarding.template_saved'), { icon: '✅' });
      setEditing(null);
      load();
    } catch { toast.error('فشل الحفظ'); }
    setSaving(false);
  };

  const del = async (id) => {
    if (!window.confirm(t('onboarding.template_delete_confirm'))) return;
    await apiFetch(`/onboarding/templates/${id}`, { method: 'DELETE' });
    toast.success(t('onboarding.template_deleted'));
    load();
  };

  if (loading) return <div className="flex justify-center py-20"><div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" /></div>;

  return (
    <div className="max-w-5xl mx-auto space-y-4">
      <div className="flex justify-end">
        <button onClick={() => setEditing({ name:'', department_id:'', ad_groups:'', email_format:'', notes:'' })}
          className="px-5 py-2.5 bg-slate-900 text-white text-sm font-semibold rounded-xl shadow-lg shadow-slate-900/20 hover:bg-slate-800 transition-all flex items-center gap-2">
          <span className="text-lg leading-none">+</span> {t('onboarding.template_add')}
        </button>
      </div>

      {templates.length === 0 && !editing && (
        <div className="text-center py-20 bg-white/40 backdrop-blur-sm rounded-[2rem] border border-white/40 shadow-xl">
          <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center text-2xl mx-auto mb-4">📋</div>
          <p className="text-slate-500 font-medium">{t('onboarding.templates_empty')}</p>
        </div>
      )}

      {/* Edit / New Form */}
      <AnimatePresence>
        {editing && (
          <motion.div initial={{ opacity:0, y:-10 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:-10 }}
            className="bg-white/70 backdrop-blur-xl rounded-[2rem] border border-white/60 shadow-xl p-6 space-y-5">
            <h3 className="font-bold text-slate-800 text-lg">{editing.id ? t('onboarding.template_edit') : t('onboarding.template_add')}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <InputField label={t('onboarding.template_name')} value={editing.name || ''} onChange={e => setEditing(p=>({...p, name:e.target.value}))} placeholder="e.g. IT Department Template" />
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 ml-1">{t('onboarding.template_dept')}</label>
                <select value={editing.department_id || ''} onChange={e => setEditing(p=>({...p, department_id: e.target.value}))}
                  className="w-full bg-white/50 border border-slate-200/60 text-slate-800 text-sm rounded-2xl px-4 py-3 outline-none focus:ring-4 focus:ring-indigo-500/20 shadow-sm">
                  <option value="">{t('onboarding.select_dept')}</option>
                  {depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <InputField label={t('onboarding.template_ad_groups')} value={editing.ad_groups || ''} onChange={e => setEditing(p=>({...p, ad_groups:e.target.value}))} dir="ltr" placeholder="IT Staff, Domain Users" />
              <InputField label={t('onboarding.template_email_format')} value={editing.email_format || ''} onChange={e => setEditing(p=>({...p, email_format:e.target.value}))} dir="ltr" placeholder="{firstname}.{lastname}" />
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 ml-1">{t('onboarding.template_notes')}</label>
                <textarea value={editing.notes || ''} onChange={e => setEditing(p=>({...p, notes:e.target.value}))} rows={2}
                  className="w-full bg-white/50 border border-slate-200/60 text-slate-800 text-sm rounded-2xl px-4 py-3 outline-none focus:ring-4 focus:ring-indigo-500/20 shadow-sm resize-none" dir="auto" />
              </div>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button onClick={save} disabled={saving}
                className="px-6 py-2.5 bg-slate-900 text-white text-sm font-semibold rounded-xl shadow-lg hover:bg-slate-800 transition-all disabled:opacity-60">
                {saving ? t('onboarding.saving') : t('onboarding.template_save')}
              </button>
              <button onClick={() => setEditing(null)} className="px-5 py-2.5 bg-white border border-slate-200 text-slate-600 text-sm font-medium rounded-xl hover:bg-slate-50 transition">
                {t('onboarding.template_cancel')}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Templates List */}
      {templates.map((tpl, i) => (
        <motion.div key={tpl.id} initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay: i*0.05 }}
          className="bg-white/60 backdrop-blur-md rounded-2xl border border-white/60 shadow-lg p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center font-bold text-lg flex-shrink-0">📋</div>
            <div>
              <h4 className="font-bold text-slate-800">{tpl.name}</h4>
              <div className="flex flex-wrap gap-2 mt-1.5">
                {tpl.dept_name && <span className="text-[11px] px-2 py-0.5 rounded-lg bg-slate-100 text-slate-500 font-medium">{tpl.dept_name}</span>}
                {tpl.email_format && <span className="text-[11px] px-2 py-0.5 rounded-lg bg-blue-50 text-blue-600 font-mono">{tpl.email_format}</span>}
                {tpl.ad_groups && <span className="text-[11px] px-2 py-0.5 rounded-lg bg-purple-50 text-purple-600 font-medium truncate max-w-[200px]">{tpl.ad_groups}</span>}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button onClick={() => setEditing({ ...tpl })} className="px-4 py-2 bg-white border border-slate-200 text-slate-600 text-sm font-medium rounded-xl hover:bg-slate-50 transition">{t('onboarding.template_edit')}</button>
            <button onClick={() => del(tpl.id)} className="px-4 py-2 bg-rose-50 border border-rose-200 text-rose-600 text-sm font-medium rounded-xl hover:bg-rose-100 transition">{t('onboarding.template_delete')}</button>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

// ── Settings Form ─────────────────────────────────────────────────
function SettingsTab() {
  const { t } = useLang();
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
      toast.success(t('onboarding.settings_saved'), { icon: '✨' });
    } catch { toast.error(t('onboarding.settings_save_failed')); }
    setSaving(false);
  };

  const SECTIONS = [
    { key: 'email',   title: t('onboarding.section_email'),   icon: <FiMail />,     gradient: 'from-blue-600 to-indigo-600',  shadow: 'shadow-blue-500/20' },
    { key: 'general', title: t('onboarding.section_general'), icon: <FiSettings />, gradient: 'from-slate-700 to-slate-900', shadow: 'shadow-slate-500/20' },
  ];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 max-w-7xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="col-span-1 border border-purple-500/20 bg-gradient-to-br from-purple-500/5 to-fuchsia-500/5 backdrop-blur-md p-6 rounded-[2rem] shadow-lg shadow-purple-500/5 flex items-start gap-5">
        <div className="w-12 h-12 rounded-2xl bg-white border border-purple-500/20 shadow-sm flex items-center justify-center text-purple-600 text-xl flex-shrink-0">
          <FiShield />
        </div>
        <div>
          <h3 className="font-bold text-lg text-purple-900 mb-2 tracking-tight">{t('onboarding.ad_card_title')}</h3>
          <p className="text-sm text-slate-600 leading-relaxed">{t('onboarding.ad_card_desc')}</p>
          <a href="#/it/active-directory" className="inline-flex items-center gap-2 mt-4 text-sm font-semibold text-purple-600 hover:text-purple-800 transition-colors bg-white/50 px-4 py-2 rounded-xl">
            {t('onboarding.ad_card_link')}
          </a>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="col-span-1 border border-sky-500/20 bg-gradient-to-br from-sky-500/5 to-cyan-500/5 backdrop-blur-md p-6 rounded-[2rem] shadow-lg shadow-sky-500/5 flex items-start gap-5">
        <div className="w-12 h-12 rounded-2xl bg-white border border-sky-500/20 shadow-sm flex items-center justify-center text-sky-600 text-xl flex-shrink-0">
          <FiGlobe />
        </div>
        <div>
          <h3 className="font-bold text-lg text-sky-900 mb-2 tracking-tight">{t('onboarding.cpanel_card_title')}</h3>
          <p className="text-sm text-slate-600 leading-relaxed">{t('onboarding.cpanel_card_desc')}</p>
          <a href="#/it/email-accounts" className="inline-flex items-center gap-2 mt-4 text-sm font-semibold text-sky-600 hover:text-sky-800 transition-colors bg-white/50 px-4 py-2 rounded-xl">
            {t('onboarding.cpanel_card_link')}
          </a>
        </div>
      </motion.div>

      {SECTIONS.map((sec, idx) => {
        const items = settings.filter(s => s.category === sec.key);
        if (!items.length) return null;
        return (
          <motion.div key={sec.key} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.1 + 0.2 }}
            className="relative rounded-[2rem] border border-white/40 bg-white/40 backdrop-blur-xl shadow-xl shadow-slate-200/40 overflow-hidden flex flex-col">
            
            <div className="px-6 py-6 border-b border-slate-200/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${sec.gradient} text-white shadow-lg ${sec.shadow} flex items-center justify-center text-xl`}>
                  {sec.icon}
                </div>
                <div>
                  <h3 className="font-bold text-lg text-slate-800 tracking-tight">{sec.title}</h3>
                  <p className="text-xs text-slate-500 font-medium">{items.length} {t('onboarding.configurations')}</p>
                </div>
              </div>
              <button onClick={() => save(sec.key)} disabled={saving === sec.key}
                className={`px-5 py-2.5 bg-slate-900 text-white text-sm font-semibold rounded-xl shadow-lg shadow-slate-900/20 transition-all hover:bg-slate-800 active:scale-95 ${saving === sec.key ? 'opacity-70 cursor-not-allowed' : ''}`}>
                {saving === sec.key ? t('onboarding.saving') : t('onboarding.save_changes')}
              </button>
            </div>

            <div className="p-6 flex-1 space-y-6">
              {items.map(s => {
                const sLabel = t(`onboarding.setting.${s.key}.label`, s.label);
                const sDesc  = t(`onboarding.setting.${s.key}.description`, s.description);
                return (
                <div key={s.key} className="group">
                  <label className="block text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider">{sLabel}</label>
                  {s.setting_type === 'password' ? (
                    <input type="password" value={vals[s.key] || ''} onChange={e => setVals(v => ({...v, [s.key]: e.target.value}))}
                      placeholder={sDesc}
                      className="w-full px-4 py-3 text-sm bg-white/50 border border-slate-200/60 rounded-2xl focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500/50 outline-none transition-all shadow-sm font-mono tracking-widest" dir="ltr" />
                  ) : s.setting_type === 'boolean' ? (
                    <label className="flex items-center justify-between cursor-pointer p-3 bg-white/50 border border-slate-200/60 rounded-2xl hover:bg-white transition-colors shadow-sm">
                      <span className="text-sm font-medium text-slate-700">{sDesc}</span>
                      <div className={`relative w-12 h-6 rounded-full transition-colors duration-300 shadow-inner flex-shrink-0 ${vals[s.key] === 'true' ? 'bg-indigo-500' : 'bg-slate-200'}`}
                        onClick={() => setVals(v => ({...v, [s.key]: vals[s.key] === 'true' ? 'false' : 'true'}))}>
                        <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all duration-300 ${vals[s.key] === 'true' ? 'left-7' : 'left-1'}`} />
                      </div>
                    </label>
                  ) : s.setting_type === 'textarea' ? (
                    <textarea value={vals[s.key] || ''} onChange={e => setVals(v => ({...v, [s.key]: e.target.value}))}
                      rows={4} placeholder={sDesc}
                      className="w-full px-4 py-3 text-sm bg-white/50 border border-slate-200/60 rounded-2xl focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500/50 outline-none transition-all shadow-sm resize-none" dir="auto" />
                  ) : (
                    <input type="text" value={vals[s.key] || ''} onChange={e => setVals(v => ({...v, [s.key]: e.target.value}))}
                      placeholder={sDesc}
                      className="w-full px-4 py-3 text-sm bg-white/50 border border-slate-200/60 rounded-2xl focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500/50 outline-none transition-all shadow-sm" dir="auto" />
                  )}
                  {sDesc && s.setting_type !== 'boolean' && (
                    <p className="text-[11px] text-slate-400 mt-2 leading-relaxed whitespace-pre-line">{sDesc}</p>
                  )}
                </div>
                );
              })}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

// ── Request Details Modal ─────────────────────────────────────────
function RequestModal({ req, onClose }) {
  const { t } = useLang();
  const steps = req?.steps || [];
  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-50 flex items-center justify-center p-4 sm:p-6" dir="ltr">
      <motion.div initial={{ scale: 0.95, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0, y: 20 }}
        className="bg-white rounded-[2rem] shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden border border-white/20">
        
        <div className="relative px-8 py-8 overflow-hidden flex-shrink-0 bg-gradient-to-br from-slate-900 to-slate-800 text-white">
          <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/3 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/3 w-64 h-64 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
          
          <div className="relative flex items-start justify-between z-10">
            <div className="flex gap-4 items-center">
              <div className="w-16 h-16 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center text-3xl shadow-inner border border-white/20">
                <FiUser />
              </div>
              <div>
                <p className="text-slate-400 text-xs font-bold tracking-widest uppercase mb-1">{t('onboarding.modal_request')}{req.id}</p>
                <h3 className="text-white font-bold text-2xl">{req.employee_name}</h3>
                {req.dept_name && <span className="inline-block mt-2 px-3 py-1 rounded-full bg-white/10 text-slate-200 text-xs font-medium backdrop-blur-sm border border-white/10">{req.dept_name}</span>}
              </div>
            </div>
            <button onClick={onClose} className="w-10 h-10 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-all flex items-center justify-center backdrop-blur-sm border border-white/10">
              <FiX />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto p-8 flex-1 custom-scrollbar bg-slate-50/50">
          <h4 className="text-sm font-bold text-slate-800 mb-6 flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-indigo-500"></span> {t('onboarding.modal_timeline')}
          </h4>

          <div className="relative pr-4">
            <div className="absolute top-4 bottom-4 right-1 w-[2px] bg-slate-200/60 rounded-full" />
            <div className="space-y-6 relative">
              {steps.map((step, i) => {
                const sc = STEP_STATUS[step.status] || STEP_STATUS.pending;
                return (
                  <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}
                    key={i} className="flex gap-5 relative group">
                    <div className={`w-10 h-10 rounded-2xl flex-shrink-0 flex items-center justify-center border border-white ${sc.bg} z-10 shadow-sm relative mr-[-19px]`}>
                      <div className={`w-3 h-3 rounded-full ${sc.dot} shadow-sm`} />
                    </div>

                    <div className={`flex-1 rounded-2xl p-4 bg-white border ${sc.border} shadow-[0_2px_10px_-3px_rgba(0,0,0,0.05)] transition-all group-hover:shadow-md`}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-semibold text-slate-800 text-sm">{step.label}</span>
                        <span className={`text-[10px] px-2.5 py-1 rounded-md font-bold uppercase tracking-wider ${sc.bg} ${sc.text}`}>{t(`onboarding.step_status_${step.status}`)}</span>
                      </div>
                      {step.result && (
                        <p className={`text-xs p-3 rounded-xl font-mono leading-relaxed bg-slate-50 border border-slate-100/50 text-slate-600`} dir="ltr">{step.result}</p>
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
  const { t } = useLang();
  const [requests, setRequests] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    apiFetch('/onboarding/requests').then(r => r.json()).then(rows => {
      const parsed = (Array.isArray(rows) ? rows : []).map(r => ({ ...r, steps: typeof r.steps === 'string' ? JSON.parse(r.steps) : (Array.isArray(r.steps) ? r.steps : []) }));
      setRequests(parsed);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex justify-center min-h-[400px] items-center">
      <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto space-y-4">
      {requests.length === 0 ? (
        <div className="text-center py-20 bg-white/40 backdrop-blur-sm rounded-[2rem] border border-white/40 shadow-xl shadow-slate-200/20">
          <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center text-2xl mx-auto mb-4"><FiList /></div>
          <p className="text-slate-500 font-medium">{t('onboarding.no_records')}</p>
        </div>
      ) : (
        requests.map((r, i) => {
          const sc = REQ_STATUS[r.status] || REQ_STATUS.pending;
          const progress = r.steps?.length ? Math.round((r.steps.filter(s => s.status === 'completed').length / r.steps.length) * 100) : 0;
          return (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} key={r.id}
              onClick={() => setSelected(r)}
              className="group cursor-pointer bg-white/60 backdrop-blur-md rounded-2xl border border-white/60 shadow-lg shadow-slate-200/20 hover:shadow-xl hover:bg-white transition-all p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-slate-100 text-slate-500 rounded-xl flex items-center justify-center font-mono text-sm font-bold group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                  #{r.id}
                </div>
                <div>
                  <h4 className="font-bold text-slate-800 text-lg group-hover:text-indigo-600 transition-colors">{r.employee_name}</h4>
                  <p className="text-sm text-slate-500 font-medium">{r.dept_name || t('onboarding.no_dept')}</p>
                </div>
              </div>

              <div className="flex items-center gap-6 w-full sm:w-auto">
                <div className="hidden md:flex flex-col items-end">
                  <span className={`px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wider border ${sc.color}`}>
                    {t(`onboarding.req_status_${r.status}`)}
                  </span>
                </div>
                
                <div className="flex-1 sm:w-48 bg-slate-100 rounded-full h-2.5 overflow-hidden" dir="ltr">
                  <div className={`h-full rounded-full transition-all duration-1000 ${progress === 100 ? 'bg-emerald-500' : 'bg-indigo-500'}`} style={{ width: `${progress}%` }} />
                </div>
                <span className="text-sm font-bold text-slate-600 w-10 text-left">{progress}%</span>
              </div>
            </motion.div>
          );
        })
      )}
      <AnimatePresence>
        {selected && <RequestModal req={selected} onClose={() => setSelected(null)} />}
      </AnimatePresence>
    </div>
  );
}

// ── Wizard Tab ────────────────────────────────────────────────────
function WizardTab({ onDone }) {
  const { t, isRTL } = useLang();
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
    fetch(`${API}/departments`, { credentials: 'include', headers: hdr() }).then(r => r.json()).then(setDepts).catch(() => {});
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
      const r = await apiFetch('/onboarding/execute', { method: 'POST', body: JSON.stringify(form) });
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
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white/80 backdrop-blur-xl rounded-[2.5rem] shadow-2xl shadow-indigo-500/10 p-10 border border-white relative overflow-hidden text-center z-10">
          <div className="inline-flex w-24 h-24 rounded-full bg-white shadow-xl items-center justify-center text-5xl mb-6 relative border border-slate-100">
            {failed.length > 0 ? '⚠️' : '🎉'}
          </div>
          <h2 className="text-3xl font-bold text-slate-800 mb-3">{failed.length > 0 ? t('onboarding.result_partial') : t('onboarding.result_success')}</h2>
          <p className="text-slate-500 font-medium mb-10 text-lg">{t('onboarding.result_provisioned')} <span className="text-indigo-600 font-bold">{form.full_name}</span></p>

          <div className={`grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10 ${isRTL ? 'text-right' : 'text-left'}`}>
            {result.steps.map((step, i) => {
              const sc = STEP_STATUS[step.status] || STEP_STATUS.pending;
              return (
                <div key={i} className={`rounded-2xl p-4 border bg-white shadow-sm flex items-start gap-4 transition-all hover:-translate-y-1 hover:shadow-md ${sc.border}`}>
                  <div className={`w-10 h-10 rounded-xl flex-shrink-0 flex items-center justify-center ${sc.bg} ${sc.text} text-xl`}>
                    {step.status === 'completed' ? <FiCheck /> : step.status === 'failed' ? <FiX /> : step.status === 'manual' ? '✋' : '—'}
                  </div>
                  <div>
                    <h5 className="font-semibold text-slate-800 text-sm mb-1">{step.label}</h5>
                    <p className="text-xs text-slate-500 leading-snug">{step.result || t(`onboarding.step_status_${step.status}`)}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <button onClick={() => { setResult(null); setStep(1); setForm({full_name:'',employee_code:'',job_title:'',department_id:'',phone:'',extension:'',hire_date:'',personal_email:'',notes:'',username:'',work_email:'',password:'',ad_groups_override:''}); setPreview(null); }}
            className={`px-8 py-3.5 rounded-xl font-bold text-white shadow-xl hover:opacity-90 active:scale-95 transition-all text-lg ${failed.length ? 'bg-slate-800' : 'bg-gradient-to-r from-indigo-600 to-blue-600'}`}>
            {t('onboarding.btn_new_onboarding')}
          </button>
        </motion.div>
      </div>
    );
  }

  // ── WIZARD UI ──
  const STEPS_CFG = [
    { n: 1, title: t('onboarding.step_personal'), icon: <FiUser /> },
    { n: 2, title: t('onboarding.step_accounts'), icon: <FiKey /> },
    { n: 3, title: t('onboarding.step_confirm'),  icon: <FiCheckCircle /> },
  ];

  return (
    <div className="max-w-4xl mx-auto">
      {/* Stepper */}
      <div className="mb-12 px-4 md:px-12 relative mt-4">
        <div className="absolute top-1/2 left-4 md:left-12 right-4 md:right-12 h-1.5 bg-white/50 backdrop-blur-sm -translate-y-1/2 rounded-full overflow-hidden z-0 shadow-inner" dir="ltr">
          <div className="h-full bg-gradient-to-r from-indigo-500 to-blue-500 transition-all duration-700 ease-out" style={{ width: `${((step - 1) / (STEPS_CFG.length - 1)) * 100}%` }} />
        </div>
        <div className="relative z-10 flex justify-between">
          {STEPS_CFG.map((s) => {
            const active = step >= s.n;
            const current = step === s.n;
            return (
              <div key={s.n} className="flex flex-col items-center gap-3">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-xl transition-all duration-500 ${active ? 'bg-gradient-to-br from-indigo-600 to-blue-600 text-white shadow-lg shadow-indigo-600/40 scale-110' : 'bg-white/80 backdrop-blur-sm text-slate-400 border border-slate-200/60 shadow-sm'}`}>
                  {s.icon}
                </div>
                <span className={`text-[11px] md:text-sm font-bold uppercase tracking-wider transition-colors absolute -bottom-8 w-32 text-center flex justify-center ${current ? 'text-indigo-900' : active ? 'text-slate-700' : 'text-slate-400'}`}>
                  {s.title}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-white/60 backdrop-blur-xl rounded-[2.5rem] shadow-2xl shadow-indigo-500/5 border border-white/60 p-6 md:p-10 min-h-[400px] mt-12">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div key="s1" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3 }} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <InputField label={t('onboarding.field_full_name')} value={form.full_name} onChange={e => f('full_name', e.target.value)} placeholder="e.g. Ahmed Ali" autoFocus icon={<FiUser />} />
                  {preview && <p className="text-xs text-indigo-600 font-bold mt-2 ml-2" dir="ltr">{t('onboarding.suggested')} {preview.email}</p>}
                </div>
                <InputField label={t('onboarding.field_employee_code')} value={form.employee_code} onChange={e => f('employee_code', e.target.value)} placeholder="EMP-001" dir="ltr" />
                <div className="relative group">
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 ml-1">{t('onboarding.field_department')}</label>
                  <select value={form.department_id} onChange={e => f('department_id', e.target.value)}
                    className="w-full bg-white/50 backdrop-blur-sm border border-slate-200/60 text-slate-800 text-sm rounded-2xl px-4 py-3 outline-none focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500/50 shadow-sm appearance-none cursor-pointer hover:border-slate-300 pr-10">
                    <option value="">{t('onboarding.select_dept')}</option>
                    {depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <InputField label={t('onboarding.field_job_title')} value={form.job_title} onChange={e => f('job_title', e.target.value)} />
                <InputField label={t('onboarding.field_phone')} value={form.phone} onChange={e => f('phone', e.target.value)} dir="ltr" />
                <InputField label={t('onboarding.field_extension')} value={form.extension} onChange={e => f('extension', e.target.value)} dir="ltr" placeholder="e.g. 101" />
                <InputField label={t('onboarding.field_hire_date')} type="date" value={form.hire_date} onChange={e => f('hire_date', e.target.value)} dir="ltr" />
                <div className="md:col-span-2">
                  <InputField label={t('onboarding.field_personal_email')} type="email" value={form.personal_email} onChange={e => f('personal_email', e.target.value)} placeholder="user@gmail.com" dir="ltr" icon={<FiMail />} />
                  <p className="text-xs text-slate-500 mt-2 ml-2">{t('onboarding.field_personal_email_hint')}</p>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 ml-1">{t('onboarding.field_notes')}</label>
                  <textarea value={form.notes} onChange={e => f('notes', e.target.value)} rows={2} placeholder={t('onboarding.field_notes_placeholder')}
                    className="w-full bg-white/50 backdrop-blur-sm border border-slate-200/60 text-slate-800 text-sm rounded-2xl px-4 py-3 outline-none transition-all duration-300 focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500/50 hover:border-slate-300/80 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.05)] resize-none" dir="auto" />
                </div>
              </div>
              <div className="flex justify-end pt-6 border-t border-slate-200/50 mt-8">
                <button onClick={() => { if (!form.full_name) { toast.error(t('onboarding.full_name_required')); return; } setStep(2); }}
                  className="px-8 py-3.5 bg-slate-900 text-white rounded-xl font-bold shadow-lg shadow-slate-900/20 hover:bg-slate-800 transition-all w-full md:w-auto">
                  {t('onboarding.next_accounts')}
                </button>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div key="s2" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3 }} className="space-y-6">
              <div className="bg-gradient-to-r from-indigo-500/10 to-blue-500/10 rounded-2xl p-5 border border-indigo-500/20 text-indigo-900 flex gap-4 backdrop-blur-sm">
                <div className="text-3xl">✨</div>
                <div>
                  <h4 className="font-bold mb-1">{t('onboarding.wizard_auto_title')}</h4>
                  <p className="text-sm font-medium opacity-80">{t('onboarding.wizard_auto_desc')}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <InputField label={t('onboarding.field_username')} value={form.username} onChange={e => f('username', e.target.value)} dir="ltr" className="font-mono text-indigo-700 font-bold bg-white" />
                <InputField label={t('onboarding.field_work_email')} type="email" value={form.work_email} onChange={e => f('work_email', e.target.value)} dir="ltr" className="font-mono text-indigo-700 font-bold bg-white" />
                <div className="md:col-span-2">
                  <InputField label={t('onboarding.field_initial_password')} value={form.password} onChange={e => f('password', e.target.value)} dir="ltr" className="font-mono bg-amber-500/5 text-amber-700 font-bold border-amber-500/20" />
                </div>
                <div className="md:col-span-2">
                  <InputField label={t('onboarding.field_ad_groups')} value={form.ad_groups_override} onChange={e => f('ad_groups_override', e.target.value)} dir="ltr" placeholder="IT Staff, Domain Users" className="font-mono text-sm" />
                  <p className="text-xs text-slate-400 mt-1.5 ml-2">{t('onboarding.field_ad_groups_hint')}</p>
                </div>
              </div>

              <div className="flex justify-between pt-6 border-t border-slate-200/50 mt-8">
                <button onClick={() => setStep(1)} className="px-6 py-3 bg-white border border-slate-200 text-slate-600 rounded-xl font-bold hover:bg-slate-50 transition shadow-sm">{t('onboarding.btn_back')}</button>
                <button onClick={() => setStep(3)} className="px-8 py-3.5 bg-slate-900 text-white rounded-xl font-bold shadow-lg shadow-slate-900/20 hover:bg-slate-800 transition-all">{t('onboarding.btn_review')}</button>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div key="s3" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.3 }} className="space-y-8">
              <div className="text-center mb-8">
                <h3 className="text-2xl font-bold text-slate-800 mb-2">{t('onboarding.confirm_title')}</h3>
                <p className="text-slate-500 font-medium">{t('onboarding.confirm_subtitle')}</p>
              </div>

              <div className="bg-white/50 backdrop-blur-md rounded-[2rem] p-6 md:p-8 border border-white shadow-xl shadow-slate-200/20">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6">
                  {[
                    { label: t('onboarding.review_full_name'),       val: form.full_name },
                    { label: t('onboarding.field_employee_code'),     val: form.employee_code },
                    { label: t('onboarding.field_job_title'),         val: form.job_title },
                    { label: t('onboarding.field_hire_date'),         val: form.hire_date },
                    { label: t('onboarding.field_phone'),             val: form.phone },
                    { label: t('onboarding.field_extension'),         val: form.extension },
                    { label: t('onboarding.review_personal_email'),   val: form.personal_email, mono: true },
                    { label: t('onboarding.review_work_email'),       val: form.work_email,     mono: true },
                    { label: t('onboarding.review_username'),         val: form.username,       mono: true },
                    { label: t('onboarding.field_initial_password'),  val: form.password,       mono: true },
                    { label: t('onboarding.field_ad_groups'),         val: form.ad_groups_override, mono: true },
                  ].filter(item => item.val).map((item, i) => (
                    <div key={i} className="flex flex-col border-b border-slate-200/50 pb-3">
                      <span className="text-xs uppercase font-bold text-slate-400 mb-1">{item.label}</span>
                      <span className={`text-base text-slate-800 font-semibold ${item.mono ? 'font-mono text-indigo-700' : ''}`} dir={item.mono ? "ltr" : (isRTL ? "rtl" : "ltr")}>{item.val || '—'}</span>
                    </div>
                  ))}
                  {form.notes && (
                    <div className="md:col-span-2 flex flex-col border-b border-slate-200/50 pb-3">
                      <span className="text-xs uppercase font-bold text-slate-400 mb-1">{t('onboarding.field_notes')}</span>
                      <span className="text-sm text-slate-600">{form.notes}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-between items-center pt-6 mt-4">
                <button onClick={() => setStep(2)} className="px-6 py-3 bg-white border border-slate-200 text-slate-600 rounded-xl font-bold hover:bg-slate-50 transition shadow-sm">{t('onboarding.btn_edit')}</button>
                <button onClick={execute} disabled={running} className="px-12 py-4 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-2xl font-bold text-lg shadow-xl shadow-indigo-600/30 hover:shadow-2xl hover:-translate-y-1 active:scale-95 transition-all">
                  {running ? t('onboarding.btn_processing') : t('onboarding.btn_execute')}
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
  const { t, isRTL } = useLang();
  const [tab, setTab] = useState('wizard');
  const [historyKey, setHistoryKey] = useState(0);

  const TABS = [
    { key: 'wizard',    label: t('onboarding.tab_wizard'),    icon: '✨' },
    { key: 'history',   label: t('onboarding.tab_history'),   icon: '📋' },
    { key: 'templates', label: t('onboarding.tab_templates'), icon: '🗂️' },
    { key: 'settings',  label: t('onboarding.tab_settings'),  icon: '⚙️' },
  ];

  return (
    <div className="min-h-full bg-slate-50 relative overflow-hidden p-4 md:p-8 font-sans" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Dynamic Backgrounds */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-[-20%] right-[-10%] w-[800px] h-[800px] bg-gradient-to-br from-indigo-300/30 to-purple-300/30 rounded-full blur-[120px] opacity-70" />
        <div className="absolute bottom-[-20%] left-[-10%] w-[600px] h-[600px] bg-gradient-to-tr from-blue-300/30 to-teal-300/30 rounded-full blur-[100px] opacity-70" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto flex flex-col h-full">
        <PageHeader title={t('onboarding.page_title')} subtitle={t('onboarding.page_subtitle')}>
          <div className="bg-white/40 backdrop-blur-xl p-1.5 rounded-2xl shadow-sm border border-white/60 flex gap-1">
            {TABS.map(tb => (
              <button key={tb.key} onClick={() => setTab(tb.key)}
                className={`relative px-5 py-2.5 rounded-xl text-sm font-bold transition-all duration-300 z-10 flex items-center gap-2 ${tab === tb.key ? 'text-indigo-900' : 'text-slate-500 hover:text-slate-800'}`}>
                {tab === tb.key && (
                  <motion.div layoutId="activeTabOnboarding" className="absolute inset-0 bg-white rounded-xl shadow-[0_2px_10px_-3px_rgba(0,0,0,0.1)] -z-10 border border-white" transition={{ type: "spring", stiffness: 400, damping: 30 }} />
                )}
                <span>{tb.icon}</span> {tb.label}
              </button>
            ))}
          </div>
        </PageHeader>

        <div className="flex-1 mt-6">
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -15 }} transition={{ duration: 0.2 }}>
              {tab === 'wizard'    && <WizardTab onDone={() => setHistoryKey(k => k + 1)} />}
              {tab === 'history'   && <HistoryTab key={historyKey} />}
              {tab === 'templates' && <TemplatesTab />}
              {tab === 'settings'  && <SettingsTab />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

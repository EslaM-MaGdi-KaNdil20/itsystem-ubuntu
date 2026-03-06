/**
 * OffboardingModal — Employee Offboarding Checklist
 * Auto-generates items from DB: devices, emails, and standard IT tasks
 */
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { useLang } from '../contexts/LanguageContext';

const API_URL = `${window.location.protocol}//${window.location.hostname}:3000/api`;
const authHeaders = () => ({ 'Content-Type': 'application/json' });

// ── Category config ──────────────────────────────────────────────
const CATEGORIES = {
  device:   { label: 'الأجهزة',        en: 'Devices',       icon: '🖥️',  color: 'blue' },
  email:    { label: 'البريد الإلكتروني', en: 'Email Accounts', icon: '📧',  color: 'sky' },
  ad:       { label: 'Active Directory', en: 'Active Directory', icon: '🏛️', color: 'purple' },
  password: { label: 'كلمات المرور',   en: 'Passwords',     icon: '🔑',  color: 'amber' },
  other:    { label: 'أخرى',           en: 'Other',         icon: '📋',  color: 'gray' },
};

const COLOR_MAP = {
  blue:   { bg: 'bg-blue-50',   border: 'border-blue-200',   badge: 'bg-blue-100 text-blue-700',   icon: 'bg-blue-100 text-blue-600'   },
  sky:    { bg: 'bg-sky-50',    border: 'border-sky-200',    badge: 'bg-sky-100 text-sky-700',     icon: 'bg-sky-100 text-sky-600'     },
  purple: { bg: 'bg-purple-50', border: 'border-purple-200', badge: 'bg-purple-100 text-purple-700', icon: 'bg-purple-100 text-purple-600' },
  amber:  { bg: 'bg-amber-50',  border: 'border-amber-200',  badge: 'bg-amber-100 text-amber-700', icon: 'bg-amber-100 text-amber-600' },
  gray:   { bg: 'bg-gray-50',   border: 'border-gray-200',   badge: 'bg-gray-100 text-gray-600',   icon: 'bg-gray-100 text-gray-500'   },
};

const STATUS_CONFIG = {
  pending:  { label: 'قيد الانتظار', color: 'text-gray-400' },
  done:     { label: '✓ تم',         color: 'text-green-600' },
  skipped:  { label: '⟩ تجاهل',     color: 'text-orange-500' },
  na:       { label: '— لا ينطبق',  color: 'text-gray-400' },
};

// ── Single Item Row ──────────────────────────────────────────────
function ItemRow({ item, onUpdate, disabled }) {
  const [notes, setNotes] = useState(item.notes || '');
  const [showNotes, setShowNotes] = useState(false);
  const [saving, setSaving] = useState(false);

  const update = async (status) => {
    setSaving(true);
    await onUpdate(item.id, status, notes);
    setSaving(false);
  };

  const isDone = item.status === 'done';
  const isSkipped = item.status === 'skipped' || item.status === 'na';

  return (
    <div className={`rounded-xl border p-3 transition-all ${isDone ? 'bg-green-50 border-green-200 opacity-80' : isSkipped ? 'bg-gray-50 border-gray-200 opacity-60' : 'bg-white border-gray-100 hover:border-gray-200'}`}>
      <div className="flex items-start gap-3">
        {/* Checkbox */}
        <button
          onClick={() => update(isDone ? 'pending' : 'done')}
          disabled={disabled || saving}
          className={`flex-shrink-0 w-6 h-6 mt-0.5 rounded-full border-2 flex items-center justify-center transition-all ${
            isDone ? 'bg-green-500 border-green-500 text-white' :
            isSkipped ? 'bg-gray-300 border-gray-300 text-white' :
            'border-gray-300 hover:border-green-400'
          }`}
        >
          {isDone && <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>}
          {isSkipped && <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>}
        </button>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className={`text-sm font-semibold leading-snug ${isDone || isSkipped ? 'line-through text-gray-400' : 'text-gray-800'}`}>
                {item.title}
              </p>
              {item.description && (
                <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">{item.description}</p>
              )}
              {item.completed_by_name && isDone && (
                <p className="text-[10px] text-green-600 mt-1">✓ أنجزه: {item.completed_by_name}</p>
              )}
            </div>
            {/* Action menu */}
            {!disabled && (
              <div className="flex items-center gap-1 flex-shrink-0">
                <button onClick={() => setShowNotes(!showNotes)}
                  className="p-1 text-gray-400 hover:text-blue-500 rounded transition-colors" title="إضافة ملاحظة">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                </button>
                {!isDone && (
                  <button onClick={() => update(isSkipped ? 'pending' : 'skipped')}
                    className="p-1 text-gray-400 hover:text-orange-500 rounded transition-colors" title="تجاهل">
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 5l7 7-7 7M5 5l7 7-7 7" /></svg>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Notes input */}
          <AnimatePresence>
            {showNotes && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <div className="flex gap-2 mt-2">
                  <input
                    type="text" value={notes} onChange={e => setNotes(e.target.value)}
                    placeholder="ملاحظة..."
                    className="flex-1 text-xs px-2 py-1.5 border border-gray-200 rounded-lg focus:ring-1 focus:ring-blue-400 outline-none"
                  />
                  <button onClick={() => update(item.status)}
                    className="text-xs px-3 py-1.5 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors">
                    حفظ
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          {item.notes && !showNotes && (
            <p className="text-[10px] text-blue-600 mt-1 italic">📝 {item.notes}</p>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Category Section ─────────────────────────────────────────────
function CategorySection({ category, items, onUpdate, disabled }) {
  const cfg = CATEGORIES[category] || CATEGORIES.other;
  const c = COLOR_MAP[cfg.color];
  const done = items.filter(i => i.status === 'done').length;
  const skipped = items.filter(i => i.status === 'skipped' || i.status === 'na').length;
  const total = items.length;

  return (
    <div className={`rounded-2xl border ${c.border} ${c.bg} p-4 mb-4`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className={`text-xl w-8 h-8 rounded-xl flex items-center justify-center ${c.icon}`}>{cfg.icon}</span>
          <span className="font-bold text-gray-800 text-sm">{cfg.label}</span>
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${c.badge}`}>{total} عنصر</span>
        </div>
        <span className="text-xs text-gray-500 font-medium">
          {done + skipped}/{total} مكتمل
        </span>
      </div>
      <div className="space-y-2">
        {items.map(item => (
          <ItemRow key={item.id} item={item} onUpdate={onUpdate} disabled={disabled} />
        ))}
      </div>
    </div>
  );
}

// ── Main Modal ───────────────────────────────────────────────────
export default function OffboardingModal({ employee, onClose }) {
  const { lang } = useLang();
  const [checklist, setChecklist] = useState(null);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);
  const [showAddItem, setShowAddItem] = useState(false);
  const [newItem, setNewItem] = useState({ title: '', description: '', category: 'other' });
  const [lastWorkingDay, setLastWorkingDay] = useState('');

  useEffect(() => {
    if (!employee) return;
    setLoading(true);
    fetch(`${API_URL}/offboarding/employee/${employee.id}`, { credentials: 'include', headers: authHeaders() })
      .then(r => r.json())
      .then(data => { setChecklist(data); setLoading(false); })
      .catch(e => { toast.error(e.message); setLoading(false); });
  }, [employee?.id]);

  if (!employee) return null;

  const items = checklist?.items || [];
  const total = items.length;
  const done = items.filter(i => i.status === 'done').length;
  const skipped = items.filter(i => i.status === 'skipped' || i.status === 'na').length;
  const resolved = done + skipped;
  const progress = total > 0 ? Math.round((resolved / total) * 100) : 0;
  const allDone = resolved === total && total > 0;
  const isCompleted = checklist?.status === 'completed';

  // Group items by category
  const grouped = {};
  for (const item of items) {
    const cat = item.category || 'other';
    if (!grouped[cat]) grouped[cat] = [];
    grouped[cat].push(item);
  }
  const catOrder = ['device', 'email', 'ad', 'password', 'other'];

  const handleUpdateItem = async (itemId, status, notes) => {
    try {
      const res = await fetch(`${API_URL}/offboarding/${checklist.id}/items/${itemId}`, {
        method: 'PUT', credentials: 'include', headers: authHeaders(),
        body: JSON.stringify({ status, notes })
      });
      const updated = await res.json();
      if (!res.ok) { toast.error(updated.error); return; }
      setChecklist(prev => ({
        ...prev,
        status: updated.status === 'pending' ? prev.status : prev.status, // auto-complete handled server-side
        items: prev.items.map(i => i.id === itemId ? { ...i, ...updated } : i)
      }));
      // Re-fetch to get possible auto-completion
      const r2 = await fetch(`${API_URL}/offboarding/${checklist.id}`, { credentials: 'include', headers: authHeaders() });
      const fresh = await r2.json();
      setChecklist(fresh);
    } catch (e) { toast.error(e.message); }
  };

  const handleComplete = async () => {
    setCompleting(true);
    try {
      const res = await fetch(`${API_URL}/offboarding/${checklist.id}/complete`, {
        method: 'PUT', credentials: 'include', headers: authHeaders(), body: JSON.stringify({})
      });
      const data = await res.json();
      setChecklist(prev => ({ ...prev, status: 'completed', completed_at: data.completed_at }));
      toast.success('تم إغلاق ملف الموظف بنجاح ✅');
    } catch (e) { toast.error(e.message); }
    finally { setCompleting(false); }
  };

  const handleAddItem = async () => {
    if (!newItem.title.trim()) return;
    try {
      const res = await fetch(`${API_URL}/offboarding/${checklist.id}/items`, {
        method: 'POST', credentials: 'include', headers: authHeaders(), body: JSON.stringify(newItem)
      });
      const item = await res.json();
      setChecklist(prev => ({ ...prev, items: [...(prev.items || []), item] }));
      setNewItem({ title: '', description: '', category: 'other' });
      setShowAddItem(false);
      toast.success('تم إضافة العنصر');
    } catch (e) { toast.error(e.message); }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[70] flex items-center justify-center p-4" dir="rtl">
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* ── Header ── */}
        <div className={`px-6 py-5 flex-shrink-0 bg-gradient-to-r ${isCompleted ? 'from-green-600 to-emerald-600' : 'from-rose-600 to-orange-600'}`}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center text-2xl flex-shrink-0">
                {isCompleted ? '✅' : '🚪'}
              </div>
              <div>
                <p className="text-white/70 text-xs font-medium">Offboarding Checklist</p>
                <h2 className="text-white font-bold text-lg leading-tight">{employee.full_name}</h2>
                <p className="text-white/60 text-xs mt-0.5">
                  {employee.job_title && `${employee.job_title} • `}{employee.department_name}
                </p>
              </div>
            </div>
            <button onClick={onClose}
              className="w-8 h-8 bg-white/20 hover:bg-white/30 rounded-lg flex items-center justify-center text-white flex-shrink-0 transition-colors">
              ✕
            </button>
          </div>

          {/* Progress bar */}
          {!loading && checklist && (
            <div className="mt-4">
              <div className="flex justify-between text-xs text-white/80 mb-1.5">
                <span>{resolved} / {total} عنصر مكتمل</span>
                <span className="font-bold">{progress}%</span>
              </div>
              <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }} animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                  className={`h-full rounded-full ${isCompleted || allDone ? 'bg-green-300' : 'bg-white'}`}
                />
              </div>
            </div>
          )}
        </div>

        {/* ── Body ── */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <div className="w-10 h-10 border-4 border-rose-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-gray-400 text-sm">جاري تجهيز قائمة الـ Offboarding...</p>
            </div>
          ) : isCompleted ? (
            <div className="text-center py-10">
              <div className="text-6xl mb-4">✅</div>
              <h3 className="text-xl font-bold text-green-700 mb-2">تم إغلاق ملف الموظف بنجاح</h3>
              <p className="text-gray-500 text-sm">
                {checklist.completed_at && `تاريخ الإغلاق: ${new Date(checklist.completed_at).toLocaleDateString('ar-EG')}`}
              </p>
              {done > 0 && <p className="text-gray-500 text-sm mt-1">{done} من {total} عنصر تم إنجازه</p>}
              <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-xl text-right">
                <p className="text-xs text-green-700 font-semibold mb-2">ملخص الإجراءات:</p>
                <div className="space-y-1">
                  <p className="text-xs text-green-600">✓ تم إنجاز {done} عنصر</p>
                  {skipped > 0 && <p className="text-xs text-orange-500">⟩ تم تجاهل {skipped} عنصر</p>}
                  {(total - done - skipped) > 0 && <p className="text-xs text-gray-400">— {total - done - skipped} عنصر لم يُنجز</p>}
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Info banner */}
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 mb-5 flex items-start gap-2">
                <span className="text-rose-500 text-lg flex-shrink-0">ℹ️</span>
                <p className="text-xs text-rose-700 leading-relaxed">
                  تم توليد هذه القائمة تلقائياً بناءً على بيانات النظام.
                  أكمل كل عنصر أو اضغط "تجاهل" إذا كان لا ينطبق.
                </p>
              </div>

              {/* Last working day input */}
              <div className="mb-5 flex items-center gap-3 bg-orange-50 border border-orange-200 rounded-xl p-3">
                <span className="text-orange-500">📅</span>
                <label className="text-sm font-medium text-orange-800 flex-shrink-0">آخر يوم عمل:</label>
                <input type="date" value={lastWorkingDay}
                  onChange={e => setLastWorkingDay(e.target.value)}
                  className="flex-1 text-sm px-3 py-1.5 border border-orange-200 rounded-lg focus:ring-2 focus:ring-orange-300 outline-none bg-white"
                />
              </div>

              {/* Items grouped by category */}
              {catOrder.map(cat => {
                if (!grouped[cat]?.length) return null;
                return (
                  <CategorySection key={cat} category={cat} items={grouped[cat]}
                    onUpdate={handleUpdateItem} disabled={isCompleted} />
                );
              })}

              {/* Add custom item */}
              <AnimatePresence>
                {showAddItem && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                    className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 mb-4 overflow-hidden">
                    <h4 className="text-sm font-bold text-indigo-800 mb-3">إضافة عنصر مخصص</h4>
                    <div className="space-y-2">
                      <input
                        type="text" value={newItem.title}
                        onChange={e => setNewItem(p => ({ ...p, title: e.target.value }))}
                        placeholder="العنوان *"
                        className="w-full text-sm px-3 py-2 border border-indigo-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-300"
                      />
                      <input
                        type="text" value={newItem.description}
                        onChange={e => setNewItem(p => ({ ...p, description: e.target.value }))}
                        placeholder="وصف (اختياري)"
                        className="w-full text-sm px-3 py-2 border border-indigo-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-300"
                      />
                      <select value={newItem.category}
                        onChange={e => setNewItem(p => ({ ...p, category: e.target.value }))}
                        className="w-full text-sm px-3 py-2 border border-indigo-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-300 bg-white">
                        {Object.entries(CATEGORIES).map(([k, v]) => (
                          <option key={k} value={k}>{v.icon} {v.label}</option>
                        ))}
                      </select>
                      <div className="flex gap-2">
                        <button onClick={handleAddItem}
                          className="flex-1 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 transition-colors">
                          إضافة
                        </button>
                        <button onClick={() => setShowAddItem(false)}
                          className="flex-1 py-2 border border-gray-300 text-gray-600 rounded-xl text-sm hover:bg-gray-50 transition-colors">
                          إلغاء
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {!showAddItem && (
                <button onClick={() => setShowAddItem(true)}
                  className="w-full py-2.5 border-2 border-dashed border-gray-300 text-gray-500 rounded-xl hover:border-indigo-400 hover:text-indigo-600 text-sm transition-colors flex items-center justify-center gap-2 mb-4">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14M5 12h14" /></svg>
                  إضافة عنصر مخصص
                </button>
              )}
            </>
          )}
        </div>

        {/* ── Footer ── */}
        <div className="flex-shrink-0 border-t bg-gray-50 px-5 py-4 flex items-center gap-3">
          {!isCompleted && checklist && (
            <>
              <button
                onClick={handleComplete}
                disabled={completing}
                className={`flex-1 py-2.5 rounded-xl text-sm font-bold text-white transition-all ${
                  allDone
                    ? 'bg-gradient-to-r from-green-500 to-emerald-600 hover:opacity-90 shadow-md'
                    : 'bg-gradient-to-r from-rose-500 to-orange-500 hover:opacity-90'
                }`}
              >
                {completing ? '⏳ جاري الإغلاق...' : allDone ? '✅ إغلاق ملف الموظف' : '⚡ إغلاق (مع بنود غير مكتملة)'}
              </button>
            </>
          )}
          <button onClick={onClose}
            className="px-5 py-2.5 border border-gray-300 rounded-xl text-sm text-gray-600 hover:bg-gray-100 transition-colors">
            {isCompleted ? 'إغلاق' : 'لاحقاً'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

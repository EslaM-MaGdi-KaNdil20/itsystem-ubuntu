import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { useLang } from '../contexts/LanguageContext';

const API_URL = `${window.location.protocol}//${window.location.hostname}:3000/api`;
const authHeaders = () => ({
  'Content-Type': 'application/json',
});

const dueBadge = (days, t) => {
  if (days < 0) return { text: t('maintSchedules.overdueDays').replace('{n}', Math.abs(days)), cls: 'bg-red-100 text-red-700' };
  if (days === 0) return { text: t('maintSchedules.today'), cls: 'bg-red-100 text-red-700' };
  if (days <= 7) return { text: t('maintSchedules.daysPlural').replace('{n}', days), cls: 'bg-orange-100 text-orange-700' };
  if (days <= 30) return { text: t('maintSchedules.daysSingular').replace('{n}', days), cls: 'bg-yellow-100 text-yellow-700' };
  return { text: t('maintSchedules.daysSingular').replace('{n}', days), cls: 'bg-emerald-100 text-emerald-700' };
};

export default function MaintenanceSchedules() {
  const { t, lang } = useLang();
  const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [doneItem, setDoneItem] = useState(null);
  const [devices, setDevices] = useState([]);
  const [users, setUsers] = useState([]);
  const [filter, setFilter] = useState('all');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);

  useEffect(() => {
    fetchAll();
    fetchDevices();
    fetchUsers();
  }, []);

  const fetchAll = async () => {
    try {
      const res = await fetch(`${API_URL}/maintenance-schedules`, { credentials: 'include', headers: authHeaders() });
      const data = await res.json();
      setSchedules(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error(t('maintSchedules.loadError'));
    } finally {
      setLoading(false);
    }
  };

  const fetchDevices = async () => {
    try {
      const res = await fetch(`${API_URL}/devices`, { credentials: 'include', headers: authHeaders() });
      const data = await res.json();
      setDevices(Array.isArray(data) ? data : (data.devices || []));
    } catch (_) {}
  };

  const fetchUsers = async () => {
    try {
      const res = await fetch(`${API_URL}/tasks/users`, { credentials: 'include', headers: authHeaders() });
      const data = await res.json();
      setUsers(Array.isArray(data) ? data : []);
    } catch (_) {}
  };

  const handleDelete = (id) => {
    setDeleteTargetId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    try {
      await fetch(`${API_URL}/maintenance-schedules/${deleteTargetId}`, { method: 'DELETE', credentials: 'include', headers: authHeaders() });
      toast.success(t('maintSchedules.deleted'));
      fetchAll();
    } catch (_) { toast.error(t('maintSchedules.deleteError')); }
    finally { setShowDeleteModal(false); setDeleteTargetId(null); }
  };

  const handleMarkDone = async (id, formData) => {
    try {
      const res = await fetch(`${API_URL}/maintenance-schedules/${id}/mark-done`, {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify(formData),
      });
      if (!res.ok) throw new Error();
      toast.success(t('maintSchedules.markDoneSuccess'));
      setDoneItem(null);
      fetchAll();
    } catch (_) { toast.error(t('maintSchedules.markDoneError')); }
  };

  const filtered = schedules.filter(s => {
    if (filter === 'overdue') return s.days_until_due < 0;
    if (filter === 'soon') return s.days_until_due >= 0 && s.days_until_due <= 14;
    if (filter === 'inactive') return !s.is_active;
    return s.is_active;
  });

  const overdueCount = schedules.filter(s => s.days_until_due < 0).length;
  const soonCount = schedules.filter(s => s.days_until_due >= 0 && s.days_until_due <= 14).length;

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6" dir="rtl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900">{t('maintSchedules.pageTitle')}</h1>
          <p className="text-gray-500 mt-1">{t('maintSchedules.subtitle')}</p>
        </div>
        <button
          onClick={() => { setEditItem(null); setShowModal(true); }}
          className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-2xl font-semibold hover:bg-indigo-700 transition"
        >
          {t('maintSchedules.newScheduleBtn')}
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 flex-wrap">
        {[
          { key: 'all', label: t('maintSchedules.filterAll'), count: schedules.filter(s => s.is_active).length },
          { key: 'overdue', label: t('maintSchedules.filterOverdue'), count: overdueCount, danger: true },
          { key: 'soon', label: t('maintSchedules.filterSoon'), count: soonCount, warn: true },
          { key: 'inactive', label: t('maintSchedules.filterInactive'), count: schedules.filter(s => !s.is_active).length },
        ].map(f => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
              filter === f.key
                ? 'bg-indigo-600 text-white'
                : f.danger && f.count > 0 ? 'bg-red-50 text-red-700 hover:bg-red-100'
                : f.warn && f.count > 0 ? 'bg-orange-50 text-orange-700 hover:bg-orange-100'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {f.label}
            <span className={`text-xs px-1.5 py-0.5 rounded-full font-bold ${
              filter === f.key ? 'bg-white/30 text-white' : 'bg-white text-gray-700'
            }`}>{f.count}</span>
          </button>
        ))}
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-gray-100">
          <div className="text-5xl mb-3">🔧</div>
          <p className="text-gray-400 font-medium">{t('maintSchedules.noSchedules')}</p>
          <button
            onClick={() => { setEditItem(null); setShowModal(true); }}
            className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-semibold"
          >
            {t('maintSchedules.addSchedule')}
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-start py-4 px-5 font-semibold text-gray-500">{t('maintSchedules.colDevice')}</th>
                <th className="text-start py-4 px-5 font-semibold text-gray-500">{t('maintSchedules.colTitle')}</th>
                <th className="text-start py-4 px-5 font-semibold text-gray-500">{t('maintSchedules.colPeriod')}</th>
                <th className="text-start py-4 px-5 font-semibold text-gray-500">{t('maintSchedules.colLastMaint')}</th>
                <th className="text-start py-4 px-5 font-semibold text-gray-500">{t('maintSchedules.colNextDue')}</th>
                <th className="text-start py-4 px-5 font-semibold text-gray-500">{t('maintSchedules.colAssignee')}</th>
                <th className="text-start py-4 px-5 font-semibold text-gray-500">{t('maintSchedules.colActions')}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s, i) => {
                const badge = dueBadge(s.days_until_due, t);
                return (
                  <tr key={s.id} className={`border-b border-gray-50 hover:bg-gray-50/50 transition ${i % 2 === 0 ? '' : 'bg-gray-50/30'}`}>
                    <td className="py-4 px-5">
                      <div className="font-semibold text-gray-800">{s.device_name}</div>
                      <div className="text-xs text-gray-400">{s.asset_tag} · {s.device_type}</div>
                    </td>
                    <td className="py-4 px-5">
                      <div className="font-medium text-gray-700">{s.title}</div>
                      {s.description && <div className="text-xs text-gray-400 mt-0.5 line-clamp-1">{s.description}</div>}
                    </td>
                    <td className="py-4 px-5">
                      <span className="bg-indigo-50 text-indigo-700 px-2 py-1 rounded-lg text-xs font-semibold">
                        {t('maintSchedules.everyXDays').replace('{n}', s.interval_days)}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-gray-500 text-xs">
                      {s.last_done ? new Date(s.last_done).toLocaleDateString(locale) : '—'}
                    </td>
                    <td className="py-4 px-5">
                      <div className="flex flex-col gap-1">
                        <span className="text-gray-700 text-xs">{new Date(s.next_due).toLocaleDateString(locale)}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-bold w-fit ${badge.cls}`}>{badge.text}</span>
                      </div>
                    </td>
                    <td className="py-4 px-5 text-gray-500 text-xs">
                      {s.assigned_to_name || '—'}
                    </td>
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          onClick={() => setDoneItem(s)}
                          className="px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-xl text-xs font-semibold hover:bg-emerald-100 transition"
                        >
                          {t('maintSchedules.btnMarkDone')}
                        </button>
                        <button
                          onClick={() => { setEditItem(s); setShowModal(true); }}
                          className="px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-xl text-xs font-semibold hover:bg-indigo-100 transition"
                        >
                          {t('maintSchedules.btnEdit')}
                        </button>
                        <button
                          onClick={() => handleDelete(s.id)}
                          className="px-3 py-1.5 bg-red-50 text-red-600 rounded-xl text-xs font-semibold hover:bg-red-100 transition"
                        >
                          {t('maintSchedules.btnDelete')}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Create/Edit Modal */}
      <AnimatePresence>
        {showModal && (
          <ScheduleModal
            item={editItem}
            devices={devices}
            users={users}
            onClose={() => setShowModal(false)}
            onSave={() => { setShowModal(false); fetchAll(); }}
          />
        )}
      </AnimatePresence>

      {/* Mark Done Modal */}
      <AnimatePresence>
        {doneItem && (
          <MarkDoneModal
            item={doneItem}
            onClose={() => setDoneItem(null)}
            onSave={(formData) => handleMarkDone(doneItem.id, formData)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showDeleteModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => { setShowDeleteModal(false); setDeleteTargetId(null); }}>
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }} transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
              <div className="flex flex-col items-center text-center gap-4">
                <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center">
                  <svg className="w-7 h-7 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">{t('maintSchedules.deleteTitle')}</h3>
                  <p className="text-sm text-gray-500 mt-1">{t('maintSchedules.confirmDelete')}</p>
                </div>
                <div className="flex gap-3 w-full">
                  <button onClick={() => { setShowDeleteModal(false); setDeleteTargetId(null); }}
                    className="flex-1 px-4 py-2.5 border border-gray-300 rounded-xl text-gray-600 hover:bg-gray-50 font-medium">
                    {t('maintSchedules.cancelDelete')}
                  </button>
                  <button onClick={confirmDelete}
                    className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-xl hover:bg-red-700 font-medium">
                    {t('maintSchedules.yesDelete')}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Schedule Create/Edit Modal ────────────────────────────────────────────────
function ScheduleModal({ item, devices, users, onClose, onSave }) {
  const { t } = useLang();
  const isEdit = !!item;
  const [form, setForm] = useState({
    device_id: item?.device_id || '',
    title: item?.title || '',
    description: item?.description || '',
    interval_days: item?.interval_days || 90,
    next_due: item?.next_due?.split('T')[0] || '',
    assigned_to: item?.assigned_to || '',
    auto_create_task: item?.auto_create_task !== false,
    notify_days_before: item?.notify_days_before || 7,
    is_active: item?.is_active !== false,
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = isEdit
        ? `${API_URL}/maintenance-schedules/${item.id}`
        : `${API_URL}/maintenance-schedules`;
      const method = isEdit ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify({ ...form, device_id: parseInt(form.device_id) || undefined, assigned_to: form.assigned_to || null }),
      });
      if (!res.ok) throw new Error();
      toast.success(isEdit ? t('maintSchedules.editSuccess') : t('maintSchedules.addSuccess'));
      onSave();
    } catch (_) {
      toast.error(t('maintSchedules.error'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white rounded-3xl p-8 max-w-lg w-full shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <h2 className="text-2xl font-bold text-gray-900 mb-6">
          {isEdit ? t('maintSchedules.editScheduleTitle') : t('maintSchedules.newScheduleTitle')}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">{t('maintSchedules.deviceRequired')}</label>
            <select
              required
              value={form.device_id}
              onChange={e => setForm(f => ({ ...f, device_id: e.target.value }))}
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">{t('maintSchedules.selectDevice')}</option>
              {devices.map(d => (
                <option key={d.id} value={d.id}>{d.brand} {d.model} — {d.asset_tag}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">{t('maintSchedules.titleRequired')}</label>
            <input
              required
              type="text"
              placeholder={t('maintSchedules.titlePlaceholder')}
              value={form.title}
              onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">{t('maintSchedules.description')}</label>
            <textarea
              rows={2}
              placeholder={t('maintSchedules.descPlaceholder')}
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">{t('maintSchedules.intervalDays')}</label>
              <input
                required
                type="number"
                min={1}
                value={form.interval_days}
                onChange={e => setForm(f => ({ ...f, interval_days: parseInt(e.target.value) }))}
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">{t('maintSchedules.nextDueRequired')}</label>
              <input
                required
                type="date"
                value={form.next_due}
                onChange={e => setForm(f => ({ ...f, next_due: e.target.value }))}
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">{t('maintSchedules.assignee')}</label>
              <select
                value={form.assigned_to}
                onChange={e => setForm(f => ({ ...f, assigned_to: e.target.value }))}
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">{t('maintSchedules.unassigned')}</option>
                {users.map(u => (
                  <option key={u.id} value={u.id}>{u.full_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">{t('maintSchedules.notifyBefore')}</label>
              <input
                type="number"
                min={1}
                value={form.notify_days_before}
                onChange={e => setForm(f => ({ ...f, notify_days_before: parseInt(e.target.value) }))}
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-between bg-gray-50 rounded-2xl p-4">
            <label className="text-sm font-semibold text-gray-700">{t('maintSchedules.autoCreateTask')}</label>
            <button
              type="button"
              onClick={() => setForm(f => ({ ...f, auto_create_task: !f.auto_create_task }))}
              className={`relative w-12 h-6 rounded-full transition-colors ${form.auto_create_task ? 'bg-indigo-600' : 'bg-gray-300'}`}
            >
              <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${form.auto_create_task ? 'translate-x-6' : 'translate-x-0.5'}`} />
            </button>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 bg-indigo-600 text-white py-3 rounded-2xl font-semibold hover:bg-indigo-700 disabled:opacity-50 transition"
            >
              {saving ? t('maintSchedules.saving') : isEdit ? t('maintSchedules.saveChanges') : t('maintSchedules.addScheduleBtn')}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-2xl font-semibold hover:bg-gray-200 transition"
            >
              {t('maintSchedules.cancel')}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

// ── Mark Done Modal ───────────────────────────────────────────────────────────
function MarkDoneModal({ item, onClose, onSave }) {
  const { t } = useLang();
  const [form, setForm] = useState({
    done_date: new Date().toISOString().split('T')[0],
    notes: '',
    create_maintenance_record: true,
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(form);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ scale: 0.95 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0.95 }}
        className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <h2 className="text-xl font-bold text-gray-900 mb-2">{t('maintSchedules.markDoneTitle')}</h2>
        <p className="text-gray-500 text-sm mb-6">
          {item.device_name} — {item.title}
          <br />
          <span className="text-indigo-600 font-semibold">
            {t('maintSchedules.nextDueAutoCalc').replace('{n}', item.interval_days)}
          </span>
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">{t('maintSchedules.completionDate')}</label>
            <input
              type="date"
              value={form.done_date}
              onChange={e => setForm(f => ({ ...f, done_date: e.target.value }))}
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">{t('maintSchedules.notes')}</label>
            <textarea
              rows={3}
              value={form.notes}
              onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
              placeholder={t('maintSchedules.notesPlaceholder')}
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
          </div>

          <div className="flex items-center justify-between bg-gray-50 rounded-2xl p-4">
            <label className="text-sm font-semibold text-gray-700">{t('maintSchedules.addToRecord')}</label>
            <button
              type="button"
              onClick={() => setForm(f => ({ ...f, create_maintenance_record: !f.create_maintenance_record }))}
              className={`relative w-12 h-6 rounded-full transition-colors ${form.create_maintenance_record ? 'bg-indigo-600' : 'bg-gray-300'}`}
            >
              <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${form.create_maintenance_record ? 'translate-x-6' : 'translate-x-0.5'}`} />
            </button>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              className="flex-1 bg-emerald-600 text-white py-3 rounded-2xl font-semibold hover:bg-emerald-700 transition"
            >
              {t('maintSchedules.confirmDone')}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-2xl font-semibold hover:bg-gray-200 transition"
            >
              {t('maintSchedules.cancel')}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

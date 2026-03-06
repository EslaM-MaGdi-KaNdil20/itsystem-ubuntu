import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { apiPost, apiPut, apiDelete } from '../utils/api';
import { useLang } from '../contexts/LanguageContext';
import Pagination from './Pagination';
import { useApiQuery } from '../hooks/useApi';
import PageHeader from './PageHeader';

// ─── Constants ────────────────────────────────────────────────────────────────────
const CATEGORIES = [
  { id: 'hardware',   key: 'catHardware',   color: '#0078d4', bg: '#eff6ff' },
  { id: 'software',   key: 'catSoftware',   color: '#5c2d91', bg: '#f5f0ff' },
  { id: 'services',   key: 'catServices',   color: '#107c10', bg: '#f0fff0' },
  { id: 'networking', key: 'catNetworking', color: '#ca5010', bg: '#fff3ec' },
  { id: 'cloud',      key: 'catCloud',      color: '#0ea5e9', bg: '#f0f9ff' },
  { id: 'telecom',    key: 'catTelecom',    color: '#d83b01', bg: '#fff4f0' },
  { id: 'other',      key: 'catOther',      color: '#4a4a4a', bg: '#f5f5f5' },
];

const STATUSES = [
  { id: 'active',    key: 'statusActive',    color: '#16a34a', bg: '#f0fdf4' },
  { id: 'inactive',  key: 'statusInactive',  color: '#6b7280', bg: '#f9fafb' },
  { id: 'suspended', key: 'statusSuspended', color: '#dc2626', bg: '#fef2f2' },
];

const catInfo = (id) => CATEGORIES.find(c => c.id === id) || CATEGORIES[6];
const statusInfo = (id) => STATUSES.find(s => s.id === id) || STATUSES[0];

const EMPTY_VENDOR = {
  name: '', contact_person: '', email: '', phone: '', address: '', website: '',
  category: 'other', contract_start: '', contract_end: '', contract_value: '',
  payment_terms: '', status: 'active', notes: ''
};

// ─── Icons ────────────────────────────────────────────────────────────────────
const PlusIcon = () => <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;
const EditIcon = () => <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>;
const TrashIcon = () => <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>;
const XIcon = () => <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>;
const ViewIcon = () => <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>;

// ─── Sub-components ───────────────────────────────────────────────────────────
const StatCard = ({ label, value, sub, color, bg }) => (
  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="relative bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex items-center gap-4 hover:shadow-lg hover:-translate-y-1 transition-all duration-300 group overflow-hidden">
    <div className="absolute top-0 right-0 w-24 h-24 rounded-bl-full opacity-10 blur-2xl group-hover:opacity-20 transition-opacity" style={{ background: color }}></div>
    <div className="w-12 h-12 rounded-xl flex items-center justify-center font-extrabold text-xl shadow-sm z-10" style={{ background: bg, color }}>
      {value}
    </div>
    <div className="z-10 relative">
      <p className="font-bold text-slate-800 group-hover:text-indigo-600 transition-colors">{label}</p>
      {sub && <p className="text-[11px] font-medium text-slate-400 mt-0.5 uppercase tracking-wider">{sub}</p>}
    </div>
  </motion.div>
);

const Badge = ({ type, tFn, getter }) => {
  const info = getter(type);
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded text-xs font-bold border"
      style={{ background: info.bg, color: info.color, borderColor: info.color + '33' }}>
      {tFn('vendors.' + info.key)}
    </span>
  );
};

const Modal = ({ open, onClose, title, children, wide }) => (
  <AnimatePresence>
    {open && (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        style={{ background: 'rgba(0,0,0,0.45)' }}
      >
        <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
          className={`bg-white rounded-2xl shadow-2xl w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} max-h-[90vh] overflow-y-auto`}
          onClick={e => e.stopPropagation()}
        >
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 sticky top-0 bg-white z-10">
            <h2 className="text-lg font-bold text-slate-800">{title}</h2>
            <button onClick={onClose} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400"><XIcon /></button>
          </div>
          <div className="p-6">{children}</div>
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);

const Field = ({ label, required, children }) => (
  <div>
    <label className="block text-xs font-bold text-slate-600 mb-1.5">{label}{required && <span className="text-red-500 mr-1">*</span>}</label>
    {children}
  </div>
);

const Input = (props) => (
  <input {...props} className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-400 transition" />
);

const Select = ({ children, ...props }) => (
  <select {...props} className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white transition">
    {children}
  </select>
);

// ══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ══════════════════════════════════════════════════════════════════════════════
export default function Vendors() {
  const { t, lang } = useLang();
  const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
  const [catFilter, setCatFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [viewVendor, setViewVendor] = useState(null);

  const params = new URLSearchParams({ page, pageSize: 20 });
  const { data: vendorsData, isLoading: loading, refetch: load } = useApiQuery(
    ['vendors', page], `/vendors?${params}`
  );
  const vendors = vendorsData?.data || vendorsData || [];
  const paginationData = vendorsData?.pagination || null;
  const { data: stats = null } = useApiQuery('vendorStats', '/vendors/stats');

  // Modals
  const [formModal, setFormModal] = useState(false);
  const [editingVendor, setEditingVendor] = useState(null);
  const [form, setForm] = useState(EMPTY_VENDOR);
  const [saving, setSaving] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [deleteName, setDeleteName] = useState('');

  // ── CRUD ──────────────────────────────────────────────────────────────────
  const openAdd = () => { setEditingVendor(null); setForm(EMPTY_VENDOR); setFormModal(true); };
  const openEdit = (v) => {
    setEditingVendor(v);
    setForm({
      ...v,
      contract_start: v.contract_start?.split('T')[0] || '',
      contract_end: v.contract_end?.split('T')[0] || '',
      contract_value: v.contract_value || '',
    });
    setFormModal(true);
  };

  const saveVendor = async () => {
    if (!form.name.trim()) { toast.error(t('vendors.nameRequired')); return; }
    setSaving(true);
    try {
      if (editingVendor) {
        await apiPut(`/vendors/${editingVendor.id}`, form);
        toast.success(t('vendors.editSuccess'));
      } else {
        await apiPost('/vendors', form);
        toast.success(t('vendors.addSuccess'));
      }
      setFormModal(false); load();
    } catch (e) { toast.error(e?.message || t('vendors.genericError')); }
    finally { setSaving(false); }
  };

  const deleteVendor = (id, name) => {
    setDeleteId(id);
    setDeleteName(name);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    try { await apiDelete(`/vendors/${deleteId}`); toast.success(t('vendors.deleteSuccess')); load(); }
    catch (e) { toast.error(e?.message || t('vendors.genericError')); }
    finally { setShowDeleteModal(false); setDeleteId(null); setDeleteName(''); }
  };

  // ── Filter ────────────────────────────────────────────────────────────────
  const visible = vendors.filter(v => {
    if (catFilter && v.category !== catFilter) return false;
    if (statusFilter && v.status !== statusFilter) return false;
    if (search) {
      const s = search.toLowerCase();
      if (!v.name.toLowerCase().includes(s) && !(v.contact_person || '').toLowerCase().includes(s) && !(v.email || '').toLowerCase().includes(s)) return false;
    }
    return true;
  });

  const fmtDate = (d) => d ? new Date(d).toLocaleDateString(locale) : '—';
  const fmtMoney = (v) => v ? Number(v).toLocaleString(locale, { minimumFractionDigits: 0 }) : '—';

  const contractStatus = (v) => {
    if (!v.contract_end) return null;
    const end = new Date(v.contract_end);
    const now = new Date();
    const days60 = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
    if (end < now) return 'expired';
    if (end <= days60) return 'expiring';
    return null;
  };

  // ══════════════════════════════════════════════════════════════════════════
  // RENDER
  // ══════════════════════════════════════════════════════════════════════════
  return (
    <div className="space-y-6 max-w-7xl mx-auto px-2">
      <PageHeader title={t('vendors.pageTitle')} subtitle={t('vendors.pageSubtitle')}>
        <button onClick={openAdd}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow transition">
          <PlusIcon /> {t('vendors.addVendor')}
        </button>
      </PageHeader>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          <StatCard label={t('vendors.statTotal')} value={stats.total_vendors} sub={t('vendors.statTotalSub')} color="#0078d4" bg="#eff6ff" />
          <StatCard label={t('vendors.statActive')} value={stats.active} sub={t('vendors.statActiveSub')} color="#16a34a" bg="#f0fdf4" />
          <StatCard label={t('vendors.statInactive')} value={stats.inactive} sub={t('vendors.statInactiveSub')} color="#6b7280" bg="#f9fafb" />
          <StatCard label={t('vendors.statSuspended')} value={stats.suspended} sub={t('vendors.statSuspendedSub')} color="#dc2626" bg="#fef2f2" />
          <StatCard label={t('vendors.statExpiring')} value={stats.expiring_soon} sub={t('vendors.statExpiringSub')} color="#f97316" bg="#fff7ed" />
          <StatCard label={t('vendors.statExpired')} value={stats.expired_contracts} sub={t('vendors.statExpiredSub')} color="#dc2626" bg="#fef2f2" />
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-center">
        <button onClick={() => { setCatFilter(''); setStatusFilter(''); }}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${!catFilter && !statusFilter ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
          {t('vendors.filterAll')}
        </button>
        {CATEGORIES.map(c => (
          <button key={c.id} onClick={() => setCatFilter(catFilter === c.id ? '' : c.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${catFilter === c.id ? 'text-white' : 'text-slate-600 hover:bg-slate-200'}`}
            style={catFilter === c.id ? { background: c.color } : { background: '#f1f5f9' }}>
            {t('vendors.' + c.key)}
          </button>
        ))}
        <div className="h-5 w-px bg-slate-200 mx-1" />
        {STATUSES.map(s => (
          <button key={s.id} onClick={() => setStatusFilter(statusFilter === s.id ? '' : s.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${statusFilter === s.id ? 'text-white' : 'text-slate-600 hover:bg-slate-200'}`}
            style={statusFilter === s.id ? { background: s.color } : { background: '#f1f5f9' }}>
            {t('vendors.' + s.key)}
          </button>
        ))}
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder={t('vendors.searchPlaceholder')}
          className="flex-1 min-w-[200px] border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300" />
      </div>

      {/* Loading */}
      {loading && <div className="text-center py-12 text-slate-400 text-sm">{t('vendors.loading')}</div>}

      {/* Empty */}
      {!loading && !visible.length && (
        <div className="text-center py-16">
          <div className="text-5xl mb-3">🏢</div>
          <p className="text-lg font-bold text-slate-600">{t('vendors.noVendors')}</p>
          <p className="text-sm text-slate-400 mt-1">{t('vendors.noVendorsHint')}</p>
        </div>
      )}

      {/* Vendor Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {visible.map(v => {
          const cs = contractStatus(v);
          const vendorCategory = catInfo(v.category);
          return (
            <motion.div key={v.id} layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
              className="group bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-xl hover:border-indigo-100 transition-all duration-300 overflow-hidden flex flex-col relative">
              
              {/* Card Header Gradient Border Indicator */}
              <div className="absolute top-0 left-0 right-0 h-1" style={{ background: `linear-gradient(to right, ${vendorCategory.color}, ${vendorCategory.color}88)` }} />

              <div className="p-6 flex-1 flex flex-col">
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl shadow-sm border border-white/50" style={{ background: vendorCategory.bg, color: vendorCategory.color }}>
                      🏢
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-extrabold text-slate-800 text-lg truncate group-hover:text-indigo-600 transition-colors">{v.name}</h3>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <Badge type={v.status} tFn={t} getter={statusInfo} />
                        {cs === 'expired' && <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold text-red-700 bg-red-100 border border-red-200">{t('vendors.expiredBadge')}</span>}
                        {cs === 'expiring' && <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold text-orange-700 bg-orange-100 border border-orange-200">{t('vendors.expiringSoonBadge')}</span>}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5 mb-6 flex-1">
                  {v.contact_person && (
                    <div className="flex items-center gap-3 text-sm text-slate-600">
                      <span className="w-6 h-6 rounded-md bg-slate-50 flex items-center justify-center text-slate-400">👤</span>
                      <span className="truncate">{v.contact_person}</span>
                    </div>
                  )}
                  {v.email && (
                    <div className="flex items-center gap-3 text-sm text-slate-600">
                      <span className="w-6 h-6 rounded-md bg-slate-50 flex items-center justify-center text-slate-400">📧</span>
                      <span className="truncate">{v.email}</span>
                    </div>
                  )}
                  {v.phone && (
                    <div className="flex items-center gap-3 text-sm text-slate-600">
                      <span className="w-6 h-6 rounded-md bg-slate-50 flex items-center justify-center text-slate-400">📞</span>
                      <span className="truncate">{v.phone}</span>
                    </div>
                  )}
                  {v.website && (
                    <div className="flex items-center gap-3 text-sm text-slate-600">
                      <span className="w-6 h-6 rounded-md bg-slate-50 flex items-center justify-center text-slate-400">🌐</span>
                      <a href={v.website.startsWith('http') ? v.website : `https://${v.website}`} target="_blank" rel="noopener noreferrer" className="truncate hover:text-indigo-500 transition-colors" onClick={e => e.stopPropagation()}>{v.website}</a>
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-100 mt-auto flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge type={v.category} tFn={t} getter={catInfo} />
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300 transform translate-x-2 group-hover:translate-x-0">
                    <button onClick={() => setViewVendor(v)} className="p-2 lg:p-1.5 rounded-lg hover:bg-indigo-50 text-indigo-500 transition-colors" title={t('vendors.viewTitle')}>
                      <ViewIcon />
                    </button>
                    <button onClick={() => openEdit(v)} className="p-2 lg:p-1.5 rounded-lg hover:bg-amber-50 text-amber-500 transition-colors" title={t('vendors.editTitle')}>
                      <EditIcon />
                    </button>
                    <button onClick={() => deleteVendor(v.id, v.name)} className="p-2 lg:p-1.5 rounded-lg hover:bg-red-50 text-red-500 transition-colors" title={t('vendors.deleteTitle')}>
                      <TrashIcon />
                    </button>
                  </div>
                  {/* Mobile visibly persistent buttons */}
                  <div className="flex items-center gap-1 lg:hidden">
                    <button onClick={() => setViewVendor(v)} className="p-2 rounded-lg bg-indigo-50 text-indigo-500" title={t('vendors.viewTitle')}>
                      <ViewIcon />
                    </button>
                    <button onClick={() => openEdit(v)} className="p-2 rounded-lg bg-amber-50 text-amber-500" title={t('vendors.editTitle')}>
                      <EditIcon />
                    </button>
                    <button onClick={() => deleteVendor(v.id, v.name)} className="p-2 rounded-lg bg-red-50 text-red-500" title={t('vendors.deleteTitle')}>
                      <TrashIcon />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Pagination */}
      {paginationData && <Pagination pagination={paginationData} onPageChange={setPage} />}

      {/* View Modal */}
      <Modal open={!!viewVendor} onClose={() => setViewVendor(null)} title={viewVendor?.name || ''} wide>
        {viewVendor && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div><span className="text-xs font-bold text-slate-500">{t('vendors.fieldCategory')}</span><p className="text-sm mt-0.5">{t('vendors.' + catInfo(viewVendor.category).key)}</p></div>
              <div><span className="text-xs font-bold text-slate-500">{t('vendors.fieldStatus')}</span><p className="text-sm mt-0.5">{t('vendors.' + statusInfo(viewVendor.status).key)}</p></div>
              <div><span className="text-xs font-bold text-slate-500">{t('vendors.fieldContactPerson')}</span><p className="text-sm mt-0.5">{viewVendor.contact_person || '—'}</p></div>
              <div><span className="text-xs font-bold text-slate-500">{t('vendors.fieldEmail')}</span><p className="text-sm mt-0.5">{viewVendor.email || '—'}</p></div>
              <div><span className="text-xs font-bold text-slate-500">{t('vendors.fieldPhone')}</span><p className="text-sm mt-0.5">{viewVendor.phone || '—'}</p></div>
              <div><span className="text-xs font-bold text-slate-500">{t('vendors.fieldWebsite')}</span><p className="text-sm mt-0.5">{viewVendor.website || '—'}</p></div>
            </div>
            {viewVendor.address && (
              <div><span className="text-xs font-bold text-slate-500">{t('vendors.fieldAddress')}</span><p className="text-sm mt-0.5">{viewVendor.address}</p></div>
            )}
            <div className="border-t pt-4">
              <h3 className="text-sm font-bold text-slate-700 mb-3">{t('vendors.contractDetails')}</h3>
              <div className="grid grid-cols-2 gap-4">
                <div><span className="text-xs font-bold text-slate-500">{t('vendors.fieldContractStart')}</span><p className="text-sm mt-0.5">{fmtDate(viewVendor.contract_start)}</p></div>
                <div><span className="text-xs font-bold text-slate-500">{t('vendors.fieldContractEnd')}</span><p className="text-sm mt-0.5">{fmtDate(viewVendor.contract_end)}</p></div>
                <div><span className="text-xs font-bold text-slate-500">{t('vendors.fieldContractValue')}</span><p className="text-sm mt-0.5">{fmtMoney(viewVendor.contract_value)}</p></div>
                <div><span className="text-xs font-bold text-slate-500">{t('vendors.fieldPaymentTerms')}</span><p className="text-sm mt-0.5">{viewVendor.payment_terms || '—'}</p></div>
              </div>
            </div>
            {viewVendor.notes && (
              <div className="border-t pt-4">
                <span className="text-xs font-bold text-slate-500">{t('vendors.fieldNotes')}</span>
                <p className="text-sm mt-0.5 whitespace-pre-wrap">{viewVendor.notes}</p>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Add/Edit Modal */}
      <Modal open={formModal} onClose={() => setFormModal(false)} title={editingVendor ? t('vendors.editModalTitle') : t('vendors.addModalTitle')} wide>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label={t('vendors.fieldName')} required>
              <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder={t('vendors.namePlaceholder')} />
            </Field>
            <Field label={t('vendors.fieldCategory')}>
              <Select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.map(c => <option key={c.id} value={c.id}>{t('vendors.' + c.key)}</option>)}
              </Select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label={t('vendors.fieldContactPerson')}>
              <Input value={form.contact_person} onChange={e => setForm({ ...form, contact_person: e.target.value })} placeholder={t('vendors.contactPlaceholder')} />
            </Field>
            <Field label={t('vendors.fieldEmail')}>
              <Input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder={t('vendors.emailPlaceholder')} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label={t('vendors.fieldPhone')}>
              <Input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder={t('vendors.phonePlaceholder')} />
            </Field>
            <Field label={t('vendors.fieldWebsite')}>
              <Input value={form.website} onChange={e => setForm({ ...form, website: e.target.value })} placeholder={t('vendors.websitePlaceholder')} />
            </Field>
          </div>
          <Field label={t('vendors.fieldAddress')}>
            <textarea value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} rows={2}
              className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-400 transition" placeholder={t('vendors.addressPlaceholder')} />
          </Field>

          <div className="border-t pt-4">
            <h3 className="text-sm font-bold text-slate-700 mb-3">{t('vendors.contractDetails')}</h3>
            <div className="grid grid-cols-2 gap-4">
              <Field label={t('vendors.fieldContractStart')}>
                <Input type="date" value={form.contract_start} onChange={e => setForm({ ...form, contract_start: e.target.value })} />
              </Field>
              <Field label={t('vendors.fieldContractEnd')}>
                <Input type="date" value={form.contract_end} onChange={e => setForm({ ...form, contract_end: e.target.value })} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-4 mt-4">
              <Field label={t('vendors.fieldContractValue')}>
                <Input type="number" min="0" step="0.01" value={form.contract_value} onChange={e => setForm({ ...form, contract_value: e.target.value })} />
              </Field>
              <Field label={t('vendors.fieldPaymentTerms')}>
                <Input value={form.payment_terms} onChange={e => setForm({ ...form, payment_terms: e.target.value })} placeholder={t('vendors.paymentPlaceholder')} />
              </Field>
            </div>
          </div>

          <Field label={t('vendors.fieldStatus')}>
            <Select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
              {STATUSES.map(s => <option key={s.id} value={s.id}>{t('vendors.' + s.key)}</option>)}
            </Select>
          </Field>
          <Field label={t('vendors.fieldNotes')}>
            <textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} rows={3}
              className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-400 transition" />
          </Field>

          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setFormModal(false)} className="px-4 py-2.5 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-100 transition">{t('vendors.cancel')}</button>
            <button onClick={saveVendor} disabled={saving}
              className="px-6 py-2.5 rounded-xl text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow transition disabled:opacity-60">
              {saving ? t('vendors.saving') : editingVendor ? t('vendors.saveChanges') : t('vendors.addVendorBtn')}
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal open={showDeleteModal} onClose={() => setShowDeleteModal(false)} title={t('vendors.confirmDeleteTitle')}>
        <p className="text-sm text-slate-600 mb-4">{t('vendors.confirmDelete').replace('{name}', deleteName)}</p>
        <div className="flex justify-end gap-3">
          <button onClick={() => setShowDeleteModal(false)} className="px-4 py-2 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-100">{t('vendors.cancel')}</button>
          <button onClick={confirmDelete} className="px-5 py-2 rounded-xl text-sm font-bold bg-red-600 hover:bg-red-700 text-white shadow">{t('vendors.yesDelete')}</button>
        </div>
      </Modal>
    </div>
  );
}

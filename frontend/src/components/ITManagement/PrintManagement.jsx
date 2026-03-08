import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast, Toaster } from 'react-hot-toast';
import { API_URL, handleAuthError } from '../../utils/api';
import { useLang } from '../../contexts/LanguageContext';
import PageHeader from '../PageHeader';

const PrintManagement = () => {
  const { t, lang } = useLang();
  const [activeTab, setActiveTab] = useState('printers');
  const [printers, setPrinters] = useState([]);
  const [stats, setStats] = useState(null);
  const [supplies, setSupplies] = useState([]);
  const [quotas, setQuotas] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterType, setFilterType] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showSupplyModal, setShowSupplyModal] = useState(false);
  const [showQuotaModal, setShowQuotaModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showMaintenanceModal, setShowMaintenanceModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [detailData, setDetailData] = useState(null);

  const emptyPrinter = { name: '', model: '', brand: '', serial_number: '', ip_address: '', location: '', department_id: '', type: 'laser', color_support: false, connection_type: 'network', status: 'active', purchase_date: '', warranty_end: '', monthly_duty_cycle: '', notes: '' };
  const emptySupply = { printer_id: '', supply_type: 'toner', color: 'black', model_number: '', current_level: 100, status: 'ok', installed_at: '', expected_yield: '', cost: '', notes: '' };
  const emptyQuota = { department_id: '', monthly_limit: 1000, color_limit: 200, alert_threshold: 80 };
  const emptyMaintenance = { printer_id: '', maintenance_type: 'routine', description: '', performed_by: '', cost: '', next_maintenance: '' };

  const [form, setForm] = useState(emptyPrinter);
  const [supplyForm, setSupplyForm] = useState(emptySupply);
  const [quotaForm, setQuotaForm] = useState(emptyQuota);
  const [maintenanceForm, setMaintenanceForm] = useState(emptyMaintenance);

  const authFetch = async (url, options = {}) => {
    const response = await fetch(url, { ...options, credentials: 'include', headers: { 'Content-Type': 'application/json', ...(options.headers || {}) } });
    await handleAuthError(response);
    return response;
  };

  const fetchStats = useCallback(async () => {
    try {
      const res = await authFetch(`${API_URL}/print-management/stats`);
      if (res.ok) setStats(await res.json());
    } catch (e) { console.error(e); }
  }, []);

  const fetchPrinters = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (filterStatus) params.set('status', filterStatus);
      if (filterType) params.set('type', filterType);
      const res = await authFetch(`${API_URL}/print-management?${params}`);
      if (res.ok) setPrinters(await res.json());
    } catch (e) { toast.error(t('print.load_error')); }
    finally { setLoading(false); }
  }, [search, filterStatus, filterType]);

  const fetchSupplies = useCallback(async () => {
    try {
      const res = await authFetch(`${API_URL}/print-management/supplies/all`);
      if (res.ok) setSupplies(await res.json());
    } catch (e) { console.error(e); }
  }, []);

  const fetchQuotas = useCallback(async () => {
    try {
      const res = await authFetch(`${API_URL}/print-management/quotas/all`);
      if (res.ok) setQuotas(await res.json());
    } catch (e) { console.error(e); }
  }, []);

  const fetchDepartments = useCallback(async () => {
    try {
      const res = await authFetch(`${API_URL}/departments`);
      if (res.ok) setDepartments(await res.json());
    } catch (e) { console.error(e); }
  }, []);

  useEffect(() => {
    fetchStats();
    fetchPrinters();
    fetchDepartments();
  }, []);

  useEffect(() => {
    if (activeTab === 'supplies') fetchSupplies();
    else if (activeTab === 'quotas') fetchQuotas();
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'printers') fetchPrinters();
  }, [search, filterStatus, filterType]);

  // Printer CRUD
  const handleSavePrinter = async () => {
    if (!form.name?.trim()) return toast.error(t('print.name_required'));
    try {
      const url = editing ? `${API_URL}/print-management/${editing}` : `${API_URL}/print-management`;
      const res = await authFetch(url, { method: editing ? 'PUT' : 'POST', body: JSON.stringify(form) });
      if (res.ok) {
        toast.success(editing ? t('print.updated') : t('print.created'));
        setShowModal(false); setEditing(null); setForm(emptyPrinter);
        fetchPrinters(); fetchStats();
      } else { const e = await res.json(); toast.error(e.error || t('print.save_error')); }
    } catch (e) { toast.error(t('print.save_error')); }
  };

  const handleDeletePrinter = async (id) => {
    if (!confirm(t('print.confirm_delete'))) return;
    try {
      const res = await authFetch(`${API_URL}/print-management/${id}`, { method: 'DELETE' });
      if (res.ok) { toast.success(t('print.deleted')); fetchPrinters(); fetchStats(); }
    } catch (e) { toast.error(t('print.delete_error')); }
  };

  const handleViewDetail = async (id) => {
    try {
      const res = await authFetch(`${API_URL}/print-management/${id}`);
      if (res.ok) { setDetailData(await res.json()); setShowDetailModal(true); }
    } catch (e) { toast.error(t('print.load_error')); }
  };

  // Supply CRUD
  const handleSaveSupply = async () => {
    if (!supplyForm.printer_id) return toast.error(t('print.select_printer'));
    try {
      const url = supplyForm.id ? `${API_URL}/print-management/supplies/${supplyForm.id}` : `${API_URL}/print-management/supplies`;
      const res = await authFetch(url, { method: supplyForm.id ? 'PUT' : 'POST', body: JSON.stringify(supplyForm) });
      if (res.ok) { toast.success(t('print.supply_saved')); setShowSupplyModal(false); setSupplyForm(emptySupply); fetchSupplies(); fetchStats(); }
      else { const e = await res.json(); toast.error(e.error); }
    } catch (e) { toast.error(t('print.save_error')); }
  };

  const handleDeleteSupply = async (id) => {
    if (!confirm(t('print.confirm_delete'))) return;
    try {
      const res = await authFetch(`${API_URL}/print-management/supplies/${id}`, { method: 'DELETE' });
      if (res.ok) { toast.success(t('print.deleted')); fetchSupplies(); fetchStats(); }
    } catch (e) { toast.error(t('print.delete_error')); }
  };

  // Quota CRUD
  const handleSaveQuota = async () => {
    if (!quotaForm.department_id) return toast.error(t('print.select_department'));
    try {
      const url = quotaForm.id ? `${API_URL}/print-management/quotas/${quotaForm.id}` : `${API_URL}/print-management/quotas`;
      const res = await authFetch(url, { method: quotaForm.id ? 'PUT' : 'POST', body: JSON.stringify(quotaForm) });
      if (res.ok) { toast.success(t('print.quota_saved')); setShowQuotaModal(false); setQuotaForm(emptyQuota); fetchQuotas(); fetchStats(); }
      else { const e = await res.json(); toast.error(e.error); }
    } catch (e) { toast.error(t('print.save_error')); }
  };

  const handleDeleteQuota = async (id) => {
    if (!confirm(t('print.confirm_delete'))) return;
    try {
      const res = await authFetch(`${API_URL}/print-management/quotas/${id}`, { method: 'DELETE' });
      if (res.ok) { toast.success(t('print.deleted')); fetchQuotas(); fetchStats(); }
    } catch (e) { toast.error(t('print.delete_error')); }
  };

  // Maintenance
  const handleSaveMaintenance = async () => {
    if (!maintenanceForm.printer_id || !maintenanceForm.maintenance_type) return toast.error(t('print.fill_required'));
    try {
      const res = await authFetch(`${API_URL}/print-management/maintenance`, { method: 'POST', body: JSON.stringify(maintenanceForm) });
      if (res.ok) { toast.success(t('print.maintenance_saved')); setShowMaintenanceModal(false); setMaintenanceForm(emptyMaintenance); fetchPrinters(); }
      else { const e = await res.json(); toast.error(e.error); }
    } catch (e) { toast.error(t('print.save_error')); }
  };

  const statusColors = { active: 'bg-emerald-100 text-emerald-700', inactive: 'bg-gray-100 text-gray-600', maintenance: 'bg-amber-100 text-amber-700', retired: 'bg-red-100 text-red-700' };
  const supplyColors = { ok: 'bg-emerald-100 text-emerald-700', low: 'bg-amber-100 text-amber-700', critical: 'bg-orange-100 text-orange-700', empty: 'bg-red-100 text-red-700', replaced: 'bg-gray-100 text-gray-600' };
  const typeLabels = { laser: t('print.type_laser'), inkjet: t('print.type_inkjet'), thermal: t('print.type_thermal'), dot_matrix: t('print.type_dot_matrix'), multifunction: t('print.type_multifunction') };

  const tabs = [
    { id: 'printers', label: t('print.tab_printers'), icon: '🖨️' },
    { id: 'supplies', label: t('print.tab_supplies'), icon: '🎨' },
    { id: 'quotas', label: t('print.tab_quotas'), icon: '📊' },
  ];

  const colorMap = { teal: 'bg-teal-500', violet: 'bg-violet-500', purple: 'bg-purple-500', blue: 'bg-blue-500' };
  const UsageBar = ({ value, max, color = 'teal' }) => {
    const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;
    const barColor = pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-amber-500' : (colorMap[color] || 'bg-teal-500');
    return (
      <div className="w-full bg-gray-100 rounded-full h-2.5">
        <div className={`h-2.5 rounded-full transition-all ${barColor}`} style={{ width: `${pct}%` }} />
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100/50">
      <Toaster position="top-center" toastOptions={{ duration: 3000 }} />
      <PageHeader title={t('print.title')} subtitle={t('print.subtitle')} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
              <div className="text-2xl font-black text-gray-800">{stats.total}</div>
              <div className="text-xs text-gray-500 font-semibold mt-1">{t('print.total_printers')}</div>
            </div>
            <div className="bg-white rounded-2xl border border-emerald-100 p-4 shadow-sm">
              <div className="text-2xl font-black text-emerald-600">{stats.active}</div>
              <div className="text-xs text-gray-500 font-semibold mt-1">{t('print.active_printers')}</div>
            </div>
            <div className="bg-white rounded-2xl border border-amber-100 p-4 shadow-sm">
              <div className="text-2xl font-black text-amber-600">{stats.in_maintenance}</div>
              <div className="text-xs text-gray-500 font-semibold mt-1">{t('print.in_maintenance')}</div>
            </div>
            <div className="bg-white rounded-2xl border border-blue-100 p-4 shadow-sm">
              <div className="text-2xl font-black text-blue-600">{Number(stats.total_pages).toLocaleString()}</div>
              <div className="text-xs text-gray-500 font-semibold mt-1">{t('print.total_pages')}</div>
            </div>
            <div className="bg-white rounded-2xl border border-orange-100 p-4 shadow-sm">
              <div className="text-2xl font-black text-orange-600">{(stats.supplies?.low || 0) + (stats.supplies?.critical || 0)}</div>
              <div className="text-xs text-gray-500 font-semibold mt-1">{t('print.low_supplies')}</div>
            </div>
            <div className="bg-white rounded-2xl border border-red-100 p-4 shadow-sm">
              <div className="text-2xl font-black text-red-600">{stats.supplies?.empty || 0}</div>
              <div className="text-xs text-gray-500 font-semibold mt-1">{t('print.empty_supplies')}</div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
          <div className="flex border-b border-gray-100 px-4 pt-3">
            {tabs.map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-5 py-3 text-sm font-bold border-b-2 transition-colors ${activeTab === tab.id ? 'border-violet-500 text-violet-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
                <span>{tab.icon}</span> {tab.label}
              </button>
            ))}
          </div>

          <div className="p-5">
            <AnimatePresence mode="wait">
              {/* ── PRINTERS TAB ── */}
              {activeTab === 'printers' && (
                <motion.div key="printers" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <div className="flex flex-wrap items-center gap-3 mb-4">
                    <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder={t('print.search_placeholder')} dir="ltr"
                      className="border border-gray-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400 w-64" />
                    <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400">
                      <option value="">{t('print.all_statuses')}</option>
                      <option value="active">{t('print.status_active')}</option>
                      <option value="inactive">{t('print.status_inactive')}</option>
                      <option value="maintenance">{t('print.status_maintenance')}</option>
                      <option value="retired">{t('print.status_retired')}</option>
                    </select>
                    <select value={filterType} onChange={e => setFilterType(e.target.value)} className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400">
                      <option value="">{t('print.all_types')}</option>
                      <option value="laser">{t('print.type_laser')}</option>
                      <option value="inkjet">{t('print.type_inkjet')}</option>
                      <option value="thermal">{t('print.type_thermal')}</option>
                      <option value="multifunction">{t('print.type_multifunction')}</option>
                    </select>
                    <button onClick={() => { setEditing(null); setForm(emptyPrinter); setShowModal(true); }}
                      className="ms-auto px-4 py-2 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-xl text-sm font-bold hover:opacity-90 transition-all">
                      + {t('print.add_printer')}
                    </button>
                  </div>

                  {loading ? (
                    <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" /></div>
                  ) : printers.length === 0 ? (
                    <div className="text-center py-16">
                      <span className="text-5xl">🖨️</span>
                      <p className="text-gray-500 text-sm mt-4 font-semibold">{t('print.no_printers')}</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-gray-100">
                            <th className="text-start py-3 px-3 text-xs font-bold text-gray-400 uppercase">{t('print.name')}</th>
                            <th className="text-start py-3 px-3 text-xs font-bold text-gray-400 uppercase">{t('print.model')}</th>
                            <th className="text-start py-3 px-3 text-xs font-bold text-gray-400 uppercase">{t('print.type')}</th>
                            <th className="text-start py-3 px-3 text-xs font-bold text-gray-400 uppercase">IP</th>
                            <th className="text-start py-3 px-3 text-xs font-bold text-gray-400 uppercase">{t('print.department')}</th>
                            <th className="text-start py-3 px-3 text-xs font-bold text-gray-400 uppercase">{t('print.status')}</th>
                            <th className="text-start py-3 px-3 text-xs font-bold text-gray-400 uppercase">{t('print.supplies_status')}</th>
                            <th className="text-start py-3 px-3 text-xs font-bold text-gray-400 uppercase">{t('print.actions')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                          {printers.map((p, i) => (
                            <tr key={p.id} className="hover:bg-gray-50/50 transition-colors">
                              <td className="py-3 px-3">
                                <div className="font-semibold text-gray-800 cursor-pointer hover:text-violet-600" onClick={() => handleViewDetail(p.id)}>{p.name}</div>
                                <div className="text-xs text-gray-400">{p.serial_number || '—'}</div>
                              </td>
                              <td className="py-3 px-3 text-gray-600 text-xs">{p.brand ? `${p.brand} ${p.model || ''}` : p.model || '—'}</td>
                              <td className="py-3 px-3 text-xs">{typeLabels[p.type] || p.type}</td>
                              <td className="py-3 px-3 font-mono text-xs text-gray-500">{p.ip_address || '—'}</td>
                              <td className="py-3 px-3 text-xs text-gray-600">{p.department_name || '—'}</td>
                              <td className="py-3 px-3"><span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusColors[p.status]}`}>{t(`print.status_${p.status}`)}</span></td>
                              <td className="py-3 px-3">
                                {p.supply_alerts > 0 ? (
                                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-orange-100 text-orange-700">⚠ {p.supply_alerts}</span>
                                ) : (
                                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">✓</span>
                                )}
                              </td>
                              <td className="py-3 px-3">
                                <div className="flex items-center gap-1">
                                  <button onClick={() => handleViewDetail(p.id)} className="p-1.5 rounded-lg hover:bg-violet-50 text-violet-600 transition-colors" title={t('print.details')}>
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                                  </button>
                                  <button onClick={() => { setEditing(p.id); setForm({ ...emptyPrinter, ...Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v ?? ''])) }); setShowModal(true); }} className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600 transition-colors" title={t('print.edit')}>
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                                  </button>
                                  <button onClick={() => handleDeletePrinter(p.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 transition-colors" title={t('print.delete')}>
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </motion.div>
              )}

              {/* ── SUPPLIES TAB ── */}
              {activeTab === 'supplies' && (
                <motion.div key="supplies" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-bold text-gray-700">🎨 {t('print.tab_supplies')}</h3>
                    <button onClick={() => { setSupplyForm(emptySupply); setShowSupplyModal(true); }}
                      className="px-4 py-2 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-xl text-sm font-bold hover:opacity-90">
                      + {t('print.add_supply')}
                    </button>
                  </div>
                  {supplies.length === 0 ? (
                    <div className="text-center py-16"><span className="text-5xl">🎨</span><p className="text-gray-500 text-sm mt-4">{t('print.no_supplies')}</p></div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {supplies.map(s => (
                        <div key={s.id} className="bg-white border border-gray-100 rounded-xl p-4 hover:shadow-md transition-shadow">
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <div className="font-bold text-gray-800 text-sm">{s.printer_name}</div>
                              <div className="text-xs text-gray-400 mt-0.5">{s.supply_type} — {s.color}</div>
                            </div>
                            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${supplyColors[s.status]}`}>{t(`print.supply_${s.status}`)}</span>
                          </div>
                          <div className="mb-2">
                            <div className="flex justify-between text-xs text-gray-500 mb-1"><span>{t('print.level')}</span><span className="font-bold">{s.current_level}%</span></div>
                            <UsageBar value={s.current_level} max={100} color="violet" />
                          </div>
                          {s.model_number && <div className="text-xs text-gray-400 mt-2">{t('print.model')}: {s.model_number}</div>}
                          <div className="flex justify-end gap-1 mt-3">
                            <button onClick={() => { setSupplyForm(s); setShowSupplyModal(true); }} className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600 text-xs">{t('print.edit')}</button>
                            <button onClick={() => handleDeleteSupply(s.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 text-xs">{t('print.delete')}</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}

              {/* ── QUOTAS TAB ── */}
              {activeTab === 'quotas' && (
                <motion.div key="quotas" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-bold text-gray-700">📊 {t('print.tab_quotas')}</h3>
                    <button onClick={() => { setQuotaForm(emptyQuota); setShowQuotaModal(true); }}
                      className="px-4 py-2 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-xl text-sm font-bold hover:opacity-90">
                      + {t('print.add_quota')}
                    </button>
                  </div>
                  {quotas.length === 0 ? (
                    <div className="text-center py-16"><span className="text-5xl">📊</span><p className="text-gray-500 text-sm mt-4">{t('print.no_quotas')}</p></div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {quotas.map(q => (
                        <div key={q.id} className="bg-white border border-gray-100 rounded-xl p-5 hover:shadow-md transition-shadow">
                          <div className="flex items-start justify-between mb-4">
                            <div className="font-bold text-gray-800">{q.department_name}</div>
                            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${q.status === 'exceeded' ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                              {q.status === 'exceeded' ? t('print.quota_exceeded') : t('print.quota_active')}
                            </span>
                          </div>
                          <div className="space-y-3">
                            <div>
                              <div className="flex justify-between text-xs text-gray-500 mb-1">
                                <span>{t('print.bw_usage')}</span>
                                <span className="font-bold">{q.current_usage} / {q.monthly_limit}</span>
                              </div>
                              <UsageBar value={q.current_usage} max={q.monthly_limit} />
                            </div>
                            <div>
                              <div className="flex justify-between text-xs text-gray-500 mb-1">
                                <span>{t('print.color_usage')}</span>
                                <span className="font-bold">{q.color_usage} / {q.color_limit}</span>
                              </div>
                              <UsageBar value={q.color_usage} max={q.color_limit} color="purple" />
                            </div>
                          </div>
                          <div className="flex justify-end gap-1 mt-4">
                            <button onClick={() => { setQuotaForm(q); setShowQuotaModal(true); }} className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-600 text-xs font-semibold hover:bg-blue-100">{t('print.edit')}</button>
                            <button onClick={() => handleDeleteQuota(q.id)} className="px-3 py-1.5 rounded-lg bg-red-50 text-red-500 text-xs font-semibold hover:bg-red-100">{t('print.delete')}</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* ── Add/Edit Printer Modal ── */}
      <AnimatePresence>
        {showModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShowModal(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <h3 className="text-lg font-bold text-gray-800">{editing ? t('print.edit_printer') : t('print.add_printer')}</h3>
                <button onClick={() => setShowModal(false)} className="p-2 hover:bg-gray-100 rounded-xl">✕</button>
              </div>
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.name')} *</label><input value={form.name || ''} onChange={e => setForm({...form, name: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.brand')}</label><input value={form.brand || ''} onChange={e => setForm({...form, brand: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.model')}</label><input value={form.model || ''} onChange={e => setForm({...form, model: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.serial')}</label><input value={form.serial_number || ''} onChange={e => setForm({...form, serial_number: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">IP</label><input value={form.ip_address || ''} onChange={e => setForm({...form, ip_address: e.target.value})} dir="ltr" className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.location')}</label><input value={form.location || ''} onChange={e => setForm({...form, location: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.department')}</label>
                    <select value={form.department_id} onChange={e => setForm({...form, department_id: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none">
                      <option value="">{t('print.select_department')}</option>
                      {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  </div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.type')}</label>
                    <select value={form.type} onChange={e => setForm({...form, type: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none">
                      <option value="laser">{t('print.type_laser')}</option>
                      <option value="inkjet">{t('print.type_inkjet')}</option>
                      <option value="thermal">{t('print.type_thermal')}</option>
                      <option value="dot_matrix">{t('print.type_dot_matrix')}</option>
                      <option value="multifunction">{t('print.type_multifunction')}</option>
                    </select>
                  </div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.connection')}</label>
                    <select value={form.connection_type} onChange={e => setForm({...form, connection_type: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none">
                      <option value="network">{t('print.conn_network')}</option>
                      <option value="usb">USB</option>
                      <option value="wireless">{t('print.conn_wireless')}</option>
                      <option value="bluetooth">Bluetooth</option>
                    </select>
                  </div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.status')}</label>
                    <select value={form.status} onChange={e => setForm({...form, status: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none">
                      <option value="active">{t('print.status_active')}</option>
                      <option value="inactive">{t('print.status_inactive')}</option>
                      <option value="maintenance">{t('print.status_maintenance')}</option>
                      <option value="retired">{t('print.status_retired')}</option>
                    </select>
                  </div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.purchase_date')}</label><input type="date" value={form.purchase_date?.slice(0, 10) || ''} onChange={e => setForm({...form, purchase_date: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.warranty_end')}</label><input type="date" value={form.warranty_end?.slice(0, 10) || ''} onChange={e => setForm({...form, warranty_end: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                </div>
                <div className="flex items-center gap-2">
                  <input type="checkbox" id="color_support" checked={form.color_support} onChange={e => setForm({...form, color_support: e.target.checked})} className="w-4 h-4 text-violet-600 rounded" />
                  <label htmlFor="color_support" className="text-sm text-gray-600">{t('print.color_support')}</label>
                </div>
                <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.notes')}</label>
                  <textarea value={form.notes || ''} onChange={e => setForm({...form, notes: e.target.value})} rows={2} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none resize-none" />
                </div>
              </div>
              <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
                <button onClick={() => setShowModal(false)} className="px-5 py-2.5 bg-gray-100 text-gray-600 rounded-xl font-bold text-sm hover:bg-gray-200">{t('print.cancel')}</button>
                <button onClick={handleSavePrinter} className="px-5 py-2.5 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-xl font-bold text-sm hover:opacity-90">{editing ? t('print.save_changes') : t('print.add_printer')}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Supply Modal ── */}
      <AnimatePresence>
        {showSupplyModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShowSupplyModal(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="bg-white rounded-2xl shadow-2xl max-w-lg w-full" onClick={e => e.stopPropagation()}>
              <div className="p-6 border-b border-gray-100"><h3 className="text-lg font-bold text-gray-800">{supplyForm.id ? t('print.edit_supply') : t('print.add_supply')}</h3></div>
              <div className="p-6 space-y-4">
                <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.printer')} *</label>
                  <select value={supplyForm.printer_id} onChange={e => setSupplyForm({...supplyForm, printer_id: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none">
                    <option value="">{t('print.select_printer')}</option>
                    {printers.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.supply_type')}</label>
                    <select value={supplyForm.supply_type} onChange={e => setSupplyForm({...supplyForm, supply_type: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none">
                      <option value="toner">{t('print.toner')}</option>
                      <option value="ink">{t('print.ink')}</option>
                      <option value="drum">{t('print.drum')}</option>
                      <option value="fuser">{t('print.fuser')}</option>
                      <option value="maintenance_kit">{t('print.maintenance_kit')}</option>
                    </select>
                  </div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.color')}</label>
                    <select value={supplyForm.color} onChange={e => setSupplyForm({...supplyForm, color: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none">
                      <option value="black">{t('print.color_black')}</option>
                      <option value="cyan">{t('print.color_cyan')}</option>
                      <option value="magenta">{t('print.color_magenta')}</option>
                      <option value="yellow">{t('print.color_yellow')}</option>
                    </select>
                  </div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.model_number')}</label><input value={supplyForm.model_number || ''} onChange={e => setSupplyForm({...supplyForm, model_number: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.level')} %</label><input type="number" min="0" max="100" value={supplyForm.current_level} onChange={e => setSupplyForm({...supplyForm, current_level: +e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.status')}</label>
                    <select value={supplyForm.status} onChange={e => setSupplyForm({...supplyForm, status: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none">
                      <option value="ok">{t('print.supply_ok')}</option>
                      <option value="low">{t('print.supply_low')}</option>
                      <option value="critical">{t('print.supply_critical')}</option>
                      <option value="empty">{t('print.supply_empty')}</option>
                      <option value="replaced">{t('print.supply_replaced')}</option>
                    </select>
                  </div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.cost')}</label><input type="number" step="0.01" value={supplyForm.cost || ''} onChange={e => setSupplyForm({...supplyForm, cost: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                </div>
              </div>
              <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
                <button onClick={() => setShowSupplyModal(false)} className="px-5 py-2.5 bg-gray-100 text-gray-600 rounded-xl font-bold text-sm">{t('print.cancel')}</button>
                <button onClick={handleSaveSupply} className="px-5 py-2.5 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-xl font-bold text-sm hover:opacity-90">{t('print.save')}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Quota Modal ── */}
      <AnimatePresence>
        {showQuotaModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShowQuotaModal(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="bg-white rounded-2xl shadow-2xl max-w-lg w-full" onClick={e => e.stopPropagation()}>
              <div className="p-6 border-b border-gray-100"><h3 className="text-lg font-bold text-gray-800">{quotaForm.id ? t('print.edit_quota') : t('print.add_quota')}</h3></div>
              <div className="p-6 space-y-4">
                <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.department')} *</label>
                  <select value={quotaForm.department_id} onChange={e => setQuotaForm({...quotaForm, department_id: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" disabled={!!quotaForm.id}>
                    <option value="">{t('print.select_department')}</option>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.monthly_limit')}</label><input type="number" min="0" value={quotaForm.monthly_limit} onChange={e => setQuotaForm({...quotaForm, monthly_limit: +e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.color_limit')}</label><input type="number" min="0" value={quotaForm.color_limit} onChange={e => setQuotaForm({...quotaForm, color_limit: +e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.alert_threshold')} %</label><input type="number" min="0" max="100" value={quotaForm.alert_threshold} onChange={e => setQuotaForm({...quotaForm, alert_threshold: +e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                  {quotaForm.id && (
                    <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.current_usage')}</label><input type="number" min="0" value={quotaForm.current_usage || 0} onChange={e => setQuotaForm({...quotaForm, current_usage: +e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                  )}
                </div>
              </div>
              <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
                <button onClick={() => setShowQuotaModal(false)} className="px-5 py-2.5 bg-gray-100 text-gray-600 rounded-xl font-bold text-sm">{t('print.cancel')}</button>
                <button onClick={handleSaveQuota} className="px-5 py-2.5 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-xl font-bold text-sm hover:opacity-90">{t('print.save')}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Printer Detail Modal ── */}
      <AnimatePresence>
        {showDetailModal && detailData && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShowDetailModal(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <h3 className="text-lg font-bold text-gray-800">🖨️ {detailData.name}</h3>
                <button onClick={() => setShowDetailModal(false)} className="p-2 hover:bg-gray-100 rounded-xl">✕</button>
              </div>
              <div className="p-6 space-y-6">
                {/* Info Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {[
                    [t('print.brand'), detailData.brand],
                    [t('print.model'), detailData.model],
                    [t('print.serial'), detailData.serial_number],
                    ['IP', detailData.ip_address],
                    [t('print.type'), typeLabels[detailData.type]],
                    [t('print.connection'), detailData.connection_type],
                    [t('print.location'), detailData.location],
                    [t('print.department'), detailData.department_name],
                    [t('print.total_pages'), Number(detailData.total_pages_printed || 0).toLocaleString()],
                  ].map(([label, val], i) => (
                    <div key={i}><div className="text-[10px] text-gray-400 font-bold uppercase">{label}</div><div className="text-sm font-semibold text-gray-800">{val || '—'}</div></div>
                  ))}
                </div>

                {/* Supplies */}
                {detailData.supplies?.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold text-gray-500 uppercase mb-3">{t('print.tab_supplies')}</h4>
                    <div className="grid grid-cols-2 gap-3">
                      {detailData.supplies.map(s => (
                        <div key={s.id} className="bg-gray-50 rounded-xl p-3">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-xs font-bold text-gray-700">{s.color} — {s.supply_type}</span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${supplyColors[s.status]}`}>{s.status}</span>
                          </div>
                          <UsageBar value={s.current_level} max={100} color="violet" />
                          <div className="text-[10px] text-gray-400 mt-1 text-end">{s.current_level}%</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Maintenance Log */}
                {detailData.maintenance_log?.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold text-gray-500 uppercase mb-3">{t('print.maintenance_log')}</h4>
                    <div className="space-y-2">
                      {detailData.maintenance_log.map(m => (
                        <div key={m.id} className="bg-gray-50 rounded-xl p-3 flex items-start gap-3">
                          <div className="w-8 h-8 rounded-lg bg-violet-100 text-violet-600 flex items-center justify-center text-xs font-bold">🔧</div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-semibold text-gray-800">{m.maintenance_type}</div>
                            <div className="text-xs text-gray-500">{m.description}</div>
                            <div className="text-[10px] text-gray-400 mt-1">{m.performed_by} — {new Date(m.performed_at).toLocaleDateString()}</div>
                          </div>
                          {m.cost && <div className="text-xs font-bold text-gray-600">{m.cost} EGP</div>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Add Maintenance Button */}
                <button onClick={() => { setMaintenanceForm({...emptyMaintenance, printer_id: detailData.id}); setShowMaintenanceModal(true); }}
                  className="w-full py-2.5 bg-violet-50 text-violet-700 rounded-xl text-sm font-bold hover:bg-violet-100 transition-colors">
                  🔧 {t('print.add_maintenance')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Maintenance Modal ── */}
      <AnimatePresence>
        {showMaintenanceModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShowMaintenanceModal(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="bg-white rounded-2xl shadow-2xl max-w-lg w-full" onClick={e => e.stopPropagation()}>
              <div className="p-6 border-b border-gray-100"><h3 className="text-lg font-bold text-gray-800">🔧 {t('print.add_maintenance')}</h3></div>
              <div className="p-6 space-y-4">
                <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.maintenance_type')} *</label>
                  <select value={maintenanceForm.maintenance_type} onChange={e => setMaintenanceForm({...maintenanceForm, maintenance_type: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none">
                    <option value="routine">{t('print.maint_routine')}</option>
                    <option value="repair">{t('print.maint_repair')}</option>
                    <option value="cleaning">{t('print.maint_cleaning')}</option>
                    <option value="parts_replacement">{t('print.maint_parts')}</option>
                    <option value="calibration">{t('print.maint_calibration')}</option>
                  </select>
                </div>
                <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.description')}</label><textarea value={maintenanceForm.description || ''} onChange={e => setMaintenanceForm({...maintenanceForm, description: e.target.value})} rows={3} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none resize-none" /></div>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.performed_by')}</label><input value={maintenanceForm.performed_by || ''} onChange={e => setMaintenanceForm({...maintenanceForm, performed_by: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                  <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.cost')}</label><input type="number" step="0.01" value={maintenanceForm.cost || ''} onChange={e => setMaintenanceForm({...maintenanceForm, cost: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
                </div>
                <div><label className="block text-xs font-bold text-gray-500 mb-1">{t('print.next_maintenance')}</label><input type="date" value={maintenanceForm.next_maintenance || ''} onChange={e => setMaintenanceForm({...maintenanceForm, next_maintenance: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-violet-400 focus:outline-none" /></div>
              </div>
              <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
                <button onClick={() => setShowMaintenanceModal(false)} className="px-5 py-2.5 bg-gray-100 text-gray-600 rounded-xl font-bold text-sm">{t('print.cancel')}</button>
                <button onClick={handleSaveMaintenance} className="px-5 py-2.5 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-xl font-bold text-sm hover:opacity-90">{t('print.save')}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default PrintManagement;

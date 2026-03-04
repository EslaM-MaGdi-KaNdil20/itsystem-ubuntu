import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast, Toaster } from 'react-hot-toast';
import { apiGet, apiPut } from '../utils/api';
import { useLang } from '../contexts/LanguageContext';
import {
  FiSettings, FiImage, FiClock, FiShield, FiAlertTriangle,
  FiCheckCircle, FiUsers, FiSave, FiRefreshCw, FiZap,
  FiTrendingUp, FiTarget, FiArrowUp
} from 'react-icons/fi';

const API_URL = `${window.location.protocol}//${window.location.hostname}:3000/api`;

export default function Settings() {
  const { t, lang } = useLang();
  const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
  const [activeTab, setActiveTab] = useState('logo');
  const [logoInfo, setLogoInfo] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);

  // SLA State
  const [slaPolicies, setSlaPolicies] = useState([]);
  const [slaStats, setSlaStats] = useState(null);
  const [itUsers, setItUsers] = useState([]);
  const [slaLoading, setSlaLoading] = useState(false);
  const [savingPolicy, setSavingPolicy] = useState(null);
  const [showDeleteLogoModal, setShowDeleteLogoModal] = useState(false);

  useEffect(() => {
    fetchLogoInfo();
  }, []);

  useEffect(() => {
    if (activeTab === 'sla') {
      fetchSLAData();
    }
  }, [activeTab]);

  const fetchSLAData = async () => {
    setSlaLoading(true);
    try {
      const [policies, stats, users] = await Promise.all([
        apiGet('/sla/policies'),
        apiGet('/sla/stats'),
        apiGet('/tickets/it-users')
      ]);
      setSlaPolicies(policies);
      setSlaStats(stats);
      setItUsers(users);
    } catch (err) {
      console.error('Error fetching SLA data:', err);
      toast.error(t('settings.sla_fetch_error'));
    } finally {
      setSlaLoading(false);
    }
  };

  const updatePolicy = async (id, updates) => {
    setSavingPolicy(id);
    try {
      await apiPut(`/sla/policies/${id}`, updates);
      toast.success(t('settings.sla_policy_updated'));
      fetchSLAData();
    } catch (err) {
      toast.error(t('settings.sla_policy_update_error'));
    } finally {
      setSavingPolicy(null);
    }
  };

  const fetchLogoInfo = async () => {
    try {
      const res = await fetch(`${API_URL}/logo/info`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}`, 'Content-Type': 'application/json' } });
      const data = await res.json();
      setLogoInfo(data);
      
      if (data.exists) {
        setPreviewUrl(`${API_URL.replace('/api', '')}${data.path}?t=${Date.now()}`);
      }
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error(t('settings.select_image_only'));
      return;
    }

    // Validate file size (2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast.error(t('settings.image_too_large'));
      return;
    }

    // Upload
    const formData = new FormData();
    formData.append('logo', file);

    try {
      setUploading(true);
      const res = await fetch(`${API_URL}/logo/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        body: formData
      });

      if (res.ok) {
        toast.success(t('settings.logo_uploaded'));
        fetchLogoInfo();
      } else {
        toast.error(t('settings.logo_upload_failed'));
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error(t('settings.logo_upload_error'));
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = () => {
    setShowDeleteLogoModal(true);
  };

  const confirmDeleteLogo = async () => {
    try {
      const res = await fetch(`${API_URL}/logo`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) {
        toast.success(t('settings.logo_deleted'));
        setPreviewUrl(null);
        fetchLogoInfo();
      } else {
        toast.error(t('settings.logo_delete_failed'));
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error(t('settings.logo_delete_error'));
    } finally { setShowDeleteLogoModal(false); }
  };

  const formatMinutes = (mins) => {
    if (!mins || mins <= 0) return '—';
    if (mins < 60) return t('settings.minutes_label').replace('{mins}', mins);
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (m === 0) return t('settings.hours_label').replace('{h}', h);
    return t('settings.hours_minutes_label').replace('{h}', h).replace('{m}', m);
  };

  const priorityConfig = {
    urgent: { key: 'priority_urgent', color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200', icon: '🔴' },
    high:   { key: 'priority_high', color: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-200', icon: '🟠' },
    medium: { key: 'priority_medium', color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-200', icon: '🔵' },
    low:    { key: 'priority_low', color: 'text-gray-600', bg: 'bg-gray-50', border: 'border-gray-200', icon: '⚪' },
  };

  const tabs = [
    { id: 'logo', label: t('settings.tab_logo'), icon: FiImage },
    { id: 'sla', label: t('settings.tab_sla'), icon: FiShield },
  ];

  return (
    <div className="p-6 max-w-6xl mx-auto" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <Toaster position="top-center" />
      
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <FiSettings className="text-indigo-500" /> {t('settings.page_title')}
        </h1>
        <p className="text-gray-500 text-sm">{t('settings.page_subtitle')}</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 bg-white rounded-xl p-1.5 shadow-sm border border-gray-100 w-fit">
        {tabs.map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-all ${
                activeTab === tab.id
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200'
                  : 'text-gray-500 hover:bg-gray-50'
              }`}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {/* ═══════════════════ LOGO TAB ═══════════════════ */}
        {activeTab === 'logo' && (
          <motion.div
            key="logo"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-white rounded-xl shadow-lg p-6"
          >
            <div className="flex items-center gap-3 mb-6 pb-4 border-b">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
                <FiImage className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-800">{t('settings.company_logo')}</h2>
                <p className="text-sm text-gray-500">{t('settings.logo_appears_in_pdf')}</p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-3">{t('settings.preview')}</h3>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 bg-gray-50 flex items-center justify-center min-h-[200px]">
                  {previewUrl ? (
                    <img src={previewUrl} alt="Company Logo" className="max-w-full max-h-[180px] object-contain" />
                  ) : (
                    <div className="text-center text-gray-400">
                      <FiImage className="w-16 h-16 mx-auto mb-2" />
                      <p>{t('settings.no_logo')}</p>
                    </div>
                  )}
                </div>
                {logoInfo?.exists && (
                  <div className="mt-3 text-xs text-gray-500 space-y-1">
                    <p>📁 {t('settings.file_size')} {(logoInfo.size / 1024).toFixed(2)} KB</p>
                    <p>📅 {t('settings.last_modified')} {new Date(logoInfo.modified).toLocaleString(locale)}</p>
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-3">{t('settings.upload_new_logo')}</h3>
                <div className="space-y-4">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-800">
                    <p className="font-semibold mb-1">💡 {t('settings.tips')}</p>
                    <ul className="list-disc list-inside space-y-1 text-xs">
                      <li>{t('settings.max_size_2mb')}</li>
                      <li>{t('settings.supported_formats')}</li>
                      <li>{t('settings.recommended_dimensions')}</li>
                    </ul>
                  </div>
                  <label className="block">
                    <input type="file" accept="image/*" onChange={handleFileSelect} disabled={uploading} className="hidden" />
                    <div className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-all ${
                      uploading ? 'border-gray-300 bg-gray-50 cursor-not-allowed' : 'border-blue-400 bg-blue-50 hover:bg-blue-100'
                    }`}>
                      {uploading ? (
                        <div className="flex items-center justify-center gap-2">
                          <FiRefreshCw className="animate-spin text-blue-600" />
                          <span className="text-blue-600">{t('settings.uploading')}</span>
                        </div>
                      ) : (
                        <>
                          <FiImage className="w-12 h-12 mx-auto mb-2 text-blue-600" />
                          <p className="text-blue-600 font-semibold">{t('settings.click_to_select')}</p>
                        </>
                      )}
                    </div>
                  </label>
                  {previewUrl && (
                    <button onClick={handleDelete} className="w-full py-3 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition font-medium flex items-center justify-center gap-2">
                      {t('settings.delete_logo')}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* ═══════════════════ SLA TAB ═══════════════════ */}
        {activeTab === 'sla' && (
          <motion.div
            key="sla"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            {slaLoading ? (
              <div className="bg-white rounded-xl shadow-lg p-12 text-center">
                <FiRefreshCw className="w-8 h-8 mx-auto mb-3 text-indigo-500 animate-spin" />
                <p className="text-gray-500">{t('settings.sla_loading')}</p>
              </div>
            ) : (
              <>
                {/* SLA Overview Cards */}
                {slaStats && (
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0 }}
                      className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                      <div className="flex items-center justify-between mb-3">
                        <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                          <FiCheckCircle className="text-emerald-600" size={20} />
                        </div>
                        <span className="text-2xl font-black text-emerald-600">{slaStats.compliance.response_rate}%</span>
                      </div>
                      <p className="text-sm font-bold text-gray-700">{t('settings.response_compliance')}</p>
                      <p className="text-xs text-gray-400 mt-1">{t('settings.response_compliance_desc')}</p>
                    </motion.div>

                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
                      className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                      <div className="flex items-center justify-between mb-3">
                        <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                          <FiTarget className="text-blue-600" size={20} />
                        </div>
                        <span className="text-2xl font-black text-blue-600">{slaStats.compliance.resolution_rate}%</span>
                      </div>
                      <p className="text-sm font-bold text-gray-700">{t('settings.resolution_compliance')}</p>
                      <p className="text-xs text-gray-400 mt-1">{t('settings.resolution_compliance_desc')}</p>
                    </motion.div>

                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
                      className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                      <div className="flex items-center justify-between mb-3">
                        <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                          <FiAlertTriangle className="text-red-600" size={20} />
                        </div>
                        <span className="text-2xl font-black text-red-600">{slaStats.compliance.total_breaches}</span>
                      </div>
                      <p className="text-sm font-bold text-gray-700">{t('settings.total_breaches')}</p>
                      <p className="text-xs text-gray-400 mt-1">{t('settings.breaches_detail').replace('{response}', slaStats.compliance.response_breaches).replace('{resolution}', slaStats.compliance.resolution_breaches)}</p>
                    </motion.div>

                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
                      className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                      <div className="flex items-center justify-between mb-3">
                        <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                          <FiArrowUp className="text-amber-600" size={20} />
                        </div>
                        <span className="text-2xl font-black text-amber-600">{slaStats.compliance.escalated}</span>
                      </div>
                      <p className="text-sm font-bold text-gray-700">{t('settings.escalations')}</p>
                      <p className="text-xs text-gray-400 mt-1">{t('settings.auto_escalated')}</p>
                    </motion.div>
                  </div>
                )}

                {/* Average Times */}
                {slaStats?.avg_times && (
                  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                    <h3 className="text-base font-bold text-gray-700 mb-4 flex items-center gap-2">
                      <FiTrendingUp className="text-indigo-500" /> {t('settings.avg_times')}
                    </h3>
                    <div className="grid grid-cols-2 gap-6">
                      <div className="bg-indigo-50 rounded-lg p-4 text-center">
                        <p className="text-xs text-indigo-500 font-bold mb-1">{t('settings.avg_response_time')}</p>
                        <p className="text-xl font-black text-indigo-700">
                          {formatMinutes(slaStats.avg_times.avg_response_minutes)}
                        </p>
                      </div>
                      <div className="bg-purple-50 rounded-lg p-4 text-center">
                        <p className="text-xs text-purple-500 font-bold mb-1">{t('settings.avg_resolution_time')}</p>
                        <p className="text-xl font-black text-purple-700">
                          {formatMinutes(slaStats.avg_times.avg_resolution_minutes)}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* SLA Policies Configuration */}
                <div className="bg-white rounded-xl shadow-lg p-6">
                  <div className="flex items-center justify-between mb-6 pb-4 border-b">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center">
                        <FiShield className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-gray-800">{t('settings.sla_policies')}</h2>
                        <p className="text-sm text-gray-500">{t('settings.sla_policies_desc')}</p>
                      </div>
                    </div>
                    <button onClick={fetchSLAData} className="text-indigo-500 hover:bg-indigo-50 p-2 rounded-lg transition">
                      <FiRefreshCw size={18} />
                    </button>
                  </div>

                  <div className="space-y-4">
                    {slaPolicies.map((policy) => {
                      const config = priorityConfig[policy.priority] || priorityConfig.medium;
                      return (
                        <SLAPolicyCard
                          key={policy.id}
                          policy={policy}
                          config={config}
                          itUsers={itUsers}
                          saving={savingPolicy === policy.id}
                          onSave={(updates) => updatePolicy(policy.id, updates)}
                          formatMinutes={formatMinutes}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* At Risk Tickets */}
                {slaStats?.at_risk?.length > 0 && (
                  <div className="bg-white rounded-xl shadow-sm border border-red-100 p-6">
                    <h3 className="text-base font-bold text-red-700 mb-4 flex items-center gap-2">
                      <FiAlertTriangle className="text-red-500" /> {t('settings.at_risk_tickets')} ({slaStats.at_risk.length})
                    </h3>
                    <div className="space-y-3">
                      {slaStats.at_risk.map(ticket => (
                        <div key={ticket.id} className="flex items-center justify-between bg-red-50 border border-red-100 rounded-lg p-3">
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-mono text-red-500 font-bold">{ticket.ticket_number}</span>
                            <span className="text-sm font-bold text-gray-800 truncate max-w-[200px]">{ticket.title}</span>
                            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${config?.bg || 'bg-gray-100'} ${config?.color || 'text-gray-600'}`}>
                              {t(`settings.${priorityConfig[ticket.priority]?.key}`)}
                            </span>
                          </div>
                          <div className="text-xs font-bold text-red-600">
                            {ticket.response_minutes_left != null && ticket.response_minutes_left > 0
                              ? t('settings.response_left').replace('{time}', formatMinutes(Math.round(ticket.response_minutes_left)))
                              : ticket.resolution_minutes_left != null && ticket.resolution_minutes_left > 0
                              ? t('settings.resolution_left').replace('{time}', formatMinutes(Math.round(ticket.resolution_minutes_left)))
                              : t('settings.expired')}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Recent Breaches */}
                {slaStats?.recent_breaches?.length > 0 && (
                  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                    <h3 className="text-base font-bold text-gray-700 mb-4 flex items-center gap-2">
                      <FiClock className="text-gray-500" /> {t('settings.recent_breaches')}
                    </h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-gray-500 text-xs border-b">
                            <th className="text-start py-2 px-3">{t('settings.th_ticket')}</th>
                            <th className="text-start py-2 px-3">{t('settings.th_type')}</th>
                            <th className="text-start py-2 px-3">{t('settings.th_target')}</th>
                            <th className="text-start py-2 px-3">{t('settings.th_actual')}</th>
                            <th className="text-start py-2 px-3">{t('settings.th_date')}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {slaStats.recent_breaches.slice(0, 10).map(breach => (
                            <tr key={breach.id} className="border-b border-gray-50 hover:bg-gray-50">
                              <td className="py-2 px-3 font-mono text-xs font-bold text-indigo-600">{breach.ticket_number}</td>
                              <td className="py-2 px-3">
                                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                                  breach.breach_type === 'response' ? 'bg-orange-100 text-orange-700' : 'bg-red-100 text-red-700'
                                }`}>
                                  {breach.breach_type === 'response' ? t('settings.breach_response') : t('settings.breach_resolution')}
                                </span>
                              </td>
                              <td className="py-2 px-3 text-gray-600">{formatMinutes(breach.target_minutes)}</td>
                              <td className="py-2 px-3 text-red-600 font-bold">{formatMinutes(breach.actual_minutes)}</td>
                              <td className="py-2 px-3 text-gray-400 text-xs">{new Date(breach.breached_at).toLocaleString(locale)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showDeleteLogoModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowDeleteLogoModal(false)}>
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
                  <h3 className="text-lg font-bold text-gray-900">{t('settings.deleteLogoTitle')}</h3>
                  <p className="text-sm text-gray-500 mt-1">{t('settings.confirm_delete_logo')}</p>
                </div>
                <div className="flex gap-3 w-full">
                  <button onClick={() => setShowDeleteLogoModal(false)}
                    className="flex-1 px-4 py-2.5 border border-gray-300 rounded-xl text-gray-600 hover:bg-gray-50 font-medium">
                    {t('settings.cancelDelete')}
                  </button>
                  <button onClick={confirmDeleteLogo}
                    className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-xl hover:bg-red-700 font-medium">
                    {t('settings.yesDelete')}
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

// ═══════════════════════════════════════════════════════════════
// SLA Policy Card Component
// ═══════════════════════════════════════════════════════════════
function SLAPolicyCard({ policy, config, itUsers, saving, onSave, formatMinutes }) {
  const { t } = useLang();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    response_time_minutes: policy.response_time_minutes,
    resolution_time_minutes: policy.resolution_time_minutes,
    escalation_enabled: policy.escalation_enabled,
    escalation_after_minutes: policy.escalation_after_minutes,
    escalation_to: policy.escalation_to || '',
    is_active: policy.is_active,
  });

  const handleSave = () => {
    onSave({
      ...form,
      escalation_to: form.escalation_to || null,
    });
    setEditing(false);
  };

  return (
    <motion.div
      layout
      className={`border-2 rounded-xl p-5 transition-all ${
        editing ? 'border-indigo-300 bg-indigo-50/30 shadow-lg' : `${config.border} ${config.bg}/30 hover:shadow-md`
      }`}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{config.icon}</span>
          <div>
            <h4 className={`font-bold text-lg ${config.color}`}>{policy.name}</h4>
            <p className="text-xs text-gray-400">{t('settings.priority_label')} {t(`settings.${config.key}`)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-xs font-bold px-3 py-1 rounded-full ${
            policy.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'
          }`}>
            {policy.is_active ? t('settings.policy_active') : t('settings.policy_disabled')}
          </span>
          {!editing ? (
            <button onClick={() => setEditing(true)} className="text-indigo-500 hover:bg-indigo-100 p-2 rounded-lg transition text-sm font-bold">
              <FiSettings size={16} />
            </button>
          ) : (
            <div className="flex gap-1">
              <button onClick={handleSave} disabled={saving} className="bg-indigo-600 text-white px-4 py-1.5 rounded-lg text-xs font-bold hover:bg-indigo-700 flex items-center gap-1 disabled:opacity-50">
                {saving ? <FiRefreshCw className="animate-spin" size={12} /> : <FiSave size={12} />}
                {t('settings.save')}
              </button>
              <button onClick={() => setEditing(false)} className="text-gray-500 hover:bg-gray-100 px-3 py-1.5 rounded-lg text-xs font-bold">
                {t('settings.cancel')}
              </button>
            </div>
          )}
        </div>
      </div>

      {!editing ? (
        /* View Mode */
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg p-3 border border-gray-100">
            <p className="text-[10px] text-gray-400 font-bold mb-1 flex items-center gap-1"><FiZap size={10} /> {t('settings.response_time')}</p>
            <p className="text-base font-black text-gray-800">{formatMinutes(policy.response_time_minutes)}</p>
          </div>
          <div className="bg-white rounded-lg p-3 border border-gray-100">
            <p className="text-[10px] text-gray-400 font-bold mb-1 flex items-center gap-1"><FiClock size={10} /> {t('settings.resolution_time')}</p>
            <p className="text-base font-black text-gray-800">{formatMinutes(policy.resolution_time_minutes)}</p>
          </div>
          <div className="bg-white rounded-lg p-3 border border-gray-100">
            <p className="text-[10px] text-gray-400 font-bold mb-1 flex items-center gap-1"><FiArrowUp size={10} /> {t('settings.escalate_after')}</p>
            <p className="text-base font-black text-gray-800">
              {policy.escalation_enabled ? formatMinutes(policy.escalation_after_minutes) : t('settings.escalation_disabled')}
            </p>
          </div>
          <div className="bg-white rounded-lg p-3 border border-gray-100">
            <p className="text-[10px] text-gray-400 font-bold mb-1 flex items-center gap-1"><FiUsers size={10} /> {t('settings.escalate_to')}</p>
            <p className="text-base font-black text-gray-800 truncate">
              {policy.escalation_user_name || '—'}
            </p>
          </div>
        </div>
      ) : (
        /* Edit Mode */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">{t('settings.response_time_minutes')}</label>
            <input type="number" value={form.response_time_minutes} onChange={e => setForm({...form, response_time_minutes: parseInt(e.target.value)})}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" min="1" />
            <p className="text-[10px] text-gray-400 mt-1">= {formatMinutes(form.response_time_minutes)}</p>
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">{t('settings.resolution_time_minutes')}</label>
            <input type="number" value={form.resolution_time_minutes} onChange={e => setForm({...form, resolution_time_minutes: parseInt(e.target.value)})}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" min="1" />
            <p className="text-[10px] text-gray-400 mt-1">= {formatMinutes(form.resolution_time_minutes)}</p>
          </div>
          <div>
            <label className="flex items-center gap-2 text-xs font-bold text-gray-600 mb-2">
              <input type="checkbox" checked={form.escalation_enabled} onChange={e => setForm({...form, escalation_enabled: e.target.checked})}
                className="w-4 h-4 text-indigo-600 rounded" />
              {t('settings.enable_auto_escalation')}
            </label>
            {form.escalation_enabled && (
              <input type="number" value={form.escalation_after_minutes} onChange={e => setForm({...form, escalation_after_minutes: parseInt(e.target.value)})}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" min="1"
                placeholder={t('settings.escalate_after_minutes_placeholder')} />
            )}
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">{t('settings.escalate_to')}</label>
            <select value={form.escalation_to} onChange={e => setForm({...form, escalation_to: e.target.value})}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none">
              <option value="">{t('settings.no_escalation')}</option>
              {itUsers.map(u => (
                <option key={u.id} value={u.id}>{u.full_name} ({u.role})</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="flex items-center gap-2 text-xs font-bold text-gray-600">
              <input type="checkbox" checked={form.is_active} onChange={e => setForm({...form, is_active: e.target.checked})}
                className="w-4 h-4 text-indigo-600 rounded" />
              {t('settings.policy_enabled')}
            </label>
          </div>
        </div>
      )}
    </motion.div>
  );
}

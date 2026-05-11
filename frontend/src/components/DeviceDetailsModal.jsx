import { motion } from 'framer-motion';
import { useLang } from '../contexts/LanguageContext';

export default function DeviceDetailsModal({ selectedDevice, selectedAssignment, onReturn, onPrintPDF, onSyncSpecs, onClose }) {
  const { t, lang } = useLang();
  const locale = lang === 'ar' ? 'ar-EG' : 'en-US';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 font-sans"
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 20 }}
        className="bg-white rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
      >
        {/* Header */}
        <div className="bg-gray-900 text-white p-6 flex justify-between items-center shrink-0">
          <div>
             <h2 className="text-xl font-bold flex items-center gap-2">
              <svg className="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              {t('assignments.device_file')}
              <span className="text-sm font-normal text-gray-400 mr-2 bg-gray-800 px-2 py-1 rounded-md">{selectedDevice.asset_tag}</span>
             </h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 md:p-8 overflow-y-auto custom-scrollbar flex-1 space-y-6">
          
          {/* Device Info Card */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-2 h-full bg-blue-500"></div>
            <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
              <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {t('assignments.tech_specs')}
            </h3>
            {/* Basic Info Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm mb-3">
              <div className="bg-slate-50 rounded-lg p-2">
                <span className="block text-xs text-gray-400 mb-0.5">{t('assignments.type_label')}</span>
                <span className="font-medium text-gray-700">{lang === 'ar' ? selectedDevice.device_type_ar : (selectedDevice.device_type || selectedDevice.device_type_ar)}</span>
              </div>
              <div className="bg-slate-50 rounded-lg p-2">
                <span className="block text-xs text-gray-400 mb-0.5">{t('assignments.brand_label')}</span>
                <span className="font-medium text-gray-700">{selectedDevice.brand || '—'}</span>
              </div>
              <div className="bg-slate-50 rounded-lg p-2">
                <span className="block text-xs text-gray-400 mb-0.5">{t('assignments.model_label')}</span>
                <span className="font-medium text-gray-700">{selectedDevice.model || '—'}</span>
              </div>
              <div className="bg-slate-50 rounded-lg p-2">
                <span className="block text-xs text-gray-400 mb-0.5">Serial No</span>
                <span className="font-mono text-gray-700 text-xs">{selectedDevice.serial_number || '—'}</span>
              </div>
            </div>
            {/* Hardware Specs Row — only if any hardware info exists */}
            {(selectedDevice.cpu || selectedDevice.ram || selectedDevice.storage || selectedDevice.os || selectedDevice.ip_address || selectedDevice.mac_address) && (
              <div className="border-t border-gray-100 pt-3">
                <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider mb-2">{t('assignments.hardware_specs') || 'مواصفات الهاردوير'}</p>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                  {selectedDevice.cpu && (
                    <div className="bg-blue-50 rounded-lg p-2 col-span-2 md:col-span-2">
                      <span className="block text-xs text-blue-400 mb-0.5">⚡ {t('assignments.print_cpu') || 'المعالج'}</span>
                      <span className="font-medium text-gray-700 text-xs">{selectedDevice.cpu}</span>
                    </div>
                  )}
                  {selectedDevice.ram && (
                    <div className="bg-blue-50 rounded-lg p-2">
                      <span className="block text-xs text-blue-400 mb-0.5">💾 {t('assignments.print_ram') || 'الذاكرة'}</span>
                      <span className="font-medium text-gray-700">{selectedDevice.ram}</span>
                    </div>
                  )}
                  {selectedDevice.storage && (
                    <div className="bg-blue-50 rounded-lg p-2">
                      <span className="block text-xs text-blue-400 mb-0.5">💿 {t('assignments.print_storage') || 'التخزين'}</span>
                      <span className="font-medium text-gray-700">{selectedDevice.storage}</span>
                    </div>
                  )}
                  {selectedDevice.os && (
                    <div className="bg-blue-50 rounded-lg p-2">
                      <span className="block text-xs text-blue-400 mb-0.5">🖥️ {t('assignments.print_os') || 'نظام التشغيل'}</span>
                      <span className="font-medium text-gray-700 text-xs">{selectedDevice.os}</span>
                    </div>
                  )}
                  {selectedDevice.ip_address && (
                    <div className="bg-blue-50 rounded-lg p-2">
                      <span className="block text-xs text-blue-400 mb-0.5">🌐 IP Address</span>
                      <span className="font-mono text-gray-700 text-xs">{selectedDevice.ip_address}</span>
                    </div>
                  )}
                  {selectedDevice.mac_address && (
                    <div className="bg-blue-50 rounded-lg p-2">
                      <span className="block text-xs text-blue-400 mb-0.5">📡 MAC Address</span>
                      <span className="font-mono text-gray-700 text-xs">{selectedDevice.mac_address}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Current Assignment or Available Status */}
          {selectedAssignment ? (
            <div className="bg-emerald-50 rounded-xl border border-emerald-100 p-5 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-2 h-full bg-emerald-500"></div>
              <div className="flex justify-between items-start mb-4">
                <h3 className="font-bold text-emerald-800 flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {t('assignments.current_custody')}
                </h3>
                <span className="bg-emerald-100 text-emerald-700 text-xs px-2 py-1 rounded-full font-bold">{t('assignments.active')}</span>
              </div>
              
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <div>
                    <span className="text-xs text-emerald-600 block mb-1">{t('assignments.responsible_employee')}</span>
                    <p className="font-bold text-gray-800 text-lg">{selectedAssignment.employee_name}</p>
                    <p className="text-sm text-gray-500">{selectedAssignment.department_name || t('assignments.no_department')}</p>
                  </div>
                  <div>
                    <span className="text-xs text-emerald-600 block mb-1">{t('assignments.receive_date')}</span>
                    <p className="font-mono text-gray-700">{selectedAssignment.assigned_date ? new Date(selectedAssignment.assigned_date).toLocaleDateString(locale) : '-'}</p>
                  </div>
                </div>

                <div className="bg-white/50 rounded-lg p-3 border border-emerald-100/50">
                  <h4 className="text-xs font-bold text-emerald-800 mb-2 uppercase tracking-wider">{t('assignments.credentials')}</h4>
                  <div className="space-y-2 text-sm">
                     {selectedAssignment.windows_username ? (
                      <div className="flex justify-between">
                        <span className="text-gray-500">Win User:</span>
                        <span className="font-mono select-all text-gray-700">{selectedAssignment.windows_username}</span>
                      </div>
                     ) : <span className="text-xs text-gray-400 block">{t('assignments.no_windows_username')}</span>}
                      {selectedAssignment.email_account ? (
                      <div className="flex justify-between">
                        <span className="text-gray-500">Email:</span>
                        <span className="font-mono select-all text-gray-700">{selectedAssignment.email_account}</span>
                      </div>
                     ) : <span className="text-xs text-gray-400 block">{t('assignments.no_email')}</span>}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-gray-50 rounded-xl border border-gray-200 p-8 text-center">
              <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                </svg>
              </div>
              <h3 className="font-bold text-gray-600 mb-1">{t('assignments.device_available_now')}</h3>
              <p className="text-sm text-gray-400">{t('assignments.can_assign_device')}</p>
            </div>
          )}

          {/* Assignment History Section */}
          {selectedDevice.assignment_history && selectedDevice.assignment_history.length > 0 && (
            <div className="border-t border-gray-100 pt-6">
              <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {t('assignments.movement_history')}
              </h3>
              <div className="overflow-x-auto rounded-lg border border-gray-100">
                <table className="w-full text-sm text-start">
                  <thead className="bg-gray-50 text-gray-500">
                    <tr>
                      <th className="px-4 py-2 font-medium">{t('assignments.employee')}</th>
                      <th className="px-4 py-2 font-medium">{t('assignments.assign_date')}</th>
                      <th className="px-4 py-2 font-medium">{t('assignments.return_date')}</th>
                      <th className="px-4 py-2 font-medium">{t('assignments.status')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {selectedDevice.assignment_history.map((hist) => (
                      <tr key={hist.id} className="hover:bg-gray-50">
                        <td className="px-4 py-2 font-medium text-gray-800">{hist.employee_name}</td>
                        <td className="px-4 py-2 text-gray-600">{new Date(hist.assigned_date).toLocaleDateString(locale)}</td>
                        <td className="px-4 py-2 text-gray-600">
                          {hist.returned_date ? new Date(hist.returned_date).toLocaleDateString(locale) : '-'}
                        </td>
                         <td className="px-4 py-2">
                          {hist.is_current ? (
                            <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">{t('assignments.current_status')}</span>
                          ) : (
                            <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">{t('assignments.returned')}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-gray-50 border-t border-gray-200 flex gap-3 shrink-0 flex-wrap">
          {onSyncSpecs && selectedDevice?.asset_tag && (
            <button
              onClick={onSyncSpecs}
              className="px-4 py-2.5 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition-all font-medium flex items-center gap-2 text-sm"
              title="تحديث CPU/RAM/Storage/OS من بيانات AD"
            >
              🔄 مزامنة مواصفات AD
            </button>
          )}
          {selectedAssignment && (
            <>
              <button
                onClick={() => onPrintPDF(selectedDevice, selectedAssignment)}
                className="flex-1 bg-white text-gray-700 border border-gray-300 py-3 rounded-xl hover:bg-gray-50 transition-all font-medium flex items-center justify-center gap-2 hover:shadow-sm"
              >
                 <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 2H5a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
                {t('assignments.print_assignment')}
              </button>
              <button
                onClick={onReturn}
                className="flex-1 bg-gradient-to-r from-orange-500 to-amber-600 text-white py-3 rounded-xl hover:from-orange-600 hover:to-amber-700 transition-all font-medium shadow-lg shadow-orange-200 flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                </svg>
                {t('assignments.register_return')}
              </button>
            </>
          )}
           <button
            onClick={onClose}
            className="px-6 py-3 rounded-xl bg-gray-200 text-gray-700 hover:bg-gray-300 transition-all font-medium"
          >
            {t('assignments.close')}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

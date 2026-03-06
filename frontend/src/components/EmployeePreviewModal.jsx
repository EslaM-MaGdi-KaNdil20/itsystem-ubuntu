import { motion } from 'framer-motion';
import { useLang } from '../contexts/LanguageContext';
import { FiBriefcase, FiUser, FiMapPin, FiCheckCircle, FiMail, FiLink } from 'react-icons/fi';

export default function EmployeePreviewModal({ previewData, previewLoading, creatingEmployee, onConfirm, onClose }) {
  const { t } = useLang();

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={() => !creatingEmployee && onClose()}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className={`px-6 py-4 ${previewData?.existing_employee ? 'bg-gradient-to-r from-amber-500 to-orange-500' : 'bg-gradient-to-r from-emerald-600 to-teal-600'}`}>
          <h3 className="text-white font-bold text-lg flex items-center gap-2">
            <FiBriefcase /> {previewData?.existing_employee ? t('activeDirectory.linkExistingEmployee') : t('activeDirectory.createNewEmployee')}
          </h3>
          <p className={`text-sm mt-1 ${previewData?.existing_employee ? 'text-amber-100' : 'text-emerald-100'}`}>
            {previewData?.existing_employee 
              ? t('activeDirectory.willLinkToExisting').replace('{name}', previewData.existing_employee.full_name)
              : t('activeDirectory.previewAutoLinkData')}
          </p>
        </div>

        {previewLoading ? (
          <div className="p-8 text-center">
            <div className="animate-spin w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full mx-auto mb-3" />
            <p className="text-gray-500">{t('activeDirectory.fetchingData')}</p>
          </div>
        ) : previewData ? (
          <div className="p-6 space-y-4">
            {/* Existing Employee Banner */}
            {previewData.existing_employee && (
              <div className="bg-amber-50 rounded-xl p-4 border border-amber-200">
                <h4 className="font-bold text-amber-800 text-sm mb-2 flex items-center gap-1">⚡ {t('activeDirectory.existingInSystem')}</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div><span className="text-gray-500">{t('activeDirectory.nameLabel')}</span> <span className="font-medium text-gray-800">{previewData.existing_employee.full_name}</span></div>
                  <div><span className="text-gray-500">{t('activeDirectory.codeLabel')}</span> <span className="font-medium text-gray-800 font-mono">{previewData.existing_employee.employee_code}</span></div>
                  {previewData.existing_employee.email && <div className="col-span-2"><span className="text-gray-500">{t('activeDirectory.emailLinkLabel')}</span> <span className="font-medium text-gray-800 text-xs">{previewData.existing_employee.email}</span></div>}
                </div>
                <p className="text-xs text-amber-600 mt-2">{t('activeDirectory.willLinkAndUpdate')}</p>
              </div>
            )}

            {/* AD User Info */}
            <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
              <h4 className="font-bold text-blue-800 text-sm mb-2 flex items-center gap-1"><FiUser size={14} /> {t('activeDirectory.adData')}</h4>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div><span className="text-gray-500">{t('activeDirectory.nameLabel')}</span> <span className="font-medium text-gray-800">{previewData.ad_user.display_name}</span></div>
                <div><span className="text-gray-500">{t('activeDirectory.adUsername')}</span> <span className="font-medium text-gray-800 font-mono">{previewData.ad_user.sam_account_name}</span></div>
                {previewData.ad_user.title && <div><span className="text-gray-500">{t('activeDirectory.adTitle')}</span> <span className="font-medium text-gray-800">{previewData.ad_user.title}</span></div>}
                {previewData.ad_user.email && <div><span className="text-gray-500">{t('activeDirectory.adEmail')}</span> <span className="font-medium text-gray-800 text-xs">{previewData.ad_user.email}</span></div>}
              </div>
            </div>

            {/* Auto-linked data */}
            <div className="space-y-3">
              {/* Department */}
              <div className={`rounded-xl p-4 border flex items-center gap-3 ${previewData.auto_link.department ? 'bg-purple-50 border-purple-100' : 'bg-gray-50 border-gray-200'}`}>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${previewData.auto_link.department ? 'bg-purple-200 text-purple-700' : 'bg-gray-200 text-gray-400'}`}>
                  <FiMapPin size={18} />
                </div>
                <div className="flex-1">
                  <div className="text-xs text-gray-500 font-medium">{t('activeDirectory.department')}</div>
                  <div className={`font-bold ${previewData.auto_link.department ? 'text-purple-800' : 'text-gray-400'}`}>
                    {previewData.auto_link.department ? previewData.auto_link.department.name : t('activeDirectory.noDepartmentFound')}
                  </div>
                </div>
                {previewData.auto_link.department && <FiCheckCircle className="text-purple-500" size={20} />}
              </div>

              {/* Fingerprint */}
              <div className={`rounded-xl p-4 border flex items-center gap-3 ${
                previewData.auto_link.fingerprint?.status === 'already_linked' ? 'bg-teal-50 border-teal-100' :
                previewData.auto_link.fingerprint ? 'bg-emerald-50 border-emerald-100' : 'bg-gray-50 border-gray-200'
              }`}>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg font-bold ${
                  previewData.auto_link.fingerprint ? 'bg-emerald-200 text-emerald-700' : 'bg-gray-200 text-gray-400'
                }`}>
                  {previewData.auto_link.fingerprint ? previewData.auto_link.fingerprint.id : '?'}
                </div>
                <div className="flex-1">
                  <div className="text-xs text-gray-500 font-medium">{t('activeDirectory.fingerprintCode')}</div>
                  {previewData.auto_link.fingerprint ? (
                    <div>
                      <span className="font-bold text-emerald-800 text-lg">{previewData.auto_link.fingerprint.id}</span>
                      <span className="text-emerald-600 text-sm mr-2">— {previewData.auto_link.fingerprint.name}</span>
                      {previewData.auto_link.fingerprint.status === 'already_linked' && (
                        <span className="text-xs bg-teal-100 text-teal-700 px-2 py-0.5 rounded-full mr-1">{t('activeDirectory.alreadyLinked')}</span>
                      )}
                    </div>
                  ) : (
                    <div className="text-gray-400 font-bold">{t('activeDirectory.noFingerprintFound')}</div>
                  )}
                </div>
                {previewData.auto_link.fingerprint && <FiCheckCircle className={`${previewData.auto_link.fingerprint.status === 'already_linked' ? 'text-teal-500' : 'text-emerald-500'}`} size={20} />}
              </div>

              {/* Email */}
              <div className={`rounded-xl p-4 border flex items-center gap-3 ${
                previewData.auto_link.email?.status === 'already_linked' ? 'bg-sky-50 border-sky-100' :
                previewData.auto_link.email ? 'bg-blue-50 border-blue-100' : 'bg-gray-50 border-gray-200'
              }`}>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${previewData.auto_link.email ? 'bg-blue-200 text-blue-700' : 'bg-gray-200 text-gray-400'}`}>
                  <FiMail size={18} />
                </div>
                <div className="flex-1">
                  <div className="text-xs text-gray-500 font-medium">{t('activeDirectory.emailCpanel')}</div>
                  <div className={`font-bold ${previewData.auto_link.email ? 'text-blue-800' : 'text-gray-400'}`}>
                    {previewData.auto_link.email ? previewData.auto_link.email.address : t('activeDirectory.noEmailFound')}
                    {previewData.auto_link.email?.status === 'already_linked' && (
                      <span className="text-xs bg-sky-100 text-sky-700 px-2 py-0.5 rounded-full mr-2 font-normal">{t('activeDirectory.alreadyLinked')}</span>
                    )}
                  </div>
                </div>
                {previewData.auto_link.email && <FiCheckCircle className={`${previewData.auto_link.email.status === 'already_linked' ? 'text-sky-500' : 'text-blue-500'}`} size={20} />}
              </div>

              {/* Employee Code */}
              <div className="bg-amber-50 rounded-xl p-4 border border-amber-100 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-amber-200 text-amber-700 flex items-center justify-center font-bold text-sm">
                  ID
                </div>
                <div className="flex-1">
                  <div className="text-xs text-gray-500 font-medium">{t('activeDirectory.employeeCode')}</div>
                  <div className="font-bold font-mono text-amber-800">{previewData.auto_link.employee_code}</div>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-2">
              <button
                onClick={onConfirm}
                disabled={creatingEmployee}
                className={`flex-1 text-white py-3 rounded-xl font-bold transition-colors disabled:opacity-50 flex items-center justify-center gap-2 ${
                  previewData.existing_employee 
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {creatingEmployee ? (
                  <><div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" /> {t('activeDirectory.processing')}</>
                ) : previewData.existing_employee ? (
                  <><FiLink size={16} /> {t('activeDirectory.confirmLink')}</>
                ) : (
                  <><FiCheckCircle size={16} /> {t('activeDirectory.confirmCreate')}</>
                )}
              </button>
              <button
                onClick={onClose}
                disabled={creatingEmployee}
                className="px-6 py-3 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition-colors disabled:opacity-50"
              >
                {t('activeDirectory.cancel')}
              </button>
            </div>
          </div>
        ) : null}
      </motion.div>
    </motion.div>
  );
}

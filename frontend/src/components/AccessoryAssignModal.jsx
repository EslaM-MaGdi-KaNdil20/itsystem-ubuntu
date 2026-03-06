import { motion } from 'framer-motion';
import { useLang } from '../contexts/LanguageContext';

export default function AccessoryAssignModal({ accessories, employees, assignForm, setAssignForm, onSubmit, onClose, resetForm }) {
  const { t } = useLang();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 20 }}
        className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden"
      >
        <div className="bg-gradient-to-l from-blue-600 to-indigo-700 p-6 text-white">
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-2 rounded-lg">
              <span className="text-2xl">📦</span>
            </div>
            <div>
              <h2 className="text-xl font-bold">{t('accessoryStock.assignTitle')}</h2>
              <p className="text-blue-100 text-sm">{t('accessoryStock.assignSubtitle')}</p>
            </div>
          </div>
        </div>

        <form onSubmit={onSubmit} className="p-6 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-2">{t('accessoryStock.accessoryLabel')}</label>
              <select
                value={assignForm.accessory_id}
                onChange={(e) => setAssignForm({ ...assignForm, accessory_id: e.target.value })}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              >
                <option value="">{t('accessoryStock.selectAccessory')}</option>
                {accessories.filter(a => a.stock_quantity > 0).map(acc => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name_ar} ({t('accessoryStock.availableCount').replace('{count}', acc.stock_quantity)})
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-2">{t('accessoryStock.employeeLabel')}</label>
              <select
                value={assignForm.employee_id}
                onChange={(e) => setAssignForm({ ...assignForm, employee_id: e.target.value })}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              >
                <option value="">{t('accessoryStock.selectEmployee')}</option>
                {employees.map(emp => (
                  <option key={emp.id} value={emp.id}>
                    {emp.full_name} {emp.department_name ? `- ${emp.department_name}` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">{t('accessoryStock.quantityLabel')}</label>
              <input
                type="number"
                min="1"
                value={assignForm.quantity}
                onChange={(e) => setAssignForm({ ...assignForm, quantity: parseInt(e.target.value) })}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">{t('accessoryStock.conditionLabel')}</label>
              <select
                value={assignForm.condition}
                onChange={(e) => setAssignForm({ ...assignForm, condition: e.target.value })}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="new">{t('accessoryStock.conditionNew')}</option>
                <option value="good">{t('accessoryStock.conditionGood')}</option>
                <option value="used">{t('accessoryStock.conditionUsed')}</option>
              </select>
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-2">{t('accessoryStock.assignedByLabel')}</label>
              <input
                type="text"
                value={assignForm.assigned_by}
                onChange={(e) => setAssignForm({ ...assignForm, assigned_by: e.target.value })}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder={t('accessoryStock.assignedByPlaceholder')}
              />
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-2">{t('accessoryStock.notesLabel')}</label>
              <textarea
                value={assignForm.notes}
                onChange={(e) => setAssignForm({ ...assignForm, notes: e.target.value })}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                rows="2"
                placeholder={t('accessoryStock.notesPlaceholder')}
              />
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => { onClose(); resetForm(); }}
              className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl font-medium hover:bg-gray-200 transition-colors"
            >
              {t('accessoryStock.cancel')}
            </button>
            <button
              type="submit"
              className="flex-[2] px-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-medium hover:from-blue-700 hover:to-indigo-700 transition-all"
            >
              {t('accessoryStock.confirmAssign')}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

import { motion } from 'framer-motion';

export default function AlertSettingsModal({ alertSettings, setAlertSettings, onSave, saving, onClose }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}>
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 10 }} transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        onClick={e => e.stopPropagation()}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden"
      >
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-orange-500 to-amber-500 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🔔</span>
            <div>
              <h2 className="text-lg font-bold text-white">إعدادات تنبيهات الأجهزة</h2>
              <p className="text-orange-100 text-xs mt-0.5">تحكم في كيفية إرسال تنبيهات أخطاء الأجهزة</p>
            </div>
          </div>
          <button onClick={onClose}
            className="text-white/80 hover:text-white transition-colors">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">

          {/* Email Alerts */}
          <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="text-lg">📧</span>
                <span className="font-bold text-slate-800">تنبيهات البريد الإلكتروني</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" className="sr-only peer"
                  checked={!!alertSettings.email_alerts_enabled}
                  onChange={e => setAlertSettings(s => ({ ...s, email_alerts_enabled: e.target.checked }))} />
                <div className="w-10 h-5 bg-slate-200 peer-checked:bg-orange-500 rounded-full transition-colors peer-checked:after:translate-x-5 after:absolute after:top-0.5 after:right-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-transform"></div>
              </label>
            </div>
            {alertSettings.email_alerts_enabled && (
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">المستلمون (مفصولة بفاصلة)</label>
                <input
                  type="text"
                  value={alertSettings.email_recipients || ''}
                  onChange={e => setAlertSettings(s => ({ ...s, email_recipients: e.target.value }))}
                  placeholder="admin@example.com, it@example.com"
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                />
                <p className="text-[10px] text-slate-400 mt-1">إذا تُرك فارغاً سيُستخدم EMAIL_RECIPIENT من ملف .env</p>
              </div>
            )}
          </div>

          {/* System Notifications */}
          <div className="flex items-center justify-between bg-purple-50 rounded-xl p-4 border border-purple-100">
            <div className="flex items-center gap-2">
              <span className="text-lg">🔔</span>
              <div>
                <span className="font-bold text-slate-800 text-sm">إشعارات النظام</span>
                <p className="text-[11px] text-slate-500">تظهر في قائمة الإشعارات داخل النظام</p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" className="sr-only peer"
                checked={!!alertSettings.system_notifications}
                onChange={e => setAlertSettings(s => ({ ...s, system_notifications: e.target.checked }))} />
              <div className="w-10 h-5 bg-slate-200 peer-checked:bg-purple-500 rounded-full transition-colors peer-checked:after:translate-x-5 after:absolute after:top-0.5 after:right-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-transform"></div>
            </label>
          </div>

          {/* What to monitor */}
          <div>
            <p className="text-sm font-bold text-slate-700 mb-3">ماذا أراقب؟</p>
            <div className="space-y-3">

              {/* Low Disk */}
              <div className={`rounded-xl p-4 border transition-all ${alertSettings.notify_low_disk ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-200'}`}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">💾</span>
                    <span className="font-semibold text-slate-800 text-sm">مساحة القرص المنخفضة</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer"
                      checked={!!alertSettings.notify_low_disk}
                      onChange={e => setAlertSettings(s => ({ ...s, notify_low_disk: e.target.checked }))} />
                    <div className="w-10 h-5 bg-slate-200 peer-checked:bg-amber-500 rounded-full transition-colors peer-checked:after:translate-x-5 after:absolute after:top-0.5 after:right-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-transform"></div>
                  </label>
                </div>
                {alertSettings.notify_low_disk && (
                  <div className="flex items-center gap-2 mt-2">
                    <label className="text-xs text-slate-600 font-medium whitespace-nowrap">الحد الأدنى (GB)</label>
                    <input type="number" min="1" max="500"
                      value={alertSettings.low_disk_threshold_gb || 10}
                      onChange={e => setAlertSettings(s => ({ ...s, low_disk_threshold_gb: parseFloat(e.target.value) }))}
                      className="w-24 border border-slate-200 rounded-lg px-2 py-1.5 text-sm text-center focus:outline-none focus:ring-2 focus:ring-amber-400" />
                    <span className="text-xs text-slate-400">تنبيه إذا كانت المساحة الحرة أقل من هذه القيمة</span>
                  </div>
                )}
              </div>

              {/* Offline Computers */}
              <div className={`rounded-xl p-4 border transition-all ${alertSettings.notify_offline_computers ? 'bg-slate-50 border-slate-300' : 'bg-slate-50 border-slate-200'}`}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">📴</span>
                    <span className="font-semibold text-slate-800 text-sm">الأجهزة غير المتصلة</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer"
                      checked={!!alertSettings.notify_offline_computers}
                      onChange={e => setAlertSettings(s => ({ ...s, notify_offline_computers: e.target.checked }))} />
                    <div className="w-10 h-5 bg-slate-200 peer-checked:bg-slate-600 rounded-full transition-colors peer-checked:after:translate-x-5 after:absolute after:top-0.5 after:right-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-transform"></div>
                  </label>
                </div>
                {alertSettings.notify_offline_computers && (
                  <div className="flex items-center gap-2 mt-2">
                    <label className="text-xs text-slate-600 font-medium whitespace-nowrap">بعد (أيام)</label>
                    <input type="number" min="1" max="365"
                      value={alertSettings.offline_days_threshold || 30}
                      onChange={e => setAlertSettings(s => ({ ...s, offline_days_threshold: parseInt(e.target.value) }))}
                      className="w-24 border border-slate-200 rounded-lg px-2 py-1.5 text-sm text-center focus:outline-none focus:ring-2 focus:ring-slate-400" />
                    <span className="text-xs text-slate-400">يوماً بدون تسجيل دخول</span>
                  </div>
                )}
              </div>

              {/* Agent Errors */}
              <div className="flex items-center justify-between bg-red-50 rounded-xl p-4 border border-red-100">
                <div className="flex items-center gap-2">
                  <span className="text-lg">🤖</span>
                  <div>
                    <span className="font-semibold text-slate-800 text-sm">أخطاء الـ Agent</span>
                    <p className="text-[11px] text-slate-500">الأخطاء المُرسلة من السكريبت على الجهاز مباشرةً</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer"
                    checked={!!alertSettings.notify_agent_errors}
                    onChange={e => setAlertSettings(s => ({ ...s, notify_agent_errors: e.target.checked }))} />
                  <div className="w-10 h-5 bg-slate-200 peer-checked:bg-red-500 rounded-full transition-colors peer-checked:after:translate-x-5 after:absolute after:top-0.5 after:right-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-transform"></div>
                </label>
              </div>
            </div>
          </div>

          {/* Check interval */}
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-lg">⏱️</span>
              <span className="font-bold text-slate-800 text-sm">فترة الفحص التلقائي</span>
            </div>
            <div className="flex items-center gap-2">
              <input type="number" min="10" max="1440"
                value={alertSettings.check_interval_minutes || 60}
                onChange={e => setAlertSettings(s => ({ ...s, check_interval_minutes: parseInt(e.target.value) }))}
                className="w-24 border border-slate-200 rounded-lg px-2 py-1.5 text-sm text-center focus:outline-none focus:ring-2 focus:ring-slate-400" />
              <span className="text-xs text-slate-500">دقيقة (الفحص يتم مرة واحدة كل ساعة كحد أقصى)</span>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-100 flex gap-3 bg-slate-50">
          <button onClick={onClose}
            className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-100 font-medium transition-colors">
            إلغاء
          </button>
          <button onClick={onSave} disabled={saving}
            className="flex-1 px-4 py-2.5 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-xl font-semibold hover:opacity-90 disabled:opacity-60 transition-all shadow-sm">
            {saving ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
                جاري الحفظ...
              </span>
            ) : '💾 حفظ الإعدادات'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

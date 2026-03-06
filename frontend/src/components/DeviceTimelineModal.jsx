import { motion } from 'framer-motion';
import { useLang } from '../contexts/LanguageContext';

export default function DeviceTimelineModal({ device, data, loading, onClose }) {
  const { t, lang } = useLang();
  const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
  // Build sorted timeline events from data
  const events = [];

  if (data) {
    // Purchase
    if (data.purchase_date) {
      events.push({
        date: new Date(data.purchase_date),
        type: 'purchase',
        icon: '🛒',
        color: 'bg-emerald-100 text-emerald-700 border-emerald-200',
        dot: 'bg-emerald-500',
        title: t('devices.purchased'),
        detail: data.supplier ? `${lang === 'ar' ? 'من' : 'From'}: ${data.supplier}` : (data.purchase_price ? `${parseFloat(data.purchase_price).toLocaleString(locale)} ${lang === 'ar' ? 'ج.م' : 'EGP'}` : ''),
      });
    }

    // Warranty end
    if (data.warranty_end) {
      const wDays = Math.round((new Date(data.warranty_end) - new Date()) / (1000 * 60 * 60 * 24));
      events.push({
        date: new Date(data.warranty_end),
        type: 'warranty',
        icon: '🛡️',
        color: wDays < 0 ? 'bg-gray-100 text-gray-500 border-gray-200' : wDays <= 30 ? 'bg-red-100 text-red-700 border-red-200' : 'bg-amber-100 text-amber-700 border-amber-200',
        dot: wDays < 0 ? 'bg-gray-400' : wDays <= 30 ? 'bg-red-500' : 'bg-amber-500',
        title: wDays < 0 ? t('devices.warranty_ended') : t('devices.warranty_end_label'),
        detail: wDays < 0 ? t('devices.since_days').replace('{days}', Math.abs(wDays)) : t('devices.in_days').replace('{days}', wDays),
        isFuture: wDays >= 0,
      });
    }

    // Assignments
    (data.assignment_history || []).forEach(a => {
      events.push({
        date: new Date(a.assigned_date),
        type: 'assigned',
        icon: '👤',
        color: 'bg-blue-100 text-blue-700 border-blue-200',
        dot: 'bg-blue-500',
        title: t('devices.assigned_to_emp').replace('{name}', a.employee_name),
        detail: a.department_name || '',
      });
      if (a.returned_date) {
        events.push({
          date: new Date(a.returned_date),
          type: 'returned',
          icon: '↩️',
          color: 'bg-slate-100 text-slate-600 border-slate-200',
          dot: 'bg-slate-400',
          title: t('devices.returned_from').replace('{name}', a.employee_name),
          detail: '',
        });
      }
    });

    // Maintenance records
    (data.maintenance_records || []).forEach(m => {
      events.push({
        date: new Date(m.start_date || m.created_at),
        type: 'maintenance_in',
        icon: '🔧',
        color: 'bg-amber-100 text-amber-700 border-amber-200',
        dot: 'bg-amber-500',
        title: t('devices.maintenance_entry').replace('{type}', m.maintenance_type || t('devices.general')),
        detail: m.description ? m.description.slice(0, 60) + (m.description.length > 60 ? '...' : '') : '',
      });
      if (m.end_date) {
        events.push({
          date: new Date(m.end_date),
          type: 'maintenance_out',
          icon: '✅',
          color: 'bg-emerald-50 text-emerald-600 border-emerald-100',
          dot: 'bg-emerald-400',
          title: t('devices.maintenance_done'),
          detail: m.cost ? t('devices.cost_amount').replace('{amount}', parseFloat(m.cost).toLocaleString(locale)) : '',
        });
      }
    });

    // Sort: past events ascending, future events at end
    events.sort((a, b) => a.date - b.date);
  }

  const fmt = (d) => new Date(d).toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' });

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden"
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-gradient-to-l from-violet-50 to-white">
          <div>
            <h3 className="text-lg font-extrabold text-slate-800">{t('devices.device_timeline')}</h3>
            <p className="text-sm text-slate-500 mt-0.5">{device.brand} {device.model} {device.asset_tag ? `· ${device.asset_tag}` : ''}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl text-slate-400 hover:text-slate-600 transition">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>

        {/* Device meta strip */}
        {data && (
          <div className="flex gap-4 px-6 py-3 bg-slate-50 border-b border-slate-100 text-xs text-slate-600 flex-wrap">
            {data.serial_number && <span>🔢 <span className="font-mono">{data.serial_number}</span></span>}
            {data.purchase_price && <span>💰 {parseFloat(data.purchase_price).toLocaleString(locale)} {lang === 'ar' ? 'ج.م' : 'EGP'}</span>}
            {data.location && <span>📍 {data.location}</span>}
            {data.condition && <span>{t('devices.status_label')} {data.condition}</span>}
          </div>
        )}

        {/* Timeline body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {loading ? (
            <div className="flex justify-center items-center py-16">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-violet-600" />
            </div>
          ) : events.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <div className="text-5xl mb-3">📭</div>
              <p>{t('devices.no_history')}</p>
            </div>
          ) : (
            <div className="relative">
              {/* Vertical line */}
              <div className="absolute top-0 bottom-0 right-[19px] w-0.5 bg-slate-200" />

              <div className="space-y-6">
                {events.map((ev, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.06 }}
                    className={`flex gap-4 relative ${ev.isFuture ? 'opacity-60' : ''}`}
                  >
                    {/* Dot */}
                    <div className={`w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center text-lg z-10 border-2 border-white shadow-sm ${ev.dot} text-white`}>
                      <span className="text-base">{ev.icon}</span>
                    </div>

                    {/* Content */}
                    <div className={`flex-1 rounded-2xl p-3 border ${ev.color} min-w-0`}>
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-semibold text-sm leading-tight">{ev.title}</span>
                        <span className="text-[11px] font-medium shrink-0 opacity-70">
                          {fmt(ev.date)}{ev.isFuture ? ' 🔮' : ''}
                        </span>
                      </div>
                      {ev.detail && (
                        <p className="text-xs mt-1 opacity-75 leading-relaxed">{ev.detail}</p>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 flex justify-between items-center">
          <span className="text-xs text-slate-400">{events.filter(e => !e.isFuture).length} {t('devices.event_count')}</span>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-100 text-slate-700 rounded-xl text-sm font-semibold hover:bg-slate-200 transition"
          >
            {t('devices.close')}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

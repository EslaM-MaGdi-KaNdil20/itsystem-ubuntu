/**
 * NotificationDrawer — slide-in drawer from the right
 * Shows full context data for any notification type
 * Props: notif, onClose, navigate, lang, darkMode
 */

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const API_URL = `${window.location.protocol}//${window.location.hostname}:3000/api`;
const authHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });

// ── Circular Gauge ──────────────────────────────────────
function MiniGauge({ value, label }) {
  const pct = Math.min(100, Math.max(0, isNaN(value) ? 0 : value));
  const r = 26, cx = 30, cy = 30, circ = 2 * Math.PI * r;
  const arc = circ * (pct / 100);
  const color = pct >= 85 ? '#ef4444' : pct >= 65 ? '#f59e0b' : '#22c55e';
  return (
    <div className="flex flex-col items-center gap-1">
      <svg width="60" height="60" viewBox="0 0 60 60">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={color + '22'} strokeWidth="7" />
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth="7"
          strokeDasharray={`${arc} ${circ - arc}`}
          strokeLinecap="round"
          transform={`rotate(-90 ${cx} ${cy})`}
          style={{ transition: 'stroke-dasharray 0.5s' }}
        />
        <text x={cx} y={cy + 4} textAnchor="middle" fontSize="10" fontWeight="bold" fill={color}>
          {isNaN(value) ? '--' : `${Math.round(pct)}%`}
        </text>
      </svg>
      <span className="text-[10px] text-gray-500">{label}</span>
    </div>
  );
}

// ── Usage Bar ────────────────────────────────────────────
function UsageBar({ pct, label, used, total, unit = 'GB' }) {
  const color = pct >= 90 ? 'bg-red-500' : pct >= 75 ? 'bg-orange-400' : 'bg-green-400';
  return (
    <div className="mb-2">
      <div className="flex justify-between text-xs text-gray-500 mb-1">
        <span>{label}</span>
        <span className="font-semibold text-gray-700">{used} / {total} {unit} ({Math.round(pct)}%)</span>
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${Math.min(pct, 100)}%` }} />
      </div>
    </div>
  );
}

// ── Recommendations by type ──────────────────────────────
const RECOMMENDATIONS = {
  disk_high: [
    { icon: '🗑️', text: 'حذف الـ snapshots القديمة من Proxmox' },
    { icon: '📦', text: 'تنظيف الـ logs والملفات المؤقتة داخل الـ VM' },
    { icon: '💾', text: 'توسيع مساحة الـ disk على Proxmox' },
  ],
  ram_high: [
    { icon: '🔍', text: 'فحص الـ processes داخل الـ VM (top / htop)' },
    { icon: '🔁', text: 'إعادة تشغيل الخدمات التي تستهلك ذاكرة زائدة' },
    { icon: '⬆️', text: 'زيادة الـ RAM المخصصة للـ VM من Proxmox' },
  ],
  cpu_high: [
    { icon: '🔍', text: 'فحص الـ processes التي تستهلك CPU' },
    { icon: '📊', text: 'مراجعة الـ scheduled tasks والـ cron jobs' },
    { icon: '⬆️', text: 'زيادة عدد الـ CPU cores للـ VM' },
  ],
  smart_failed: [
    { icon: '🔴', text: 'تحذير عاجل: خذ نسخة احتياطية فوراً' },
    { icon: '🔧', text: 'تواصل مع الـ hardware team لاستبدال الـ disk' },
    { icon: '🔄', text: 'نقل الـ VMs لـ node أخرى احتياطياً' },
  ],
  disk_smart_warning: [
    { icon: '⚠️', text: 'مراقبة الـ disk عن قرب' },
    { icon: '💿', text: 'خذ نسخة احتياطية كاملة الآن' },
    { icon: '📋', text: 'خطط لاستبدال الـ disk في أقرب فرصة' },
  ],
  low_disk: [
    { icon: '🗑️', text: 'تشغيل Disk Cleanup على الجهاز' },
    { icon: '📁', text: 'حذف الـ temp files: C:\\Windows\\Temp' },
    { icon: '📊', text: 'مراجعة أكبر الملفات والمجلدات' },
  ],
  email_quota: [
    { icon: '📬', text: 'أرشفة الإيميلات القديمة من Outlook' },
    { icon: '🗑️', text: 'حذف المرفقات الكبيرة والـ spam' },
    { icon: '⬆️', text: 'زيادة الـ quota من لوحة cPanel' },
  ],
  license_expiry: [
    { icon: '📞', text: 'التواصل مع المورد لتجديد الترخيص' },
    { icon: '💳', text: 'تجهيز أمر الشراء قبل انتهاء المهلة' },
    { icon: '📋', text: 'مراجعة شروط الترخيص الجديد' },
  ],
  sla_breach: [
    { icon: '👤', text: 'تعيين عضو فريق للتذكرة فوراً' },
    { icon: '⬆️', text: 'رفع أولوية التذكرة إلى Critical' },
    { icon: '📞', text: 'التواصل مع العميل لتحديث الحالة' },
  ],
};

// ── Section Header ───────────────────────────────────────
function Section({ title, children }) {
  return (
    <div className="mb-4">
      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">{title}</h4>
      {children}
    </div>
  );
}

// ── Info Row ─────────────────────────────────────────────
function InfoRow({ label, value, mono }) {
  if (!value) return null;
  return (
    <div className="flex justify-between items-center py-1.5 border-b border-gray-50 last:border-0">
      <span className="text-xs text-gray-500">{label}</span>
      <span className={`text-xs font-semibold text-gray-800 ${mono ? 'font-mono' : ''}`}>{value}</span>
    </div>
  );
}

// ── Type-specific Content ────────────────────────────────

function ServerHealthContent({ ctx }) {
  const a = ctx.serverAlert;
  const h = ctx.healthSnapshot;
  if (!a) return <div className="text-center py-6 text-gray-400 text-sm">لا توجد بيانات</div>;

  const alertLabels = {
    disk_high: 'مساحة الديسك مرتفعة', ram_high: 'استخدام الذاكرة مرتفع',
    cpu_high: 'استخدام المعالج مرتفع', smart_failed: 'فشل فحص SMART للقرص',
    disk_smart_warning: 'تحذير SMART للقرص الصلب',
  };
  const recs = RECOMMENDATIONS[a.alert_type] || [];

  return (
    <>
      <Section title="السيرفر">
        <div className="bg-gray-50 rounded-xl p-3">
          <InfoRow label="الاسم" value={a.server_name} />
          <InfoRow label="IP" value={a.public_ip} mono />
          <InfoRow label="نظام التشغيل" value={a.os} />
          <InfoRow label="المزود" value={a.provider} />
          <InfoRow label="الموقع" value={a.location} />
          {a.proxmox_vmid && <InfoRow label="VMID" value={`${a.proxmox_vmid} @ ${a.proxmox_node}`} mono />}
        </div>
      </Section>

      <Section title="تفاصيل التنبيه">
        <div className={`rounded-xl p-3 border ${a.severity === 'critical' ? 'bg-red-50 border-red-200' : 'bg-orange-50 border-orange-200'}`}>
          <div className="flex justify-between items-center mb-1">
            <span className="text-sm font-bold text-gray-800">{alertLabels[a.alert_type] || a.alert_type}</span>
            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${a.severity === 'critical' ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'}`}>
              {a.severity === 'critical' ? '🔴 حرج' : '🟠 تحذير'}
            </span>
          </div>
          {a.metric_value != null && (
            <div className="mt-1">
              <UsageBar pct={parseFloat(a.metric_value)} label="القيمة الحالية" used={parseFloat(a.metric_value).toFixed(1)} total="100" unit="%" />
            </div>
          )}
          <p className="text-xs text-gray-500 mt-1">{a.message}</p>
        </div>
      </Section>

      {h && (
        <Section title="أحدث قياسات الأداء">
          <div className="flex justify-around bg-gray-50 rounded-xl p-3">
            <MiniGauge value={h.cpu_percent} label="CPU" />
            <MiniGauge value={h.ram_percent} label="RAM" />
            <MiniGauge value={h.disk_percent} label="Disk" />
          </div>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {h.ram_used_gb != null && <div className="bg-white border rounded-lg p-2 text-center"><p className="text-[10px] text-gray-400">RAM</p><p className="text-xs font-bold">{parseFloat(h.ram_used_gb).toFixed(1)}/{parseFloat(h.ram_total_gb).toFixed(1)} GB</p></div>}
            {h.disk_used_gb != null && <div className="bg-white border rounded-lg p-2 text-center"><p className="text-[10px] text-gray-400">Disk</p><p className="text-xs font-bold">{parseFloat(h.disk_used_gb).toFixed(0)}/{parseFloat(h.disk_total_gb).toFixed(0)} GB</p></div>}
          </div>
        </Section>
      )}

      {recs.length > 0 && (
        <Section title="الإجراءات الموصى بها">
          <div className="space-y-1.5">
            {recs.map((r, i) => (
              <div key={i} className="flex items-start gap-2 text-xs text-gray-700 bg-blue-50 rounded-lg p-2">
                <span>{r.icon}</span><span>{r.text}</span>
              </div>
            ))}
          </div>
        </Section>
      )}
    </>
  );
}

function EmailQuotaContent({ ctx }) {
  const e = ctx.emailAccount;
  if (!e) return <div className="text-center py-6 text-gray-400 text-sm">لا توجد بيانات</div>;
  const used = parseFloat(e.disk_used_mb || 0);
  const quota = parseFloat(e.disk_quota_mb || 1);
  const pct = quota > 0 ? (used / quota) * 100 : 0;
  const recs = RECOMMENDATIONS.email_quota;
  return (
    <>
      <Section title="حساب البريد الإلكتروني">
        <div className="bg-gray-50 rounded-xl p-3">
          <InfoRow label="البريد" value={e.email_address} mono />
          <InfoRow label="المالك" value={e.owner_name || e.full_name} />
          <InfoRow label="القسم" value={e.department_name} />
          <InfoRow label="الدومين" value={e.domain} />
        </div>
      </Section>
      <Section title="استخدام المساحة">
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-3">
          <UsageBar pct={pct} label="المساحة المستخدمة"
            used={(used / 1024).toFixed(1)} total={(quota / 1024).toFixed(1)} unit="GB" />
          <div className="flex justify-between text-xs mt-2">
            <span className="text-gray-500">المتاح: <strong>{((quota - used) / 1024).toFixed(1)} GB</strong></span>
            <span className={`font-bold ${pct >= 90 ? 'text-red-600' : 'text-orange-600'}`}>{Math.round(pct)}% ممتلئ</span>
          </div>
        </div>
      </Section>
      <Section title="الإجراءات الموصى بها">
        <div className="space-y-1.5">
          {recs.map((r, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-gray-700 bg-blue-50 rounded-lg p-2">
              <span>{r.icon}</span><span>{r.text}</span>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}

function LicenseContent({ ctx }) {
  const l = ctx.license;
  if (!l) return <div className="text-center py-6 text-gray-400 text-sm">لا توجد بيانات</div>;
  const daysLeft = l.expiry_date ? Math.ceil((new Date(l.expiry_date) - new Date()) / 86400000) : null;
  const urgency = daysLeft != null ? (daysLeft <= 7 ? 'critical' : daysLeft <= 30 ? 'warning' : 'ok') : 'ok';
  const recs = RECOMMENDATIONS.license_expiry;
  return (
    <>
      <Section title="الترخيص">
        <div className="bg-gray-50 rounded-xl p-3">
          <InfoRow label="الاسم" value={l.name} />
          <InfoRow label="المورد" value={l.vendor} />
          <InfoRow label="النوع" value={l.license_type} />
          <InfoRow label="المعين لـ" value={l.assigned_to_name} />
        </div>
      </Section>
      <Section title="حالة الترخيص">
        <div className={`rounded-xl p-3 border text-center ${urgency === 'critical' ? 'bg-red-50 border-red-200' : 'bg-orange-50 border-orange-200'}`}>
          <p className={`text-2xl font-black ${urgency === 'critical' ? 'text-red-600' : 'text-orange-600'}`}>
            {daysLeft != null ? `${daysLeft} يوم` : '—'}
          </p>
          <p className="text-xs text-gray-500 mt-1">حتى تاريخ الانتهاء</p>
          {l.expiry_date && (
            <p className="text-xs font-medium text-gray-600 mt-1">
              📅 {new Date(l.expiry_date).toLocaleDateString('ar-EG')}
            </p>
          )}
        </div>
      </Section>
      <Section title="الإجراءات الموصى بها">
        <div className="space-y-1.5">
          {recs.map((r, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-gray-700 bg-blue-50 rounded-lg p-2">
              <span>{r.icon}</span><span>{r.text}</span>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}

function ADComputerContent({ ctx }) {
  const e = ctx.adError;
  if (!e) return <div className="text-center py-6 text-gray-400 text-sm">لا توجد بيانات</div>;
  const recs = RECOMMENDATIONS[e.error_type] || RECOMMENDATIONS.low_disk;
  return (
    <>
      <Section title="الجهاز">
        <div className="bg-gray-50 rounded-xl p-3">
          <InfoRow label="الاسم" value={e.computer_name} mono />
          <InfoRow label="IP" value={e.ip_address} mono />
          <InfoRow label="نظام التشغيل" value={e.os_version} />
          {e.ram_gb != null && <InfoRow label="RAM" value={`${e.ram_gb} GB`} />}
          {e.disk_size_gb != null && <InfoRow label="حجم القرص" value={`${e.disk_size_gb} GB`} />}
          {e.disk_free_gb != null && <InfoRow label="المساحة الحرة" value={`${parseFloat(e.disk_free_gb).toFixed(1)} GB`} />}
        </div>
      </Section>
      <Section title="تفاصيل المشكلة">
        <div className={`rounded-xl p-3 border ${e.severity === 'critical' ? 'bg-red-50 border-red-200' : 'bg-orange-50 border-orange-200'}`}>
          <p className="text-sm font-bold text-gray-800 mb-1">{e.title}</p>
          {e.details && <p className="text-xs text-gray-600 whitespace-pre-wrap">{e.details}</p>}
          <div className="flex gap-2 mt-2 flex-wrap">
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${e.severity === 'critical' ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'}`}>
              {e.severity === 'critical' ? '🔴 حرج' : '🟠 تحذير'}
            </span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">{e.error_type}</span>
          </div>
        </div>
      </Section>
      {e.disk_size_gb != null && e.disk_free_gb != null && (
        <Section title="استخدام القرص">
          <div className="bg-gray-50 rounded-xl p-3">
            <UsageBar pct={((e.disk_size_gb - e.disk_free_gb) / e.disk_size_gb) * 100}
              label="مساحة مستخدمة"
              used={(e.disk_size_gb - e.disk_free_gb).toFixed(0)}
              total={parseFloat(e.disk_size_gb).toFixed(0)} unit="GB" />
          </div>
        </Section>
      )}
      <Section title="الإجراءات الموصى بها">
        <div className="space-y-1.5">
          {recs.map((r, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-gray-700 bg-blue-50 rounded-lg p-2">
              <span>{r.icon}</span><span>{r.text}</span>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}

function TicketContent({ ctx }) {
  const t = ctx.ticket;
  if (!t) return <div className="text-center py-6 text-gray-400 text-sm">لا توجد بيانات</div>;
  const priorityColors = { critical: 'bg-red-100 text-red-700', high: 'bg-orange-100 text-orange-700', medium: 'bg-yellow-100 text-yellow-700', low: 'bg-green-100 text-green-700' };
  const statusColors = { open: 'bg-blue-100 text-blue-700', in_progress: 'bg-purple-100 text-purple-700', resolved: 'bg-green-100 text-green-700', closed: 'bg-gray-100 text-gray-600' };
  const recs = RECOMMENDATIONS.sla_breach;
  return (
    <>
      <Section title="التذكرة">
        <div className="bg-gray-50 rounded-xl p-3">
          <p className="text-sm font-bold text-gray-800 mb-2">{t.subject || t.title}</p>
          <div className="flex gap-2 flex-wrap mb-2">
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${priorityColors[t.priority] || 'bg-gray-100 text-gray-600'}`}>⚡ {t.priority}</span>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[t.status] || 'bg-gray-100 text-gray-600'}`}>{t.status}</span>
          </div>
          <InfoRow label="المقدم" value={t.requester_name || t.created_by} />
          <InfoRow label="القسم" value={t.department} />
          <InfoRow label="المعين لـ" value={t.assigned_to_name} />
          <InfoRow label="تاريخ الإنشاء" value={t.created_at ? new Date(t.created_at).toLocaleDateString('ar-EG') : null} />
        </div>
      </Section>
      {t.description && (
        <Section title="الوصف">
          <p className="text-xs text-gray-600 bg-gray-50 rounded-xl p-3 leading-relaxed">{t.description}</p>
        </Section>
      )}
      <Section title="الإجراءات الموصى بها">
        <div className="space-y-1.5">
          {recs.map((r, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-gray-700 bg-blue-50 rounded-lg p-2">
              <span>{r.icon}</span><span>{r.text}</span>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}

function TaskContent({ ctx }) {
  const t = ctx.task;
  if (!t) return <div className="text-center py-6 text-gray-400 text-sm">لا توجد بيانات</div>;
  return (
    <>
      <Section title="المهمة">
        <div className="bg-gray-50 rounded-xl p-3">
          <p className="text-sm font-bold text-gray-800 mb-2">{t.title}</p>
          <InfoRow label="المعين لـ" value={t.assigned_to_name} />
          <InfoRow label="الأولوية" value={t.priority} />
          <InfoRow label="الحالة" value={t.status} />
          {t.due_date && <InfoRow label="تاريخ الاستحقاق" value={new Date(t.due_date).toLocaleDateString('ar-EG')} />}
        </div>
      </Section>
      {t.description && (
        <Section title="الوصف">
          <p className="text-xs text-gray-600 bg-gray-50 rounded-xl p-3 leading-relaxed">{t.description}</p>
        </Section>
      )}
    </>
  );
}

// ── Type Config ──────────────────────────────────────────
const TYPE_CONFIG = {
  server_health_alert: { icon: '📊', label: 'تنبيه صحة السيرفر', color: 'from-red-600 to-rose-600',    link: '/it/servers',       linkLabel: 'صفحة السيرفرات' },
  email_quota:         { icon: '📧', label: 'تنبيه مساحة البريد', color: 'from-sky-600 to-blue-600',   link: '/it/email-accounts', linkLabel: 'حسابات البريد'   },
  license_expiry:      { icon: '🔑', label: 'انتهاء ترخيص',       color: 'from-amber-500 to-yellow-600', link: '/licenses',         linkLabel: 'التراخيص'         },
  ad_computer_error:   { icon: '🖥️', label: 'خطأ Active Directory',color: 'from-purple-600 to-indigo-600', link: '/ad-computers',  linkLabel: 'AD Computers'      },
  sla_breach:          { icon: '⏱️', label: 'خرق SLA',             color: 'from-orange-500 to-red-500', link: '/tickets',          linkLabel: 'التذاكر'          },
  task_assigned:       { icon: '📋', label: 'مهمة جديدة',          color: 'from-indigo-500 to-violet-600', link: '/tasks',         linkLabel: 'المهام'           },
};

// ── Main Drawer ──────────────────────────────────────────
export default function NotificationDrawer({ notif, onClose, navigate, darkMode }) {
  const [ctx, setCtx] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const drawerRef = useRef(null);

  useEffect(() => {
    if (!notif) return;
    setLoading(true);
    setCtx(null);
    setError('');
    fetch(`${API_URL}/notifications/${notif.id}/context`, { headers: authHeaders() })
      .then(r => r.json())
      .then(d => { setCtx(d); setLoading(false); })
      .catch(e => { setError(e.message); setLoading(false); });
  }, [notif?.id]);

  // Close on backdrop click
  useEffect(() => {
    const handler = (e) => {
      if (drawerRef.current && !drawerRef.current.contains(e.target)) onClose();
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  if (!notif) return null;

  const cfg = TYPE_CONFIG[notif.type] || { icon: '🔔', label: 'إشعار', color: 'from-indigo-600 to-violet-600', link: null, linkLabel: null };

  const handleGoToPage = () => {
    onClose();
    if (cfg.link) navigate(cfg.link);
  };

  const renderContent = () => {
    if (loading) return (
      <div className="flex flex-col items-center justify-center py-16 gap-3">
        <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-gray-400 text-sm">جاري تحميل التفاصيل...</p>
      </div>
    );
    if (error) return (
      <div className="text-center py-10">
        <p className="text-red-500 text-sm mb-2">⚠️ {error}</p>
        <button onClick={() => { setLoading(true); fetch(`${API_URL}/notifications/${notif.id}/context`, { headers: authHeaders() }).then(r=>r.json()).then(d=>{setCtx(d);setLoading(false);}).catch(e=>{setError(e.message);setLoading(false);}); }}
          className="text-sm text-blue-600 hover:underline">إعادة المحاولة</button>
      </div>
    );
    if (!ctx) return null;

    switch (notif.type) {
      case 'server_health_alert': return <ServerHealthContent ctx={ctx} />;
      case 'email_quota':         return <EmailQuotaContent ctx={ctx} />;
      case 'license_expiry':      return <LicenseContent ctx={ctx} />;
      case 'ad_computer_error':   return <ADComputerContent ctx={ctx} />;
      case 'sla_breach':          return <TicketContent ctx={ctx} />;
      case 'task_assigned':       return <TaskContent ctx={ctx} />;
      default: return (
        <div className="p-2">
          <p className="text-sm text-gray-600 bg-gray-50 rounded-xl p-4 leading-relaxed">{notif.message}</p>
        </div>
      );
    }
  };

  return (
    <AnimatePresence>
      {/* Backdrop */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60]" />

      {/* Drawer */}
      <motion.div
        ref={drawerRef}
        initial={{ x: '100%', opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: '100%', opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="fixed inset-y-0 right-0 z-[61] w-full max-w-md bg-white shadow-2xl flex flex-col"
        dir="rtl"
      >
        {/* Header */}
        <div className={`bg-gradient-to-r ${cfg.color} px-5 py-4 flex-shrink-0`}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center text-xl shrink-0">
                {cfg.icon}
              </div>
              <div>
                <p className="text-white/70 text-xs font-medium">{cfg.label}</p>
                <h2 className="text-white font-bold text-sm leading-snug mt-0.5">
                  {notif.title.replace(/🔴|🟠|🟡/g, '').trim()}
                </h2>
                <p className="text-white/60 text-[10px] mt-1">
                  {new Date(notif.created_at).toLocaleString('ar-EG')}
                </p>
              </div>
            </div>
            <button onClick={onClose}
              className="w-8 h-8 bg-white/20 hover:bg-white/30 rounded-lg flex items-center justify-center text-white shrink-0 transition-colors">
              ✕
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4">
          {renderContent()}
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 border-t bg-gray-50 px-4 py-3 flex gap-2">
          {cfg.link && (
            <button onClick={handleGoToPage}
              className={`flex-1 py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r ${cfg.color} hover:opacity-90 transition-opacity`}>
              ↗ {cfg.linkLabel}
            </button>
          )}
          <button onClick={onClose}
            className="flex-1 py-2.5 border border-gray-300 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors">
            إغلاق
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useLang } from '../contexts/LanguageContext';

const API_URL = `/api`;

const statusColors = {
  active: 'bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200',
  maintenance: 'bg-amber-100 text-amber-700 ring-1 ring-amber-200',
  retired: 'bg-gray-100 text-gray-600 ring-1 ring-gray-200',
  todo: 'bg-gray-100 text-gray-700 ring-1 ring-gray-200',
  in_progress: 'bg-blue-100 text-blue-700 ring-1 ring-blue-200',
  review: 'bg-purple-100 text-purple-700 ring-1 ring-purple-200',
  done: 'bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200',
  open: 'bg-blue-100 text-blue-700 ring-1 ring-blue-200',
  resolved: 'bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200',
  closed: 'bg-gray-100 text-gray-600 ring-1 ring-gray-200',
  low: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
  medium: 'bg-amber-100 text-amber-700 ring-1 ring-amber-200',
  high: 'bg-orange-100 text-orange-700 ring-1 ring-orange-200',
  urgent: 'bg-rose-100 text-rose-700 ring-1 ring-rose-200',
};

const statusLabelKeys = {
  ar: {
    active: 'نشط', maintenance: 'صيانة', retired: 'متقاعد',
    todo: 'جديد', in_progress: 'قيد التنفيذ', review: 'مراجعة', done: 'مكتمل',
    open: 'مفتوح', resolved: 'محلول', closed: 'مغلق',
    low: 'منخفض', medium: 'متوسط', high: 'مرتفع', urgent: 'عاجل',
  },
  en: {
    active: 'Active', maintenance: 'Maintenance', retired: 'Retired',
    todo: 'To Do', in_progress: 'In Progress', review: 'Review', done: 'Done',
    open: 'Open', resolved: 'Resolved', closed: 'Closed',
    low: 'Low', medium: 'Medium', high: 'High', urgent: 'Urgent',
  }
};

const translations = {
  ar: {
    backToEmployees: 'العودة للموظفين',
    editData: 'تعديل البيانات',
    devices: 'الأجهزة العهدة',
    tasks: 'المهام',
    tickets: 'التذاكر',
    history: 'سجل العهدة',
    hireDate: 'تاريخ التعيين',
    accountStatus: 'حالة الحساب',
    managementNotes: 'ملاحظات الإدارة',
    active: 'نشط',
    inactive: 'موقوف',
    noJobTitle: 'بدون مسمى وظيفي',
    copyEmail: 'نسخ البريد الإلكتروني',
    copyPhone: 'نسخ رقم الهاتف',
    copyMachineName: 'نسخ اسم الماشين (RDP)',
    machineName: 'جهاز الكمبيوتر',
    currentDevices: 'الأجهزة المخصصة حالياً',
    devicesInPossession: 'الأجهزة التي بحوزة الموظف الآن',
    assignNewDevice: '+ تسليم جهاز جديد',
    noDevices: 'لا توجد أجهزة',
    noDevicesDesc: 'لا يوجد أي أجهزة في عهدة هذا الموظف حالياً.',
    previousDevices: 'سجل الأجهزة السابقة',
    usagePeriod: 'فترة الاستخدام',
    emptyHistory: 'السجل فارغ',
    emptyHistoryDesc: 'لا يوجد أي أجهزة سابقة تم إرجاعها.',
    relatedTasks: 'المهام المرتبطة',
    dueOn: 'مستحق في',
    noTasks: 'لا توجد مهام',
    noTasksDesc: 'هذا الموظف ليس لديه أي مهام مسندة.',
    supportTickets: 'تذاكر الدعم الفني',
    noTickets: 'لا توجد تذاكر',
    noTicketsDesc: 'لم يقم الموظف بإنشاء أي تذاكر دعم فني.',
    loading: 'جاري تحميل بيانات الموظف...',
    notFound: 'عذراً، لم يتم العثور على الموظف',
    now: 'الآن',
  },
  en: {
    backToEmployees: 'Back to Employees',
    editData: 'Edit Data',
    devices: 'Assigned Devices',
    tasks: 'Tasks',
    tickets: 'Tickets',
    history: 'Device History',
    hireDate: 'Hire Date',
    accountStatus: 'Account Status',
    managementNotes: 'Management Notes',
    active: 'Active',
    inactive: 'Inactive',
    noJobTitle: 'No Job Title',
    copyEmail: 'Copy Email',
    copyPhone: 'Copy Phone',
    copyMachineName: 'Copy Machine Name (RDP)',
    machineName: 'Computer',
    currentDevices: 'Currently Assigned Devices',
    devicesInPossession: 'Devices currently in employee possession',
    assignNewDevice: '+ Assign New Device',
    noDevices: 'No Devices',
    noDevicesDesc: 'This employee has no devices currently assigned.',
    previousDevices: 'Previous Device History',
    usagePeriod: 'Usage Period',
    emptyHistory: 'Empty History',
    emptyHistoryDesc: 'No previously returned devices found.',
    relatedTasks: 'Related Tasks',
    dueOn: 'Due on',
    noTasks: 'No Tasks',
    noTasksDesc: 'This employee has no assigned tasks.',
    supportTickets: 'Support Tickets',
    noTickets: 'No Tickets',
    noTicketsDesc: 'This employee has not created any support tickets.',
    loading: 'Loading employee data...',
    notFound: 'Sorry, employee not found',
    now: 'Now',
  }
};

function copyToClipboard(text) {
  navigator.clipboard.writeText(text);
}

export default function EmployeeProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { lang } = useLang();
  const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('devices');

  useEffect(() => {
    fetchProfile();
  }, [id]);

  const fetchProfile = async () => {
    try {
      const res = await fetch(`${API_URL}/employees/${id}/profile`, {
        credentials: 'include'
      });
      const data = await res.json();
      setProfile(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const t = translations[lang] || translations.ar;

  if (loading) return (
    <div className="flex items-center justify-center h-[80vh]">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
        <p className="text-gray-400 font-medium animate-pulse">{t.loading}</p>
      </div>
    </div>
  );

  if (!profile?.employee) return (
    <div className="flex flex-col items-center justify-center h-[80vh] gap-6">
      <div className="text-6xl">🕵️‍♂️</div>
      <p className="text-gray-500 text-xl font-medium">{t.notFound}</p>
      <button onClick={() => navigate('/employees')} className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 transition flex items-center justify-center gap-2 text-white rounded-xl font-medium shadow-lg shadow-indigo-200">
        {t.backToEmployees}
      </button>
    </div>
  );

  const emp = profile.employee;
  const initials = emp.full_name?.split(' ').slice(0, 2).map(w => w[0]).join('') || '?';
  const currentDevices = profile.devices.filter(d => d.is_current);
  const historyDevices = profile.devices.filter(d => !d.is_current);

  const tabs = [
    { key: 'devices', label: t.devices, icon: '💻', count: currentDevices.length },
    { key: 'tasks', label: t.tasks, icon: '📋', count: profile.tasks.length },
    { key: 'tickets', label: t.tickets, icon: '🎫', count: profile.tickets.length },
    { key: 'history', label: t.history, icon: '📜', count: historyDevices.length },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      
      {/* ── Top Nav ── */}
      <div className="flex items-center justify-between">
        <button onClick={() => navigate('/employees')} className="group flex items-center gap-2 text-gray-500 hover:text-indigo-600 transition-colors font-medium">
          <span className="bg-white p-2 rounded-xl border border-gray-200 group-hover:border-indigo-200 group-hover:bg-indigo-50 transition-colors">
            <svg className="w-4 h-4 rtl:rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
          </span>
          {t.backToEmployees}
        </button>
        <button onClick={() => navigate(`/employees?edit=${emp.id}`)} className="px-4 py-2 border-2 border-gray-200 hover:border-indigo-600 hover:text-indigo-600 rounded-xl text-sm font-bold text-gray-600 transition-all flex justify-center items-center gap-2">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
          {t.editData}
        </button>
      </div>

      {/* ── Hero Profile Card ── */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative bg-gradient-to-br from-indigo-600 via-blue-600 to-purple-700 rounded-3xl shadow-2xl shadow-indigo-200/60 overflow-hidden">
        {/* Decorative Pattern */}
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PHBhdGggZD0iTTM2IDM0di0xNmgydjE2aC0yem0tMTQtMTZ2MTZoLTJ2LTE2aDJ6TTIwIDE0di0yaDIwdjJoLTIwem0yMCAyOHYtMmgtMjB2MmgyMHoiLz48L2c+PC9nPjwvc3ZnPg==')] opacity-30"></div>
        
        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>

        <div className="relative px-6 md:px-10 py-12 flex flex-col md:flex-row items-center md:items-center gap-8">
          
          {/* Avatar Profile */}
          <div className="relative group shrink-0">
            <div className="w-36 h-36 md:w-44 md:h-44 rounded-full bg-white/10 backdrop-blur-sm p-1 shadow-2xl flex items-center justify-center group-hover:scale-105 transition-all duration-500 border-4 border-white/20">
              <div className="w-full h-full bg-white rounded-full flex items-center justify-center text-5xl md:text-6xl font-black text-indigo-600 shadow-lg">
                {initials}
              </div>
            </div>
            <div className={`absolute bottom-2 md:bottom-3 ${lang === 'ar' ? 'right-2' : 'left-2'} w-9 h-9 rounded-full border-4 border-white shadow-lg ${emp.is_active ? 'bg-emerald-500' : 'bg-gray-400'}`}>
              <div className={`absolute inset-0 rounded-full ${emp.is_active ? 'bg-emerald-400 animate-ping' : ''} opacity-75`}></div>
            </div>
          </div>

          {/* Info Section */}
          <div className={`flex-1 text-center ${lang === 'ar' ? 'md:text-right' : 'md:text-left'} space-y-4`}>
            {/* Name & Code */}
            <div className="space-y-3">
              <div className={`flex flex-col md:flex-row md:items-center gap-3 justify-center ${lang === 'ar' ? 'md:justify-start' : 'md:justify-start'}`}>
                <h1 className="text-4xl md:text-5xl font-black text-white tracking-tight leading-tight drop-shadow-lg">
                  {emp.full_name}
                </h1>
                {emp.employee_code && (
                  <span className="inline-block px-4 py-1.5 bg-white/20 backdrop-blur-sm text-white text-sm font-bold rounded-xl border border-white/30 shadow-lg">
                    #{emp.employee_code}
                  </span>
                )}
              </div>
              
              {/* Job Title */}
              <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-md px-5 py-2.5 rounded-2xl border border-white/25 shadow-xl">
                <svg className="w-5 h-5 text-white/80" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                <p className="font-bold text-lg md:text-xl text-white">{emp.job_title || t.noJobTitle}</p>
              </div>
            </div>
            
            {/* Contact Info Pills */}
            <div className={`flex flex-wrap items-center justify-center ${lang === 'ar' ? 'md:justify-start' : 'md:justify-start'} gap-2.5 pt-2`}>
              {emp.department_name && (
                <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-sm px-4 py-2 rounded-full border border-white/25 shadow-lg">
                  <svg className="w-4 h-4 text-white/80" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                  <span className="text-sm font-semibold text-white">{emp.department_name}</span>
                </div>
              )}
              {emp.email && (
                <button onClick={() => copyToClipboard(emp.email)} className="group inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm hover:bg-white/25 px-4 py-2 rounded-full border border-white/25 shadow-lg transition-all" title={t.copyEmail}>
                  <svg className="w-4 h-4 text-white/80" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  <span className="text-sm font-semibold text-white">{emp.email}</span>
                </button>
              )}
              {emp.phone && (
                <button onClick={() => copyToClipboard(emp.phone)} className="group inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm hover:bg-white/25 px-4 py-2 rounded-full border border-white/25 shadow-lg transition-all" title={t.copyPhone} dir="ltr">
                  <svg className="w-4 h-4 text-white/80" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                  <span className="text-sm font-semibold text-white">{emp.phone}</span>
                </button>
              )}
              {emp.extension && (
                <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-sm px-4 py-2 rounded-full border border-white/25 shadow-lg">
                  <svg className="w-4 h-4 text-white/80" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" />
                  </svg>
                  <span className="text-sm font-semibold text-white">Ext: {emp.extension}</span>
                </div>
              )}
              {emp.ad_computer_name && (
                <button onClick={() => copyToClipboard(emp.ad_computer_name)} className="group inline-flex items-center gap-2 bg-cyan-400/20 backdrop-blur-sm hover:bg-cyan-400/35 px-4 py-2 rounded-full border border-cyan-300/40 shadow-lg transition-all" title={t.copyMachineName} dir="ltr">
                  <svg className="w-4 h-4 text-cyan-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  <span className="text-sm font-semibold text-cyan-100 font-mono">{emp.ad_computer_name}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Info Strip */}
        <div className="bg-white/10 backdrop-blur-sm border-t border-white/20 px-6 md:px-10 py-6">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-6 md:gap-8">
            <div className="space-y-1">
              <p className="text-xs text-white/60 font-bold uppercase tracking-wider">{t.hireDate}</p>
              <p className="text-base font-bold text-white flex items-center gap-2">
                <svg className="w-4 h-4 text-white/70" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                {emp.hire_date ? new Date(emp.hire_date).toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-white/60 font-bold uppercase tracking-wider">{t.accountStatus}</p>
              <p className="text-base font-bold text-white">
                <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-lg ${emp.is_active ? 'bg-emerald-500/20 text-emerald-200' : 'bg-gray-500/20 text-gray-200'}`}>
                  <span className={`w-2 h-2 rounded-full ${emp.is_active ? 'bg-emerald-400' : 'bg-gray-400'}`}></span>
                  {emp.is_active ? t.active : t.inactive}
                </span>
              </p>
            </div>
            <div className="col-span-2 md:col-span-1 space-y-1">
              <p className="text-xs text-white/60 font-bold uppercase tracking-wider">{t.managementNotes}</p>
              <p className="text-sm text-white/90 truncate font-medium">{emp.notes || '—'}</p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* ── Main Content Area ── */}
      <div className="flex flex-col lg:flex-row gap-6">
        
        {/* Sidebar Navigation */}
        <div className="lg:w-64 shrink-0">
          <div className="bg-white rounded-3xl p-3 shadow-xl shadow-gray-200/40 border border-gray-100 sticky top-6">
            {tabs.map(tab => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`w-full flex items-center justify-between p-3.5 mb-1 last:mb-0 rounded-2xl transition-all ${
                  activeTab === tab.key 
                    ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30 tracking-wide' 
                    : 'text-gray-600 hover:bg-gray-50 font-semibold'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className={`text-xl ${activeTab === tab.key ? 'text-white' : 'text-gray-400'}`}>{tab.icon}</span>
                  {tab.label}
                </div>
                <span className={`text-xs px-2.5 py-1 rounded-full ${
                  activeTab === tab.key ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500'
                }`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Content Panels */}
        <div className="flex-1 bg-white rounded-3xl shadow-xl shadow-gray-200/40 border border-gray-100 p-6 md:p-8 min-h-[500px]">
          <AnimatePresence mode="wait">
            
            {/* -- Current Devices -- */}
            {activeTab === 'devices' && (
              <motion.div key="devices" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-xl font-black text-gray-800">{t.currentDevices}</h3>
                    <p className="text-gray-500 text-sm mt-1">{t.devicesInPossession}</p>
                  </div>
                  <button onClick={() => navigate('/devices?assignTo=' + emp.id)} className="bg-indigo-50 text-indigo-700 hover:bg-indigo-100 px-4 py-2 rounded-xl text-sm font-bold transition-colors">
                    {t.assignNewDevice}
                  </button>
                </div>
                
                {currentDevices.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {currentDevices.map(d => <DeviceCard key={d.assignment_id} device={d} locale={locale} lang={lang} onNav={() => navigate(`/devices`)} />)}
                  </div>
                ) : (
                  <EmptyState icon="💻" title={t.noDevices} desc={t.noDevicesDesc} bg="bg-blue-50" />
                )}
              </motion.div>
            )}

            {/* -- History Devices (Timeline) -- */}
            {activeTab === 'history' && (
              <motion.div key="history" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-6">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h3 className="text-xl font-black text-gray-800">{t.previousDevices}</h3>
                    <p className="text-sm text-gray-400 mt-1">{lang === 'ar' ? `${historyDevices.length} جهاز تم إرجاعه` : `${historyDevices.length} returned device(s)`}</p>
                  </div>
                </div>

                {historyDevices.length > 0 ? (
                  <div className="relative">
                    {/* Vertical line */}
                    <div className={`absolute top-4 bottom-4 w-0.5 bg-gradient-to-b from-indigo-300 via-purple-200 to-gray-100 ${lang === 'ar' ? 'right-5' : 'left-5'}`} />

                    <div className="space-y-6">
                      {[...historyDevices]
                        .sort((a, b) => new Date(b.assigned_date) - new Date(a.assigned_date))
                        .map((d, i) => {
                          const isLaptop = d.device_type?.toLowerCase().includes('laptop');
                          const isMobile = d.device_type?.toLowerCase().includes('phone') || d.device_type?.toLowerCase().includes('mobile');
                          const icon = isLaptop ? '💻' : isMobile ? '📱' : '🖥️';

                          const start = new Date(d.assigned_date);
                          const end = d.returned_date ? new Date(d.returned_date) : new Date();
                          const diffDays = Math.round((end - start) / (1000 * 60 * 60 * 24));
                          const duration = diffDays >= 365
                            ? `${Math.floor(diffDays / 365)} ${lang === 'ar' ? 'سنة' : 'yr'}${diffDays % 365 > 30 ? ` ${Math.floor((diffDays % 365) / 30)} ${lang === 'ar' ? 'شهر' : 'mo'}` : ''}`
                            : diffDays >= 30
                            ? `${Math.floor(diffDays / 30)} ${lang === 'ar' ? 'شهر' : 'mo'}`
                            : `${diffDays} ${lang === 'ar' ? 'يوم' : 'd'}`;

                          const dotColors = ['bg-indigo-500', 'bg-purple-500', 'bg-blue-500', 'bg-cyan-500', 'bg-violet-500'];
                          const dotColor = dotColors[i % dotColors.length];

                          return (
                            <motion.div key={d.assignment_id}
                              initial={{ opacity: 0, y: 16 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: i * 0.07 }}
                              className={`flex gap-5 relative ${lang === 'ar' ? 'flex-row-reverse' : ''}`}
                            >
                              {/* Timeline dot */}
                              <div className={`w-10 h-10 rounded-full ${dotColor} flex-shrink-0 flex items-center justify-center text-lg z-10 shadow-md border-2 border-white`}>
                                {icon}
                              </div>

                              {/* Card */}
                              <div className="flex-1 bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-md transition-all p-4 group">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <h4 className="font-extrabold text-gray-900 text-base group-hover:text-indigo-600 transition-colors">{d.brand} {d.model}</h4>
                                      <span className="text-[11px] px-2 py-0.5 bg-gray-100 text-gray-500 rounded-md font-mono">{d.device_type}</span>
                                    </div>
                                    {d.asset_tag && (
                                      <p className="text-xs text-gray-400 font-mono mt-1 tracking-wider">{d.asset_tag}</p>
                                    )}
                                  </div>

                                  {/* Duration badge */}
                                  <div className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold ${dotColor.replace('bg-', 'bg-').replace('500', '50')} border border-gray-100`}>
                                    <svg className={`w-3.5 h-3.5 ${dotColor.replace('bg-', 'text-')}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    <span className={dotColor.replace('bg-', 'text-')}>{duration}</span>
                                  </div>
                                </div>

                                {/* Date range bar */}
                                <div className="mt-3 pt-3 border-t border-gray-50">
                                  <div className="flex items-center gap-2 text-xs text-gray-500">
                                    <div className="flex items-center gap-1.5 bg-green-50 text-green-700 px-2.5 py-1 rounded-lg font-semibold border border-green-100">
                                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                                      {lang === 'ar' ? 'استلام' : 'Received'}: {start.toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' })}
                                    </div>
                                    <svg className="w-4 h-4 text-gray-300 shrink-0 rtl:rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
                                    <div className="flex items-center gap-1.5 bg-rose-50 text-rose-700 px-2.5 py-1 rounded-lg font-semibold border border-rose-100">
                                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" /></svg>
                                      {lang === 'ar' ? 'إرجاع' : 'Returned'}: {d.returned_date ? end.toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' }) : (lang === 'ar' ? 'الآن' : 'Now')}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </motion.div>
                          );
                        })}
                    </div>
                  </div>
                ) : (
                  <EmptyState icon="📜" title={t.emptyHistory} desc={t.emptyHistoryDesc} bg="bg-gray-50" />
                )}
              </motion.div>
            )}

            {/* -- Tasks -- */}
            {activeTab === 'tasks' && (
              <motion.div key="tasks" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-6">
                <h3 className="text-xl font-black text-gray-800 mb-6">المهام المرتبطة</h3>
                {profile.tasks.length > 0 ? (
                  <div className="space-y-3">
                    {profile.tasks.map(tk => (
                      <div key={tk.id} className="flex items-center justify-between p-4 bg-white border border-gray-100 shadow-sm hover:shadow-md rounded-2xl transition-all group">
                        <div className="flex-1 min-w-0">
                          <h4 className="font-bold text-gray-800 group-hover:text-indigo-600 transition-colors truncate">{tk.title}</h4>
                          {tk.due_date && (
                            <p className="text-xs text-gray-500 mt-1.5 flex items-center gap-1.5">
                              <svg className="w-3.5 h-3.5 text-orange-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                              مستحق في {new Date(tk.due_date).toLocaleDateString(locale)}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`text-[11px] px-2.5 py-1 rounded-full font-bold ${statusColors[tk.priority] || 'bg-gray-100 text-gray-600'}`}>{statusLabelKeys[tk.priority] || tk.priority}</span>
                          <span className={`text-[11px] px-2.5 py-1 rounded-full font-bold ${statusColors[tk.status] || 'bg-gray-100 text-gray-600'}`}>{statusLabelKeys[tk.status] || tk.status}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState icon="📋" title="لا توجد مهام" desc="هذا الموظف ليس لديه أي مهام مسندة." bg="bg-orange-50" />
                )}
              </motion.div>
            )}

            {/* -- Tickets -- */}
            {activeTab === 'tickets' && (
              <motion.div key="tickets" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-6">
                <h3 className="text-xl font-black text-gray-800 mb-6">{t.supportTickets}</h3>
                {profile.tickets.length > 0 ? (
                  <div className="space-y-3">
                    {profile.tickets.map(tk => (
                      <div key={tk.id} className="flex flex-col md:flex-row md:items-center justify-between p-4 bg-white border border-gray-100 shadow-sm hover:shadow-md rounded-2xl transition-all group gap-4">
                        <div className="flex-1 min-w-0">
                          <h4 className="font-bold text-gray-800 group-hover:text-indigo-600 transition-colors truncate">{tk.title}</h4>
                          <div className="flex items-center gap-3 text-xs text-gray-500 mt-2">
                            <span className="flex items-center gap-1"><span className="text-lg">📅</span> {new Date(tk.created_at).toLocaleDateString(locale)}</span>
                            {tk.category && <span className="flex items-center gap-1"><span className="text-lg">🏷️</span> {tk.category}</span>}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {tk.priority && <span className={`text-[11px] px-2.5 py-1 rounded-full font-bold ${statusColors[tk.priority] || 'bg-gray-100 text-gray-600'}`}>{statusLabelKeys[lang]?.[tk.priority] || tk.priority}</span>}
                          <span className={`text-[11px] px-2.5 py-1 rounded-full font-bold ${statusColors[tk.status] || 'bg-gray-100 text-gray-600'}`}>{statusLabelKeys[lang]?.[tk.status] || tk.status}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState icon="🎫" title={t.noTickets} desc={t.noTicketsDesc} bg="bg-purple-50" />
                )}
              </motion.div>
            )}

          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

// ── Components ──
function DeviceCard({ device: d, locale, lang, onNav }) {
  const isLaptop = d.device_type?.toLowerCase().includes('laptop');
  const isMobile = d.device_type?.toLowerCase().includes('phone') || d.device_type?.toLowerCase().includes('mobile');
  const icon = isLaptop ? '💻' : isMobile ? '📱' : '🖥️';
  const deviceStatusLabels = { ar: { active: 'مفعل', maintenance: 'صيانة', retired: 'متقاعد' }, en: { active: 'Active', maintenance: 'Maintenance', retired: 'Retired' } };
  const sl = deviceStatusLabels[lang] || deviceStatusLabels.ar;

  return (
    <div onClick={onNav} className="group relative bg-white border border-gray-200 rounded-3xl p-5 hover:border-indigo-300 hover:shadow-xl hover:shadow-indigo-100/50 transition-all cursor-pointer overflow-hidden">
      <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-indigo-50 to-transparent rounded-bl-full opacity-50"></div>
      
      <div className="flex items-start justify-between relative z-10 mb-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-3xl shadow-inner border border-indigo-100/50 group-hover:scale-110 transition-transform">
            {icon}
          </div>
          <div>
            <h4 className="font-extrabold text-gray-900 text-lg leading-tight group-hover:text-indigo-600 transition-colors">{d.brand} {d.model}</h4>
            <div className="text-xs font-bold text-gray-400 mt-1 uppercase tracking-wider">{d.device_type}</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-y-3 gap-x-2 pt-4 border-t border-gray-100 relative z-10">
        <div>
          <p className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Asset Tag</p>
          <p className="text-sm font-semibold text-gray-800 font-mono mt-0.5">{d.asset_tag || '—'}</p>
        </div>
        <div>
          <p className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Serial No</p>
          <p className="text-sm font-semibold text-gray-800 font-mono mt-0.5 truncate" title={d.serial_number}>{d.serial_number || '—'}</p>
        </div>
        {d.os && (
          <div className="col-span-2">
            <p className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Operating System</p>
            <p className="text-sm font-semibold text-gray-800 mt-0.5 flex items-center gap-1.5">
              <span>💽</span> {d.os}
            </p>
          </div>
        )}
      </div>
      
      <div className="mt-4 flex items-center justify-between text-xs font-medium relative z-10">
        <div className="bg-gray-50 text-gray-500 px-3 py-1.5 rounded-lg border border-gray-100" dir="ltr">
          {new Date(d.assigned_date).toLocaleDateString(locale)}
        </div>
        <span className={`px-3 py-1.5 rounded-lg ${
          d.status === 'active' ? 'bg-emerald-100 text-emerald-700' :
          d.status === 'maintenance' ? 'bg-amber-100 text-amber-700' :
          'bg-gray-100 text-gray-600'
        }`}>
          {sl[d.status] || d.status}
        </span>
      </div>
    </div>
  );
}

function EmptyState({ icon, title, desc, bg }) {
  return (
    <div className={`flex flex-col items-center justify-center p-12 rounded-3xl ${bg} border border-white/50 text-center`}>
      <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center text-4xl shadow-sm mb-4">
        {icon}
      </div>
      <h3 className="text-xl font-bold text-gray-800 mb-2">{title}</h3>
      <p className="text-gray-500 max-w-sm text-sm leading-relaxed">{desc}</p>
    </div>
  );
}

import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { apiGet } from '../utils/api';
import { usePermissions } from '../hooks/usePermissions';
import { useTheme } from '../contexts/ThemeContext';
import { useLang } from '../contexts/LanguageContext';
import NotificationDrawer from './NotificationDrawer';
import GlobalSearch from './GlobalSearch';

/* ─── route → section (for top header) ─── */
const HEADER_SECTIONS = {
  '/dashboard':'dashboard',
  '/devices':'assets', '/assignments':'assets', '/maintenance':'assets',
  '/maintenance-schedules':'assets', '/departments':'assets',
  '/employees':'hr', '/attendance':'hr', '/onboarding':'hr',
  '/products':'inventory', '/categories':'inventory', '/inventory':'inventory',
  '/accessory-stock':'inventory', '/vendors':'inventory',
  '/it/subscriptions':'it', '/it/servers':'it', '/it/password-vault':'it',
  '/it/network-ips':'it', '/it/email-accounts':'it', '/it/user-guides':'support',
  '/it/proxmox':'monitoring', '/wireless':'monitoring', '/email-broadcast':'support', '/licenses':'it',
  '/voip':'monitoring',
  '/print-management':'monitoring', '/switches':'monitoring', '/camera-monitoring':'monitoring',
  '/active-directory':'ad', '/ad-computers':'ad',
  '/tickets':'support', '/tasks':'support', '/activity-logs':'support',
  '/settings':'system', '/users':'system', '/profile':'system',
  '/reports':'reports',
};

const HEADER_META = {
  dashboard: { iconBg:'from-indigo-500 to-blue-600',  glow:'shadow-indigo-500/25', bg:'bg-indigo-500/10', text:'text-indigo-600 dark:text-indigo-400', dot:'bg-indigo-500', label:'nav.dashboard' },
  assets:    { iconBg:'from-emerald-500 to-teal-600', glow:'shadow-emerald-500/25', bg:'bg-emerald-500/10', text:'text-emerald-600 dark:text-emerald-400', dot:'bg-emerald-500', label:'nav.assets_section' },
  hr:        { iconBg:'from-sky-500 to-cyan-600',     glow:'shadow-sky-500/25', bg:'bg-sky-500/10', text:'text-sky-600 dark:text-sky-400', dot:'bg-sky-500', label:'nav.hr_section' },
  inventory: { iconBg:'from-amber-500 to-orange-600', glow:'shadow-amber-500/25', bg:'bg-amber-500/10', text:'text-amber-600 dark:text-amber-400', dot:'bg-amber-500', label:'nav.inventory_section' },
  it:        { iconBg:'from-violet-500 to-purple-600', glow:'shadow-violet-500/25', bg:'bg-violet-500/10', text:'text-violet-600 dark:text-violet-400', dot:'bg-violet-500', label:'nav.it_section' },
  monitoring: { iconBg:'from-teal-500 to-emerald-600',  glow:'shadow-teal-500/25', bg:'bg-teal-500/10', text:'text-teal-600 dark:text-teal-400', dot:'bg-teal-500', label:'nav.monitor_section' },
  ad:        { iconBg:'from-cyan-500 to-teal-600',    glow:'shadow-cyan-500/25', bg:'bg-cyan-500/10', text:'text-cyan-600 dark:text-cyan-400', dot:'bg-cyan-500', label:'nav.ad_section' },
  support:   { iconBg:'from-rose-500 to-pink-600',    glow:'shadow-rose-500/25', bg:'bg-rose-500/10', text:'text-rose-600 dark:text-rose-400', dot:'bg-rose-500', label:'nav.support_section' },
  system:    { iconBg:'from-slate-500 to-gray-600',   glow:'shadow-slate-500/20', bg:'bg-slate-500/8', text:'text-slate-500 dark:text-slate-400', dot:'bg-slate-500', label:'nav.system_section' },
  reports:   { iconBg:'from-indigo-500 to-violet-600', glow:'shadow-indigo-500/25', bg:'bg-indigo-500/10', text:'text-indigo-600 dark:text-indigo-400', dot:'bg-indigo-500', label:'nav.reports' },
};

export default function Layout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { can, canAny, isSuperAdmin } = usePermissions();
  const { darkMode, toggleDarkMode } = useTheme();
  const { t, toggleLang, lang, isRTL } = useLang();
  const [user, setUser] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [assetsOpen, setAssetsOpen] = useState(false);
  const [hrOpen, setHrOpen] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [itOpen, setItOpen] = useState(false);
  const [adOpen, setAdOpen] = useState(false);
  const [monitoringOpen, setMonitoringOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [systemOpen, setSystemOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [newTicketsCount, setNewTicketsCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [detailNotif, setDetailNotif] = useState(null);
  const [liveNotifs, setLiveNotifs] = useState([]);
  const prevUnreadCount = useRef(null);
  const userMenuRef = useRef(null);
  const notifRef = useRef(null);

  // Auto-open the section matching the current route
  useEffect(() => {
    const sec = HEADER_SECTIONS[location.pathname] ||
      HEADER_SECTIONS['/' + location.pathname.split('/').filter(Boolean)[0]];
    setAssetsOpen(sec === 'assets');
    setHrOpen(sec === 'hr');
    setInventoryOpen(sec === 'inventory');
    setItOpen(sec === 'it');
    setAdOpen(sec === 'ad');
    setMonitoringOpen(sec === 'monitoring');
    setSupportOpen(sec === 'support');
    setSystemOpen(sec === 'system');
  }, [location.pathname]);

  // Accordion toggle — closes all others before opening the clicked one
  const toggleSection = (setter) => {
    setAssetsOpen(false);
    setHrOpen(false);
    setInventoryOpen(false);
    setItOpen(false);
    setAdOpen(false);
    setMonitoringOpen(false);
    setSupportOpen(false);
    setSystemOpen(false);
    setter(prev => !prev);
  };

  const getCurrentDate = () => {
    return new Date().toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) setUserMenuOpen(false);
      if (notifRef.current && !notifRef.current.contains(event.target)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (!userData) { navigate('/login'); return; }
    const parsedUser = JSON.parse(userData);
    
    // If user must change password, redirect
    if (parsedUser.force_password_change) {
      navigate('/force-change-password');
      return;
    }
    
    setUser(parsedUser);
    
    fetchNewTicketsCount();
    fetchUnreadCount(true);
    
    const intervalId = setInterval(fetchNewTicketsCount, 10000);
    const notifInterval = setInterval(() => fetchUnreadCount(false), 20000);
    return () => { clearInterval(intervalId); clearInterval(notifInterval); };
  }, [navigate]);

  const fetchNewTicketsCount = async () => {
    try {
      const stats = await apiGet('/tickets/stats');
      setNewTicketsCount(stats.new_count || 0);
    } catch (error) { setNewTicketsCount(0); }
  };

  const fetchUnreadCount = async (isInit = false) => {
    try {
      const data = await apiGet('/notifications/unread-count');
      const newCount = data.count || 0;
      if (!isInit && prevUnreadCount.current !== null && newCount > prevUnreadCount.current) {
        const diff = newCount - prevUnreadCount.current;
        // Fetch latest notifications to get the title
        apiGet('/notifications').then(notifs => {
          const unread = Array.isArray(notifs) ? notifs.filter(n => !n.is_read) : [];
          const latest = unread[0] || null;
          const msg    = latest ? latest.title    : (lang === 'ar' ? `لديك ${diff} إشعار جديد` : `${diff} new notification(s)`);
          const msgEn  = latest ? (latest.title_en   || latest.title)   : `${diff} new notification(s)`;
          const body   = latest?.message   || null;
          const bodyEn = latest?.message_en || latest?.message || null;
          const id = Date.now() + Math.random();
          setLiveNotifs(prev => [...prev.slice(-4), { id, title: msg, title_en: msgEn, message: body, message_en: bodyEn, type: latest?.type || 'new_ticket' }]);
          setTimeout(() => setLiveNotifs(prev => prev.filter(n => n.id !== id)), 15000);
        }).catch(() => {});
      }
      prevUnreadCount.current = newCount;
      setUnreadCount(newCount);
    } catch { /* silent */ }
  };

  const openNotifications = async () => {
    const opening = !notifOpen;
    setNotifOpen(opening);
    if (opening) {
      try {
        const data = await apiGet('/notifications');
        setNotifications(data);
        setUnreadCount(0);
      } catch { /* silent */ }
    }
  };

  const handleNotifClick = async (notif) => {
    try { await fetch(`/api/notifications/${notif.id}/read`, { method: 'PUT', credentials: 'include' }); } catch { /* silent */ }
    setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, is_read: true } : n));
    setNotifOpen(false);
    setDetailNotif(notif);
  };

  const markAllRead = async () => {
    try {
      await fetch(`/api/notifications/read-all`, { method: 'PUT', credentials: 'include' });
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch { /* silent */ }
  };

  const clearRead = async () => {
    try {
      await fetch(`/api/notifications/clear-read`, { method: 'DELETE', credentials: 'include' });
      setNotifications(prev => prev.filter(n => !n.is_read));
    } catch { /* silent */ }
  };

  const handleLogout = async () => {
    try {
      await fetch(`/api/auth/logout`, {
        method: 'POST', credentials: 'include'
      });
    } catch { /* silent */ }
    localStorage.removeItem('user');
    toast.success(t('auth.logout_success'));
    navigate('/login');
  };

  if (!user) return null;

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/');

  return (
    <div className={`flex h-screen overflow-hidden font-sans transition-colors duration-300 ${darkMode ? 'bg-slate-900 text-slate-100' : 'bg-slate-50 text-slate-900'}`} dir={isRTL ? 'rtl' : 'ltr'}>
      
      {/* ═══════════════════════ SIDEBAR ═══════════════════════ */}
      <motion.aside
        initial={false}
        animate={{ width: sidebarOpen ? 280 : 88 }}
        className={`flex flex-col transition-all duration-300 relative z-40 ${darkMode ? 'bg-gradient-to-b from-slate-800 via-slate-800 to-slate-900 shadow-[4px_0_32px_-8px_rgba(0,0,0,0.5)] border-slate-700/50' : 'bg-gradient-to-b from-white via-white to-slate-50/80 shadow-[4px_0_32px_-8px_rgba(0,0,0,0.08)] border-slate-200/60'} ${isRTL ? 'border-l' : 'border-r'}`}
      >
        {/* Logo Area */}
        <div className={`h-20 flex items-center px-5 mb-4 border-b ${darkMode ? 'border-slate-700' : 'border-slate-100'}`}>
          <AnimatePresence>
            {sidebarOpen ? (
              <motion.div initial={{ opacity: 0, x: isRTL ? 20 : -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: isRTL ? 20 : -20 }}
                className="flex items-center justify-between w-full">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/30">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                    </svg>
                  </div>
                  <div>
                    <h1 className={`font-bold text-lg tracking-tight leading-tight ${darkMode ? 'text-slate-100' : 'text-slate-800'}`}>{t('app.name')}</h1>
                    <p className="text-[10px] text-indigo-500 font-semibold tracking-widest uppercase">{t('app.subtitle')}</p>
                  </div>
                </div>
                <button onClick={() => setSidebarOpen(false)} className={`p-1.5 rounded-lg transition-colors ${darkMode ? 'hover:bg-slate-700 text-slate-400 hover:text-slate-200' : 'hover:bg-slate-50 text-slate-400 hover:text-slate-600'}`}>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={isRTL ? "M15 19l-7-7 7-7" : "M9 5l7 7-7 7"} /></svg>
                </button>
              </motion.div>
            ) : (
              <div className="w-full flex justify-center">
                <button onClick={() => setSidebarOpen(true)} className={`p-2.5 rounded-xl transition-colors ${darkMode ? 'bg-indigo-900/40 hover:bg-indigo-900/60 text-indigo-400' : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-600'}`}>
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={isRTL ? "M9 5l7 7-7 7" : "M15 19l-7-7 7-7"} /></svg>
                </button>
              </div>
            )}
          </AnimatePresence>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-3 space-y-1 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent pb-6">
          {can('dashboard') && (
            <NavItem icon={DashboardIcon} label={t('nav.dashboard')} active={isActive('/dashboard')} onClick={() => navigate('/dashboard')} sidebarOpen={sidebarOpen} darkMode={darkMode} />
          )}
          {can('dashboard') && (
            <NavItem icon={ReportsIcon} label={t('nav.reports')} active={isActive('/reports')} onClick={() => navigate('/reports')} sidebarOpen={sidebarOpen} darkMode={darkMode} />
          )}

          {/* ═══ Asset Management ═══ */}
          {canAny('devices_view','assignments_view','maintenance_view','departments_view') && (
            <SectionGroup icon={SectionAssetsIcon} label={t('nav.assets_section')} isOpen={assetsOpen} onToggle={() => toggleSection(setAssetsOpen)} color="emerald" isActiveSection={HEADER_SECTIONS[location.pathname] === 'assets'} sidebarOpen={sidebarOpen} darkMode={darkMode} onCollapsedClick={() => navigate('/devices')}>
              {can('devices_view') && <NavItem icon={ComputerIcon} label={t('nav.devices')} active={isActive('/devices')} onClick={() => navigate('/devices')} sidebarOpen={sidebarOpen} darkMode={darkMode} />}
              {can('assignments_view') && <NavItem icon={AssignIcon} label={t('nav.assignments')} active={isActive('/assignments')} onClick={() => navigate('/assignments')} sidebarOpen={sidebarOpen} darkMode={darkMode} />}
              {can('maintenance_view') && <NavItem icon={MaintenanceIcon} label={t('nav.maintenance')} active={isActive('/maintenance')} onClick={() => navigate('/maintenance')} sidebarOpen={sidebarOpen} darkMode={darkMode} />}
              {can('maintenance_view') && <NavItem icon={MaintenanceIcon} label={t('nav.maintenance_schedules')} active={isActive('/maintenance-schedules')} onClick={() => navigate('/maintenance-schedules')} sidebarOpen={sidebarOpen} darkMode={darkMode} />}
              {can('departments_view') && <NavItem icon={DepartmentIcon} label={t('nav.departments')} active={isActive('/departments')} onClick={() => navigate('/departments')} sidebarOpen={sidebarOpen} darkMode={darkMode} />}
            </SectionGroup>
          )}

          {/* ═══ HR / Human Resources ═══ */}
          {canAny('employees_view','attendance_view') && (
            <SectionGroup icon={SectionHRIcon} label={t('nav.hr_section')} isOpen={hrOpen} onToggle={() => toggleSection(setHrOpen)} color="sky" isActiveSection={HEADER_SECTIONS[location.pathname] === 'hr'} sidebarOpen={sidebarOpen} darkMode={darkMode} onCollapsedClick={() => navigate('/employees')}>
              {can('employees_view') && <NavItem icon={EmployeeIcon} label={t('nav.employees')} active={isActive('/employees')} onClick={() => navigate('/employees')} sidebarOpen={sidebarOpen} darkMode={darkMode} />}
              {can('attendance_view') && <NavItem icon={AttendanceIcon} label={t('nav.attendance')} active={isActive('/attendance')} onClick={() => navigate('/attendance')} sidebarOpen={sidebarOpen} darkMode={darkMode} />}
              {can('onboarding_view') && <NavItem icon={OnboardingIcon} label={t('nav.onboarding')} active={isActive('/onboarding')} onClick={() => navigate('/onboarding')} sidebarOpen={sidebarOpen} darkMode={darkMode} />}
            </SectionGroup>
          )}

          {/* ═══ Inventory & Supply ═══ */}
          {canAny('products_view','categories_view','accessories_view','vendors_view') && (
            <SectionGroup icon={SectionInventoryIcon} label={t('nav.inventory_section')} isOpen={inventoryOpen} onToggle={() => toggleSection(setInventoryOpen)} color="amber" isActiveSection={HEADER_SECTIONS[location.pathname] === 'inventory'} sidebarOpen={sidebarOpen} darkMode={darkMode} onCollapsedClick={() => navigate('/products')}>
              {can('products_view') && <NavItem icon={BoxIcon} label={t('nav.products')} active={isActive('/products')} onClick={() => navigate('/products')} sidebarOpen={sidebarOpen} darkMode={darkMode} />}
              {can('categories_view') && <NavItem icon={CategoryIcon} label={t('nav.categories')} active={isActive('/categories')} onClick={() => navigate('/categories')} sidebarOpen={sidebarOpen} darkMode={darkMode} />}
              {can('accessories_view') && <NavItem icon={AccessoryStockIcon} label={t('nav.accessory_stock')} active={isActive('/accessory-stock')} onClick={() => navigate('/accessory-stock')} sidebarOpen={sidebarOpen} darkMode={darkMode} />}
              {can('vendors_view') && <NavItem icon={VendorIcon} label={t('nav.vendors')} active={isActive('/vendors')} onClick={() => navigate('/vendors')} sidebarOpen={sidebarOpen} darkMode={darkMode} />}
            </SectionGroup>
          )}

          {/* ═══ IT Management ═══ */}
          {canAny('it_subscriptions_view','it_servers_view','it_password_vault_view','it_network_ips_view','it_email_accounts_view','licenses_view') && (
            <SectionGroup icon={SectionITIcon} label={t('nav.it_section')} isOpen={itOpen} onToggle={() => toggleSection(setItOpen)} color="violet" isActiveSection={HEADER_SECTIONS[location.pathname] === 'it'} sidebarOpen={sidebarOpen} darkMode={darkMode} onCollapsedClick={() => navigate('/it/subscriptions')}>
              {can('it_subscriptions_view') && <NavItem icon={ITManagementIcon} label={t('nav.subscriptions')} active={isActive('/it/subscriptions')} onClick={() => navigate('/it/subscriptions')} sidebarOpen={sidebarOpen} darkMode={darkMode} />}
              {can('it_servers_view') && <NavItem icon={ServerIcon} label={t('nav.servers')} active={isActive('/it/servers')} onClick={() => navigate('/it/servers')} sidebarOpen={sidebarOpen} darkMode={darkMode} />}
              {can('it_password_vault_view') && <NavItem icon={KeyIcon} label={t('nav.password_vault')} active={isActive('/it/password-vault')} onClick={() => navigate('/it/password-vault')} sidebarOpen={sidebarOpen} darkMode={darkMode} />}
              {can('it_network_ips_view') && <NavItem icon={NetworkIcon} label={t('nav.network_ips')} active={isActive('/it/network-ips')} onClick={() => navigate('/it/network-ips')} sidebarOpen={sidebarOpen} darkMode={darkMode} />}
              {can('it_email_accounts_view') && <NavItem icon={EmailIcon} label={t('nav.email_accounts')} active={isActive('/it/email-accounts')} onClick={() => navigate('/it/email-accounts')} sidebarOpen={sidebarOpen} darkMode={darkMode} />}
              {can('licenses_view') && <NavItem icon={LicenseIcon} label={t('nav.licenses')} active={isActive('/licenses')} onClick={() => navigate('/licenses')} sidebarOpen={sidebarOpen} darkMode={darkMode} />}
            </SectionGroup>
          )}

          {/* ═══ Monitoring ═══ */}
          {canAny('proxmox_view', 'omada_view', 'print_management_view', 'switches_view', 'nvr_view', 'voip_view') && (
            <SectionGroup icon={SectionMonitoringIcon} label={t('nav.monitor_section')} isOpen={monitoringOpen} onToggle={() => toggleSection(setMonitoringOpen)} color="teal" isActiveSection={HEADER_SECTIONS[location.pathname] === 'monitoring'} sidebarOpen={sidebarOpen} darkMode={darkMode} onCollapsedClick={() => navigate('/it/proxmox')}>
              {can('proxmox_view') && <NavItem icon={ProxmoxIcon} label={t('nav.proxmox')} active={isActive('/it/proxmox')} onClick={() => navigate('/it/proxmox')} sidebarOpen={sidebarOpen} darkMode={darkMode} />}
              {can('omada_view') && <NavItem icon={WifiNavIcon} label={t('nav.wireless')} active={isActive('/wireless')} onClick={() => navigate('/wireless')} sidebarOpen={sidebarOpen} darkMode={darkMode} />}
              {can('print_management_view') && <NavItem icon={PrinterNavIcon} label={t('nav.print_management')} active={isActive('/print-management')} onClick={() => navigate('/print-management')} sidebarOpen={sidebarOpen} darkMode={darkMode} />}
              {can('switches_view') && <NavItem icon={SwitchNavIcon} label={t('nav.switches')} active={isActive('/switches')} onClick={() => navigate('/switches')} sidebarOpen={sidebarOpen} darkMode={darkMode} />}
              {can('nvr_view') && <NavItem icon={CameraNavIcon} label={t('nav.camera_monitoring')} active={isActive('/camera-monitoring')} onClick={() => navigate('/camera-monitoring')} sidebarOpen={sidebarOpen} darkMode={darkMode} />}
              {can('voip_view') && <NavItem icon={PhoneIcon} label={t('nav.voip')} active={isActive('/voip')} onClick={() => navigate('/voip')} sidebarOpen={sidebarOpen} darkMode={darkMode} />}
            </SectionGroup>
          )}

          {/* ═══ Active Directory ═══ */}
          {can('ad_view') && (
            <SectionGroup icon={ADDomainIcon} label={t('nav.ad_section')} isOpen={adOpen} onToggle={() => toggleSection(setAdOpen)} color="cyan" isActiveSection={HEADER_SECTIONS[location.pathname] === 'ad'} sidebarOpen={sidebarOpen} darkMode={darkMode} onCollapsedClick={() => navigate('/active-directory')}>
              <NavItem icon={ServerIcon} label={t('nav.active_directory')} active={isActive('/active-directory')} onClick={() => navigate('/active-directory')} sidebarOpen={sidebarOpen} darkMode={darkMode} />
              <NavItem icon={ADComputerIcon} label={t('nav.ad_computers')} active={isActive('/ad-computers')} onClick={() => navigate('/ad-computers')} sidebarOpen={sidebarOpen} darkMode={darkMode} />
            </SectionGroup>
          )}

          {/* ═══ Support & Operations ═══ */}
          {canAny('tickets_view','activity_logs','email_broadcast','it_user_guides_view') && (
            <SectionGroup icon={SectionSupportIcon} label={t('nav.support_section')} isOpen={supportOpen} onToggle={() => toggleSection(setSupportOpen)} color="rose" isActiveSection={HEADER_SECTIONS[location.pathname] === 'support'} sidebarOpen={sidebarOpen} darkMode={darkMode} onCollapsedClick={() => navigate('/tickets')} badge={!supportOpen ? newTicketsCount : 0}>
              {can('tickets_view') && <NavItem icon={TicketIcon} label={t('nav.tickets')} active={isActive('/tickets')} onClick={() => navigate('/tickets')} sidebarOpen={sidebarOpen} darkMode={darkMode} count={newTicketsCount} />}
              {can('tasks') && <NavItem icon={TasksIcon} label={t('nav.tasks')} active={isActive('/tasks')} onClick={() => navigate('/tasks')} sidebarOpen={sidebarOpen} darkMode={darkMode} />}
              {can('email_broadcast') && <NavItem icon={BroadcastIcon} label={t('nav.email_broadcast')} active={isActive('/email-broadcast')} onClick={() => navigate('/email-broadcast')} sidebarOpen={sidebarOpen} darkMode={darkMode} />}
              {can('it_user_guides_view') && <NavItem icon={GuidesIcon} label={t('nav.user_guides')} active={isActive('/it/user-guides')} onClick={() => navigate('/it/user-guides')} sidebarOpen={sidebarOpen} darkMode={darkMode} />}
              {can('activity_logs') && <NavItem icon={ActivityIcon} label={t('nav.activity_logs')} active={isActive('/activity-logs')} onClick={() => navigate('/activity-logs')} sidebarOpen={sidebarOpen} darkMode={darkMode} />}
            </SectionGroup>
          )}

          {/* ═══ System ═══ */}
          {(can('settings') || isSuperAdmin()) && (
            <SectionGroup icon={SectionSystemIcon} label={t('nav.system_section')} isOpen={systemOpen} onToggle={() => toggleSection(setSystemOpen)} color="slate" isActiveSection={HEADER_SECTIONS[location.pathname] === 'system'} sidebarOpen={sidebarOpen} darkMode={darkMode} onCollapsedClick={() => navigate('/settings')}>
              {can('settings') && <NavItem icon={SettingsIcon} label={t('nav.settings')} active={isActive('/settings')} onClick={() => navigate('/settings')} sidebarOpen={sidebarOpen} darkMode={darkMode} />}
              {isSuperAdmin() && <NavItem icon={UsersIcon} label={t('nav.user_management')} active={isActive('/users')} onClick={() => navigate('/users')} sidebarOpen={sidebarOpen} darkMode={darkMode} />}
            </SectionGroup>
          )}
        </nav>

        {/* User Card (Bottom) */}
        <div className={`p-4 border-t ${darkMode ? 'border-slate-700 bg-slate-800/50' : 'border-slate-100 bg-slate-50/50'}`}>
          <div className={`flex items-center ${sidebarOpen ? 'justify-between' : 'justify-center'} group cursor-pointer`} onClick={() => navigate('/profile')}>
            <div className="flex items-center gap-3">
              <div className="relative">
                {user?.avatar ? (
                  <img src={`${user.avatar}`} alt="Avatar" className={`w-10 h-10 rounded-xl object-cover border-2 shadow-sm group-hover:border-indigo-500 transition-colors ${darkMode ? 'border-slate-600' : 'border-white'}`} />
                ) : (
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-indigo-600 font-bold border-2 shadow-sm group-hover:border-indigo-500 transition-colors ${darkMode ? 'bg-slate-700 border-slate-600' : 'bg-slate-100 border-white'}`}>
                    {user?.full_name?.charAt(0) || 'U'}
                  </div>
                )}
                <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-500 border-2 border-white rounded-full"></div>
              </div>
              {sidebarOpen && (
                <div className="overflow-hidden">
                  <p className={`font-bold text-sm truncate w-32 group-hover:text-indigo-500 transition-colors ${darkMode ? 'text-slate-200' : 'text-slate-800'}`}>{user?.full_name}</p>
                  <p className={`text-[11px] font-medium truncate ${darkMode ? 'text-slate-500' : 'text-slate-500'}`}>{user?.email}</p>
                </div>
              )}
            </div>
            {sidebarOpen && (
              <button onClick={(e) => { e.stopPropagation(); handleLogout(); }} className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg transition-all" title={t('nav.logout')}>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
              </button>
            )}
          </div>
        </div>
      </motion.aside>

      {/* ═══════════════════════ MAIN CONTENT ═══════════════════════ */}
      <div className="flex-1 flex flex-col overflow-hidden relative">
        
        {/* Top Header */}
        <header className={`h-[4.25rem] backdrop-blur-xl flex items-center justify-between px-4 sm:px-6 sticky top-0 z-[45] transition-colors duration-300 ${darkMode ? 'bg-slate-900/70 border-b border-slate-700/40' : 'bg-white/70 border-b border-slate-200/50'}`}>
          {/* Left side - Page title & date */}
          {(() => {
            const basePath = '/' + location.pathname.split('/').filter(Boolean)[0];
            const fullPath = location.pathname;
            const sec = HEADER_SECTIONS[fullPath] || HEADER_SECTIONS[basePath] || 'system';
            const m = HEADER_META[sec];
            const pageTitle = t(`pages.${fullPath}`) ||
              (fullPath.startsWith('/employees/') ? t('pages.employee_profile') :
               fullPath.startsWith('/products/') ? t('pages.product_details') :
               fullPath.startsWith('/device/') ? t('pages.device_info') : t('pages.home'));
            const PageIcon = ROUTE_ICONS[fullPath] || ROUTE_ICONS[basePath] || DashboardIcon;
            return (
              <div className="flex items-center gap-3 min-w-0">
                {/* Section icon */}
                <div className={`hidden sm:flex w-10 h-10 rounded-xl bg-gradient-to-br ${m.iconBg} items-center justify-center shadow-lg ${m.glow} flex-shrink-0`}>
                  <PageIcon className="w-5 h-5 text-white" />
                </div>
                <div className="min-w-0">
                  {/* Section badge + date */}
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${m.bg} ${m.text}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${m.dot} animate-pulse`} />
                      {t(m.label)}
                    </span>
                    <span className={`hidden lg:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-medium ${darkMode ? 'bg-slate-800/80 text-slate-500' : 'bg-slate-100 text-slate-400'}`}>
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                      {getCurrentDate()}
                    </span>
                  </div>
                  {/* Page title */}
                  <h2 className={`text-[15px] font-extrabold tracking-tight truncate ${darkMode ? 'text-slate-100' : 'text-slate-800'}`}>
                    {pageTitle}
                  </h2>
                </div>
              </div>
            );
          })()}

          {/* Right side - Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Global Search */}
            <GlobalSearch darkMode={darkMode} />

            {/* Separator */}
            <div className={`hidden sm:block h-7 w-px mx-0.5 ${darkMode ? 'bg-slate-700/60' : 'bg-slate-200/80'}`} />

            {/* Language Toggle */}
            <button onClick={toggleLang}
              className={`group relative flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all duration-200 ${darkMode ? 'bg-slate-800/80 text-slate-400 hover:text-indigo-400 hover:bg-slate-700/80 ring-1 ring-slate-700/50' : 'bg-slate-50 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 ring-1 ring-slate-200/60 hover:ring-indigo-200'}`}
              title={t('settings.language')}>
              <svg className="w-4 h-4 transition-transform duration-200 group-hover:scale-110" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" /></svg>
              <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
            </button>

            {/* Dark Mode Toggle */}
            <button onClick={toggleDarkMode}
              className={`group relative p-2 rounded-xl transition-all duration-200 ${darkMode ? 'bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 ring-1 ring-amber-500/20' : 'bg-slate-50 text-slate-400 hover:text-amber-500 hover:bg-amber-50 ring-1 ring-slate-200/60 hover:ring-amber-200'}`}
              title={darkMode ? t('settings.light_mode') : t('settings.dark_mode')}>
              {darkMode ? (
                <svg className="w-[18px] h-[18px] transition-transform duration-300 group-hover:rotate-45" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
              ) : (
                <svg className="w-[18px] h-[18px] transition-transform duration-300 group-hover:-rotate-12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
              )}
            </button>

            {/* Separator */}
            <div className={`hidden sm:block h-7 w-px mx-0.5 ${darkMode ? 'bg-slate-700/60' : 'bg-slate-200/80'}`} />

            {/* Submit Ticket Button */}
            <button onClick={() => window.open('/submit-ticket', '_blank')}
              className="hidden sm:flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-xl hover:from-indigo-500 hover:to-violet-500 transition-all duration-200 shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/30 font-bold text-xs hover:-translate-y-px active:translate-y-0">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
              <span>{t('nav.submit_ticket')}</span>
            </button>

            {/* Separator */}
            <div className={`hidden sm:block h-7 w-px mx-0.5 ${darkMode ? 'bg-slate-700/60' : 'bg-slate-200/80'}`} />

            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button onClick={openNotifications} className={`group relative p-2 rounded-xl transition-all duration-200 ${darkMode ? 'text-slate-400 hover:text-indigo-400 hover:bg-slate-800/80 ring-1 ring-slate-700/50 hover:ring-indigo-500/30' : 'text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 ring-1 ring-slate-200/60 hover:ring-indigo-200'}`}>
                <svg className="w-[18px] h-[18px] transition-transform duration-200 group-hover:scale-110" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-gradient-to-r from-rose-500 to-pink-500 text-white text-[9px] font-black rounded-full flex items-center justify-center px-1 ring-2 ring-white dark:ring-slate-900 shadow-lg shadow-rose-500/30 animate-pulse">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Dropdown */}
              <AnimatePresence>
                {notifOpen && (
                  <motion.div initial={{ opacity: 0, y: 10, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.95 }} transition={{ duration: 0.15 }}
                    className={`absolute ${isRTL ? 'left-0' : 'right-0'} mt-3 w-80 sm:w-96 rounded-2xl shadow-2xl border z-[70] overflow-hidden ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`} dir={isRTL ? 'rtl' : 'ltr'}>
                    <div className={`flex items-center justify-between px-4 py-3 border-b ${darkMode ? 'border-slate-700 bg-slate-800/50' : 'border-slate-100 bg-slate-50/50'}`}>
                      <div className="flex items-center gap-2">
                        <span className={`font-bold text-sm ${darkMode ? 'text-slate-200' : 'text-slate-800'}`}>{t('notifications.title')}</span>
                        {notifications.filter(n => !n.is_read).length > 0 && (
                          <span className="bg-indigo-100 text-indigo-700 text-[10px] font-bold px-2 py-0.5 rounded-full dark:bg-indigo-900/40 dark:text-indigo-400">
                            {notifications.filter(n => !n.is_read).length} {t('notifications.new')}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        {notifications.some(n => !n.is_read) && <button onClick={markAllRead} className="text-xs text-indigo-600 hover:text-indigo-700 font-semibold dark:text-indigo-400">{t('notifications.read_all')}</button>}
                        {notifications.some(n => n.is_read) && <button onClick={clearRead} className="text-xs text-slate-400 hover:text-slate-600">{t('notifications.delete_read')}</button>}
                      </div>
                    </div>
                    <div className="max-h-[400px] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200">
                      {notifications.length === 0 ? (
                        <div className="py-10 text-center">
                          <div className="w-12 h-12 bg-slate-50 dark:bg-slate-700 rounded-full flex items-center justify-center mx-auto mb-3 text-2xl">🔕</div>
                          <p className={`text-sm font-medium ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>{t('notifications.empty')}</p>
                        </div>
                      ) : (
                        notifications.map(n => {
                          // Icon + color per notification type
                          const typeConfig = {
                            license_expiry:     { icon: '🔑', bg: 'bg-amber-100',  text: 'text-amber-600',  label: 'التراخيص' },
                            warranty_expiry:    { icon: '🛡️', bg: 'bg-blue-100',   text: 'text-blue-600',   label: 'الضمانات' },
                            task_assigned:      { icon: '📋', bg: 'bg-indigo-100', text: 'text-indigo-600', label: 'المهام' },
                            sla_breach:         { icon: '⏱️', bg: 'bg-orange-100', text: 'text-orange-600', label: 'التذاكر' },
                            ad_computer_error:  { icon: '🖥️', bg: 'bg-red-100',    text: 'text-red-600',    label: 'Active Directory' },
                            server_health_alert:{ icon: '📊', bg: 'bg-rose-100',   text: 'text-rose-600',   label: 'السيرفرات' },
                            email_quota:        { icon: '📧', bg: 'bg-sky-100',    text: 'text-sky-600',    label: 'البريد الإلكتروني' },
                          };
                          const cfg = typeConfig[n.type] || { icon: '🔔', bg: 'bg-indigo-100', text: 'text-indigo-600', label: null };
                          const isCritical = n.title.includes('🔴') || n.title.includes('عاجل') || n.title.includes('حرج');
                          const isWarning  = n.title.includes('🟠') || n.title.includes('🟡');
                          const borderColor = isCritical ? 'border-r-2 border-r-rose-400' : isWarning ? 'border-r-2 border-r-amber-400' : '';
                          return (
                            <button key={n.id} onClick={() => handleNotifClick(n)}
                              className={`w-full text-start px-4 py-3 flex items-start gap-3 transition-colors border-b last:border-0 ${borderColor} ${darkMode ? 'hover:bg-slate-700 border-b-slate-700' : 'hover:bg-slate-50 border-b-slate-100'} ${!n.is_read ? (darkMode ? 'bg-indigo-900/20' : 'bg-indigo-50/40') : ''}`}>
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${isCritical ? 'bg-rose-100 text-rose-600' : cfg.bg + ' ' + cfg.text}`}>
                                <span className="text-sm">{cfg.icon}</span>
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className={`text-sm font-bold truncate ${isCritical ? 'text-rose-600' : (darkMode ? 'text-slate-200' : 'text-slate-800')}`}>
                                  {n.title.replace(/🔴|🟠|🟡/g, '').trim()}
                                </p>
                                <p className={`text-xs mt-0.5 line-clamp-2 leading-relaxed ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>{n.message}</p>
                                <div className="flex items-center gap-2 mt-1.5">
                                  <p className={`text-[10px] font-medium ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                                    {new Date(n.created_at).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                  </p>
                                  {cfg.label && n.link && (
                                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${darkMode ? 'bg-slate-700 text-slate-400' : 'bg-slate-100 text-slate-500'}`}>
                                      ↗ {cfg.label}
                                    </span>
                                  )}
                                </div>
                              </div>
                              {!n.is_read && <span className="w-2 h-2 bg-indigo-500 rounded-full mt-2 shrink-0 shadow-sm shadow-indigo-200" />}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className={`h-7 w-px mx-0.5 ${darkMode ? 'bg-slate-700/60' : 'bg-slate-200/80'}`}></div>

            {/* User Menu */}
            <div className="relative" ref={userMenuRef}>
              <button onClick={() => setUserMenuOpen(!userMenuOpen)} className={`group flex items-center gap-2 p-1 rounded-xl transition-all duration-200 ${darkMode ? 'hover:bg-slate-800/80 ring-1 ring-slate-700/50 hover:ring-indigo-500/30' : 'hover:bg-slate-50 ring-1 ring-slate-200/60 hover:ring-indigo-200'}`}>
                {user?.avatar ? (
                  <img src={`${user.avatar}`} alt="Avatar" className={`w-8 h-8 rounded-lg object-cover ring-2 transition-all duration-200 ${darkMode ? 'ring-slate-600 group-hover:ring-indigo-500/50' : 'ring-slate-200 group-hover:ring-indigo-300'}`} />
                ) : (
                  <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-lg flex items-center justify-center text-white font-black text-xs shadow-md shadow-indigo-500/20">
                    {user?.full_name?.charAt(0) || 'U'}
                  </div>
                )}
                <svg className={`w-3.5 h-3.5 transition-transform duration-200 ${userMenuOpen ? 'rotate-180' : ''} ${darkMode ? 'text-slate-500' : 'text-slate-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" /></svg>
              </button>

              <AnimatePresence>
                {userMenuOpen && (
                  <motion.div initial={{ opacity: 0, y: 10, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.95 }} transition={{ duration: 0.15 }}
                    className={`absolute ${isRTL ? 'left-0' : 'right-0'} mt-3 w-56 rounded-2xl shadow-xl border py-2 z-50 ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
                    <div className={`px-4 py-3 border-b ${darkMode ? 'border-slate-700 bg-slate-800/50' : 'border-slate-100 bg-slate-50/50'}`}>
                      <p className={`font-bold text-sm truncate ${darkMode ? 'text-slate-200' : 'text-slate-800'}`}>{user?.full_name}</p>
                      <p className="text-xs text-slate-500 truncate mt-0.5">{user?.email}</p>
                    </div>
                    <div className="py-1.5">
                      {[
                        { icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z', label: t('nav.profile'), path: '/profile' },
                        { icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z', label: t('nav.my_activity'), path: '/activity-logs' },
                        { icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z', label: t('nav.settings'), path: '/settings' },
                      ].map(item => (
                        <button key={item.label} onClick={() => { navigate(item.path); setUserMenuOpen(false); }}
                          className={`w-full flex items-center gap-3 px-4 py-2 text-sm transition-colors ${darkMode ? 'text-slate-400 hover:bg-slate-700 hover:text-indigo-400' : 'text-slate-600 hover:bg-slate-50 hover:text-indigo-600'}`}>
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={item.icon} /></svg>
                          <span className="font-medium">{item.label}</span>
                        </button>
                      ))}
                    </div>
                    <div className={`border-t pt-1.5 mt-1.5 ${darkMode ? 'border-slate-700' : 'border-slate-100'}`}>
                      <button onClick={() => { handleLogout(); setUserMenuOpen(false); }}
                        className="w-full flex items-center gap-3 px-4 py-2 text-sm text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30 transition-colors font-medium">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
                        <span>{t('nav.logout')}</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className={`flex-1 overflow-y-auto ${darkMode ? 'bg-slate-900' : 'bg-slate-50/50'}`}>
          {children}
        </main>
      </div>

      {/* ═══════════════════════ NOTIFICATION DRAWER ═══════════════════════ */}
      {detailNotif && (
        <NotificationDrawer
          notif={detailNotif}
          onClose={() => setDetailNotif(null)}
          navigate={navigate}
          darkMode={darkMode}
          lang={lang}
        />
      )}

      {/* ═══════════════════════ LIVE NOTIFICATION STACK ═══════════════════════ */}
      <div
        className={`fixed bottom-6 z-[9999] flex flex-col-reverse gap-2.5 pointer-events-none ${isRTL ? 'left-5' : 'right-5'}`}
        style={{ maxWidth: 360 }}
      >
        <AnimatePresence mode="sync">
          {liveNotifs.map(notif => (
            <div key={notif.id} className="pointer-events-auto">
              <LiveNotifCard
                notif={notif}
                onDismiss={(id) => setLiveNotifs(prev => prev.filter(n => n.id !== id))}
                onOpen={() => setNotifOpen(true)}
                darkMode={darkMode}
                lang={lang}
              />
            </div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ═══════════════════════ LIVE NOTIFICATION CARD ═══════════════════════
const NOTIF_TYPES = {
  new_ticket:  { gradient: 'from-rose-500 to-pink-600',    shadow: 'shadow-rose-500/25',    icon: '🎫' },
  alert:       { gradient: 'from-orange-500 to-amber-500', shadow: 'shadow-orange-500/25',  icon: '⚠️' },
  warning:     { gradient: 'from-yellow-500 to-orange-500',shadow: 'shadow-yellow-500/25',  icon: '🔶' },
  success:     { gradient: 'from-emerald-500 to-teal-500', shadow: 'shadow-emerald-500/25', icon: '✅' },
  default:     { gradient: 'from-indigo-500 to-blue-600',  shadow: 'shadow-indigo-500/25',  icon: '🔔' },
};

function playNotifSound() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1046, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(784, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.18, ctx.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.45);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.45);
    osc.onended = () => ctx.close();
  } catch {}
}

function LiveNotifCard({ notif, onDismiss, onOpen, darkMode, lang }) {
  const [progress, setProgress] = useState(100);
  const DURATION = 15000;
  useEffect(() => { playNotifSound(); }, []);
  useEffect(() => {
    const start = Date.now();
    const iv = setInterval(() => {
      const pct = Math.max(0, 100 - ((Date.now() - start) / DURATION) * 100);
      setProgress(pct);
      if (pct === 0) clearInterval(iv);
    }, 50);
    return () => clearInterval(iv);
  }, []);

  const c = NOTIF_TYPES[notif.type] || NOTIF_TYPES.default;
  const isAr = lang === 'ar';

  return (
    <motion.div
      layout
      initial={{ x: isAr ? -80 : 80, opacity: 0, scale: 0.92 }}
      animate={{ x: 0, opacity: 1, scale: 1 }}
      exit={{ x: isAr ? -80 : 80, opacity: 0, scale: 0.92, transition: { duration: 0.22 } }}
      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
      className={`relative w-[340px] rounded-2xl overflow-hidden cursor-pointer select-none
        ${darkMode
          ? 'bg-slate-800/95 border border-slate-700/60 shadow-2xl shadow-black/50'
          : 'bg-white border border-slate-100 shadow-2xl ' + c.shadow}
        backdrop-blur-sm`}
      onClick={() => { onOpen(); onDismiss(notif.id); }}
    >
      {/* ── Top gradient bar ── */}
      <div className={`h-[3px] w-full bg-gradient-to-r ${c.gradient}`} />

      <div className="px-4 pt-3.5 pb-2.5">
        <div className="flex items-start gap-3">
          {/* Icon badge */}
          <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${c.gradient} flex items-center justify-center text-[18px] flex-shrink-0 shadow-lg`}>
            {c.icon}
          </div>

          {/* Text content */}
          <div className="flex-1 min-w-0 pt-0.5">
            <p className={`text-[12.5px] font-bold leading-snug truncate ${darkMode ? 'text-white' : 'text-slate-800'}`}>
              {isAr ? notif.title : (notif.title_en || notif.title)}
            </p>
            {(isAr ? notif.message : (notif.message_en || notif.message)) && (
              <p className={`text-[11px] mt-0.5 leading-relaxed line-clamp-2 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                {isAr ? notif.message : (notif.message_en || notif.message)}
              </p>
            )}
            <span className={`inline-flex items-center gap-1 text-[10.5px] font-semibold mt-1.5
              ${darkMode ? 'text-indigo-400' : 'text-indigo-500'}`}>
              <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5}
                  d={isAr ? 'M15 19l-7-7 7-7' : 'M9 5l7 7-7 7'} />
              </svg>
              {isAr ? 'اضغط لعرض التفاصيل' : 'Click to view details'}
            </span>
          </div>

          {/* Dismiss button */}
          <button
            onClick={(e) => { e.stopPropagation(); onDismiss(notif.id); }}
            className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 transition-all
              ${darkMode
                ? 'text-slate-500 hover:text-slate-200 hover:bg-slate-700'
                : 'text-slate-300 hover:text-slate-600 hover:bg-slate-100'}`}
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* ── Progress bar ── */}
      <div className={`h-[3px] w-full ${darkMode ? 'bg-slate-700' : 'bg-slate-100'}`}>
        <div
          className={`h-full bg-gradient-to-r ${c.gradient} transition-none`}
          style={{ width: `${progress}%` }}
        />
      </div>
    </motion.div>
  );
}

// ═══════════════════════ SECTION GROUP COMPONENT ═══════════════════════
const SECTION_COLORS = {
  emerald: { activeDark:'bg-emerald-900/30', activeLight:'bg-emerald-50/80', textDark:'text-emerald-300', textLight:'text-emerald-700', icon:'text-emerald-500', dot:'bg-emerald-500', iconBgDark:'bg-emerald-500/20', iconBgLight:'bg-emerald-500/12', borderColor:'#10b981' },
  sky:     { activeDark:'bg-sky-900/30',     activeLight:'bg-sky-50/80',     textDark:'text-sky-300',     textLight:'text-sky-700',     icon:'text-sky-500',     dot:'bg-sky-500',     iconBgDark:'bg-sky-500/20',     iconBgLight:'bg-sky-500/12',     borderColor:'#0ea5e9' },
  amber:   { activeDark:'bg-amber-900/30',   activeLight:'bg-amber-50/80',   textDark:'text-amber-300',   textLight:'text-amber-700',   icon:'text-amber-500',   dot:'bg-amber-500',   iconBgDark:'bg-amber-500/20',   iconBgLight:'bg-amber-500/12',   borderColor:'#f59e0b' },
  violet:  { activeDark:'bg-violet-900/30',  activeLight:'bg-violet-50/80',  textDark:'text-violet-300',  textLight:'text-violet-700',  icon:'text-violet-500',  dot:'bg-violet-500',  iconBgDark:'bg-violet-500/20',  iconBgLight:'bg-violet-500/12',  borderColor:'#8b5cf6' },
  cyan:    { activeDark:'bg-cyan-900/30',    activeLight:'bg-cyan-50/80',    textDark:'text-cyan-300',    textLight:'text-cyan-700',    icon:'text-cyan-500',    dot:'bg-cyan-500',    iconBgDark:'bg-cyan-500/20',    iconBgLight:'bg-cyan-500/12',    borderColor:'#06b6d4' },
  teal:    { activeDark:'bg-teal-900/30',    activeLight:'bg-teal-50/80',    textDark:'text-teal-300',    textLight:'text-teal-700',    icon:'text-teal-500',    dot:'bg-teal-500',    iconBgDark:'bg-teal-500/20',    iconBgLight:'bg-teal-500/12',    borderColor:'#14b8a6' },
  rose:    { activeDark:'bg-rose-900/30',    activeLight:'bg-rose-50/80',    textDark:'text-rose-300',    textLight:'text-rose-700',    icon:'text-rose-500',    dot:'bg-rose-500',    iconBgDark:'bg-rose-500/20',    iconBgLight:'bg-rose-500/12',    borderColor:'#f43f5e' },
  slate:   { activeDark:'bg-slate-700/40',   activeLight:'bg-slate-100/80',  textDark:'text-slate-200',   textLight:'text-slate-700',   icon:'text-slate-500',   dot:'bg-slate-500',   iconBgDark:'bg-slate-500/20',   iconBgLight:'bg-slate-500/12',   borderColor:'#64748b' },
};

function SectionGroup({ icon: Icon, label, isOpen, onToggle, color, isActiveSection, sidebarOpen, darkMode, children, onCollapsedClick, badge }) {
  const c = SECTION_COLORS[color] || SECTION_COLORS.slate;
  if (!sidebarOpen) {
    return <NavItem icon={Icon} label={label} active={isActiveSection} onClick={onCollapsedClick} sidebarOpen={sidebarOpen} darkMode={darkMode} count={badge} />;
  }
  const isHighlighted = isOpen || isActiveSection;
  return (
    <div className="mb-0.5">
      <button
        onClick={onToggle}
        className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl transition-all duration-200 group ${
          isHighlighted
            ? darkMode ? c.activeDark : c.activeLight
            : darkMode ? 'hover:bg-slate-700/40' : 'hover:bg-slate-50'
        }`}
      >
        <div className="flex items-center gap-2.5">
          {/* Colored icon box */}
          <span className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 transition-all duration-200 ${
            isHighlighted
              ? darkMode ? c.iconBgDark : c.iconBgLight
              : darkMode ? 'bg-slate-700/70' : 'bg-white shadow-sm border border-slate-200/70'
          }`}>
            <Icon className={`w-[15px] h-[15px] transition-colors ${
              isHighlighted ? c.icon : darkMode ? 'text-slate-400 group-hover:text-slate-200' : 'text-slate-400 group-hover:text-slate-600'
            }`} />
          </span>
          <span className={`text-[12.5px] font-bold tracking-wide uppercase transition-colors ${
            isHighlighted
              ? darkMode ? c.textDark : c.textLight
              : darkMode ? 'text-slate-400 group-hover:text-slate-100' : 'text-slate-500 group-hover:text-slate-700'
          }`}>{label}</span>
        </div>
        <div className="flex items-center gap-1.5">
          {/* Badge count — shows unread/new items */}
          {badge > 0 && (
            <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center animate-pulse">
              {badge > 99 ? '99+' : badge}
            </span>
          )}
          {/* Active dot — shows when section is active but closed */}
          {!isOpen && isActiveSection && !badge && (
            <span className={`w-1.5 h-1.5 rounded-full ${c.dot} opacity-80`} />
          )}
          <svg
            className={`w-3.5 h-3.5 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''} ${
              isHighlighted ? (darkMode ? c.textDark : c.textLight) : darkMode ? 'text-slate-600' : 'text-slate-400'
            }`}
            fill="none" stroke="currentColor" viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
            className="overflow-hidden"
          >
            <div
              className="ms-3 ps-3 mt-0.5 mb-1 space-y-0.5"
              style={{ borderInlineStart: `2px solid ${c.borderColor}33` }}
            >
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ═══════════════════════ NAV ITEM COMPONENT ═══════════════════════
function NavItem({ icon: Icon, label, active, onClick, sidebarOpen, count, darkMode }) {
  return (
    <button onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group relative mb-0.5 ${
        active
          ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/25 ring-1 ring-indigo-400/20'
          : darkMode
            ? 'text-slate-400 hover:bg-slate-700/50 hover:text-slate-100'
            : 'text-slate-600 hover:bg-indigo-50/70 hover:text-indigo-700'
      } ${!sidebarOpen && 'justify-center'}`}
    >
      {/* Icon with background */}
      <span className={`flex items-center justify-center w-8 h-8 rounded-lg transition-all duration-200 flex-shrink-0 ${
        active
          ? 'bg-white/15'
          : darkMode
            ? 'bg-slate-700/60 group-hover:bg-indigo-500/15 text-slate-400 group-hover:text-indigo-400'
            : 'bg-slate-100/80 group-hover:bg-indigo-100 text-slate-400 group-hover:text-indigo-600'
      }`}>
        <Icon className={`w-[18px] h-[18px] transition-transform duration-200 ${active ? '' : 'group-hover:scale-110'}`} />
      </span>
      
      {sidebarOpen && <span className="font-semibold text-[13px] flex-1 text-start truncate">{label}</span>}
      
      {count > 0 && (
        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}
          className={`${sidebarOpen ? '' : 'absolute -top-1 -right-1'} text-[10px] font-bold min-w-[20px] h-5 flex items-center justify-center px-1.5 rounded-full ${
            active ? 'bg-white/20 text-white' : 'bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-lg shadow-rose-500/30 ring-2 ring-white dark:ring-slate-800'
          }`}>
          {count}
        </motion.span>
      )}
    </button>
  );
}

// ═══════════════════════ ICONS (Premium) ═══════════════════════
// Dashboard - 4 squares grid
const DashboardIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /></svg>;
const ReportsIcon   = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18"/><path d="M7 16l4-4 4 4 4-6"/></svg>;
// Products - cube box with depth
const BoxIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M21 8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" /><path d="M3.27 6.96L12 12.01l8.73-5.05" /><path d="M12 22.08V12" /></svg>;
// Categories - tag
const CategoryIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z" /><circle cx="7" cy="7" r="1.5" fill="currentColor" /></svg>;
// Settings - gear
const SettingsIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" /></svg>;
// Devices - monitor
const ComputerIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" /><path d="M8 21h8" /><path d="M12 17v4" /><path d="M7 7h2" /><path d="M7 10h4" /></svg>;
// Assignments - clipboard check
const AssignIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2" /><rect x="8" y="2" width="8" height="4" rx="1" /><path d="M9 14l2 2 4-4" /></svg>;
// Maintenance - wrench + gear
const MaintenanceIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z" /></svg>;
// Department - building
const DepartmentIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M6 22V4a2 2 0 012-2h8a2 2 0 012 2v18" /><path d="M2 22h20" /><path d="M10 7h.01" /><path d="M14 7h.01" /><path d="M10 11h.01" /><path d="M14 11h.01" /><rect x="10" y="16" width="4" height="6" /></svg>;
// Accessories - grid of boxes
const AccessoryStockIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M12 2L2 7l10 5 10-5-10-5z" /><path d="M2 17l10 5 10-5" /><path d="M2 12l10 5 10-5" /></svg>;
// Employees - people group
const EmployeeIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 00-3-3.87" /><path d="M16 3.13a4 4 0 010 7.75" /></svg>;
// Subscriptions - refresh/recurring
const ITManagementIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M21.5 2v6h-6" /><path d="M2.5 22v-6h6" /><path d="M2.66 15.57a10 10 0 0117.88-2.07L21.5 8" /><path d="M21.34 8.43a10 10 0 01-17.88 2.07L2.5 16" /></svg>;
// Server - rack
const ServerIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="8" rx="2" /><rect x="2" y="14" width="20" height="8" rx="2" /><circle cx="6" cy="6" r="1" fill="currentColor" /><circle cx="6" cy="18" r="1" fill="currentColor" /><path d="M14 6h4" /><path d="M14 18h4" /></svg>;
// Key / password vault - shield key
const KeyIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><circle cx="12" cy="10" r="2" /><path d="M12 12v3" /></svg>;
// Network - globe with nodes
const NetworkIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M2 12h20" /><path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z" /></svg>;
// Email - envelope
const EmailIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="2" /><path d="M22 6l-10 7L2 6" /><path d="M2 18l6.5-5" /><path d="M22 18l-6.5-5" /></svg>;
// Guides - open book
const GuidesIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z" /><path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z" /></svg>;
// Broadcast - send / paper plane
const BroadcastIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M22 2L11 13" /><path d="M22 2l-7 20-4-9-9-4z" /></svg>;
// License - shield lock
const LicenseIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M12 16v2" /><circle cx="12" cy="16" r="1" /><path d="M8 11V7a4 4 0 018 0v4" /></svg>;
// Vendor - storefront
const VendorIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l1-4h16l1 4" /><path d="M3 9v12h18V9" /><path d="M9 21V14h6v7" /><path d="M3 9a3 3 0 003 3 3 3 0 003-3" /><path d="M9 9a3 3 0 003 3 3 3 0 003-3" /><path d="M15 9a3 3 0 003 3 3 3 0 003-3" /></svg>;
// Activity - pulse
const ActivityIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></svg>;
// Tickets - ticket star
const TicketIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M2 9a3 3 0 013-3h14a3 3 0 013 3v0a3 3 0 00-3 3v0a3 3 0 003 3v0a3 3 0 01-3 3H5a3 3 0 01-3-3v0a3 3 0 003-3v0a3 3 0 00-3-3z" /><path d="M13 6v2" /><path d="M13 16v2" /><path d="M13 11v2" /></svg>;
// Tasks - checkboard
const TasksIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M8 12l2.5 2.5L16 9" /><path d="M3 9h18" /></svg>;
// Users management - user cog
const UsersIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="7" r="4" /><path d="M3 21v-2a4 4 0 014-4h4" /><circle cx="18" cy="16" r="2" /><path d="M18 12v1" /><path d="M18 19v1" /><path d="M14.8 14l.9.4" /><path d="M20.4 17.6l.9.4" /><path d="M14.8 18l.9-.4" /><path d="M20.4 14.4l.9-.4" /></svg>;
// Attendance - fingerprint/clock
const AttendanceIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>;
// AD Computer - monitor shield
const ADComputerIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" /><path d="M8 21h8" /><path d="M12 17v4" /><path d="M12 7l3 2-3 2-3-2z" fill="currentColor" opacity="0.3" /><path d="M12 7l3 2-3 2-3-2 3-2z" /></svg>;
// AD Domain - shield with network nodes
const ADDomainIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M12 2L3 7v5c0 5.25 3.75 10.15 9 11.35C17.25 22.15 21 17.25 21 12V7L12 2z" /><circle cx="12" cy="12" r="2" fill="currentColor" opacity="0.35" /><path d="M12 10V7" /><path d="M10.27 13l-2.6 1.5" /><path d="M13.73 13l2.6 1.5" /></svg>;
// Section group icons
const SectionAssetsIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="5" rx="1.5"/><rect x="2" y="10" width="20" height="5" rx="1.5"/><rect x="2" y="17" width="20" height="5" rx="1.5"/><line x1="6" y1="5.5" x2="6" y2="5.5" strokeWidth={2.5}/><line x1="6" y1="12.5" x2="6" y2="12.5" strokeWidth={2.5}/><line x1="6" y1="19.5" x2="6" y2="19.5" strokeWidth={2.5}/></svg>;
const SectionHRIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="7" r="3"/><path d="M3 21v-2a4 4 0 014-4h4a4 4 0 014 4v2"/><path d="M16 3.13a4 4 0 010 7.75"/><path d="M21 21v-2a4 4 0 00-3-3.87"/></svg>;
const SectionInventoryIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/><path d="M3.27 6.96L12 12.01l8.73-5.05"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>;
const SectionITIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><circle cx="6" cy="6" r="1" fill="currentColor"/><circle cx="6" cy="18" r="1" fill="currentColor"/><path d="M12 6h6"/><path d="M12 18h6"/></svg>;
const SectionSupportIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/><path d="M8 10h8"/><path d="M8 14h5"/></svg>;
const SectionSystemIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v2M12 20v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M2 12h2M20 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>;
const SectionMonitoringIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/><circle cx="22" cy="12" r="1.5" fill="currentColor" opacity="0.6"/></svg>;
// Phone / VoIP - headset
const PhoneIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M3 18v-6a9 9 0 0118 0v6" /><path d="M21 19a2 2 0 01-2 2h-1a2 2 0 01-2-2v-3a2 2 0 012-2h3z" /><path d="M3 19a2 2 0 002 2h1a2 2 0 002-2v-3a2 2 0 00-2-2H3z" /></svg>;
// Printer
const PrinterNavIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 6 2 18 2 18 9" /><path d="M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2" /><rect x="6" y="14" width="12" height="8" /></svg>;
// Proxmox - server cluster
const ProxmoxIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="8" rx="2" /><rect x="2" y="14" width="20" height="8" rx="2" /><circle cx="6" cy="6" r="1.5" fill="currentColor" /><circle cx="6" cy="18" r="1.5" fill="currentColor" /><path d="M14 6h4" /><path d="M14 18h4" /></svg>;
// Wireless / WiFi
const WifiNavIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.55a11 11 0 0114.08 0" /><path d="M1.42 9a16 16 0 0121.16 0" /><path d="M8.53 16.11a6 6 0 016.95 0" /><circle cx="12" cy="20" r="1" fill="currentColor" /></svg>;
const SwitchNavIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="10" rx="2"/><circle cx="6" cy="12" r="1.2" fill="currentColor"/><circle cx="10" cy="12" r="1.2" fill="currentColor"/><circle cx="14" cy="12" r="1.2" fill="currentColor"/><circle cx="18" cy="12" r="1.2" fill="currentColor"/><line x1="6" y1="7" x2="6" y2="4"/><line x1="18" y1="7" x2="18" y2="4"/></svg>;
const CameraNavIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>;
// Onboarding - user plus
const OnboardingIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="8.5" cy="7" r="4" /><line x1="20" y1="8" x2="20" y2="14" /><line x1="23" y1="11" x2="17" y2="11" /></svg>;
// Inventory movements - arrows exchange
const InventoryIcon = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M16 3h5v5" /><path d="M4 20L21 3" /><path d="M21 16v5h-5" /><path d="M15 15l6 6" /><path d="M4 4l5 5" /></svg>;

/* ── route → header icon mapping ── */
const ROUTE_ICONS = {
  '/dashboard': DashboardIcon, '/devices': ComputerIcon, '/assignments': AssignIcon,
  '/maintenance': MaintenanceIcon, '/maintenance-schedules': MaintenanceIcon,
  '/departments': DepartmentIcon, '/employees': EmployeeIcon,
  '/products': BoxIcon, '/categories': CategoryIcon, '/inventory': InventoryIcon,
  '/accessory-stock': AccessoryStockIcon,
  '/it/subscriptions': ITManagementIcon, '/it/servers': ServerIcon,
  '/it/password-vault': KeyIcon, '/it/network-ips': NetworkIcon,
  '/it/email-accounts': EmailIcon, '/it/user-guides': GuidesIcon,
  '/it/proxmox': ProxmoxIcon, '/wireless': WifiNavIcon, '/email-broadcast': BroadcastIcon,
  '/licenses': LicenseIcon, '/vendors': VendorIcon,
  '/tickets': TicketIcon, '/tasks': TasksIcon, '/activity-logs': ActivityIcon,
  '/settings': SettingsIcon, '/users': UsersIcon,
  '/active-directory': ServerIcon, '/ad-computers': ADComputerIcon,
  '/attendance': AttendanceIcon, '/voip': PhoneIcon, '/onboarding': OnboardingIcon,
  '/print-management': PrinterNavIcon,
};

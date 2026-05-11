const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const path = require('path');
const { requireAuth } = require('./middleware/auth');
require('dotenv').config();
const initDatabase = require('./config/initDb');
const initInventory = require('./config/initInventory');
const initGuides = require('./config/initGuides');
const initActivityLog = require('./config/initActivityLog');
const initEmailBroadcast = require('./config/initEmailBroadcast');
const initLicenses = require('./config/initLicenses');
const initNotifications = require('./config/initNotifications');
const initTasks = require('./config/initTasks');
const initSLA = require('./config/initSLA');
const notificationsCtrl = require('./controllers/notificationsController');
const slaCtrl = require('./controllers/slaController');
const { startSubscriptionChecker } = require('./services/subscriptionChecker');
const { testConnection } = require('./services/emailService');
const authRoutes = require('./routes/auth');
const productsRoutes = require('./routes/products');
const inventoryRoutes = require('./routes/inventory');
const categoriesRoutes = require('./routes/categories');
const departmentsRoutes = require('./routes/departments');
const employeesRoutes = require('./routes/employees');
const devicesRoutes = require('./routes/devices');
const maintenanceRoutes = require('./routes/maintenance');
const pdfRoutes = require('./routes/pdf');
const assignmentsRoutes = require('./routes/assignments');
const accessoriesRoutes = require('./routes/accessories');
const accessoryStockRoutes = require('./routes/accessoryStock');
const guidesRoutes = require('./routes/guides');
const dashboardRoutes = require('./routes/dashboard');

// IT Management Routes
const subscriptionsRoutes = require('./routes/subscriptions');
const serversRoutes = require('./routes/servers');
const passwordVaultRoutes = require('./routes/passwordVault');
const networkIPsRoutes = require('./routes/networkIPs');
const emailAccountsRoutes = require('./routes/emailAccounts');
const logoRoutes = require('./routes/logo');
const activityLogsRoutes = require('./routes/activityLogs');
const ticketsRoutes = require('./routes/tickets');
const emailBroadcastRoutes = require('./routes/emailBroadcast');
const licensesRoutes = require('./routes/licenses');
const notificationsRoutes = require('./routes/notifications');
const usersRoutes        = require('./routes/users');
const tasksRoutes        = require('./routes/tasks');
const maintenanceSchedulesRoutes = require('./routes/maintenanceSchedules');
const slaRoutes = require('./routes/sla');
const adRoutes = require('./routes/ad');
const adComputersRoutes = require('./routes/adComputers');
const agentRoutes = require('./routes/agent');
const attendanceRoutes = require('./routes/attendance');
const hostingRoutes = require('./routes/hosting');
const voipRoutes = require('./routes/voip');
const proxmoxRoutes = require('./routes/proxmox');
const offboardingRoutes = require('./routes/offboarding');
const onboardingRoutes  = require('./routes/onboarding');
const vendorsRoutes = require('./routes/vendors');
const settingsRoutes = require('./routes/settings');
const omadaRoutes = require('./routes/omada');
const printManagementRoutes = require('./routes/printManagement');
const switchesRoutes = require('./routes/switches');
const nvrRoutes = require('./routes/nvr');
const csatRoutes = require('./routes/csat');
const reportsRoutes = require('./routes/reports');
const searchRoutes = require('./routes/search');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const { startHostingAutoSync } = require('./services/hostingSyncService');
const { authLimiter, apiLimiter } = require('./middleware/rateLimiter');
const swaggerSpec = require('./config/swagger');
const swaggerUi = require('swagger-ui-express');
const logger = require('./utils/logger');
const { initSentry } = require('./config/sentry');

const app = express();
const PORT = process.env.PORT || 3000;

// Trust nginx reverse proxy (required for rate limiting and X-Forwarded-For)
app.set('trust proxy', 1);

// Initialize Sentry (before all middleware/routes)
initSentry(app);

// Middleware - allow requests from internal network devices
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: process.env.NODE_ENV === 'production' ? {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'blob:'],
      connectSrc: ["'self'"],
      fontSrc: ["'self'", 'data:'],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"],
    }
  } : false, // Disabled in development — frontend is served separately by Vite
}));
const allowedOrigins = [
  'http://10.1.0.103:5173',   // Frontend dev server
  'http://10.1.0.103:5174',   // Frontend dev server (alt port)
  'http://10.1.0.103:3000',   // Backend (same-origin)
  'http://localhost:5173',     // Local dev
  'http://localhost:5174',     // Local dev (alt port)
  'http://localhost:3000',     // Local dev
];
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, Postman, server-to-server)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    // Allow any 10.x.x.x or 192.168.x.x internal network origin
    if (/^https?:\/\/(10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+)(:\d+)?$/.test(origin)) {
      return callback(null, true);
    }
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(cookieParser());

// HTTP request logging
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - start;
    const level = res.statusCode >= 400 ? 'warn' : 'info';
    logger.log(level, `${req.method} ${req.originalUrl} ${res.statusCode} ${ms}ms`);
  });
  next();
});

// Rate limiting
app.use('/api/', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/initial-setup', authLimiter);

// Routes
// API v1 Router
const v1 = require('express').Router();

v1.use('/auth', authRoutes);
v1.use('/dashboard', dashboardRoutes);
v1.use('/products', productsRoutes);
v1.use('/inventory', inventoryRoutes);
v1.use('/categories', categoriesRoutes);

// IT Asset Management Routes
v1.use('/departments', departmentsRoutes);
v1.use('/employees', employeesRoutes);
v1.use('/devices', devicesRoutes);
v1.use('/maintenance', maintenanceRoutes);
v1.use('/pdf', pdfRoutes);
v1.use('/assignments', assignmentsRoutes);
v1.use('/accessories', accessoriesRoutes);
v1.use('/accessory-stock', accessoryStockRoutes);
v1.use('/guides', guidesRoutes);

// IT Management Routes
v1.use('/subscriptions', subscriptionsRoutes);
v1.use('/servers', serversRoutes);
v1.use('/password-vault', passwordVaultRoutes);
v1.use('/network-ips', networkIPsRoutes);
v1.use('/email-accounts', emailAccountsRoutes);
v1.use('/logo', logoRoutes);
v1.use('/activity-logs', activityLogsRoutes);
v1.use('/tickets', ticketsRoutes);
v1.use('/email-broadcast', emailBroadcastRoutes);
v1.use('/licenses', licensesRoutes);
v1.use('/notifications', notificationsRoutes);
v1.use('/users',         usersRoutes);
v1.use('/tasks',         tasksRoutes);
v1.use('/maintenance-schedules', maintenanceSchedulesRoutes);
v1.use('/sla', slaRoutes);
v1.use('/ad/computers', adComputersRoutes);
v1.use('/ad', adRoutes);
v1.use('/agent', agentRoutes);
v1.use('/attendance', attendanceRoutes);
v1.use('/hosting', hostingRoutes);
v1.use('/voip', voipRoutes);
v1.use('/proxmox', proxmoxRoutes);
v1.use('/offboarding', offboardingRoutes);
v1.use('/onboarding',  onboardingRoutes);
v1.use('/vendors', vendorsRoutes);
v1.use('/settings', settingsRoutes);
v1.use('/omada', omadaRoutes);
v1.use('/print-management', printManagementRoutes);
v1.use('/switches', switchesRoutes);
v1.use('/nvr', nvrRoutes);
v1.use('/csat', csatRoutes);
v1.use('/reports', reportsRoutes);
v1.use('/search', searchRoutes);

// Mount v1 under /api/v1 and /api (backward compatible)
app.use('/api/v1', v1);
app.use('/api', v1);
// Serve uploaded files — avatars/logos are public, other paths require auth
app.use('/uploads/avatars', express.static('uploads/avatars'));
app.use('/uploads/guides', express.static('uploads/guides'));
app.use('/uploads', requireAuth, express.static('uploads'));
app.use('/assets', express.static('public/assets'));

// API Documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'IT System API Docs',
  customCss: '.swagger-ui .topbar { display: none }',
}));
app.get('/api-docs.json', (req, res) => res.json(swaggerSpec));

// ── Serve Frontend (production build) ──
const frontendDist = path.join(__dirname, '../frontend/dist');
app.use(express.static(frontendDist));
app.use((req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/uploads') || req.path.startsWith('/assets')) return next();
  res.sendFile(path.join(frontendDist, 'index.html'));
});

// ── Error Handling (MUST be after all routes) ──
app.use(notFoundHandler);  // 404 for unmatched routes
app.use(errorHandler);     // Global error catcher

// Initialize database and start server
async function startServer() {
  try {
    // Initialize database
    await initDatabase();
    await initInventory();
    await initGuides();
    await initActivityLog();
    await initEmailBroadcast();
    await initLicenses();
    await initNotifications();
    await initTasks();
    await initSLA();
    const initAD = require('./config/initAD');
    await initAD();
    const initADAlerts = require('./config/initADAlerts');
    await initADAlerts();
    const initMaintenanceSchedules = require('./config/initMaintenanceSchedules');
    await initMaintenanceSchedules();
    const initAttendance = require('./config/initAttendance');
    await initAttendance();
    const initHosting = require('./config/initHosting');
    await initHosting();
    const initVendors = require('./config/initVendors');
    await initVendors();
    const initVoIP = require('./config/initVoIP');
    await initVoIP();
    const initProxmox = require('./config/initProxmox');
    await initProxmox();
    const initOffboarding = require('./config/initOffboarding');
    await initOffboarding();
    const initOnboarding = require('./config/initOnboarding');
    await initOnboarding();
    const initSettings = require('./config/initSettings');
    await initSettings();
    const initOmada = require('./config/initOmada');
    await initOmada();
    const initPrintManagement = require('./config/initPrintManagement');
    await initPrintManagement();
    const initPrinterMonitoring = require('./config/initPrinterMonitoring');
    await initPrinterMonitoring();
    const initSwitches = require('./config/initSwitches');
    await initSwitches();
    const initNVR = require('./config/initNVR');
    await initNVR();
    const initCSAT = require('./config/initCSAT');
    await initCSAT();
    const initVaultFolders = require('./config/initVaultFolders');
    await initVaultFolders();
    const { startAlertChecker } = require('./services/proxmoxAlertChecker');
    startAlertChecker(5);
    const { checkAndCreateTasks } = require('./controllers/maintenanceSchedulesController');
    await checkAndCreateTasks();
    // Initialize accessories tables
    const { initAccessories, initITManagement } = require('./config/initDb');
    await initAccessories();
    await initITManagement();

    // Create/verify performance indexes
    const initIndexes = require('./config/initIndexes');
    await initIndexes();
    
    // Test email connection
    logger.info('Testing email configuration...');
    const emailReady = await testConnection();
    if (emailReady) {
      // Start subscription expiration checker
      startSubscriptionChecker();
    } else {
      logger.warn('Email not configured. Subscription alerts will not be sent.');
    }
    
    // Start server - listen on all interfaces so any device on the network can connect
    const server = app.listen(PORT, '0.0.0.0', () => {
      const { networkInterfaces } = require('os');
      const nets = networkInterfaces();
      let localIP = 'localhost';
      for (const iface of Object.values(nets)) {
        for (const alias of iface) {
          if (alias.family === 'IPv4' && !alias.internal) {
            localIP = alias.address;
          }
        }
      }
      console.log(`✅ Server running on port ${PORT}`);
      console.log(`   Local:   http://localhost:${PORT}`);
      console.log(`   Network: http://${localIP}:${PORT}`);
    });

    // Store timer references for cleanup
    const timers = [];

    // Generate notifications on startup then every hour
    await notificationsCtrl.generate();
    timers.push(setInterval(notificationsCtrl.generate, 60 * 60 * 1000));

    // SLA breach checker — runs every 5 minutes
    await slaCtrl.checkSLABreaches();
    timers.push(setInterval(slaCtrl.checkSLABreaches, 5 * 60 * 1000));
    console.log('⏱️  SLA breach checker running every 5 minutes');

    // AD Computer issues checker — dynamic interval from settings
    const { checkComputerIssues } = require('./controllers/adComputersController');
    await checkComputerIssues();
    let adCheckTimer = null;
    const scheduleNextAdCheck = async () => {
      let intervalMin = 60;
      try {
        const s = await pool.query('SELECT check_interval_minutes FROM ad_alert_settings WHERE id=1');
        intervalMin = s.rows[0]?.check_interval_minutes || 60;
      } catch (_) {}
      adCheckTimer = setTimeout(async () => {
        try { await checkComputerIssues(); } catch (e) { logger.error('AD check error:', e.message); }
        scheduleNextAdCheck();
      }, intervalMin * 60 * 1000);
    };
    await scheduleNextAdCheck();
    console.log('🖥️  AD computers issue checker started (dynamic interval from settings)');

    // Server hardware health monitor — runs every 15 minutes
    const { startHealthMonitor } = require('./jobs/healthMonitor');
    startHealthMonitor();
    console.log('📊 Server health monitor started (every 15 min)');

    // cPanel email auto-sync
    await startHostingAutoSync();

    // Omada WiFi auto-sync — every 5 minutes
    const { autoSync: omadaAutoSync } = require('./controllers/omadaController');
    timers.push(setInterval(omadaAutoSync, 5 * 60 * 1000));
    console.log('📡 Omada WiFi auto-sync running every 5 minutes');

    // Printer SNMP monitoring — every 2 minutes
    const { startPrinterPolling } = require('./services/printerPollingService');
    const printerTimers = startPrinterPolling();
    if (printerTimers.pollTimer) timers.push(printerTimers.pollTimer);
    if (printerTimers.jobTimer)  timers.push(printerTimers.jobTimer);
    console.log('🖨️  Printer SNMP monitoring started');

    // Switch SNMP monitoring — every 2 minutes
    const { startSwitchPolling } = require('./services/switchPollingService');
    startSwitchPolling();
    console.log('🔀 Switch SNMP monitoring started');

    // NVR/Camera monitoring — every 5 minutes
    const { startNVRPolling } = require('./jobs/nvrPollingJob');
    startNVRPolling();
    const { startNVRAlertDigest } = require('./jobs/nvrAlertDigestJob');
    startNVRAlertDigest();

    // ── Graceful Shutdown ──
    const gracefulShutdown = async (signal) => {
      logger.info(`${signal} received — shutting down gracefully...`);
      
      // Clear all interval timers
      timers.forEach(t => clearInterval(t));
      if (adCheckTimer) clearTimeout(adCheckTimer);
      
      // Stop proxmox alert checker
      try { const { stopAlertChecker } = require('./services/proxmoxAlertChecker'); stopAlertChecker(); } catch {}
      // Stop switch polling
      try { const { stopSwitchPolling } = require('./services/switchPollingService'); stopSwitchPolling(); } catch {}
      // Stop NVR polling
      try { const { stopNVRPolling } = require('./jobs/nvrPollingJob'); stopNVRPolling(); } catch {}
      
      // Close HTTP server (stop accepting new connections)
      server.close(async () => {
        try {
          const pool = require('./config/database');
          await pool.end();
          logger.info('Database pool closed');
        } catch {}
        logger.info('Server shut down cleanly');
        process.exit(0);
      });

      // Force exit after 10 seconds if graceful shutdown hangs
      setTimeout(() => {
        logger.error('Forced shutdown — timed out after 10s');
        process.exit(1);
      }, 10000).unref();
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Only start the server when not in test mode
if (process.env.NODE_ENV !== 'test') {
  startServer();
}

module.exports = app;

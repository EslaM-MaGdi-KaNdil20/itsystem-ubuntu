# 🔍 IT System — تقرير فحص شامل ومعمّق
### تاريخ الفحص: 6 مارس 2026
### نطاق الفحص: Backend + Frontend + Database + Security + DevOps + Code Quality

---

## 📌 ملخص تنفيذي

| المعيار | القيمة |
|---------|--------|
| **حجم الكود الكلي** | ~62,600 سطر (25,300 backend + 37,300 frontend) |
| **جداول قاعدة البيانات** | 65 جدول |
| **مسارات API** | 38 route group |
| **صفحات Frontend** | 37 route |
| **Background Jobs** | 8 مهام مجدولة |
| **الاختبارات** | 22 اختبار في 3 ملفات (تغطية ~0.1%) |
| **Stack** | Express 5 + React 19 + PostgreSQL 17/18 + Tailwind CSS |
| **البنية التحتية** | Docker Compose + GitHub Actions CI + Sentry |

### التقييم العام: 7.5/10

النظام شهد **تحسينات جوهرية كبيرة** من الحالة الأولية (كان 6.5/10). تم معالجة معظم المشاكل الأمنية الخطيرة (تشفير، rate limiting، httpOnly cookies، input validation). لكن لا تزال هناك **مشاكل تحتاج معالجة** في جودة الكود والأداء والأمان.

---

## 📊 جدول الملخص — كل المشاكل المكتشفة

| # | المشكلة | الخطورة | الحالة | الملف |
|---|---------|---------|--------|-------|
| 1 | SQL Injection في subscriptionsController (daysFilter) | 🔴 حرج | ❌ مفتوح | `controllers/subscriptionsController.js` |
| 2 | Script Injection في PowerShell scripts المُولّدة | 🔴 حرج | ❌ مفتوح | `controllers/adScriptsHelper.js` |
| 3 | XSS عبر dangerouslySetInnerHTML بدون sanitization | 🟠 عالي | ❌ مفتوح | `components/EmailBroadcast.jsx` |
| 4 | مفيش Graceful Shutdown | 🟠 عالي | ❌ مفتوح | `server.js` |
| 5 | Database Pool بدون حدود (no max, no timeout) | 🟠 عالي | ❌ مفتوح | `config/database.js` |
| 6 | setInterval timers بدون cleanup | 🟠 عالي | ❌ مفتوح | `server.js` |
| 7 | Employees export بدون credentials (auth cookies) | 🟠 عالي | ❌ مفتوح | `components/Employees.jsx` |
| 8 | Password Vault بيفك تشفير كل الباسوردات مرة واحدة | 🟡 متوسط | ❌ مفتوح | `controllers/passwordVaultController.js` |
| 9 | 35 console.log في production code | 🟡 متوسط | ❌ مفتوح | controllers متعددة |
| 10 | JWT بيحمل permissions كاملة (stale) | 🟡 متوسط | ❌ مفتوح | `controllers/authController.js` |
| 11 | CORS بيسمح لكل الشبكة الداخلية | 🟡 متوسط | ❌ مفتوح | `server.js` |
| 12 | .env.example ناقص 6+ متغيرات | 🟡 متوسط | ❌ مفتوح | `.env.example` |
| 13 | 3 ملفات .bak في الفرونت | 🟢 منخفض | ❌ مفتوح | `components/*.bak*` |
| 14 | ملفات dev scripts في production | 🟢 منخفض | ❌ مفتوح | `reset_pwd.js`, `update_admin.js` |
| 15 | Login-Dark.jsx غير مستخدم | 🟢 منخفض | ❌ مفتوح | `components/Login-Dark.jsx` |
| 16 | uploads/ بتتقدم بدون auth | 🟢 منخفض | ❌ مفتوح | `server.js` |
| 17 | CSP معطل بالكامل | 🟢 منخفض | ❌ مفتوح | `server.js` |
| 18 | initDb exports مكرر | 🟢 منخفض | ❌ مفتوح | `config/initDb.js` |
| 19 | React Query مطبق على 2 من 30+ component فقط | 🔵 تحسين | ❌ مفتوح | workspace-wide |
| 20 | React Hook Form مطبق على form واحد فقط | 🔵 تحسين | ❌ مفتوح | workspace-wide |
| 21 | Puppeteer (~400MB) لتوليد PDF | 🔵 تحسين | ❌ مفتوح | `package.json` |

---

## ✅ ما تم إصلاحه (من التقرير السابق)

| المشكلة الأصلية | الحالة | ما تم |
|----------------|--------|-------|
| 🔴 باسوردات plain text في DB | ✅ تم | AES-256-GCM encryption على 7 جداول |
| 🔴 يوزرات افتراضية hard-coded | ✅ تم | حذفهم + شاشة initial setup |
| 🔴 مفيش Rate Limiting | ✅ تم | 15/15min على auth + 200/min عام |
| 🔴 مفيش Security Headers | ✅ تم | Helmet مع 10+ headers |
| 🔴 مفيش Route Guards | ✅ تم | PrivateRoute component |
| 🔴 CSRF مفتوح | ✅ تم | JWT httpOnly cookies + sameSite: lax |
| 🟠 مفيش Pagination | ✅ تم | 8 controllers + 7 components |
| 🟠 ملفات ضخمة | ✅ تم جزئي | استخراج 8 ملفات جديدة |
| 🟠 مفيش Error Boundaries | ✅ تم | ErrorBoundary + Sentry |
| 🟠 مفيش Migrations | ✅ تم | نظام migrate.js + 3 migrations |
| 🟠 مفيش Tests | ✅ تم جزئي | 22 اختبار (API, Auth, Encryption) |
| 🟠 مفيش Transactions | ✅ تم | 11 function في 5 controllers |
| 🟠 مفيش API Versioning | ✅ تم | `/api/v1/` + backward compat |
| 🟠 مفيش API Documentation | ✅ تم | Swagger/OpenAPI — 38 endpoint |
| 🟠 Input Validation ناقصة | ✅ تم | 21 route file |
| 🟡 مفيش Empty States | ✅ تم | EmptyState component |
| 🟡 مفيش Form Validation | ✅ تم جزئي | validate.js + Zod schemas |
| 🟡 مفيش Loading Skeletons | ✅ تم | Skeleton components |
| 🟡 مفيش Debouncing | ✅ تم | useDebounce hook |
| 🟡 Indexes ناقصة | ✅ تم | 36 index |
| 🟡 UNIQUE Constraints ناقصة | ✅ تم | 4 constraints |
| 🟡 Timestamps بدون timezone | ✅ تم | 129 عمود → TIMESTAMPTZ |
| 🟡 مفيش Soft Deletes | ✅ تم | 5 جداول |
| 🟡 مفيش Logging | ✅ تم | Winston + file rotation |

---

## 🔴 المشاكل الحرجة (CRITICAL)

### 1. SQL Injection — subscriptionsController.js

```javascript
// ❌ خطر — daysFilter من req.query بدون sanitization
const daysFilter = req.query.days || 30;
// ...
`WHERE s.end_date <= NOW() + INTERVAL '${daysFilter} days'`
```

**الخطر:** المهاجم يقدر يبعت `?days=1' OR 1=1; DROP TABLE subscriptions; --` ويمسح البيانات.

**ملاحظة:** `activityLogController.js` فيه نفس النمط لكن بيستخدم `parseInt()` — أقل خطورة بس لسه مش parameterized.

**الحل:**
```javascript
const days = parseInt(req.query.days) || 30;
// استخدم parameterized query:
`WHERE s.end_date <= NOW() + INTERVAL '1 day' * $1`, [days]
```

---

### 2. Script Injection — adScriptsHelper.js

```javascript
// ❌ خطر — serverUrl من req.query.server أو req.get('host')
$ServerUrl = "${serverUrl}"
$Token = "${token}"
```

**الخطر:** لو حد بعت `?server="; Remove-Item -Recurse C:\*` → الـ PowerShell script هيتنفذ أوامر خبيثة على أجهزة الموظفين.

**الحل:** Escape أو validate الـ `serverUrl` قبل حقنه في الـ script:
```javascript
const safeUrl = serverUrl.replace(/[^a-zA-Z0-9.:\/\-_]/g, '');
```

---

## 🟠 مشاكل عالية الخطورة (HIGH)

### 3. XSS — EmailBroadcast.jsx

```jsx
dangerouslySetInnerHTML={{ __html: renderPreview(body) }}
```

دالة `renderPreview` بتحول `**bold**` لـ `<strong>` و `\n` لـ `<br>` — لكن **مش بتعمل sanitize للـ HTML tags**. لو أدمن كتب `<script>alert('xss')</script>` في الجسم → يتنفذ.

**ملاحظة:** الخطر أقل لأن الـ input من أدمن مش من مستخدم عادي — لكن مبدأ الأمان لازم يتطبق.

**الحل:** استخدم مكتبة `DOMPurify`:
```javascript
import DOMPurify from 'dompurify';
dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(renderPreview(body)) }}
```

---

### 4. مفيش Graceful Shutdown — server.js

السيرفر **مفيش فيه أي handler لـ `SIGTERM` / `SIGINT`**. لما السيرفر يتوقف:
- Connections قاعدة البيانات ما بتتقفلش
- Requests اللي شغالة بتتسيب
- 5+ `setInterval` timers ما بيتمسحوش
- Docker/Kubernetes مش هيعرف يوقف السيرفر بشكل نظيف

**الحل:**
```javascript
async function gracefulShutdown(signal) {
  logger.info(`${signal} received — shutting down...`);
  server.close(() => {
    pool.end();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000); // force exit after 10s
}
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
```

---

### 5. Database Pool بدون حدود — database.js

```javascript
const pool = new Pool({
  idleTimeoutMillis: 0,     // ❌ connections مش بتتقفل أبداً
  connectionTimeoutMillis: 0, // ❌ بيستنى للأبد لو مفيش connection
  // max غير محدد → default 10 — ممكن يكون قليل
});
```

**الخطر:**
- Idle connections بتتراكم ومش بترجع للـ pool
- لو الـ DB وقع → طلبات السيرفر بتتعلق للأبد
- مفيش `pool.on('error')` — errors هتتسرب بدون log

**الحل:**
```javascript
const pool = new Pool({
  max: 20,
  idleTimeoutMillis: 30000,     // 30 ثانية
  connectionTimeoutMillis: 5000, // 5 ثواني
});
pool.on('error', (err) => logger.error('Pool error:', err));
```

---

### 6. Interval Timers بدون Cleanup — server.js

```javascript
setInterval(notificationsCtrl.generate, 60 * 60 * 1000);     // كل ساعة
setInterval(slaCtrl.checkSLABreaches, 5 * 60 * 1000);         // كل 5 دقائق
setInterval(checkComputerIssues, 60 * 60 * 1000);             // كل ساعة
startHealthMonitor();   // كل 15 دقيقة
startHostingAutoSync(); // on startup
```

**5 timers مش متخزنين ومش بيتمسحوا** — بيمنعوا graceful shutdown ولو السيرفر اتعمله restart أثناء execution ممكن يحصل مشاكل.

---

### 7. Employees Export بدون Auth — Employees.jsx

```javascript
// ❌ مفيش credentials: 'include' → auth cookies مش هتتبعت
const response = await fetch(
  `${window.location.protocol}//${window.location.hostname}:3000/api/employees/export/excel`
);
```

**الخطر:** هذا الطلب هيفشل بـ 401 لأن الـ httpOnly cookie مش هتتبعت. الموظفين مش هيقدروا يعملوا export.

**نفس المشكلة في:** `exportToPDF` في نفس الملف.

---

## 🟡 مشاكل متوسطة الخطورة (MEDIUM)

### 8. Password Vault يفك تشفير كل الباسوردات مرة واحدة

```javascript
// getAllPasswords — بيفك تشفير كل الباسوردات ويرجعهم كلهم
const passwords = result.rows.map(row => ({
  ...row,
  password_encrypted: decrypt(row.password_encrypted)
}));
```

**الخطر:** لو session مخترقة → كل الباسوردات بتتسرب مرة واحدة.

**الحل:** فك التشفير فقط عند طلب باسورد محدد (`GET /password-vault/:id/reveal`).

---

### 9. 35 console.log في Production Controllers

| الملف | العدد | نوع المعلومات المُسربة |
|-------|-------|----------------------|
| `adController.js` | 7 | Bind DN, password length, SSL config |
| `voipController.js` | 7 | Challenge tokens, sync details |
| `hostingController.js` | 5 | cPanel API calls, email sync details |
| `adComputersController.js` | 5 | Employee assignments, raw request body |
| `ticketsController.js` | 2 | Email notifications |
| `attendanceController.js` | 2 | Raw ZK user data |
| `activityLogController.js` | 1 | Full req.user object |
| Others | 6 | Various operational data |

**الخطر:** معلومات حساسة (bind DN، challenge tokens، user objects) بتظهر في stdout.

**الحل:** استبدلهم كلهم بـ `logger.debug()` أو `logger.info()` حسب الأهمية.

---

### 10. JWT يحمل Permissions كاملة

```javascript
const token = jwt.sign({
  id: user.id,
  role: user.role,
  permissions: user.permissions  // ❌ object كامل في كل request
}, JWT_SECRET, { expiresIn: '24h' });
```

**المشاكل:**
- حجم الـ Token بيزيد → كل request بيحمل permissions
- لو الأدمن غيّر permissions لمستخدم → مش بتتحدث إلا لما يسجل دخول تاني
- Permissions stale لمدة 24 ساعة

**الحل:** خزّن `id` و `role` بس في الـ JWT، وجيب permissions من الـ DB عند الحاجة.

---

### 11. CORS يسمح لكل الشبكة الداخلية

```javascript
if (/^https?:\/\/(10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+)(:\d+)?$/.test(origin))
  return callback(null, true);
```

أي جهاز على `10.x.x.x` أو `192.168.x.x` من أي port يقدر يعمل cross-origin requests. المفروض يكون محدد لـ IPs/ports معينة.

---

### 12. .env.example ناقص متغيرات

متغيرات مستخدمة في الكود بس **مش موثقة في .env.example:**
| المتغير | الملف اللي بيستخدمه |
|---------|---------------------|
| `DB_HOST` | `config/database.js` |
| `DB_PORT` | `config/database.js` |
| `PORT` | `server.js` |
| `ENCRYPTION_KEY` | `utils/encryption.js` |
| `NODE_ENV` | `authController.js` (cookie secure flag) |
| `LOG_LEVEL` | `utils/logger.js` |

---

## 🟢 مشاكل منخفضة الخطورة (LOW)

### 13. ملفات .bak في الـ Frontend
| الملف | السطور |
|-------|--------|
| `Dashboard.jsx.bak2` | 803 |
| `Dashboard.jsx.bak3` | 395 |
| `Layout.jsx.bak3` | 689 |

ملفات backup قديمة — لازم تتمسح.

### 14. Dev Scripts في Production
- `backend/reset_pwd.js` — سكريبت يعيد تعيين الباسورد
- `backend/update_admin.js` — سكريبت يحذف/يعدل الأدمن

### 15. Login-Dark.jsx غير مستخدم
ملف 199 سطر مع ترجمات (`loginDark.*`) موجودة في locale files — لكن الملف **مش imported في أي مكان**.

### 16. Uploads بدون Auth
```javascript
app.use('/uploads', express.static('uploads'));
```
أي حد يقدر يوصل للملفات المرفوعة (صور أفاتار، إلخ) بدون تسجيل دخول.

### 17. Content Security Policy معطل
```javascript
helmet({ contentSecurityPolicy: false });
```

### 18. initDb.js — module.exports مكرر
`module.exports = initDatabase` مكتوب مرتين — الثاني بيعمل override للأول.

---

## 🔵 فرص التحسين (Enhancement Opportunities)

### 19. React Query مطبق على 2/30+ Component

**React Query (`@tanstack/react-query`)** مثبّت ومُعدّ — لكن فقط `ActivityLogs` و `Categories` بيستخدموه.

**كل الباقي** لسه على النمط القديم (`useState` + `useEffect` + `apiGet/fetch`):

| Component | النمط الحالي | محتاج تحويل |
|-----------|-------------|-------------|
| `Tickets.jsx` | useState + useEffect + apiGet | ✅ نعم |
| `Employees.jsx` | useState + useEffect + apiGet | ✅ نعم |
| `Devices.jsx` | useState + useEffect + apiGet + raw fetch | ✅ نعم |
| `Dashboard.jsx` | useState + useEffect + apiGet | ✅ نعم |
| `Tasks.jsx` | useState + useEffect + apiGet | ✅ نعم |
| `UserManagement.jsx` | useState + useEffect + apiGet | ✅ نعم |
| `Maintenance.jsx` | useState + useEffect + apiGet | ✅ نعم |
| `Licenses.jsx` | useState + useEffect + apiGet | ✅ نعم |
| `Departments.jsx` | raw fetch | ✅ نعم |
| `AccessoryStock.jsx` | raw fetch | ✅ نعم |
| `DeviceAssignments.jsx` | raw fetch | ✅ نعم |
| `Attendance.jsx` | useState + useEffect + apiGet | ✅ نعم |
| `Products.jsx` | useState + useEffect + apiGet | ✅ نعم |
| `Subscriptions.jsx` | useState + useEffect + apiGet | ✅ نعم |
| `Servers.jsx` | useState + useEffect + apiGet | ✅ نعم |
| `EmailAccounts.jsx` | useState + useEffect + apiGet | ✅ نعم |
| `ProxmoxMonitor.jsx` | useState + useEffect + apiGet | ✅ نعم |
| `VoIP.jsx` | useState + useEffect + apiGet | ✅ نعم |
| `PasswordVault.jsx` | useState + useEffect + apiGet | ✅ نعم |
| `NetworkIPs.jsx` | useState + useEffect + apiGet | ✅ نعم |
| `ADComputers.jsx` | raw fetch (authFetch) | ✅ نعم |
| `ActiveDirectory.jsx` | raw fetch (authFetch) | ✅ نعم |

**بعض الـ components** كمان بتستخدم `authFetch` helper **غير الـ `apiGet/apiPost`** — يعني فيه 3 أنماط مختلفة للـ API calls في الكود:
1. `apiGet/apiPost` من `utils/api.js` (الأغلبية)
2. `authFetch` inline helper (ADComputers, ActiveDirectory)
3. Raw `fetch()` (Departments, AccessoryStock, DeviceAssignments, Employees export)

---

### 20. React Hook Form مطبق على Form واحد فقط

الـ `CategoryModal` فقط بيستخدم React Hook Form + Zod. باقي الـ forms كلها `useState` + manual onChange handlers.

---

### 21. Puppeteer ثقيل

`puppeteer@24.36.0` (~400MB download + Chromium binary). بيُستخدم في PDF generation.

**بدائل أخف:**
- `@react-pdf/renderer` (للفرونت)
- `pdfkit` (موجود أصلاً! ومستخدم في بعض الـ controllers)

---

## 📁 جرد الملفات الكامل

### Backend (106 ملف)

| المجلد | العدد | المجموع (سطور) |
|--------|-------|----------------|
| **controllers/** | 52 | 17,773 |
| **routes/** | 38 | 1,500+ |
| **config/** | 22 | 1,400+ |
| **middleware/** | 4 | 347 |
| **services/** | 6 | 1,334 |
| **utils/** | 5 | 264 |
| **scripts/** | 5 | 373 |
| **jobs/** | 1 | 214 |
| **__tests__/** | 3 | 120 |
| **migrations/** | 6 | ~200 |
| **server.js** | 1 | 277 |

**أكبر 10 Controllers:**

| الملف | السطور | الوظيفة |
|-------|--------|---------|
| `adController.js` | 972 | Active Directory sync/fetch |
| `adComputersController.js` | 959 | AD computer management |
| `accessoryStockController.js` | 872 | Stock & assignments |
| `devicesController.js` | 759 | Device CRUD + assign/return |
| `ticketsController.js` | 701 | Ticket system |
| `productsController.js` | 628 | Products & inventory |
| `devicesPdfController.js` | 598 | Device reports |
| `assignmentsPdfController.js` | 585 | Assignment reports |
| `employeesPdfController.js` | 560 | Employee reports |
| `serversController.js` | 537 | Server management |

---

### Frontend (73 ملف)

| المجلد | العدد | المجموع (سطور) |
|--------|-------|----------------|
| **components/** | 59 (+3 bak) | ~28,000 |
| **components/ITManagement/** | 11 | ~6,400 |
| **hooks/** | 4 | 151 |
| **utils/** | 2 | 138 |
| **contexts/** | 2 | 73 |
| **locales/** | 2 | 6,630 |

**أكبر 10 Components:**

| الملف | السطور | الوظيفة |
|-------|--------|---------|
| `Servers.jsx` | 1,348 | إدارة السيرفرات |
| `ADComputers.jsx` | 1,218 | أجهزة AD |
| `AccessoryStock.jsx` | 1,202 | المخزون والإكسسوارات |
| `Tickets.jsx` | 1,149 | نظام التذاكر |
| `Products.jsx` | 1,098 | المنتجات |
| `Devices.jsx` | 1,093 | الأجهزة |
| `DeviceAssignments.jsx` | 1,039 | تسليمات الأجهزة |
| `ActiveDirectory.jsx` | 967 | Active Directory |
| `EmailAccounts.jsx` | 849 | حسابات الإيميل |
| `ProxmoxMonitor.jsx` | 845 | مراقبة Proxmox |

---

### قاعدة البيانات (65 جدول)

| المجموعة | الجداول | العدد |
|----------|---------|-------|
| **Core** | users, departments, employees, categories | 4 |
| **Devices** | devices, device_types, device_assignments, maintenance_records, maintenance_types, maintenance_schedules | 6 |
| **Accessories** | accessories, assignment_accessories, accessory_assignments, accessory_stock_movements | 4 |
| **Tickets** | tickets, ticket_comments, sla_policies, sla_breaches | 4 |
| **Tasks** | tasks, task_comments | 2 |
| **Inventory** | products, stock_movements | 2 |
| **IT Infrastructure** | servers, server_health_alerts, server_health_snapshots, network_ips, subscriptions | 5 |
| **Password Vault** | password_vault | 1 |
| **Email** | email_accounts, email_broadcasts | 2 |
| **Guides** | user_guides, guide_steps | 2 |
| **Licenses** | licenses, license_assignments | 2 |
| **Active Directory** | ad_config, ad_users, ad_groups_ous, ad_sync_logs, ad_alert_settings, ad_computers, ad_computers_cache, ad_computer_errors | 8 |
| **Attendance** | attendance_records, zk_devices, zk_employee_map | 3 |
| **VoIP** | voip_config, voip_extensions, voip_sync_logs | 3 |
| **Hosting** | hosting_config, hosting_sync_logs | 2 |
| **Proxmox** | proxmox_config, proxmox_thresholds, proxmox_alerts, proxmox_snapshots | 4 |
| **HR** | offboarding_checklists, offboarding_items, onboarding_templates, onboarding_settings, onboarding_requests | 5 |
| **System** | activity_logs, notifications, it_access_logs, server_remote_access_logs, agent_keys, schema_migrations | 6 |

**ملاحظة هامة:** 9 جداول (`tickets`, `ticket_comments`, `ad_computers`, `ad_computers_cache`, `agent_keys`, `maintenance_types`, `schema_migrations`, `server_health_alerts`, `server_health_snapshots`) **مش موجودة في `init*.js` files** — بيتم إنشاؤها في runtime عن طريق controllers أو migration scripts. لو عملت database جديدة من الصفر، الجداول دي مش هتتعمل إلا لما الـ features المرتبطة بيها تشتغل.

---

### مسارات API (38 route group)

| المسار | الوظيفة | أهم الـ Endpoints |
|--------|---------|-------------------|
| `/auth` | المصادقة | login, logout, profile, change-password, initial-setup |
| `/dashboard` | لوحة القيادة | stats |
| `/employees` | الموظفين | CRUD + import/export |
| `/devices` | الأجهزة | CRUD + assign/return + types + stats + export |
| `/departments` | الأقسام | CRUD + import/export |
| `/tickets` | التذاكر | CRUD + track + stats + assign + status + comments |
| `/tasks` | المهام | CRUD + move + assign + comments |
| `/categories` | الفئات | CRUD |
| `/products` | المنتجات | CRUD + import/export |
| `/inventory` | المخزون | movements + reports |
| `/licenses` | التراخيص | CRUD + assign |
| `/subscriptions` | الاشتراكات | CRUD + stats + export |
| `/servers` | السيرفرات | CRUD + stats + health |
| `/users` | المستخدمين | CRUD + permissions |
| `/notifications` | الإشعارات | list + mark-read + mark-all |
| `/activity-logs` | سجل النشاطات | list + stats |
| `/accessories` | الإكسسوارات | CRUD |
| `/accessory-stock` | المخزون | CRUD + assign/return + movements |
| `/maintenance` | الصيانة | CRUD + types |
| `/maintenance-schedules` | جداول الصيانة | CRUD |
| `/guides` | الأدلة | CRUD + steps + export |
| `/password-vault` | خزنة كلمات المرور | CRUD |
| `/network-ips` | عناوين الشبكة | CRUD |
| `/email-accounts` | حسابات الإيميل | CRUD |
| `/email-broadcast` | البريد الجماعي | send + templates |
| `/sla` | SLA Policies | CRUD + breaches |
| `/ad` | Active Directory | config + sync + fetch |
| `/ad/computers` | AD Computers | fetch + cache + alerts |
| `/agent` | Windows Agent | keys + setup scripts |
| `/attendance` | الحضور | devices + sync + records |
| `/hosting` | الاستضافة | config + sync + domains |
| `/voip` | VoIP/UCM | config + sync + extensions |
| `/proxmox` | Proxmox | config + thresholds + alerts |
| `/offboarding` | انتهاء الخدمة | checklists + items |
| `/onboarding` | ضم الموظفين | templates + requests |
| `/logo` | الشعار | upload + get |
| `/assignments` | التسليمات | export |
| `/pdf` | PDF Reports | generate |

---

### Background Jobs (8 مهام)

| المهمة | التكرار | المصدر |
|--------|---------|--------|
| Notification Generation | كل ساعة | `notificationsController.generate` |
| SLA Breach Checker | كل 5 دقائق | `slaController.checkSLABreaches` |
| AD Computer Issues | كل ساعة | `adComputersController.checkComputerIssues` |
| Server Health Monitor | كل 15 دقيقة | `jobs/healthMonitor.js` |
| Subscription Expiry | on startup (cron) | `services/subscriptionChecker.js` |
| Proxmox Alert Checker | كل 5 دقائق | `services/proxmoxAlertChecker.js` |
| cPanel Hosting Sync | on startup | `services/hostingSyncService.js` |
| Maintenance Schedule Task Creator | on startup | `maintenanceSchedulesController` |

---

### NPM Dependencies

**Backend (22 production + 3 dev):**

| الحزمة | الإصدار | الوظيفة |
|--------|---------|---------|
| express | ^5.2.1 | Web framework |
| pg | ^8.17.2 | PostgreSQL client |
| bcrypt | ^6.0.0 | Password hashing |
| jsonwebtoken | ^9.0.3 | JWT auth |
| cookie-parser | ^1.4.7 | Cookie parsing |
| cors | ^2.8.6 | CORS middleware |
| helmet | ^8.1.0 | Security headers |
| express-rate-limit | ^8.3.0 | Rate limiting |
| dotenv | ^17.2.3 | Environment variables |
| multer | ^2.0.2 | File uploads |
| winston | ^3.19.0 | Logging |
| nodemailer | ^8.0.0 | Email sending |
| pdfkit | ^0.17.2 | PDF generation |
| puppeteer | ^24.36.0 | Browser automation (PDF) |
| exceljs | ^4.4.0 | Excel export |
| xlsx | ^0.18.5 | Excel import |
| ldapjs | ^3.0.7 | AD/LDAP |
| node-cron | ^4.2.1 | Job scheduling |
| node-zklib | ^1.3.0 | ZKTeco attendance |
| swagger-jsdoc | ^6.2.8 | API docs |
| swagger-ui-express | ^5.0.1 | API docs UI |
| @sentry/node | ^10.42.0 | Error monitoring |
| jest | ^30.2.0 | Testing (dev) |
| supertest | ^7.2.2 | HTTP testing (dev) |
| nodemon | ^3.1.11 | Auto-restart (dev) |

**Frontend (14 production + 11 dev):**

| الحزمة | الإصدار | الوظيفة |
|--------|---------|---------|
| react | ^19.2.0 | UI framework |
| react-dom | ^19.2.0 | React DOM |
| react-router-dom | ^7.13.0 | Routing |
| @tanstack/react-query | ^5.90.21 | Server state management |
| react-hook-form | ^7.71.2 | Form management |
| @hookform/resolvers | ^5.2.2 | Form validation resolvers |
| zod | ^4.3.6 | Schema validation |
| framer-motion | ^12.29.2 | Animations |
| recharts | ^3.7.0 | Charts |
| react-hot-toast | ^2.6.0 | Toast notifications |
| react-icons | ^5.5.0 | Icons |
| @hello-pangea/dnd | ^18.0.1 | Drag-and-drop (Tasks) |
| @sentry/react | ^10.42.0 | Error monitoring |
| html2pdf.js | ^0.14.0 | Client-side PDF |
| qrcode.react | ^4.2.0 | QR codes |
| vite (rolldown-vite) | 7.2.5 | Build tool (dev) |
| tailwindcss | ^3.4.19 | CSS framework (dev) |

---

## 📋 خطة العمل المقترحة — بالأولوية

### 🔴 أولوية قصوى (يجب إصلاحها فوراً)
1. **إصلاح SQL Injection** في `subscriptionsController.js` و `activityLogController.js`
2. **إصلاح Script Injection** في `adScriptsHelper.js`
3. **إضافة Graceful Shutdown** في `server.js`

### 🟠 أولوية عالية
4. **إصلاح Database Pool** — إضافة max, idle timeout, error handler
5. **إصلاح Employees export** — إضافة `credentials: 'include'`
6. **إضافة HTML sanitization** لـ `EmailBroadcast.jsx`
7. **تنظيف setInterval timers** — تخزينهم ومسحهم عند shutdown

### 🟡 أولوية متوسطة
8. **استبدال console.log** بـ `logger.debug/info` (35 موقع)
9. **إصلاح Password Vault** — فك تشفير فردي بدل جماعي
10. **تحديث .env.example** — إضافة المتغيرات الناقصة
11. **إصلاح JWT payload** — حذف permissions من الـ token

### 🟢 أولوية منخفضة (تنظيف)
12. **حذف ملفات .bak** — Dashboard.jsx.bak2/bak3, Layout.jsx.bak3
13. **حذف dev scripts** — reset_pwd.js, update_admin.js
14. **حذف Login-Dark.jsx** والترجمات المرتبطة بيه
15. **تقييد CORS** لـ IPs محددة بدل كل الشبكة

### 🔵 تحسينات (اختياري)
16. تحويل باقي الـ components لـ React Query
17. تحويل باقي الـ forms لـ React Hook Form + Zod
18. التخلص من Puppeteer (استخدام pdfkit فقط)
19. زيادة test coverage
20. إضافة Content Security Policy مناسب

---

## 🏗️ معمارية النظام

```
┌─────────────────────────────────────────────────┐
│                    Frontend                       │
│  React 19 + Vite + Tailwind CSS + Framer Motion  │
│  37 Routes │ 59 Components │ React Query (جزئي)  │
│                Port: 5173 (dev)                   │
└──────────────────────┬──────────────────────────┘
                       │ HTTP (credentials: include)
                       ▼
┌─────────────────────────────────────────────────┐
│                    Backend                        │
│  Express 5 + Node.js + JWT httpOnly Cookies      │
│  38 Route Groups │ 52 Controllers │ 8 Jobs       │
│  Helmet │ Rate Limiting │ Winston │ Sentry       │
│                Port: 3000                         │
└──────┬────────┬────────┬────────┬───────────────┘
       │        │        │        │
       ▼        ▼        ▼        ▼
┌──────────┐ ┌──────┐ ┌──────┐ ┌──────────┐
│PostgreSQL│ │ LDAP │ │cPanel│ │Grandstream│
│  65 تاريخ│ │  AD  │ │ API  │ │   UCM    │
│ Port:5432│ │      │ │      │ │  VoIP    │
└──────────┘ └──────┘ └──────┘ └──────────┘
                                     │
                              ┌──────┴──────┐
                              │   Proxmox   │
                              │   ZKTeco    │
                              │  (Attendance)│
                              └─────────────┘
```

---

*تم إنشاء هذا التقرير بتحليل معمّق لكل ملف في النظام. آخر تحديث: 6 مارس 2026.*

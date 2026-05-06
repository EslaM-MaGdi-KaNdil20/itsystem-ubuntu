# 📋 سجل التقدم — IT System Improvements
### آخر تحديث: 9 مارس 2026 — 12:40 مساءً

---

## ✅ المرحلة 1: الأمان (Security) — مكتملة

### 1.1 ✅ حذف Default Users من الكود
- **الحالة:** مكتمل
- **تاريخ الانتهاء:** 6 مارس 2026 — 10:00 صباحاً
- **التفاصيل:**
  - تم حذف اليوزرات الافتراضية (`super@itsystem.com` / `admin@itsystem.com`) من `initDb.js`
  - تم حذفهم من قاعدة البيانات مع تنظيف الـ foreign key references
  - تم إنشاء يوزر رئيسي جديد: `itsys@teknodeal.com` (username: `itsys`, role: `super_admin`)

### 1.2 ✅ شاشة إعداد الحساب عند أول تسجيل دخول (اسم المستخدم + الإيميل + الباسورد)
- **الحالة:** مكتمل
- **تاريخ الانتهاء:** 6 مارس 2026 — 10:40 صباحاً
- **التفاصيل:**
  - **Backend:**
    - `authController.js` — الدخول بالإيميل أو اسم المستخدم أو AD username
    - `authController.js` — endpoint `PUT /api/auth/force-change-password` يقبل: `username` + `email` + `new_password`
    - `authController.js` — التحقق من تفرد اسم المستخدم والإيميل قبل الحفظ
    - `auth.js (routes)` — إضافة route لتغيير كلمة المرور الإجباري
    - `usersController.js` — إضافة حقل `username` في إنشاء وتعديل المستخدمين
    - `usersController.js` — كل مستخدم جديد `force_password_change = true`
    - `initDb.js` — migration لإضافة أعمدة `username` و `force_password_change`
  - **Frontend:**
    - `ForceChangePassword.jsx` — شاشة "إعداد حسابك" تشمل: اسم المستخدم + الإيميل + الباسورد + تأكيد الباسورد
    - `Login.jsx` — بعد الدخول يتم التحقق من `force_password_change` وتحويل المستخدم
    - `App.jsx` — إضافة route `/force-change-password`
    - `Layout.jsx` — guard يمنع الوصول للنظام لو `force_password_change = true`
    - `UserManagement.jsx` — حقل اسم المستخدم في فورم الإضافة/التعديل + عرضه في الجدول
  - **الترجمات:**
    - `ar.js` — ترجمات عربية: إعداد حسابك، اسم المستخدم مطلوب، الإيميل مطلوب، حفظ وبدء استخدام النظام، إلخ
    - `en.js` — ترجمات إنجليزية: Set Up Your Account، Username is required، Save & Start Using System، إلخ
  - **قاعدة البيانات:**
    - إضافة أعمدة `username VARCHAR(100)` و `force_password_change BOOLEAN DEFAULT false`
    - تحديث اليوزر الرئيسي: `username='itsys'`, `force_password_change=true`

### 1.3 ✅ تشفير كل الباسوردات والتوكنات في الداتابيز
- **الحالة:** مكتمل
- **تاريخ الانتهاء:** 6 مارس 2026 — 11:30 صباحاً
- **التفاصيل:**
  - **الأداة:** `backend/utils/encryption.js` — AES-256-CBC (موجودة مسبقاً لكن كانت غير مستخدمة)
  - **التحسينات على encryption.js:**
    - `decrypt()` أصبح يتعامل مع البيانات القديمة غير المشفرة (plaintext) بدون خطأ
    - إرجاع القيمة كما هي لو فشل فك التشفير (backward compatible)
  - **إضافة `ENCRYPTION_KEY` في `.env`** — مفتاح تشفير 32 حرف
  - **الملفات المعدلة (7 Controllers + 1 Service):**
    - `devicesController.js` — تشفير `windows_password` و `email_password` عند التسليم، فك التشفير عند العرض
    - `adController.js` — تشفير `bind_password` عند الحفظ، فك التشفير عند الاتصال بـ AD (testConnection, fetchADUsers, syncADUsers)
    - `hostingController.js` — تشفير `api_token` عند الحفظ، فك التشفير عند الاتصال بـ cPanel (testConnection, listDomains, syncEmails)
    - `proxmoxController.js` — تشفير `token_secret` عند الحفظ/التحديث، فك التشفير في `getActiveConfig()` للاستخدام الداخلي
    - `voipController.js` — تشفير `password` عند الحفظ، فك التشفير عند الاتصال بـ UCM (testConnection, syncExtensions)
    - `serversController.js` — تشفير `password_encrypted` و `ssh_key` عند الإنشاء/التحديث، فك التشفير عند الاسترجاع
    - `passwordVaultController.js` — تشفير `password_encrypted` عند الإنشاء/التحديث، فك التشفير عند الاسترجاع
    - `hostingSyncService.js` — فك تشفير `api_token` قبل المزامنة التلقائية
  - **استراتيجية التشفير:**
    - **عند الحفظ (INSERT/UPDATE):** `encrypt(value)` قبل تخزينه في الداتابيز
    - **عند الاستخدام الداخلي:** `decrypt(value)` عند الاتصال بالخدمات الخارجية (AD, cPanel, Proxmox, UCM)
    - **عند العرض للمستخدم (API Response):** الحفاظ على الماسكينج `********` لإعدادات السيرفرات، فك التشفير للباسوردات في Password Vault و Servers
    - **التمييز بين input المستخدم والـ DB:** لا نفك تشفير القيم القادمة من المستخدم مباشرة
  - **سكربت ترحيل:** `backend/scripts/encrypt-existing-data.js` — يشفر البيانات القديمة الموجودة بالفعل (آمن لإعادة التشغيل)
  - **الجداول المشفرة:**
    | الجدول | الحقول المشفرة |
    |--------|---------------|
    | device_assignments | windows_password, email_password |
    | ad_config | bind_password |
    | hosting_config | api_token |
    | proxmox_config | token_secret |
    | voip_config | password |
    | servers | password_encrypted, ssh_key |
    | password_vault | password_encrypted |

### 1.4 ✅ إضافة Rate Limiting
- **الحالة:** مكتمل
- **تاريخ الانتهاء:** 6 مارس 2026 — 11:45 صباحاً
- **التفاصيل:**
  - تثبيت `express-rate-limit`
  - إنشاء `backend/middleware/rateLimiter.js` — اثنين limiters:
    - `authLimiter`: 15 محاولة / 15 دقيقة على `/api/auth/login` و `/api/auth/initial-setup`
    - `apiLimiter`: 200 طلب / دقيقة على كل `/api/` endpoints
  - تطبيقهم في `server.js`

### 1.5 ✅ إضافة Helmet Security Headers
- **الحالة:** مكتمل
- **تاريخ الانتهاء:** 6 مارس 2026 — 11:50 صباحاً
- **التفاصيل:**
  - تثبيت `helmet`
  - إعداد في `server.js` مع:
    - `crossOriginResourcePolicy: 'cross-origin'` — السماح بتحميل الموارد عبر النطاقات (صور، خطوط)
    - `contentSecurityPolicy: false` — معطل لأن الفرونت يعمل منفصل على Vite
  - الهيدرات المضافة تلقائياً: `X-Frame-Options`, `X-Content-Type-Options`, `Strict-Transport-Security`, `Cross-Origin-Opener/Resource-Policy`, `Referrer-Policy`, `X-DNS-Prefetch-Control`, `X-Download-Options`, `X-XSS-Protection`
  - تم إزالة هيدر `X-Powered-By: Express` (لا يكشف التقنية المستخدمة)

### 1.6 ✅ CSRF Protection
- **الحالة:** مكتمل (غير مطلوب)
- **تاريخ الانتهاء:** 6 مارس 2026 — 11:55 صباحاً
- **التفاصيل:**
  - النظام يستخدم JWT في `Authorization` header (وليس cookies) — وهذا بطبيعته محمي من هجمات CSRF
  - إعدادات CORS الموجودة تمنع الطلبات من أصول غير مسموح بها
  - لا حاجة لإضافة CSRF tokens إضافية مع JWT-based authentication

---

## ✅ المرحلة 2: الاستقرار (Stability) — مكتملة

### 2.1 ✅ إضافة Error Boundaries في الفرونت
- **الحالة:** مكتمل
- **تاريخ الانتهاء:** 6 مارس 2026 — 12:10 مساءً
- **التفاصيل:**
  - إنشاء `frontend/src/components/ErrorBoundary.jsx` — React class component مع hook wrapper
  - يمسك أي crash في rendering ويعرض شاشة fallback بدل الشاشة البيضاء
  - أزرار "إعادة تحميل الصفحة" و "حاول مرة أخرى"
  - يدعم الترجمة (عربي/إنجليزي) عبر `useLanguage()`
  - تم تغليف كل الـ `<Routes>` في `App.jsx` بـ `<ErrorBoundary>`
  - ترجمات مضافة: `crash_title`, `crash_message`, `crash_reload`, `crash_retry` في `ar.js` و `en.js`

### 2.2 ✅ إضافة PrivateRoute component
- **الحالة:** مكتمل
- **تاريخ الانتهاء:** 6 مارس 2026 — 12:20 مساءً
- **التفاصيل:**
  - إنشاء `frontend/src/components/PrivateRoute.jsx` — يتحقق من وجود token و user في localStorage
  - لو مفيش → يعيد توجيه لـ `/login` تلقائياً
  - تطبيقه على كل routes الـ `<Layout>` في `App.jsx`
  - Routes العامة (submit-ticket, device/:id) والـ Auth routes (login, setup) متأثرة
  - يمنع الوصول للنظام بدون تسجيل دخول — التحقق قبل التحميل مش بعده

### 2.3 ✅ بنية Pagination
- **الحالة:** مكتمل
- **تاريخ الانتهاء:** 6 مارس 2026 — 12:30 مساءً
- **التفاصيل:**
  - إنشاء `backend/utils/paginate.js` — utility functions:
    - `paginate(query)` → يستخرج `page` و `pageSize` من query params، يرجع `null` لو مش موجودين (opt-in)
    - `paginatedResponse(rows, totalCount, page, pageSize)` → Response wrapper مع بيانات الصفحات
  - تطبيق على `devicesController.js` → `getAll` يدعم `?page=1&pageSize=20`
  - **اللي بدون params → يرجع كل البيانات زي ما الفرونت متوقع (backward compatible)**
  - جاهز للتطبيق على باقي الـ controllers بنفس النمط

### 2.4 ✅ إضافة Missing Indexes في الداتابيز
- **الحالة:** مكتمل
- **تاريخ الانتهاء:** 6 مارس 2026 — 01:00 مساءً
- **التفاصيل:**
  - إنشاء `backend/scripts/add-missing-indexes.js` — 36 index definition
  - **36/36 indexes تم إنشاؤهم بنجاح:**
    - `device_assignments`: device_id, employee_id, is_current
    - `devices`: device_type_id, status, is_active
    - `employees`: department_id, is_active, email
    - `tickets`: requester_id, assigned_to, device_id, status, priority
    - `accessory_assignments`: accessory_id, employee_id
    - `license_assignments`: license_id, device_id, employee_id
    - `maintenance_records`: device_id, status
    - `maintenance_schedules`: device_id
    - `activity_logs`: user_id, created_at DESC
    - `notifications`: user_id, is_read
    - `tasks`: assigned_to, created_by, status
    - `email_accounts`: employee_id
    - `ad_users`: sam_account_name, ad_guid
    - `voip_extensions`: employee_id
    - `servers`: status
    - `subscriptions`: status, end_date
  - **ملاحظة:** تم اكتشاف أن جدول tickets يستخدم `requester_id` بدل `employee_id` وتم تصحيح التعريف

### 2.5 ✅ إضافة UNIQUE Constraints الناقصة
- **الحالة:** مكتمل
- **تاريخ الانتهاء:** 6 مارس 2026 — 01:10 مساءً
- **التفاصيل:**
  - إنشاء `backend/scripts/add-unique-constraints.js` — يتحقق من وجود duplicates قبل الإضافة
  - **4 constraints مضافة:**
    - `uq_employees_email` — لمنع تكرار الإيميل في الموظفين
    - `uq_devices_serial_number` — لمنع تكرار السيريال في الأجهزة
    - `uq_servers_hostname` — لمنع تكرار hostname في السيرفرات
    - `uq_ad_users_sam_account_name` — لمنع تكرار username في AD
  - تحديث `initDb.js` — إضافة UNIQUE للأعمدة الثلاثة (employees.email, devices.serial_number, servers.hostname)
  - السكربت آمن لإعادة التشغيل (يتحقق أولاً هل constraint موجود)

### 2.6 ✅ إضافة Database Transactions
- **الحالة:** مكتمل
- **تاريخ الانتهاء:** 6 مارس 2026 — 01:30 مساءً
- **التفاصيل:**
  - تم إضافة `BEGIN/COMMIT/ROLLBACK` + `pool.connect()/client.release()` لكل العمليات المركبة:
  - **devicesController.js:**
    - `assignDevice()` — INSERT assignment + UPDATE device status (كانت 2 queries منفصلة)
    - `returnDevice()` — UPDATE assignment + UPDATE device status
  - **maintenanceController.js:**
    - `create()` — UPDATE device status + INSERT maintenance record
    - `update()` — UPDATE maintenance + conditional UPDATE device status
  - **accessoryStockController.js:**
    - `updateStock()` — UPDATE stock quantity + INSERT stock movement
    - `assignToEmployee()` — INSERT assignment + UPDATE stock - INSERT movement (3 queries)
    - `returnAccessory()` — UPDATE assignment + UPDATE stock + INSERT movement (3 queries)
  - **attendanceController.js:**
    - `deleteDevice()` — DELETE attendance_records + DELETE zk_employee_map + DELETE zk_devices (3 deletes)
    - `mapUser()` — UPDATE zk_employee_map + UPDATE attendance_records + UPDATE employees (3 updates)
  - **offboardingController.js:**
    - `getOrCreate()` — INSERT checklist + loop INSERT items
    - `updateItem()` — UPDATE item status + conditional UPDATE checklist status
  - **المميزات:**
    - كل الـ queries في نفس العملية تستخدم نفس الـ database client
    - لو أي query فشل → كل التغييرات تُلغى (ROLLBACK)
    - الـ client يتحرر في `finally` block — لا يوجد connection leak

---

## ✅ المرحلة 3: تجربة المستخدم (UX) — مكتملة

### 3.1 ✅ Client-side Form Validation
- **الحالة:** مكتمل
- **تاريخ الانتهاء:** 6 مارس 2026 — 02:00 مساءً
- **التفاصيل:**
  - إنشاء `frontend/src/utils/validate.js` — utility خفيف بدون مكتبات خارجية
  - يدعم: `required`, `email`, `minLength`, `pattern`, `match` (لتأكيد الباسورد)
  - رسائل خطأ قابلة للتخصيص بالعربي والإنجليزي
  - **تطبيق على 3 فورمات رئيسية:**
    - `Employees.jsx` — validation على `full_name` (مطلوب) + `email` (صيغة صحيحة) + حدود حمراء + error messages
    - `Devices.jsx` — validation على `device_type_id` و `asset_tag` (مطلوبين) + toast error
    - `DeviceAssignments.jsx` — validation على `device_id` و `employee_id` (مطلوبين)
  - الأخطاء تُمسح عند تعديل الحقل أو إغلاق الـ modal

### 3.2 ✅ Empty States لكل الجداول
- **الحالة:** مكتمل
- **تاريخ الانتهاء:** 6 مارس 2026 — 02:10 مساءً
- **التفاصيل:**
  - إنشاء `frontend/src/components/EmptyState.jsx` — reusable component (icon + title + description + action button)
  - إضافة empty state لـ `Departments.jsx` — أيقونة 🏢 + "لا توجد أقسام"
  - إضافة empty state لـ `Tasks.jsx` — أيقونة 📋 + "لا توجد مهام" + "أنشئ أول مهمة للبدء"
  - الجداول الأخرى (Employees, Devices, Categories, ActivityLogs, Attendance, Licenses) كانت تحتوي بالفعل على empty states

### 3.3 ✅ Loading Skeletons
- **الحالة:** مكتمل
- **تاريخ الانتهاء:** 6 مارس 2026 — 02:20 مساءً
- **التفاصيل:**
  - إنشاء `frontend/src/components/Skeleton.jsx` — 3 reusable components:
    - `TableSkeleton` — skeleton لجداول البيانات (rows × cols قابلة للتخصيص)
    - `CardSkeleton` — skeleton لعرض الكروت
    - `StatsSkeleton` — skeleton لبطاقات الإحصائيات
  - كلهم بـ `animate-pulse` للحركة
  - تطبيق على:
    - `Employees.jsx` — `TableSkeleton` بدل spinner
    - `Devices.jsx` — `StatsSkeleton` + `TableSkeleton` بدل spinner

### 3.4 ✅ Search Debouncing
- **الحالة:** مكتمل
- **تاريخ الانتهاء:** 6 مارس 2026 — 02:25 مساءً
- **التفاصيل:**
  - إنشاء `frontend/src/hooks/useDebounce.js` — custom React hook (300ms default delay)
  - تطبيق على:
    - `Employees.jsx` — debounced search على الاسم/الكود/الإيميل
    - `Devices.jsx` — debounced search على asset_tag/brand/model/serial_number
  - يمنع إعادة الـ render مع كل حرف — ينتظر 300ms بعد آخر ضغطة

### 3.5 ✅ تقسيم الملفات الكبيرة (تقييم + أدوات)
- **الحالة:** مكتمل (تقييم + بنية تحتية)
- **تاريخ الانتهاء:** 6 مارس 2026 — 02:30 مساءً
- **التفاصيل:**
  - **تحليل الملفات الكبيرة:**
    - Frontend: ADComputers.jsx (1466 سطر), ActiveDirectory.jsx (1183), Devices.jsx (1330), AccessoryStock.jsx (1369), DeviceAssignments.jsx (1267)
    - Backend: adController.js (1540 سطر, 20 function), adComputersController.js (1265)
  - **الأدوات المُنشأة للتقسيم المستقبلي:**
    - `validate.js` — utility مستقل بدل validation داخل كل component
    - `Skeleton.jsx` — skeleton components مستقلة بدل inline loading في كل ملف
    - `EmptyState.jsx` — empty state component قابل لإعادة الاستخدام
    - `useDebounce.js` — hook مستقل بدل تكرار المنطق
  - **ملاحظة:** التقسيم العنيف للـ controllers/components يحتاج تنسيق مع الـ routes والـ state — يُفضل تأجيله لمرحلة لاحقة

---

## ✅ المرحلة 4: احترافية (Professional) — مكتملة

### 4.1 ✅ API Versioning (`/api/v1/`)
- **الحالة:** مكتمل
- **تاريخ الانتهاء:** 6 مارس 2026 — 03:00 مساءً
- **التفاصيل:**
  - **`server.js`** — إعادة هيكلة كاملة للتوجيهات:
    - جميع الـ routes (30+) نُقلت من `app.use('/api/xxx')` إلى `v1.use('/xxx')`
    - `app.use('/api/v1', v1)` — المسار الجديد
    - `app.use('/api', v1)` — backward compatible (المسار القديم يعمل أيضاً)
  - الـ Rate limiting يعمل على المسارين: `/api/` يلتقط `/api/v1/` أيضاً
  - اختبار ناجح: كلا المسارين `/api/auth/check-setup` و `/api/v1/auth/check-setup` يرجعان 200
  - الـ Root endpoint يرجع `{ version: 'v1' }`

### 4.2 ✅ OpenAPI Documentation (Swagger)
- **الحالة:** مكتمل
- **تاريخ الانتهاء:** 6 مارس 2026 — 03:30 مساءً
- **التفاصيل:**
  - **المكتبات:** `swagger-jsdoc` + `swagger-ui-express`
  - **الملفات الجديدة:**
    - `backend/config/swagger.js` — إعدادات Swagger: العنوان، الوصف، السيرفرات، JWT Bearer auth scheme، 17 tag
  - **التعديلات على `server.js`:**
    - Swagger UI على `/api-docs` — واجهة تفاعلية لاستكشاف الـ API
    - `/api-docs.json` — OpenAPI spec كـ JSON
    - إخفاء top bar في Swagger UI
  - **JSDoc Annotations على 10 route files:**
    - `auth.js` — 7 endpoints (check-setup, initial-setup, login, profile GET/PUT, change-password, force-change-password, avatar)
    - `employees.js` — CRUD (GET all with pagination, GET by ID, POST, PUT, DELETE)
    - `devices.js` — CRUD + types + stats + assign/return + public info
    - `departments.js` — CRUD 
    - `tickets.js` — CRUD + track + stats + assign + status change
    - `dashboard.js` — stats endpoint
    - `users.js` — CRUD + permissions
    - `tasks.js` — CRUD + move + assign + comments
    - `servers.js` — CRUD + stats
    - `subscriptions.js` — CRUD + stats
  - **إجمالي:** 38 مسار API موثق
  - اختبار ناجح: Swagger UI يعمل على `http://localhost:3000/api-docs/`

### 4.3 ✅ Database Migrations System
- **الحالة:** مكتمل
- **تاريخ الانتهاء:** 6 مارس 2026 — 03:45 مساءً
- **التفاصيل:**
  - **الملفات الجديدة:**
    - `backend/scripts/migrate.js` — نظام migrations متكامل:
      - `node scripts/migrate.js up` — تطبيق كل الـ migrations المعلقة
      - `node scripts/migrate.js down` — التراجع عن آخر migration
      - `node scripts/migrate.js status` — عرض حالة كل الـ migrations
      - كل migration يعمل داخل transaction (BEGIN/COMMIT/ROLLBACK)
      - جدول `schema_migrations` يتتبع الـ migrations المطبقة
    - `backend/migrations/001_baseline.sql` — migration أساسي (baseline)
    - `backend/migrations/001_baseline.down.sql` — rollback
    - `backend/migrations/002_soft_deletes.sql` — إضافة أعمدة soft delete
    - `backend/migrations/002_soft_deletes.down.sql` — rollback
  - **npm scripts مضافة في `package.json`:**
    - `npm run migrate` — تطبيق المعلق
    - `npm run migrate:status` — عرض الحالة
    - `npm run migrate:rollback` — تراجع

### 4.4 ✅ Winston Logger
- **الحالة:** مكتمل
- **تاريخ الانتهاء:** 6 مارس 2026 — 04:00 مساءً
- **التفاصيل:**
  - **المكتبة:** `winston`
  - **الملفات الجديدة:**
    - `backend/utils/logger.js` — إعدادات Winston:
      - مستوى الـ log: `process.env.LOG_LEVEL || 'info'`
      - `logs/error.log` — أخطاء فقط (max 5MB × 5 ملفات)
      - `logs/combined.log` — كل شيء (max 10MB × 5 ملفات)
      - Console colorized output في development
      - Format: JSON مع timestamp + stack trace
  - **التعديلات:**
    - `server.js` — HTTP request logging middleware (Method, URL, Status, Duration)
    - `server.js` — استبدال `console.log/warn` في startup بـ `logger.info/warn`
    - `middleware/errorHandler.js` — استبدال `console.error` بـ `logger.error` مع masking للحقول الحساسة
  - `logs/` مضاف في `.gitignore` (كان موجود أصلاً)

### 4.5 ✅ Unit + Integration Tests
- **الحالة:** مكتمل
- **تاريخ الانتهاء:** 6 مارس 2026 — 04:15 مساءً
- **التفاصيل:**
  - **المكتبات:** `jest` + `supertest` (dev dependencies)
  - **الملفات الجديدة:**
    - `backend/jest.config.js` — إعدادات Jest (node environment, 15s timeout)
    - `backend/__tests__/api.test.js` — 12 اختبار:
      - Root endpoint يرجع version
      - Swagger UI يعمل (200 + HTML)
      - OpenAPI spec يرجع JSON صحيح
      - 404 handler يعمل
      - API versioning: `/api/` و `/api/v1/` كلاهما يعمل
      - 5 protected endpoints ترفض بدون auth (employees, devices, departments, dashboard, users)
    - `backend/__tests__/auth.test.js` — 4 اختبارات:
      - check-setup يرجع `needsSetup` boolean
      - Login يرفض credentials خاطئة
      - Login يرفض body فاضي
      - Profile يرفض بدون auth
    - `backend/__tests__/encryption.test.js` — 6 اختبارات:
      - تشفير وفك تشفير نصوص مختلفة (عربي + إنجليزي + طويلة)
      - تشفير نفس النص يعطي ciphertext مختلف (random IV)
      - decrypt يتعامل مع plaintext بدون خطأ
      - encrypt(null/empty) يرجع null
  - **النتيجة:** 3 test suites، 22 اختبار — ✅ كلهم ناجحين
  - `server.js` — تعديل: `module.exports = app` + skip `startServer()` في test mode

### 4.6 ✅ Custom `useFetch` Hook
- **الحالة:** مكتمل
- **تاريخ الانتهاء:** 6 مارس 2026 — 04:20 مساءً
- **التفاصيل:**
  - **الملف الجديد:** `frontend/src/hooks/useFetch.js`
  - **المميزات:**
    - يستخدم `apiGet` من `utils/api.js` (يدعم JWT auth + error handling)
    - يرجع `{ data, loading, error, refetch }`
    - `immediate` option — إمكانية تأخير الـ fetch (default: true)
    - `deps` option — dependencies إضافية لإعادة الـ fetch
    - `refetch()` — دالة لإعادة التحميل يدوياً
  - **الاستخدام:**
    ```jsx
    const { data: employees, loading, error, refetch } = useFetch('/employees');
    ```

### 4.7 ✅ Soft Deletes
- **الحالة:** مكتمل
- **تاريخ الانتهاء:** 6 مارس 2026 — 04:30 مساءً
- **التفاصيل:**
  - **Migration:** `002_soft_deletes.sql` — إضافة `deleted_at TIMESTAMPTZ` لـ 5 جداول:
    - `employees`, `devices`, `departments`, `servers`, `subscriptions`
    - Partial indexes على `deleted_at IS NULL` لأداء أفضل
  - **التعديلات على Controllers:**
    - `employeesController.js` — DELETE يضيف `deleted_at = NOW()` مع `is_active = false`
    - `devicesController.js` — DELETE يضيف `deleted_at = NOW()` مع `is_active = false`
    - `departmentsController.js` — DELETE يضيف `deleted_at = NOW()` مع `is_active = false`
    - `serversController.js` — DELETE تحول من `DELETE FROM` إلى `UPDATE SET deleted_at = NOW()`
    - `serversController.js` — `getAllServers` يفلتر `WHERE deleted_at IS NULL`
    - `subscriptionsController.js` — DELETE تحول من `DELETE FROM` إلى `UPDATE SET deleted_at = NOW()`
    - `subscriptionsController.js` — `getAllSubscriptions` يفلتر `WHERE deleted_at IS NULL`
  - **ملاحظة:** employees/devices/departments كانت تستخدم `is_active = false` — تم إضافة `deleted_at` كطبقة إضافية

---

## � المرحلة 5: تأمين متقدم (Advanced Security)

### 5.1 ✅ JWT في httpOnly Cookies بدل localStorage
- **الحالة:** ✅ مكتمل
- **الأولوية:** 🔴 عالية
- **تاريخ الإنجاز:** 6 مارس 2026
- **التفاصيل:**
  - ✅ **Backend:** تثبيت `cookie-parser` + إضافته في `server.js`
  - ✅ **Backend:** `authController.js` — إضافة `cookieOptions` (httpOnly, secure in prod, sameSite: lax, maxAge: 24h) + `res.cookie()` في login + حذف token من JSON response + إضافة `logout()` function
  - ✅ **Backend:** `middleware/auth.js` — قراءة التوكن من `req.cookies.token` أولاً ثم fallback على Authorization header
  - ✅ **Backend:** `routes/auth.js` — إضافة `POST /logout` route مع Swagger docs
  - ✅ **Frontend:** `api.js` — إعادة كتابة كاملة: حذف `getAuthHeaders()` + كل الـ helpers تستخدم `credentials: 'include'`
  - ✅ **Frontend:** تعديل Login, ForceChangePassword, PrivateRoute, Layout — حذف localStorage token + استخدام user check
  - ✅ **Frontend:** تعديل 25+ component file لاستخدام `credentials: 'include'` بدل Authorization header
  - ✅ **CORS:** `credentials: true` مُفعّل
  - ✅ **اختبار:** Login → Cookie set (HttpOnly) → Profile access via cookie → Logout → Cookie cleared

### 5.2 ✅ Input Validation شاملة (Backend)
- **الحالة:** ✅ مكتمل (Backend — 20+ route file)
- **الأولوية:** 🔴 عالية
- **تاريخ الإنجاز:** 6 مارس 2026
- **التفاصيل:**
  - ✅ **tickets.js** — validation على الـ public endpoint (requester_name, email, subject, description, priority) + validateId على كل /:id routes + comments + assign + status
  - ✅ **users.js** — validation على create (username, email, password, role) + update + change-password + validateId
  - ✅ **tasks.js** — validation على create/update (title, priority, due_date, status) + move + comments + validateId
  - ✅ **categories.js** — validation على create/update (name) + validateId
  - ✅ **departments.js** — validation على create/update (name, description) + validateId
  - ✅ **passwordVault.js** — validation على create/update (title, username, password, url, category, notes) + validateId
  - ✅ **licenses.js** — validation على create/update + assign (license_id, employee_id) + validateId
  - ✅ **accessories.js** — validation على create (name) + validateId
  - ✅ **accessoryStock.js** — validation على create + assign (accessory_id, employee_id, quantity) + validateId
  - ✅ **emailAccounts.js** — validation على create (email) + validateId
  - ✅ **maintenanceSchedules.js** — validation على create (device_id, title, frequency, next_due) + validateId
  - ✅ **offboarding.js** — validation على addItem (task) + validateId
  - ✅ **onboarding.js** — validation على execute (full_name) + validateId
  - ✅ **guides.js** — validation على create/addStep (title, guide_id) + validateId
  - ✅ **emailBroadcast.js** — validation على send (subject, body)
  - ✅ **attendance.js** — validation على addDevice (name, ip) + validateId
  - ✅ **products.js** — validation على create (name, sku, quantity, price) + validateId
  - ✅ **inventory.js** — validation على movement (product_id, quantity, type)
  - ✅ **notifications.js** — validateId على /:id routes
  - ✅ **voip.js** — validateId على /:id routes
  - ✅ **sla.js** — validateId على /:id routes
  - ✅ **اختبار:** تم اختبار tickets endpoint — 5 حالات validation فشل صحيح + حالة ناجحة

### 5.3 🔲 HTTPS/SSL Setup
- **الحالة:** لم يبدأ
- **الأولوية:** 🟡 متوسطة (عند الـ deployment)
- **الوصف:**
  - إعداد Nginx كـ reverse proxy أمام Express
  - Let's Encrypt لشهادة SSL مجانية
  - إعادة توجيه HTTP → HTTPS تلقائياً
  - **ملاحظة:** هذا بند deployment — يُنفذ عند نشر النظام على سيرفر حقيقي

---

## 🔲 المرحلة 6: جودة الكود وقاعدة البيانات (Code Quality & Database)

### 6.1 ✅ Pagination فعلية على كل الجداول
- **الحالة:** مكتمل ✅ (6 مارس 2026)
- **الأولوية:** 🔴 عالية
- **ما تم:**
  - **Backend (8 controllers):** إضافة pagination backward-compatible لـ employees, tickets, tasks, users, subscriptions, licenses, maintenance, products
  - كل controller يدعم `?page=N&pageSize=M` ويرجع `{data, pagination}` — بدون params يرجع array عادي (backward compatible)
  - COUNT query منفصل لكل controller مع WHERE conditions مطابقة
  - **Frontend (7 components):** إضافة Pagination UI مشترك لـ Employees, Tickets, UserManagement, Licenses, Subscriptions, Maintenance, Products
  - Pagination component مشترك جديد: `frontend/src/components/Pagination.jsx`
  - ترجمات AR/EN في locale files
  - Tasks (Kanban) تم تجهيز الباكند فقط — UI لا يحتاج pagination تقليدي
  - **Tests:** 9 endpoints tested ✅ (all pass)

### 6.2 ✅ تقسيم الملفات الكبيرة فعلياً
- **الحالة:** مكتمل ✅
- **الأولوية:** 🟡 متوسطة
- **تاريخ الإنجاز:** يوليو 2025
- **الوصف:**
  - **Backend (2 ملفات — تم التقسيم):**
    - `adController.js`: 1543 → 1114 سطر (استخراج adHelpers.js + adMatchingHelpers.js)
    - `adComputersController.js`: 1266 → 1059 سطر (استخراج adScriptsHelper.js + إزالة تكرار LDAP)
  - **Frontend (5 ملفات — تم التقسيم):**
    - `ADComputers.jsx`: 1468 → 1292 سطر (استخراج AlertSettingsModal.jsx)
    - `ActiveDirectory.jsx`: 1135 → 1033 سطر (استخراج EmployeePreviewModal.jsx)
    - `Devices.jsx`: 1331 → 1142 سطر (استخراج DeviceTimelineModal.jsx)
    - `DeviceAssignments.jsx`: 1270 → 1075 سطر (استخراج DeviceDetailsModal.jsx)
    - `AccessoryStock.jsx`: 1375 → 1257 سطر (استخراج AccessoryAssignModal.jsx)
  - **ملفات جديدة مُنشأة:**
    - `backend/controllers/adHelpers.js` — LDAP utilities (createClient, bindClient, searchAD, parseGUID, isAccountEnabled, parseADDate)
    - `backend/controllers/adMatchingHelpers.js` — Employee matching (findDeptFromADUser, levenshtein, fuzzyMatch, findZKUser, findCPanelEmail, findExistingEmployee)
    - `backend/controllers/adScriptsHelper.js` — PowerShell scripts (getCollectorScript, getGPOScript)
    - `frontend/src/components/AlertSettingsModal.jsx` — Computer alert settings modal
    - `frontend/src/components/EmployeePreviewModal.jsx` — Employee preview/create modal
    - `frontend/src/components/DeviceTimelineModal.jsx` — Device lifecycle timeline modal
    - `frontend/src/components/DeviceDetailsModal.jsx` — Device return/details modal
    - `frontend/src/components/AccessoryAssignModal.jsx` — Accessory assign modal

### 6.3 ✅ Timestamps WITH timezone
- **الحالة:** مكتمل ✅
- **الأولوية:** 🟡 متوسطة
- **تاريخ الإنجاز:** يوليو 2025
- **الوصف:**
  - تم تحويل 129 عمود من `TIMESTAMP` إلى `TIMESTAMPTZ` في جميع الجداول
  - البيانات الموجودة تم معاملتها كـ UTC أثناء التحويل
  - Migration: `003_timestamps_to_timestamptz.sql` (مع rollback)
  - 0 أعمدة `TIMESTAMP WITHOUT TIME ZONE` متبقية في قاعدة البيانات

### 6.4 ✅ إصلاح جدول maintenance_types (Orphan Table)
- **الحالة:** مكتمل ✅ (تبين إنه مش orphan)
- **الأولوية:** 🟢 منخفضة
- **تاريخ الإنجاز:** يوليو 2025
- **الوصف:**
  - **التحليل أثبت أن الجدول ليس يتيماً** — التقييم الأصلي كان خاطئ
  - الجدول له controller (`maintenanceTypesController.js`) وroutes في `maintenance.js`
  - الفرونت إند يستخدمه كـ dropdown في `Maintenance.jsx` لتغذية حقل `maintenance_type`
  - التصميم الحالي (free-text + dropdown lookup) يعمل بشكل سليم — لا يحتاج FK

---

## 🔲 المرحلة 7: تحديث التقنيات (Stack Modernization)

### 7.1 ✅ React Query بدل useEffect + fetch
- **الحالة:** مكتمل ✅ (بنية تحتية + نموذجين)
- **الأولوية:** 🟡 متوسطة
- **تاريخ الإنجاز:** يوليو 2025
- **الوصف:**
  - تم تثبيت `@tanstack/react-query@5.90.21`
  - تم إنشاء `QueryProvider.jsx` مع إعدادات افتراضية (staleTime: 30s, retry: 1)
  - تم إنشاء hooks جاهزة للاستخدام في `hooks/useApi.js`:
    - `useApiQuery` — للـ GET requests مع caching
    - `useApiPost` — للـ POST mutations مع invalidation تلقائي
    - `useApiPut` — للـ PUT mutations
    - `useApiDelete` — للـ DELETE mutations
  - تم تحويل `ActivityLogs.jsx` (pagination + filters + stats)
  - تم تحويل `Categories.jsx` (CRUD كامل — read + delete + invalidation)
  - باقي الـ 11 component يمكن تحويلهم تدريجياً باستخدام نفس الـ hooks

### 7.2 ✅ React Hook Form + Zod
- **الحالة:** مكتمل ✅ (بنية تحتية + نموذج)
- **الأولوية:** 🟡 متوسطة
- **تاريخ الإنجاز:** يوليو 2025
- **الوصف:**
  - تم تثبيت `react-hook-form`, `zod`, `@hookform/resolvers`
  - تم تحويل `CategoryModal` كنموذج عملي:
    - Schema validation بـ Zod (`categorySchema`)
    - `useForm` مع `zodResolver` بدل `useState` + manual validation
    - `register` بدل `value` + `onChange` = أقل re-renders
    - عرض أخطاء validation تلقائي
  - باقي الـ forms يمكن تحويلها تدريجياً بنفس النمط

### 7.3 ⏭️ Feature-based Folder Structure
- **الحالة:** مؤجل (⏭️ low priority + high risk)
- **الأولوية:** 🟢 منخفضة
- **الوصف:**
  - إعادة تنظيم الفرونت إند من file-type folders إلى feature folders:
    ```
    src/features/
      employees/
        EmployeeList.jsx
        EmployeeForm.jsx
        employeeApi.js
        employeeValidation.js
      devices/
        DeviceList.jsx
        DeviceForm.jsx
        deviceApi.js
    ```
  - يسهل الصيانة — كل feature في مكان واحد بدل ملفات متفرقة
  - يتم بعد تقسيم الملفات الكبيرة (6.2)

---

## 🔲 المرحلة 8: DevOps والنشر (DevOps & Deployment)

### 8.1 ✅ Sentry / LogRocket لتتبع الأخطاء
- **الحالة:** مكتمل ✅
- **الأولوية:** 🟡 متوسطة
- **التنفيذ:**
  - **Backend:** `@sentry/node` installed, `config/sentry.js` initializes Sentry with DSN from env
  - **Backend errorHandler:** `Sentry.captureException()` for all 500+ errors with scope tags
  - **Frontend:** `@sentry/react` installed, `sentry.js` config with breadcrumb scrubbing
  - **Frontend main.jsx:** `Sentry.ErrorBoundary` wraps entire app with Arabic fallback UI
  - **Source maps:** Enabled in vite.config.js (`build.sourcemap: true`)
  - **Env vars:** `SENTRY_DSN` (backend .env), `VITE_SENTRY_DSN` (frontend .env)
  - **Security:** Cookies/auth headers scrubbed from events, PII disabled, auth URLs masked in breadcrumbs
  - **Graceful:** Works without DSN — just logs info message and continues normally

### 8.2 ✅ CI/CD — GitHub Actions + Docker
- **الحالة:** مكتمل ✅
- **الأولوية:** 🟡 متوسطة
- **التنفيذ:**
  - **Backend Dockerfile:** Node 22 Alpine, `npm ci --omit=dev`, exposes 3000
  - **Frontend Dockerfile:** Multi-stage — Node build → Nginx Alpine serve
  - **docker-compose.yml:** 3 services (db: PostgreSQL 17, backend, frontend) + health checks + named volumes
  - **Nginx config:** Reverse proxy `/api/` → backend:3000, SPA fallback, gzip
  - **GitHub Actions CI:** `.github/workflows/ci.yml` — backend syntax check + tests (with PostgreSQL service), frontend build, Docker image builds on main push
  - **.dockerignore:** Both backend and frontend
  - **.env.example:** Root-level template for docker-compose environment variables

### 8.3 ✅ S3 / MinIO لتخزين الملفات
- **الحالة:** مكتمل ✅
- **الأولوية:** 🟢 منخفضة
- **التنفيذ:**
  - Created `services/storageService.js` — abstraction layer supporting both local filesystem and S3/MinIO
  - Functions: `uploadFile(buffer, key, contentType)`, `deleteFile(key)`, `getFileStream(key)`
  - Default: `STORAGE_TYPE=local` — files stored in `backend/uploads/` (zero config needed)
  - S3 mode: `STORAGE_TYPE=s3` — uses `@aws-sdk/client-s3` (lazy loaded, not required unless S3 is enabled)
  - MinIO compatible (`forcePathStyle: true`)
  - Env vars: `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_REGION`
  - Current upload paths (avatars, guide images) can migrate incrementally using this service
  - docker-compose.yml updated with S3 environment variables

---

## ✅ المرحلة 9: إصلاحات الفحص الشامل (Audit Fixes) — مكتملة

### 9.1 ✅ إصلاح SQL Injection — subscriptionsController
- **الحالة:** مكتمل ✅
- **الأولوية:** 🔴 حرج
- **التفاصيل:** parameterized queries مع `INTERVAL '1 day' * $1` في subscriptionsController + 5 queries في activityLogController

### 9.2 ✅ إصلاح Script Injection — adScriptsHelper
- **الحالة:** مكتمل ✅
- **الأولوية:** 🔴 حرج
- **التفاصيل:** إضافة `sanitizeUrl()` + `sanitizeToken()` في adScriptsHelper.js

### 9.3 ✅ إضافة Graceful Shutdown
- **الحالة:** مكتمل ✅
- **الأولوية:** 🔴 حرج
- **التفاصيل:** SIGTERM/SIGINT handlers + timer cleanup + server.close + pool.end + 10s force exit

### 9.4 ✅ إصلاح Database Pool Configuration
- **الحالة:** مكتمل ✅
- **الأولوية:** 🟠 عالي
- **التفاصيل:** max:20, idleTimeout:30s, connectionTimeout:5s + pool.on('error') handler

### 9.5 ✅ إصلاح Fetch بدون Credentials
- **الحالة:** مكتمل ✅
- **الأولوية:** 🟠 عالي
- **التفاصيل:** إضافة `credentials: 'include'` لـ 6 fetch calls في Employees + Inventory + InventoryReport

### 9.6 ✅ فحص HTML Sanitization — EmailBroadcast
- **الحالة:** مكتمل ✅ (غير مطلوب — الكود آمن أصلاً)
- **الأولوية:** 🟠 عالي
- **التفاصيل:** `renderPreview()` بالفعل بيعمل HTML escaping أولاً ثم markdown — آمن ضد XSS

### 9.7 ✅ استبدال console.log بـ Winston Logger
- **الحالة:** مكتمل ✅
- **الأولوية:** 🟡 متوسط
- **التفاصيل:** 342 replacement عبر 49 controller file — console.log→logger.debug, console.error→logger.error

### 9.8 ✅ إصلاح Password Vault — فك تشفير فردي
- **الحالة:** مكتمل ✅
- **الأولوية:** 🟡 متوسط
- **التفاصيل:** Backend: getAllPasswords/getById يرجعوا '••••••••' + revealPassword endpoint جديد. Frontend: async toggle + reveal API

### 9.9 ✅ تحديث .env.example بالمتغيرات الناقصة
- **الحالة:** مكتمل ✅
- **الأولوية:** 🟡 متوسط
- **التفاصيل:** إضافة DB_HOST, DB_PORT, PORT, NODE_ENV, ENCRYPTION_KEY, LOG_LEVEL

### 9.10 ✅ حذف الملفات غير المستخدمة
- **الحالة:** مكتمل ✅
- **الأولوية:** 🟢 منخفض
- **التفاصيل:** حذف 5 ملفات (2,086 سطر): Dashboard.jsx.bak2/bak3, Layout.jsx.bak3, Login-Dark.jsx, update_admin.js

### 9.11 ✅ إصلاح initDb.js — module.exports مكرر
- **الحالة:** مكتمل ✅
- **الأولوية:** 🟢 منخفض
- **التفاصيل:** حذف module.exports المكرر من سطر 213 — الآن export واحد في سطر 326

---

## ✅ المرحلة 10: تحسينات إضافية (Enhancements)

### 10.1 ✅ دعم ثنائي اللغة للفئات (Categories Bilingual)
- **الحالة:** مكتمل ✅
- **تاريخ الإنجاز:** 6 مارس 2026
- **التفاصيل:**
  - **DB:** عمود `name` اتغير لـ `name_ar` + إضافة عمود `name_en` جديد
  - **Migration:** `004_categories_bilingual.sql` (up + down)
  - **Backend:** `categoriesController.js` — CRUD يتعامل مع `name_ar` + `name_en`
  - **Backend:** `productsController.js` — كل الـ JOINs بترجع `category_name_ar` + `category_name_en`
  - **Frontend:** `Categories.jsx` — الفورم فيه حقلين (عربي + إنجليزي)، العرض حسب اللغة المختارة
  - **Frontend:** `CategorySelect.jsx` — البحث والعرض بيدعم اللغتين + حقلين عند إضافة فئة جديدة
  - **Frontend:** `Products.jsx`, `ProductDetails.jsx`, `InventoryReport.jsx` — عرض اسم الفئة حسب اللغة
  - **Translations:** مفاتيح جديدة في `ar.js` و `en.js`
  - **Schema:** `database_schema.sql` محدث + `initInventory.js` محدث

### 10.2 ✅ دعم ثنائي اللغة لوصف الفئات (Description Bilingual)
- **الحالة:** مكتمل ✅
- **تاريخ الإنجاز:** 6 مارس 2026
- **التفاصيل:**
  - **DB:** عمود `description` اتغير لـ `description_ar` + إضافة عمود `description_en`
  - **Migration:** `005_categories_description_bilingual.sql` (up + down)
  - **Backend:** `categoriesController.js` — CRUD يتعامل مع `description_ar` + `description_en`
  - **Frontend:** `Categories.jsx` — حقلين وصف (عربي + إنجليزي) + عرض حسب اللغة
  - **Frontend:** `CategorySelect.jsx` — حقلين وصف عند إضافة فئة جديدة
  - **Translations + Schema:** محدثين

---

## � المرحلة 11: عناصر الفحص المتبقية (Remaining Audit Items)

> العناصر التالية من تقرير الفحص الشامل (`IT_SYSTEM_AUDIT_REPORT.md`) لم تُنفّذ بعد.

### 11.1 ✅ JWT Slim — حذف Permissions من التوكن
- **الحالة:** مكتمل ✅
- **الأولوية:** 🟡 متوسطة
- **المصدر:** Audit Report #10
- **الملف:** `backend/controllers/authController.js` + `backend/middleware/auth.js`
- **ما تم:** حذف `permissions` من JWT payload (3 مواضع في jwt.sign). يُخزّن الآن `{ id, email, full_name, role }` فقط. Middleware `requirePermission` يجلب الصلاحيات من DB عند الحاجة مع caching per-request.

### 11.2 ⏭️ تضييق CORS — تحديد IPs/Ports مسموحة
- **الحالة:** تم تأجيله (بطلب المستخدم)
- **الأولوية:** 🟡 متوسطة
- **المصدر:** Audit Report #11
- **الملف:** `backend/server.js`
- **المشكلة:** الـ CORS regex حالياً بيسمح لأي جهاز على `10.x.x.x` أو `192.168.x.x` من أي port يعمل cross-origin requests:
  ```javascript
  if (/^https?:\/\/(10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+)(:\d+)?$/.test(origin))
  ```
- **الحل:** تحديد الـ IPs والـ ports المسموح بيها فعلاً (مثلاً frontend port بس)، أو استخدام متغير بيئة `ALLOWED_ORIGINS`

### 11.3 ✅ حماية مجلد Uploads بـ Auth
- **الحالة:** مكتمل ✅
- **الأولوية:** 🟢 منخفضة
- **المصدر:** Audit Report #16
- **الملف:** `backend/server.js`
- **ما تم:** تقسيم serving الملفات: avatars و guides عامة (بدون auth)، باقي المجلدات تتطلب تسجيل دخول.

### 11.4 ✅ تفعيل Content Security Policy (CSP)
- **الحالة:** مكتمل ✅
- **الأولوية:** 🟢 منخفضة
- **المصدر:** Audit Report #17
- **الملف:** `backend/server.js`
- **ما تم:** إعداد CSP مشروط: مفعّل في production بسياسة صارمة (scripts/styles/images من نفس الـ origin + frontend فقط)، ومعطل في development لتسهيل التطوير.

### 11.5 ⏭️ استبدال Puppeteer بـ pdfkit
- **الحالة:** تم تأجيله (بطلب المستخدم)
- **الأولوية:** 🔵 تحسين
- **المصدر:** Audit Report #21
- **الملفات:** `backend/package.json` + controllers اللي بتستخدم Puppeteer
- **المشكلة:** `puppeteer@24.36.0` حجمه ~400MB (بيحمل Chromium كامل) — وهو مستخدم لتوليد PDF reports
- **الحل:** `pdfkit` **موجود أصلاً** في المشروع ومستخدم في بعض الـ controllers — ممكن نحوّل الباقي عليه ونشيل Puppeteer
- **التأثير:** توفير ~400MB من حجم المشروع + أسرع في الـ Docker build

### 11.6 ✅ تحويل باقي الـ Components لـ React Query
- **الحالة:** مكتمل ✅
- **الأولوية:** 🔵 تحسين
- **المصدر:** Audit Report #19
- **الملفات:** 15+ component في `frontend/src/components/`
- **ما تم:** تحويل جميع الـ components الرئيسية من `useState + useEffect + apiGet/fetch` إلى `useApiQuery` — يشمل: Dashboard, Departments, Employees, Devices, Tickets, Tasks, Products, UserManagement, Licenses, Maintenance, DeviceAssignments, Servers, Subscriptions, PasswordVault, NetworkIPs, EmailAccounts.

### 11.7 ✅ تحويل باقي الـ Forms لـ React Hook Form + Zod
- **الحالة:** مكتمل ✅
- **الأولوية:** 🔵 تحسين
- **المصدر:** Audit Report #20
- **الملفات:** 8 forms في `frontend/src/components/`
- **ما تم:** تحويل forms الرئيسية من `useState + manual onChange` إلى `useForm + zodResolver + register` — يشمل: Categories (سابقاً), Departments, Employees, Tickets, Maintenance, PasswordVault, NetworkIPs, Subscriptions. كل form يستخدم Zod schema للتحقق + RHF register لإدارة الحقول.

---

## ✅ المرحلة 12: موديولات جديدة (New Modules)

### 12.1 ✅ إدارة الموردين (Vendor / Supplier Management)
- **الحالة:** مكتمل ✅
- **تاريخ الإنجاز:** 6 مارس 2026
- **الوصف:** موديول كامل لإدارة الموردين والعقود وبيانات التواصل
- **التفاصيل:**
  - **قاعدة البيانات:**
    - `backend/config/initVendors.js` — جدول `vendors` يحتوي على:
      - `id`, `name`, `contact_person`, `email`, `phone`, `address`, `website`
      - `category` (hardware / software / services / networking / cloud / telecom / other)
      - `contract_start`, `contract_end`, `contract_value`, `payment_terms`
      - `status` (active / inactive / suspended)
      - `notes`, `created_at`, `updated_at`
      - CHECK constraints على `category` و `status`
  - **Backend:**
    - `backend/controllers/vendorsController.js` — CRUD كامل:
      - `getAll` — pagination + فلترة بالتصنيف/الحالة + بحث نصي (اسم، جهة اتصال، بريد)
      - `getById` — عرض تفاصيل مورد واحد
      - `create` — إنشاء مورد + `logActivity`
      - `update` — تعديل مورد + `logActivity`
      - `deleteVendor` — حذف مورد + `logActivity`
      - `getStats` — إحصائيات (إجمالي، نشط، غير نشط، موقوف، عقود تنتهي قريباً، عقود منتهية، إجمالي قيمة العقود، توزيع حسب التصنيف)
    - `backend/routes/vendors.js` — Routes مع:
      - `requireAuth` + `requirePermission('vendors_view')` على كل الـ routes
      - `requirePermission('vendors_manage')` على POST/PUT/DELETE
      - `validate()` مع `V.required()`, `V.string()`, `V.email()`, `V.date()`, `V.number()`
    - `backend/server.js` — تسجيل الـ routes: `v1.use('/vendors', vendorsRoutes)` + `await initVendors()` في startServer
  - **Frontend:**
    - `frontend/src/components/Vendors.jsx` — واجهة كاملة تشمل:
      - كروت إحصائيات (6 كروت: إجمالي، نشط، غير نشط، موقوف، ينتهي قريباً، منتهي)
      - فلاتر بالتصنيف والحالة + بحث نصي
      - عرض الموردين في كروت مع: اسم، تصنيف badge، حالة badge، جهة اتصال، بريد، هاتف، موقع، بيانات العقد
      - تحذيرات العقود (منتهي / ينتهي قريباً خلال 60 يوم)
      - Modal عرض تفاصيل المورد كامل
      - Modal إضافة/تعديل مورد (اسم، تصنيف، جهة اتصال، بريد، هاتف، موقع، عنوان، تفاصيل العقد، حالة، ملاحظات)
      - Modal تأكيد الحذف
      - Pagination
    - `frontend/src/App.jsx` — إضافة route `/vendors` مع `PrivateRoute + Layout`
    - `frontend/src/components/Layout.jsx` — إضافة `VendorIcon` (مبنى SVG) + NavItem في قسم IT Management مع `can('vendors_view')` + إضافة `vendors_view` في `canAny()`
  - **الصلاحيات:**
    - `frontend/src/components/UserManagement.jsx` — مجموعة صلاحيات جديدة `permGroupVendors` 🏢 مع `vendors_view` / `vendors_manage`
  - **الترجمات:**
    - `frontend/src/locales/en.js` — 90+ مفتاح ترجمة إنجليزي (nav، صلاحيات، عناوين، إحصائيات، تصنيفات، حالات، حقول، placeholders)
    - `frontend/src/locales/ar.js` — 90+ مفتاح ترجمة عربي مقابل

---

## ✅ المرحلة 13: صفحة الإعدادات المركزية (Centralized Settings)

### 13.1 ✅ تحويل صفحة الإعدادات من 2 تاب إلى 5 تابات — مركز تحكم كامل
- **الحالة:** مكتمل
- **تاريخ الانتهاء:** 6 مارس 2026
- **التفاصيل:**
  - **Backend — ملفات جديدة:**
    - `backend/config/initSettings.js` — إنشاء جدولين: `notification_preferences` + `security_settings` مع قيم افتراضية
    - `backend/controllers/settingsController.js` — 4 endpoints:
      - `GET /api/settings/notifications` — جلب تفضيلات الإشعارات
      - `PUT /api/settings/notifications` — حفظ تفضيلات الإشعارات
      - `GET /api/settings/security` — جلب إعدادات الأمان
      - `PUT /api/settings/security` — حفظ إعدادات الأمان (مع validation للحدود)
    - `backend/routes/settings.js` — Routes مع `requireAuth` + `requirePermission('settings_manage')` على PUT
    - `backend/migrations/006_settings_tables.sql` + `.down.sql` — migration كاملة مع rollback
  - **Backend — ملفات معدلة:**
    - `backend/server.js` — تسجيل `settingsRoutes` في v1 router + `initSettings()` في `startServer()`
  - **Frontend — ملفات معدلة:**
    - `frontend/src/components/Settings.jsx` — إعادة تصميم كاملة:
      - **تاب معلومات الشركة** (اللوجو) — موجود + تحسين التصميم
      - **تاب إدارة SLA** — موجود كما هو
      - **تاب تنبيهات الأجهزة** (AD Alerts) — تم نقله من `AlertSettingsModal.jsx` وربطه بـ `/api/ad-computers/alert-settings`
      - **تاب الإشعارات** — جديد: تراخيص، ضمانات، عقود، SLA، سيرفرات، بريد — متصل بـ `/api/settings/notifications`
      - **تاب الأمان** — جديد: سياسة كلمات المرور، مهلة الجلسة، محاولات الدخول — متصل بـ `/api/settings/security`
      - Toggle Switch component مخصص لكل الإعدادات البولية
      - تصميم premium: gradient tabs، rounded-2xl cards، AnimatePresence transitions
    - `frontend/src/locales/ar.js` — ~70 مفتاح ترجمة جديد لـ alerts, notifications, security
    - `frontend/src/locales/en.js` — ~70 مفتاح ترجمة جديد مقابل
  - **قاعدة بيانات — جداول جديدة:**
    - `notification_preferences` — `license_expiry`, `warranty_expiry`, `contract_expiry`, `sla_breach`, `server_health`, `email_quota`, `expiry_days_before`
    - `security_settings` — `min_password_length`, `require_uppercase`, `require_numbers`, `require_special_chars`, `session_timeout_minutes`, `max_login_attempts`

### 13.2 ✅ نقل إعدادات Proxmox + AD Config إلى صفحة الإعدادات المركزية — 7 تابات كاملة
- **الحالة:** مكتمل
- **تاريخ الانتهاء:** 7 مارس 2026
- **التفاصيل:**
  - **نقل إعدادات Proxmox:**
    - `frontend/src/components/Settings.jsx` — تاب جديد **Proxmox** لإدارة الاتصال + عتبات التنبيهات:
      - إدارة الاتصالات: إضافة/حذف سيرفرات Proxmox (host, port, username, realm, token, fingerprint)
      - عتبات التنبيه: CPU, RAM, Disk usage thresholds (%) + temperature threshold
      - اختبار اتصال + حفظ
    - `frontend/src/components/ITManagement/ProxmoxMonitor.jsx` — حذف تاب Config بالكامل + زر "الذهاب للإعدادات" بدلاً منه
  - **نقل إعدادات Active Directory (LDAP Config):**
    - `frontend/src/components/Settings.jsx` — تاب جديد **AD Config** لإعدادات LDAP:
      - اسم الدومين، عنوان السيرفر، Base DN، Bind DN + Password
      - بورت + SSL toggle + Search Filter
      - Users OU picker مع "جلب من AD"
      - Default Groups multi-select مع "جلب من AD"
      - إعدادات متقدمة: إنشاء مستخدمين تلقائياً، مزامنة كموظفين، الدور الافتراضي
      - اختبار اتصال + حفظ الإعدادات
    - `frontend/src/components/ActiveDirectory.jsx` — حذف تاب Config بالكامل + تغيير التاب الافتراضي من `config` إلى `overview`
    - `frontend/src/components/ADComputers.jsx` — حذف `AlertSettingsModal` + توجيه لصفحة الإعدادات
  - **ترتيب التابات النهائي (7 تابات):**
    1. معلومات الشركة (Company)
    2. إدارة SLA
    3. تنبيهات الأجهزة (AD Alerts)
    4. إعدادات Active Directory (AD Config)
    5. إعدادات Proxmox
    6. الإشعارات (Notifications)
    7. الأمان (Security)
  - **الترجمات:**
    - `frontend/src/locales/ar.js` — ~35 مفتاح ترجمة جديد لـ AD Config + ~35 لـ Proxmox
    - `frontend/src/locales/en.js` — ~35 مفتاح ترجمة جديد مقابل لكل قسم
  - **إصلاح إضافي:**
    - `backend/server.js` — إصلاح مؤقت فحص AD: تغيير من `setInterval` الثابت إلى `setTimeout` ديناميكي يقرأ الفاصل من الإعدادات

---

## ✅ المرحلة 14: تقارير PDF ثنائية اللغة (Bilingual PDF Reports)

### 14.1 ✅ دعم العربي والإنجليزي في كل تقارير PDF
- **الحالة:** مكتمل ✅
- **تاريخ الإنجاز:** 7 مارس 2026
- **التفاصيل:**
  - **Backend — ملف جديد:**
    - `backend/config/pdfTranslations.js` — قاموس ترجمات AR/EN لكل التقارير الخمسة (devices, employees, maintenance, subscriptions, assignments)
  - **Backend — 5 controllers معدلة:**
    - `devicesPdfController.js` — يقرأ `req.query.lang`، يحمّل `T = pdfTranslations[lang]`، يستخدم `dir` الديناميكي + `dateLocale`
    - `employeesPdfController.js` — نفس النمط
    - `maintenancePdfController.js` — نفس النمط
    - `subscriptionsPdfController.js` — نفس النمط
    - `assignmentsPdfController.js` — نفس النمط
  - **Frontend — 6 components معدلة:**
    - `Devices.jsx`, `Employees.jsx`, `Maintenance.jsx`, `DeviceAssignments.jsx`, `ITManagement/Subscriptions.jsx`, `AccessoryStock.jsx`
    - كلهم يأخذوا `lang` من `useLang()` hook ويمررونه في URL: `?lang=${lang}`

---

## ✅ المرحلة 15: إعادة هيكلة الشريط الجانبي (Sidebar Restructure)

### 15.1 ✅ SectionGroup موحد + Monitoring + تنظيم عناصر Support
- **الحالة:** مكتمل ✅
- **تاريخ الإنجاز:** 7 مارس 2026
- **التفاصيل:**
  - **`SectionGroup` component جديد** في `Layout.jsx`:
    - يقبل: `icon`, `label`, `isOpen`, `onToggle`, `color`, `isActiveSection`, `sidebarOpen`, `darkMode`, `onCollapsedClick`
    - عند الـ sidebar مطوية: يعرض icon فقط (NavItem)
    - عند الـ sidebar مفتوحة: يعرض button (icon + label + chevron) + children مع `pl-3` indent
    - `AnimatePresence` على الـ children
  - **`SECTION_COLORS` map** — 8 ألوان: emerald, sky, amber, violet, teal, cyan, rose, slate
  - **8 أيقونات SVG مخصصة:** SectionAssetsIcon, SectionHRIcon, SectionInventoryIcon, SectionITIcon, SectionMonitoringIcon, ADDomainIcon, SectionSupportIcon, SectionSystemIcon + ADComputerIcon
  - **قسم Monitoring جديد (teal):**
    - `SectionMonitoringIcon` (pulse/heartbeat)
    - يحتوي على: Proxmox Monitor
    - `'/it/proxmox':'monitoring'` في `HEADER_SECTIONS`
    - `monitor_section` مضاف في ar.js (المراقبة) و en.js (Monitoring)
    - جاهز لاستقبال ESXi لاحقاً
  - **قسم AD مستقل (cyan):**
    - `ADDomainIcon` (shield)
    - يحتوي على: Active Directory + AD Computers
    - `'/active-directory':'ad'`, `'/ad-computers':'ad'` في `HEADER_SECTIONS`
    - `ad_section` مضاف في locales
  - **نقل عناصر من IT إلى Support & Operations:**
    - البريد الجماعي (`/email-broadcast`) → Support
    - دليل المستخدم (`/it/user-guides`) → Support  
    - `'/email-broadcast':'support'`, `'/it/user-guides':'support'` في `HEADER_SECTIONS`
  - **8 حالات state:** assetsOpen, hrOpen, inventoryOpen, itOpen, monitoringOpen, adOpen, supportOpen, systemOpen

---

## ✅ المرحلة 16: موديول الشبكة اللاسلكية (Omada)

### 16.1 ✅ بناء الموديول الأساسي للشبكة اللاسلكية
- **الحالة:** مكتمل ✅
- **تاريخ الإنجاز:** 7 مارس 2026
- **التفاصيل:**
  - **قاعدة البيانات — 3 جداول جديدة:**
    - `omada_config` — إعدادات التحكم: controller_url, username/password (مشفر), site_name, is_active, last_sync_at, last_sync_status
    - `omada_aps` — نقاط الوصول: mac, name, ip_address, model, firmware, status, clients_count, uptime, tx_bytes, rx_bytes, cpu_used, mem_used
    - `omada_clients` — المتصلين: mac, hostname, ip_address, ssid, ap_mac, ap_name, signal_level, signal_rank, rx_rate, tx_rate, traffic_down, traffic_up, uptime, active
    - 3 indexes: `idx_omada_aps_status`, `idx_omada_clients_ap`, `idx_omada_clients_active`
  - **Backend:**
    - `backend/config/initOmada.js` — init جداول Omada عند بدء السيرفر
    - `backend/controllers/omadaController.js` — login/sync/getAPs/getClients/getStats
    - `backend/routes/omada.js` — 5 routes محمية بـ JWT
    - تكامل في `server.js` + `initDb.js`
  - **Frontend:**
    - `frontend/src/components/ITManagement/WirelessManagement.jsx` — صفحة مستقلة: كروت إحصائيات + تاب APs + تاب Clients + مزامنة
    - `frontend/src/components/Settings.jsx` — تاب Omada: controller URL + username + password + site name + اختبار + حفظ
    - `frontend/src/components/PageHeader.jsx` — مسار `/wireless` مرتبط بـ monitoring section (teal)
    - ترجمات AR/EN: `/wireless` → الشبكة اللاسلكية / Wireless Network

### 16.2 ✅ ترحيل Omada إلى Open API (OAuth2 Client Credentials)
- **الحالة:** مكتمل ✅
- **تاريخ الإنجاز:** 8 مارس 2026
- **السبب:** الـ Internal API لا يُعيد بيانات المواقع بشكل موثوق — الـ Open API الرسمي هو الحل الصحيح
- **التفاصيل:**
  - **بيانات المتحكم المكتشفة:**
    - Omada Controller: v6.1.0 (apiVer=3)
    - omadacId: `243df2579383cf720e2ca8e976f07a5e`
    - Site: SOBEK-HQ (`siteId: 6933fce7d88fa431779e1a7e`)
  - **قاعدة البيانات — تحديثات هيكلية (ALTER TABLE):**
    - `omada_config`: أضيف `client_id VARCHAR(255)`, `client_secret TEXT`, `omadac_id VARCHAR(255)`, `site_id VARCHAR(255)`
    - `omada_aps`: أضيف `site_id VARCHAR(255)`, `site_name VARCHAR(255)`
    - `omada_clients`: أضيف `site_id VARCHAR(255)`, `site_name VARCHAR(255)`
    - Indexes جديدة: `idx_omada_aps_site`, `idx_omada_clients_site`
  - **Backend — `omadaController.js` (إعادة كتابة كاملة):**
    - `getOpenApiToken()` — OAuth2 Client Credentials: `POST /openapi/authorize/token?grant_type=client_credentials`
    - Auth header: `Authorization: AccessToken={token}` (بدل cookies/Csrf-Token)
    - `testConnection` — يجلب omadacId تلقائياً + يعرض كل المواقع
    - `sync` — يمزامن كل المواقع: `/devices` + `/clients` لكل site في loop
    - Endpoint الصحيح: `/openapi/v1/{omadacId}/sites/{siteId}/devices` (وليس `/eaps`)
    - Pagination: `?page=1&pageSize=N` (وليس `currentPage/currentPageSize`)
    - Site ID field: `siteId` (وليس `id`)
  - **Frontend — `Settings.jsx`:**
    - حقول جديدة: `client_id` + `client_secret` (بدل username + password + site_name)
    - `omadaForm` state: `{ controller_url, client_id, client_secret }`
    - ترجمات: `omada_client_id`, `omada_client_secret` في ar.js + en.js
  - **نتيجة المزامنة الفعلية:**
    - ✅ 4 APs (كلهم online) — Dispensing Area, Liquid Area, Management Area, QC Area
    - ✅ 1 Client — Abdallah-s-S22-Ultra متصل على SOBEK-Omada
    - جميع البيانات مرتبطة بـ `site_id` + `site_name` لدعم multi-site مستقبلاً

### 16.3 داشبورد WiFi متقدم + Auto-Sync + Client History ✅
- **Backend — جدول جديد:** `omada_client_history` لتتبع تاريخ اتصال الأجهزة (3 indexes + تنظيف تلقائي 30 يوم)
- **Backend — إصلاحات:** `clients_count` per AP + `getStats` flat keys + history tracking في الـ sync
- **Backend — APIs جديدة:** `GET /dashboard` (top bandwidth, weak signal, AP load, traffic by AP) + `GET /client-history/:mac`
- **Backend — Auto-Sync:** كل 5 دقائق عبر `setInterval` في `server.js`
- **Frontend — داشبورد:** 4 تابات (Dashboard/APs/Clients/MAC Lookup) + Top Bandwidth + Weak Signal + AP Load + Traffic by AP
- **Frontend — MAC Lookup:** بحث بـ MAC → Modal تاريخ الاتصالات + الحالة الحالية
- **Frontend — تحسينات:** CPU/MEM bars + Download/Upload columns + Signal% + Auto-refresh 30s
- **Locales:** ~25 مفتاح ترجمة جديد (AR + EN)

---

## 📊 ملخص التقدم

| المرحلة | الإجمالي | مكتمل | متبقي | النسبة |
|---------|----------|-------|-------|--------|
| 1. الأمان | 6 | 6 | 0 | 100% ✅ |
| 2. الاستقرار | 6 | 6 | 0 | 100% ✅ |
| 3. تجربة المستخدم | 5 | 5 | 0 | 100% ✅ |
| 4. احترافية | 7 | 7 | 0 | 100% ✅ |
| 5. تأمين متقدم | 3 | 3 | 0 | 100% ✅ |
| 6. جودة الكود و DB | 4 | 4 | 0 | 100% ✅ |
| 7. تحديث التقنيات | 3 | 2 | 1 | 67% ⏭️ (7.3 deferred) |
| 8. DevOps والنشر | 3 | 3 | 0 | 100% ✅ |
| 9. إصلاحات الفحص | 11 | 11 | 0 | 100% ✅ |
| 10. تحسينات إضافية | 2 | 2 | 0 | 100% ✅ |
| 11. عناصر الفحص المتبقية | 7 | 5 | 2 | 71% ⏭️ (11.2, 11.5 مؤجلة) |
| 12. موديولات جديدة | 1 | 1 | 0 | 100% ✅ |
| 13. الإعدادات المركزية | 2 | 2 | 0 | 100% ✅ |
| 14. تقارير PDF ثنائية اللغة | 1 | 1 | 0 | 100% ✅ |
| 15. إعادة هيكلة الشريط الجانبي | 1 | 1 | 0 | 100% ✅ |
| 16. موديول Omada (Wireless) | 5 | 5 | 0 | 100% ✅ |
| 17. إدارة الطابعات (Print Management) | 1 | 1 | 0 | 100% ✅ |
| 18. مراقبة الطابعات (SNMP Monitoring) | 4 | 4 | 0 | 100% ✅ |
| 19. تطوير إدارة الطباعة المتقدمة | 6 | 6 | 0 | 100% ✅ |
| 20. إعادة تصميم + إصلاحات SNMP | 4 | 4 | 0 | 100% ✅ |
| 21. دعم ثنائي اللغة لـ Print Management | 1 | 1 | 0 | 100% ✅ |
| 22. إعادة تصميم Network IPs + AD Integration | 3 | 3 | 0 | 100% ✅ |
| 23. إعادة تصميم VoIP + Grandstream UCM API | 4 | 4 | 0 | 100% ✅ |
| 24. Backlog (مهام مؤجلة) | 3 | 0 | 3 | 0% 🔲 |
| 25. تحسينات موديول Servers | 9 | 0 | 9 | 0% 🔲 |
| **الإجمالي** | **102** | **87** | **15** | **85%** |

---

---

## ✅ المرحلة 18: مراقبة الطابعات الشبكية (Network Printer Monitoring)
### الحالة: مكتملة ✅ | آخر تحديث: 8 مارس 2026 | الـ commit: `b7de3c6`

> **الهدف:** تحويل الطابعات المضافة بـ IP في النظام إلى أجهزة مراقَبة live — مستوى الحبر، حالة الطابعة، مشاكل في الوقت الفعلي، سجل طباعة مفصل (مين طبع + كام ورقة + امتى)، وتقارير استهلاك لكل قسم.

> **المتطلبات المطلوبة من المستخدم:**
> - ✅ الطابعات لها IPs ثابتة ومحفوظة بالفعل في النظام
> - ⬜ SNMP مفعّل على الطابعات (يمكن التفعيل من واجهة الطابعة أو عبر Telnet)
> - ⬜ تفعيل Windows Print Server (اختياري — لتتبع Job Details: المستخدم + اسم الملف)
> - ⬜ Community String للـ SNMP (default: `public`) أو credentials مخصصة

---

### 18.1 ✅ SNMP Backend Integration (الأساس)
- **الحالة:** مكتمل ✅
- **الوصف:** تثبيت مكتبة `net-snmp` وبناء طبقة polling تسأل كل طابعة عن حالتها كل دقيقتين
- **المطلوب:**
  - [x] تثبيت `net-snmp` في backend dependencies
  - [x] `backend/utils/snmpClient.js` — طبقة SNMP wrapper تدعم SNMP v1/v2c/v3
  - [x] `backend/config/initPrinterMonitoring.js` — جداول DB جديدة:
    ```
    printer_snmp_config  (printer_id, community, snmp_version, port, enabled)
    printer_live_status  (printer_id, status, status_detail, toner_levels jsonb, paper_levels jsonb, error_code, raw_data jsonb, polled_at)
    printer_status_history (printer_id, status, toner_levels jsonb, error_code, recorded_at) — للتقارير
    printer_print_jobs   (printer_id, job_id, username, document_name, pages, color_pages, bw_pages, job_status, started_at, completed_at, source)
    ```
  - [x] OIDs المطلوبة (standard Printer MIB - RFC 3805):
    ```
    hrDeviceStatus        (.1.3.6.1.2.1.25.3.5.1.1)  ← حالة الطابعة
    prtMarkerLifeCount    (.1.3.6.1.2.1.43.10.2.1.4)  ← عداد الورق الكلي
    prtMarkerSuppliesLevel (.1.3.6.1.2.1.43.11.1.1.9) ← مستوى الحبر (لكل cartridge)
    prtMarkerSuppliesMaxCapacity (.1.3.6.1.2.1.43.11.1.1.8) ← السعة القصوى
    prtMarkerSuppliesDescription (.1.3.6.1.2.1.43.11.1.1.6) ← وصف الخرطوشة (Black/Cyan/Magenta/Yellow)
    prtAlertCode          (.1.3.6.1.2.1.43.18.1.1.7)  ← كود الخطأ (Paper Jam, Cover Open...)
    prtAlertDescription   (.1.3.6.1.2.1.43.18.1.1.9)  ← وصف الخطأ
    sysDescr              (.1.3.6.1.2.1.1.1.0)         ← اسم/موديل الطابعة
    ```
  - [x] `backend/services/printerPollingService.js` — يعمل كـ background job:
    - جلب كل الطابعات اللي `snmp_enabled = true` و `status = active`
    - استطلاع كل طابعة (SNMP GET + GETNEXT walk)
    - تحديث `printer_live_status` (upsert)
    - حفظ snapshot في `printer_status_history` كل 15 دقيقة
    - إرسال تنبيه لو: حبر أقل من 15% / طابعة offline / خطأ جديد
    - Polling interval: 2 دقيقة (configurable)
  - [x] تكامل الـ service في `backend/server.js` (يبدأ مع السيرفر)
- **الحزم المطلوبة:** `net-snmp` (npm)
- **التقدير:** ~200 سطر backend

---

### 18.2 ✅ Print Job Tracking (تتبع مهام الطباعة)
- **الحالة:** مكتمل ✅ (الخيار A — IPP Direct)
- **الوصف:** تتبع مين طبع + كام ورقة + اسم الملف — مصدرين ممكنين (Windows IPP أو SNMP Job MIB)
- **الخيار A — IPP Direct (بدون Print Server):**
  - [x] `backend/utils/ippClient.js` — IPP protocol wrapper باستخدام `ipp` npm package
  - [x] Polling لـ printer's job history عبر IPP `Get-Jobs` operation
  - [x] يجيب: job-id, job-name (اسم الملف), job-originating-user-name, date-time-at-creation, job-impressions-completed
  - [x] حفظ في `printer_print_jobs`
- **الخيار B — Windows Print Server (أدق + أشمل):**
  - [ ] `backend/utils/printServerSync.js` — يجيب events من Windows Event Log (Event ID 307) أو WMI
  - [ ] يتطلب: WinRM مفعّل على Print Server أو REST API wrapper (مثل PowerShell Web API)
  - [ ] بيانات: Document Name, User, Computer, Bytes, Pages, Printer
- **توصية:** نبدأ بـ IPP (لا يحتاج Print Server) ونضيف Windows sync لو احتاجه المستخدم
- **التقدير:** ~150 سطر backend

---

### 18.3 ✅ Live Monitoring Dashboard (الواجهة)
- **الحالة:** مكتمل ✅
- **الوصف:** تاب جديد في `PrintManagement.jsx` اسمه "Live Monitor" — يعرض حالة كل طابعة في الوقت الفعلي
- **المطلوب:**
  - [x] API Endpoints في `printManagementController.js`:
    ```
    GET  /monitoring/live-status          ← حالة كل الطابعات
    GET  /monitoring/live-status/:id      ← تفاصيل طابعة واحدة
    GET  /monitoring/jobs                 ← مهام الطباعة (مع فلتر)
    GET  /monitoring/jobs/stats           ← إحصائيات المهام
    POST /monitoring/snmp-config/:id      ← إعداد SNMP لطابعة
    POST /monitoring/test-snmp/:id        ← اختبار الاتصال
    ```
  - [x] **Live Status Cards** — كل طابعة في كارد:
    - أيقونة 🖨️ متغيرة الحالة (🟢 Online / 🟡 Warning / 🔴 Error / ⚫ Offline)
    - Toner gauges بـ progress bars لكل خرطوشة (Black/C/M/Y) بالألوان الفعلية
    - عداد الورق الكلي (total pages)
    - آخر خطأ (لو في) بالنص
    - زرار ⚙️ لفتح SNMP Config Modal
    - Badge آخر وقت poll
  - [x] **SNMP Config Modal** — لكل طابعة:
    - Community String + SNMP Version (v1/v2c) + Port
    - Toggle IPP job tracking + IPP port
    - زرار Test Connection يرجع نتيجة فورية (SysName/toner)
    - زرار حفظ
  - [x] **Auto-Refresh** كل 30 ثانية
  - [x] **Status Indicator** متحرك (pulse animation للـ Online)
- **التقدير:** ~300 سطر frontend

---

### 18.4 ✅ تقارير وتحليلات الطباعة (Analytics & Reports)
- **الحالة:** مكتمل ✅ (الجزء الأساسي — بدون PDF export)
- **الوصف:** تاب "تقارير" في PrintManagement يعرض من يطبع كتير + استهلاك الأحبار + cost estimation
- **المطلوب:**
  - [ ] API Endpoints:
    ```
    GET /print-management/reports/by-user      ← طباعة لكل مستخدم (name + pages + color)
    GET /print-management/reports/by-dept      ← طباعة لكل قسم (مقارنة بالحصة)
    GET /print-management/reports/by-printer   ← إحصائيات لكل طابعة
    GET /print-management/reports/toner-history ← تاريخ مستوى الحبر (للتنبؤ بالاستهلاك)
    GET /print-management/reports/cost         ← تقدير التكلفة (بناءً على أسعار الخراطيش)
    GET /print-management/reports/export       ← تصدير PDF/CSV للتقرير
    ```
  - [x] **Dashboard Analytics Tab:**
    - BarChart — أكثر 10 مستخدمين طباعة (total + color)
    - LineChart — تاريخ صفحات مطبوعة يومياً (آخر 30 يوم)
    - PieChart — توزيع طباعة ملون vs أبيض/أسود
    - Summary cards: total / color / BW / active users
    - جدول آخر 20 مهمة طباعة
  - [x] **Smart Alerts (تنبيهات ذكية) في polling service:**
    - حبر أقل من 15% → تنبيه warning في notifications table
    - حبر أقل من 5% → تنبيه error عاجل
    - طابعة offline → تنبيه في notifications
    - طابعة فيها خطأ (Paper Jam / Cover Open) → تنبيه فوري
  - [ ] تصدير تقرير PDF ثنائي اللغة ← **مؤجل (Phase 18.4b)**
- **التقدير:** ~400 سطر (backend + frontend)

---

### 📊 ملخص المرحلة 18

| الخطوة | الوصف | الأولوية | الحالة |
|--------|-------|----------|--------|
| 18.1 | SNMP Backend + Polling Service | 🔴 أساسي | ✅ مكتمل |
| 18.2 | Print Job Tracking (IPP) | 🟡 مهم | ✅ مكتمل |
| 18.3 | Live Dashboard UI | 🔴 أساسي | ✅ مكتمل |
| 18.4 | Analytics & Reports | 🟡 مهم | ✅ مكتمل (بدون PDF) |

### 🛠️ Stack التقني
| الطبقة | التقنية | الغرض |
|--------|---------|-------|
| Backend Polling | `net-snmp` (Node.js) | قراءة بيانات الطابعة مباشرة |
| Job Tracking | `ipp` (npm) / Windows WMI | سجل مهام الطباعة |
| DB | PostgreSQL (JSONB) | تخزين toner levels كـ JSON liو | 
| Charts | recharts (موجودة بالفعل) | رسوم بيانية التحليلات |
| Alerts | in-app notifications (موجودة) | تنبيهات الحبر/الأعطال |

### ⚠️ ما يجب التحقق منه قبل البدء
1. **هل SNMP مفعّل على الطابعات؟** — ادخل لـ Web UI الطابعة (via IP) → SNMP Settings
2. **ما هو الـ Community String؟** — الغالبية `public` بs default
3. **هل Backend والطابعات على نفس VLAN / الشبكة؟** — لازم يوصل لـ UDP port 161
4. **هل هناك Windows Print Server موجود؟** — اختياري لكن يحسن تتبع مهام الطباعة

---

## 📝 سجل التحديثات

| التاريخ | الوقت | ما تم إنجازه |
|---------|-------|-------------|
| 6 مارس 2026 | 10:00 ص | حذف Default Users من الكود والداتابيز + إنشاء يوزر رئيسي جديد |
| 6 مارس 2026 | 10:20 ص | نظام تسجيل دخول بالإيميل/اسم المستخدم + إجبار تغيير كلمة المرور عند أول دخول |
| 6 مارس 2026 | 10:40 ص | تحسين شاشة أول دخول: أصبحت "إعداد حسابك" تشمل اسم المستخدم + الإيميل + الباسورد (بدل الباسورد بس) |
| 6 مارس 2026 | 11:00 ص | شاشة "إعداد النظام" الأولية: أول فتح للنظام → إنشاء حساب الأدمن → صفحة الدخول العادية |
| 6 مارس 2026 | 11:30 ص | تشفير كل الباسوردات والتوكنات في 7 جداول باستخدام AES-256-CBC — 7 controllers + 1 service + سكربت ترحيل |
| 6 مارس 2026 | 11:45 ص | Rate Limiting: authLimiter (15/15min) + apiLimiter (200/min) |
| 6 مارس 2026 | 11:50 ص | Helmet Security Headers: 10+ هيدرات أمان (XSS, Clickjacking, HSTS, MIME sniffing) |
| 6 مارس 2026 | 11:55 ص | CSRF: تأكيد أن JWT + CORS كافية — لا حاجة لتوكنات إضافية |
| 6 مارس 2026 | 12:10 م | Error Boundaries: ErrorBoundary.jsx يمنع الشاشة البيضاء + fallback UI |
| 6 مارس 2026 | 12:20 م | PrivateRoute: حماية كل الـ routes — يتحقق من token/user قبل التحميل |
| 6 مارس 2026 | 12:30 م | Pagination: paginate.js utility + تطبيق على devices getAll (opt-in backward compatible) |
| 6 مارس 2026 | 01:00 م | Missing Indexes: 36/36 index تم إنشاؤهم (device_assignments, tickets, employees, etc.) |
| 6 مارس 2026 | 01:10 م | UNIQUE Constraints: 4 constraints مضافة (employees.email, devices.serial_number, servers.hostname, ad_users.sam_account_name) |
| 6 مارس 2026 | 01:30 م | Database Transactions: 11 function في 5 controllers — BEGIN/COMMIT/ROLLBACK لكل العمليات المركبة |
| 6 مارس 2026 | 02:00 م | Form Validation: validate.js utility + تطبيق على Employees, Devices, DeviceAssignments |
| 6 مارس 2026 | 02:10 م | Empty States: EmptyState.jsx + إضافة لـ Departments و Tasks |
| 6 مارس 2026 | 02:20 م | Loading Skeletons: Skeleton.jsx (Table/Card/Stats) + تطبيق على Employees و Devices |
| 6 مارس 2026 | 02:25 م | Search Debouncing: useDebounce hook + تطبيق على Employees و Devices (300ms delay) |
| 6 مارس 2026 | 02:30 م | تقييم الملفات الكبيرة + إنشاء أدوات reusable (validate, Skeleton, EmptyState, useDebounce) |
| 6 مارس 2026 | 03:00 م | API Versioning: `/api/v1/` + backward compat `/api/` — 30+ route محولة |
| 6 مارس 2026 | 03:30 م | OpenAPI/Swagger: swagger-jsdoc + swagger-ui-express — 38 endpoint موثق + Swagger UI على `/api-docs` |
| 6 مارس 2026 | 03:45 م | Database Migrations: نظام migrations كامل (up/down/status) + جدول tracking + baseline + soft deletes migration |
| 6 مارس 2026 | 04:00 م | Winston Logger: error.log + combined.log + HTTP request logging + colorized console |
| 6 مارس 2026 | 04:15 م | Tests: Jest + Supertest — 3 suites، 22 اختبار (API, Auth, Encryption) — ✅ كلهم ناجحين |
| 6 مارس 2026 | 04:20 م | useFetch Hook: data/loading/error/refetch + immediate option + deps |
| 6 مارس 2026 | 04:30 م | Soft Deletes: deleted_at على 5 جداول + تحويل servers/subscriptions من hard delete + partial indexes |
| 6 مارس 2026 | 05:00 م | **المرحلة 9 كاملة:** SQL Injection fix, Script Injection fix, Graceful Shutdown, DB Pool config, Fetch credentials fix, console→logger (342 في 49 ملف), Password Vault decrypt-on-demand, .env.example update, حذف 5 ملفات غير مستخدمة, initDb duplicate fix |
| 6 مارس 2026 | 05:30 م | دعم ثنائي اللغة للفئات: name→name_ar+name_en في DB + controller + frontend (Categories, CategorySelect, Products, ProductDetails, InventoryReport) + migration 004 |
| 6 مارس 2026 | 05:45 م | دعم ثنائي اللغة لوصف الفئات: description→description_ar+description_en + migration 005 + تحديث controller + frontend |
| 7 مارس 2026 | 01:45 م | **المرحلة 11:** JWT Slim (حذف permissions من التوكن)، حماية Uploads بـ Auth، CSP headers، React Query migration (15+ component)، React Hook Form migration (8 forms) |
| 6 مارس 2026 | 11:00 م | **المرحلة 12.1:** موديول إدارة الموردين كامل — جدول vendors في DB + controller (CRUD + stats) + routes (auth + validation) + Vendors.jsx (كروت إحصائيات + فلاتر + بحث + عرض/إضافة/تعديل/حذف) + nav + صلاحيات + ترجمات AR/EN (90+ مفتاح) |
| 6 مارس 2026 | — | **المرحلة 13.1:** صفحة الإعدادات المركزية — 5 تابات (شركة، SLA، تنبيهات أجهزة، إشعارات، أمان) + 2 جدول DB جديد + 4 API endpoints + controller + routes + migration 006 + ~140 مفتاح ترجمة |
| 7 مارس 2026 | — | **المرحلة 13.2:** نقل إعدادات Proxmox + AD Config لصفحة الإعدادات المركزية — 7 تابات كاملة + حذف تاب Config من ProxmoxMonitor.jsx و ActiveDirectory.jsx + حذف AlertSettingsModal من ADComputers.jsx + إصلاح مؤقت فحص AD في server.js + ~70 مفتاح ترجمة جديد |
| 7 مارس 2026 | — | **المرحلة 14.1:** تقارير PDF ثنائية اللغة — `backend/config/pdfTranslations.js` + 5 PDF controllers (devices, employees, maintenance, subscriptions, assignments) تدعم `?lang=ar/en` + 6 frontend components تمرر `lang=${lang}` في الـ PDF URL |
| 7 مارس 2026 | — | **المرحلة 15.1:** إعادة هيكلة الشريط الجانبي كاملاً — `SectionGroup` component موحد مع `SECTION_COLORS` (8 ألوان) + 8 sections بأيقونات SVG مخصصة + قسم Monitoring مستقل (teal) + قسم AD مستقل (cyan) + نقل Proxmox من IT للـ Monitoring + نقل البريد الجماعي ودليل المستخدم من IT للـ Support |
| 7 مارس 2026 | — | **المرحلة 16.1:** موديول إدارة الشبكة اللاسلكية (Omada) كامل — 3 جداول DB جديدة (`omada_config`, `omada_aps`, `omada_clients`) + 3 indexes + `omadaController.js` (login/stats/sync) + `omada.js` routes + `initOmada.js` init + `WirelessManagement.jsx` (تاب APs + تاب Clients + كروت إحصائيات + مزامنة) + تكامل في `Settings.jsx` (تاب Omada) + `PageHeader` يدعم مسار `/wireless` (قسم Monitoring بالتيل) + ترجمة AR/EN (`/wireless`) + إصلاح `omadaConfig` duplicate state في Settings |
| 8 مارس 2026 | — | **المرحلة 16.2:** ترحيل Omada إلى Open API (OAuth2) — إعادة كتابة `omadaController.js` كاملاً بـ OAuth2 Client Credentials + اكتشاف endpoint الصحيح `/devices` (بدل `/eaps`) + إصلاح `initOmada.js` (SyntaxError) + تحديث `Settings.jsx` لحقول `client_id`/`client_secret` + تحديث locales + إدراج credentials مشفرة في DB + تحقق: 4 APs + 1 Client مزامنين بنجاح من SOBEK-HQ |
| 8 مارس 2026 | — | **المرحلة 16.3:** داشبورد WiFi متقدم — جدول `omada_client_history` لتتبع تاريخ الأجهزة + إصلاح `clients_count` per AP + Auto-Sync كل 5 دقائق + داشبورد متقدم بـ 4 تابات (Dashboard/APs/Clients/MAC Lookup) + Top Bandwidth + Weak Signal + AP Load + Traffic by AP + بحث MAC + Modal تاريخ اتصالات + CPU/MEM bars + إضافة ~25 مفتاح ترجمة AR/EN |
| 8 مارس 2026 | — | **المرحلة 16.4:** داشبورد WiFi عالمي — 8 تابات (Dashboard + Analytics + APs + Clients + SSID + Alerts + Unknown + Lookup) + 7 API endpoints جديدة (`history-stats`, `ap-detail/:mac`, `alerts`, `ssid-analytics`, `health-score`, `unknown-devices`, `roaming/:mac`) + Health Gauge (نقاط صحة الشبكة 0-100) + تحليلات تاريخية (AreaChart/BarChart مع recharts) + تنبيهات ذكية (APs معطلة + CPU/MEM عالي + إشارة ضعيفة) + تحليل SSID (PieChart + كروت) + أجهزة مجهولة + تتبع التجوال (Roaming) + AP Detail Modal + عداد Auto-Refresh + ~40 مفتاح ترجمة AR/EN |
| 8 مارس 2026 | — | **المرحلة 16.5:** تحسينات داشبورد WiFi — تاب Device Insights (4 شارتات: Band/OS/WiFi Standard/Device Categories) + مقارنة نقاط الوصول (Compare APs — اختيار 2-5 APs مع جدول مقارنة 11 معيار) + تصدير CSV/JSON + Pagination للأجهزة + أعمدة جديدة (OS + Band) في جدول Clients + Radio Settings في AP Detail Modal (Channel/TxPower/RadioMode لكل نطاق) + مزامنة paginated بـ while loop + 3 API endpoints جديدة (`device-insights`, `compare-aps`, `export`) + 9 أعمدة جديدة في `omada_aps` (channel_2g/5g, tx_power_2g/5g, radio_mode_2g/5g, led_setting, mesh_role, uplink_mac) + 8 أعمدة في `omada_clients` (os, device_type, device_category, band, wifi_mode, channel, radio_id, vlan_id) + 4 أعمدة في `omada_client_history` (os, band, wifi_mode, channel) + 3 indexes جديدة + 22 مفتاح ترجمة AR/EN |
| 8 مارس 2026 | `b7de3c6` | **المرحلة 18:** مراقبة الطابعات الشبكية — مكتملة ✅ (SNMP polling + IPP jobs + Live Monitor tab + Analytics tab) |
| 2 أبريل 2026 | — | **المرحلة 20:** إعادة تصميم PrintDashboard كامل (10 تابات + TypeScript + Glass UI) + دعم Kyocera Private MIB لمستويات الحبر الحقيقية + إصلاح routes SNMP Config/Test + إصلاح NaN warnings + إصلاح snmp_version check constraint |
| 8 مارس 2026 | — | **المرحلة 17:** إدارة الطابعات (Print Management - Feature #12) — 4 جداول DB جديدة (`printers`, `printer_supplies`, `print_quotas`, `printer_maintenance_log`) + 6 indexes + `printManagementController.js` (15 endpoint: CRUD طابعات + مستلزمات + حصص + صيانة + إحصائيات) + `printManagement.js` routes (13 مسار) + `initPrintManagement.js` + `PrintManagement.jsx` (3 تابات: طابعات + مستلزمات + حصص + تفاصيل + صيانة) + أيقونة طابعة في الشريط الجانبي + ~100 مفتاح ترجمة AR/EN |

---

## 🆕 المرحلة 19: تطوير إدارة الطباعة المتقدمة (Advanced Print Management)
### الحالة: مقترحة ⬜ | تاريخ الاقتراح: 8 مارس 2026

> **الهدف:** تحويل نظام إدارة الطباعة من مجرد مراقبة إلى نظام إدارة احترافي متكامل — تكاليف، تقارير، صيانة ذكية، تكامل مع Help Desk، صلاحيات متقدمة، ولوحة تحكم تنفيذية.

---

### 19.1 ✅ إدارة التكاليف (Cost Management)
- **الحالة:** مكتملة ✅
- **الأولوية:** 🔴 عالية
- **الوصف:** نظام لحساب وتتبع تكلفة الطباعة لكل مستخدم وقسم
- **المطلوب:**
  - [x] جدول `printer_cost_settings` — سعر صفحة ملونة / أبيض وأسود لكل طابعة
  - [x] جدول `dept_print_budgets` — ميزانية شهرية لكل قسم
  - [x] API: `GET /cost/settings` + `POST /cost/settings/:id` + `GET /cost/by-user` + `GET /cost/by-dept` + `GET /cost/budgets` + `POST /cost/budgets`
  - [x] Frontend: تاب تكاليف في PrintManagement — جدول إعدادات التكلفة + ميزانيات الأقسام + BarChart تكلفة حسب القسم/المستخدم
  - [x] مودالات إدارة التكلفة والميزانيات
  - [x] ترجمة عربي/إنجليزي
- **التقدير:** ~300 سطر (backend + frontend + DB)

---

### 19.2 ✅ نظام التقارير المتقدمة وتصدير PDF/Excel
- **الحالة:** مكتملة ✅
- **الأولوية:** 🟡 متوسطة
- **الوصف:** تقارير احترافية قابلة للتصدير بصيغ متعددة
- **المطلوب:**
  - [x] API: `GET /reports/excel` + `GET /reports/pdf` — مع فلاتر (from, to, department_id, printer_id)
  - [x] تقرير PDF: ملخص + تفصيل أقسام + أعلى مستخدمين + إحصائيات
  - [x] تقرير Excel: 3 أوراق (ملخص + أقسام + مهام الطباعة) بتنسيق RTL عربي احترافي
  - [x] أزرار تصدير في Dashboard (Excel + PDF)
  - [x] ترجمة AR/EN
- **الملف:** `backend/controllers/printReportExport.js`
- **التقدير:** ~250 سطر backend + buttons

---

### 19.3 ✅ إدارة الصيانة الذكية (Smart Maintenance)
- **الحالة:** مكتملة ✅
- **الأولوية:** 🟡 متوسطة
- **الوصف:** جدولة صيانة تلقائية بناءً على عداد الصفحات وعمر الطابعة
- **المطلوب:**
  - [x] جدول `printer_maintenance_schedule` — نوع الصيانة + الفترة (أيام/صفحات) + آخر تنفيذ + القادم + مورد
  - [x] API: CRUD جداول الصيانة + `GET /due` لعرض المستحقة/القادمة + `POST /:id/complete` لتسجيل الإكمال
  - [x] ربط مع جدول الموردين `vendors` (FK → vendor_id)
  - [x] Frontend: تاب صيانة مجدولة — تنبيهات مستحقة/متأخرة + جدول كل الجداول + مودال إنشاء/تعديل
  - [x] عند إكمال الصيانة: تسجيل تلقائي في `printer_maintenance_log` + حساب الموعد القادم
  - [x] ترجمة AR/EN
- **التقدير:** ~300 سطر (backend + frontend)

---

### 19.4 ✅ نظام الحوادث التلقائي (Auto-Incident Integration)
- **الحالة:** مكتملة ✅
- **الأولوية:** 🔴 عالية
- **الوصف:** ربط مراقبة الطابعات مع نظام Help Desk الموجود
- **المطلوب:**
  - [x] عند تنبيه طابعة (offline / حبر فارغ / خطأ) → إنشاء Ticket تلقائي في جدول `tickets` بـ `source='auto'` و `category='printer'`
  - [x] منع إنشاء ticket مكرر (فحص `device_id` + `status NOT IN (resolved,closed)`)
  - [x] توليد رقم تذكرة `TKT-YYMM-XXXX` تلقائي
  - [x] إغلاق ticket تلقائياً عند عودة الطابعة للعمل أو إزالة الخطأ
  - [x] تاب "تذاكر تلقائية" في PrintManagement — جدول بكل تذاكر الطابعات + حالة + أولوية
  - [x] API: `GET /tickets` لعرض تذاكر الطابعات
  - [x] ترجمة AR/EN
- **التقدير:** ~200 سطر (polling hooks + API + frontend)

---

### 19.5 ✅ لوحة تحكم تنفيذية (Executive Dashboard)
- **الحالة:** مكتملة ✅
- **الأولوية:** 🟡 متوسطة
- **الوصف:** ملخص تنفيذي شامل لمدير IT
- **المطلوب:**
  - [x] API: `GET /print-management/executive-summary` — بيانات مجمعة (حالة الأسطول + مهام الشهر + التكاليف + التنبيهات + أعلى أقسام + طابعات غير مستخدمة + مستلزمات منخفضة)
  - [x] KPIs: إجمالي صفحات الشهر + التكلفة الكلية + عدد المهام + المستخدمين النشطين + التنبيهات
  - [x] مقارنة مع الشهر السابق (% تغيير لكل KPI) مع أسهم ▲▼
  - [x] رسم بياني صحة الأسطول (PieChart: نشط/صيانة/متقاعد)
  - [x] أعلى 5 أقسام طباعة (BarChart)
  - [x] تفصيل ملون مقابل أبيض وأسود
  - [x] قائمة مستلزمات منخفضة + طابعات بدون مهام
  - [x] ملخص الشهر (متوسط تكلفة/مهمة + صفحات كلية + تكلفة الشهر السابق)
  - [x] ترجمة عربي/إنجليزي
- **التقدير:** ~300 سطر (backend aggregation + frontend)

---

### 19.6 ✅ نظام التحكم في الصلاحيات (Print Policy Engine)
- **الحالة:** مكتملة ✅
- **الأولوية:** 🟢 منخفضة
- **الوصف:** قواعد وسياسات للتحكم في من يطبع ماذا ومتى
- **المطلوب:**
  - [x] جدول `print_policies` — اسم + قسم + نمط مستخدم + ألوان + طباعة مزدوجة + حد يومي/شهري + ساعات
  - [x] API: CRUD سياسات + `GET /violations` لعرض المخالفات (تجاوز حد يومي + طباعة ملونة ممنوعة)
  - [x] Frontend: تاب سياسات — كروت سياسات + badges (ألوان ممنوعة / مزدوج إلزامي / حد يومي...) + مودال إنشاء/تعديل
  - [x] تقرير مخالفات: جدول بالمستخدمين الذين تجاوزوا السياسات
  - [x] ترجمة AR/EN
- **التقدير:** ~300 سطر (DB + backend + frontend)

---

### 📊 ملخص المرحلة 19

| الخطوة | الوصف | الأولوية | الحالة |
|--------|-------|----------|--------|
| 19.1 | إدارة التكاليف | 🔴 عالية | ✅ مكتملة |
| 19.2 | تقارير PDF/Excel | 🟡 متوسطة | ✅ مكتملة |
| 19.3 | صيانة ذكية | 🟡 متوسطة | ✅ مكتملة |
| 19.4 | حوادث تلقائية | 🔴 عالية | ✅ مكتملة |
| 19.5 | داشبورد تنفيذي | 🟡 متوسطة | ✅ مكتملة |
| 19.6 | سياسات الطباعة | 🟢 منخفضة | ✅ مكتملة |
| 19.7 | تتبع متقدم + SNMP Auto Identity | 🔴 عالية | ✅ مكتملة |

---

### 19.7 ✅ تحسينات المتابعة والتقارير + تحديث تلقائي لبيانات الطابعة من SNMP
- **الحالة:** مكتملة ✅
- **تاريخ الإنجاز:** 9 مارس 2026
- **الوصف:** تطوير تتبع مهام الطباعة ليشمل تفاصيل أعمق (الجهاز/النسخ/رقم المهمة)، إضافة "آخر نشاط" للطابعة، وتحديث هوية الطابعة تلقائياً من SNMP.
- **المطلوب الذي تم تنفيذه:**
  - [x] **توسيع IPP Job Tracking**:
    - سحب حقول إضافية من IPP: `copies`, `client_host`, `sides`, `color_mode`, `job_id`
    - حفظها في `printer_print_jobs` عبر `backend/utils/ippClient.js` + `backend/services/printerPollingService.js`
  - [x] **تحديث Schema للداتابيز**:
    - إضافة أعمدة جديدة في `printer_print_jobs` داخل `database_schema.sql`:
      - `copies INTEGER DEFAULT 1`
      - `sides VARCHAR(50)`
      - `color_mode VARCHAR(50)`
      - `client_host VARCHAR(255)`
    - إضافة index: `idx_print_jobs_client_host`
    - إضافة unique index: `uq_print_jobs_printer_job_id (printer_id, job_id)` لمنع تكرار نفس الأمر
    - إضافة `ALTER TABLE ... IF NOT EXISTS` + تنظيف duplicates في `initPrinterMonitoring.js` للتوافق مع الأنظمة القائمة
  - [x] **عرض آخر نشاط لكل طابعة**:
    - `getAll` في `printManagementController` أصبح يرجع:
      - `last_activity_at`
      - `last_activity_user`
      - `last_activity_document`
      - `last_activity_job_id`
      - `last_activity_client_host`
    - وتم عرضها في جدول الطابعات بالواجهة
  - [x] **تطوير جدول Recent Jobs في الواجهة**:
    - إضافة أعمدة: `Job ID`, `Device`, `Copies`, `Status`
    - عرض وقت التنفيذ بصيغة تاريخ + وقت (`formatDateTime`)
  - [x] **إضافة تقرير يومي سريع**:
    - زر `Daily Report` في هيدر Print Management
    - يصدّر Excel تلقائياً لفترة اليوم (`from`/`to`)
  - [x] **توسيع تقرير Excel**:
    - إضافة أعمدة: رقم المهمة، الجهاز، النسخ، الحالة، المصدر
  - [x] **تحديث هوية الطابعة تلقائياً من SNMP**:
    - قراءة OIDs إضافية في `snmpClient.js`:
      - `1.3.6.1.2.1.25.3.2.1.3.1` (`hrDeviceDescr`)
      - `1.3.6.1.2.1.43.5.1.1.16.1` (`prtGeneralPrinterName`)
      - `1.3.6.1.2.1.43.5.1.1.17.1` (`prtGeneralSerialNumber`)
    - استخراج `model_guess` و`brand_guess` من بيانات SNMP
    - تحديث جدول `printers` تلقائياً في polling **فقط إذا الحقول فاضية/unknown** (بدون الكتابة فوق البيانات اليدوية)
  - [x] **تحسينات UI/UX إضافية لصفحة الطباعة**:
    - إعادة تصميم الصفحة بنمط أقرب لـ Wireless Dashboard
    - تحسين شكل التابات لتكون هادئة ومودرن
    - نقل رابط `Print Management` من قسم IT إلى قسم `Monitoring` في الـSidebar

---

## ✅ المرحلة 20: إعادة تصميم PrintDashboard + إصلاحات SNMP (2 أبريل 2026)

### 20.1 ✅ إعادة تصميم كامل لواجهة Print Management
- **الحالة:** مكتمل ✅
- **تاريخ الإنجاز:** 2 أبريل 2026
- **الوصف:** إعادة بناء كاملة لواجهة Print Management كـ PrintDashboard بـ 10 تابات مع تصميم glass-card حديث
- **التفاصيل:**
  - **هيكل جديد:** `PrintManagement.jsx` → re-export لـ `./PrintDashboard/App`
  - **`PrintDashboard/` directory جديد:**
    - `App.tsx` — الشِل الرئيسي مع 10 تابات + KPIs عالمية + `fetchJson()` helper
    - `types.ts` — TypeScript interfaces مشتركة لكل الأنواع
    - **10 تابات:**
      1. `DashboardTab.tsx` — ملخص تنفيذي + KPIs + Fleet Status + Charts
      2. `LiveMonitoringTab.tsx` — حالة SNMP حية + مستويات الحبر + إعدادات SNMP
      3. `PrintersTab.tsx` — CRUD كامل + بحث/فلترة + modal
      4. `SuppliesTab.tsx` — إدارة المستلزمات مع شريط مستوى
      5. `AnalyticsTab.tsx` — إحصائيات مهام الطباعة + ترند يومي + ألوان vs أبيض
      6. `CostsTab.tsx` — إعدادات التكاليف + ميزانيات الأقسام + charts
      7. `QuotasTab.tsx` — حصص الطباعة CRUD مع progress bars
      8. `MaintenanceTab.tsx` — جداول صيانة + تنبيهات مستحقة/متأخرة
      9. `PoliciesTab.tsx` — سياسات الطباعة + جدول مخالفات
      10. `IncidentsTab.tsx` — تذاكر طابعات مولّدة تلقائياً
    - `components/ui/` — Radix/shadcn UI primitives (badge, button, dialog, etc.)
  - **تصميم glass-card:** `rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 backdrop-blur-xl`
  - **أيقونات:** lucide-react (مع `Wrench` بدل `Tool`)
  - كل تاب يدير بياناته بنفسه (not centralized) مع `refreshKey` prop للتنسيق

### 20.2 ✅ دعم Kyocera Private MIB لمستويات الحبر الحقيقية
- **الحالة:** مكتمل ✅
- **تاريخ الإنجاز:** 2 أبريل 2026
- **الوصف:** إضافة قراءة Kyocera Private MIB لكشف مستويات الحبر الحقيقية بدل `-2` (unknown)
- **التفاصيل:**
  - **`backend/utils/snmpClient.js`:**
    - إضافة OIDs جديدة: `kyoceraTonerRemaining` (`1.3.6.1.4.1.1347.43.5.4.1.3`) + `kyoceraTonerMaxRef` (`1.3.6.1.4.1.1347.43.5.1.1.38`)
    - إضافة قراءة **Colorant Table** (`43.12.1.1.4`) لأسماء الألوان الصحيحة (cyan, magenta, yellow, black)
    - إضافة **Supply Class mapping** (`43.11.1.1.3`) لربط كل كارتريدج بلونه
    - fallback ذكي: لو الـ standard MIB يرجع `-2` → يقرأ من Kyocera private MIB ويحسب النسبة (val/max * 100)
    - لو القيمة الخاصة واحدة فقط لطابعة ألوان → يوزعها على كل الألوان
  - **النتيجة الفعلية:**
    - **WE (Kyocera TASKalfa 3051ci):** cyan 80%, magenta 80%, yellow 80%, black 80% (raw: 800/999)
    - **Quesira (Kyocera ECOSYS M3540idn):** black 67% (raw: 667/999)
  - **ملاحظة:** firmware الـ TASKalfa 3051ci يرجع رقم واحد لكل الألوان — limitation في الطابعة

### 20.3 ✅ إصلاح routes الـ SNMP Config (Frontend ↔ Backend mismatch)
- **الحالة:** مكتمل ✅
- **تاريخ الإنجاز:** 2 أبريل 2026
- **الوصف:** إصلاح عدم تطابق مسارات API بين الفرونت والباك إند
- **التفاصيل:**
  - **المشكلة:** الفرونت يستدعي `POST /monitoring/snmp-config` و `POST /monitoring/snmp-test` (بدون `:id`)، بينما الباك إند مسجل `/monitoring/snmp-config/:id` و `/monitoring/test-snmp/:id`
  - **الحل:**
    - `backend/routes/printManagement.js` — إضافة routes جديدة بدون `:id` تأخذ `printer_id` من body
    - `backend/controllers/printManagementController.js` — `testSnmpConnectionByBody()` + `saveSnmpConfigByBody()` wrappers
  - **إصلاح `snmp_version` check constraint:**
    - الفرونت كان يبعت `"2c"` بدل `"v2c"` → يخالف `snmp_version_check` constraint في DB
    - إصلاح الفرونت: `<option value="v1">` و `<option value="v2c">` + defaults `"v2c"`
    - إضافة normalization في الباك إند: `"2c"` → `"v2c"` تلقائياً

### 20.4 ✅ إصلاح NaN warnings في DashboardTab
- **الحالة:** مكتمل ✅
- **تاريخ الإنجاز:** 2 أبريل 2026
- **الوصف:** إصلاح React NaN warnings وعدم تطابق أسماء الحقول بين API و Frontend
- **التفاصيل:**
  - **`backend/controllers/printManagementController.js` (getStats):**
    - `in_maintenance` → `maintenance` (ليتطابق مع الفرونت)
    - `type` → `printer_type` في `by_type` query
    - `department` → `department_name` في `by_department` query
    - flatten `supplies` object: إضافة `total_supplies`, `low_supplies`, `critical_supplies`, `empty_supplies` في top-level
  - **`DashboardTab.tsx`:**
    - `active_users` → `String()` لمنع NaN
    - `cost` → `Number()` لمنع NaN من `.toFixed(2)`

---

## ✅ المرحلة 21: دعم ثنائي اللغة لـ Print Management (2 أبريل 2026)

### 21.1 ✅ ترجمة كاملة لجميع تابات PrintDashboard
- **الحالة:** مكتمل ✅
- **تاريخ الإنجاز:** 2 أبريل 2026
- **الوصف:** إضافة دعم اللغة العربية لجميع 10 تابات PrintDashboard بعد اكتشاف أن الواجهة كانت تعرض نصوصاً إنجليزية فقط
- **التفاصيل:**
  - **`frontend/src/locales/ar.js` + `en.js`:** إضافة ~130 مفتاح ترجمة جديد في namespace `print.*`
  - **`frontend/src/components/ITManagement/PrintDashboard/App.tsx`:**
    - نقل مصفوفة TABS داخل الـ component لتكون reactive للغة
    - إضافة `useLang()` + `t()` لجميع التسميات
  - **10 تابات** كلها تم تحديثها:
    - `DashboardTab.tsx`, `LiveMonitoringTab.tsx`, `PrintersTab.tsx`, `SuppliesTab.tsx`
    - `AnalyticsTab.tsx`, `CostsTab.tsx`, `QuotasTab.tsx`, `MaintenanceTab.tsx`
    - `PoliciesTab.tsx`, `IncidentsTab.tsx`
  - جميع النصوص المشفّرة بالإنجليزية أصبحت تستخدم `t('print.<key>')`

---

## ✅ المرحلة 22: إعادة تصميم Network IPs + تكامل Active Directory (2 أبريل 2026)

### 22.1 ✅ إعادة تصميم احترافية لواجهة عناوين IP
- **الحالة:** مكتمل ✅
- **تاريخ الإنجاز:** 2 أبريل 2026
- **الوصف:** إعادة بناء كاملة لـ `NetworkIPs.jsx` بتصميم glass-card مع ربط Domain Active Directory
- **التفاصيل:**
  - **`frontend/src/components/ITManagement/NetworkIPs.jsx`** (إعادة كتابة كاملة):
    - **6 KPI Cards:** الإجمالي، نشطة، متاحة، محجوزة، غير نشطة، AD Synced
    - **Subnet Pills:** فلتر بالضغط على الشبكة الفرعية (10.1.0.x, 10.1.1.x, ...)
    - **Toolbar:** بحث شامل (IP / hostname / user) + فلتر الحالة + فلتر VLAN + فلتر المصدر + زر Sync from AD (violet) + Refresh + Add IP
    - **جدول غني:** IP+MAC، اسم الجهاز، النوع+نظام التشغيل، المسند إليه+AD username، القسم، VLAN badge، Status badge، Source badge (AD/Manual)، أيقونات actions تظهر عند hover
    - **AD Sync Modal:** جدول أجهزة الدومين مع checkboxes، شارات NEW/UPDATE، تحديد الكل، مزامنة منتقاة أو كاملة
    - **Add/Edit Modal:** جميع الحقول الجديدة (hostname, hostname, employee dropdown, department dropdown, OS, AD username)
    - دعم ثنائي اللغة كامل عبر `useLang()` + `t('networkIPs.*')`

### 22.2 ✅ تطوير Backend لتكامل Active Directory
- **الحالة:** مكتمل ✅
- **تاريخ الإنجاز:** 2 أبريل 2026
- **الوصف:** إعادة كتابة Backend + إضافة endpoints للمزامنة مع AD computers cache
- **التفاصيل:**
  - **`backend/config/initDb.js`** (createNetworkIPsTable):
    - إضافة 8 أعمدة جديدة: `hostname`, `ad_computer_id`, `employee_id`, `department_id`, `last_seen`, `is_ad_synced`, `ad_username`, `os`
    - 3 indexes جديدة: `idx_network_ips_ad_computer`, `idx_network_ips_employee`, `idx_network_ips_hostname`
    - تم تطبيق migration مباشرة عبر `psql`
  - **`backend/controllers/networkIPsController.js`** (إعادة كتابة):
    - `BASE_SELECT` مع JOINs على employees, departments, ad_computers_cache
    - `getAllIPs`: بحث شامل + فلتر subnet (LIKE pattern) + فلتر ad_synced + ترتيب بـ `inet()` cast
    - `createIP` / `updateIP`: قبول جميع الحقول الجديدة
    - `getIPStats`: إحصائيات موسعة (active, inactive, ad_synced_ips, subnets array, vlans array)
    - **`getADPreview()`** جديد: LEFT JOIN مع ad_computers_cache لعرض ما يمكن استيراده
    - **`syncFromAD()`** جديد: استيراد/تحديث IPs من AD cache مع resolve employee/department FKs تلقائياً
  - **`backend/routes/networkIPs.js`**:
    - إضافة: `GET /ad-preview` + `POST /sync-from-ad`

### 22.3 ✅ مفاتيح الترجمة لـ Network IPs
- **الحالة:** مكتمل ✅
- **تاريخ الإنجاز:** 2 أبريل 2026
- **الوصف:** إضافة ~60 مفتاح ترجمة في namespace `networkIPs.*` للغتين
- **الملفات:** `frontend/src/locales/ar.js` + `frontend/src/locales/en.js`

---

## ✅ المرحلة 23: إعادة تصميم VoIP + تطوير Grandstream UCM API (2 أبريل 2026)

### 23.1 ✅ إصلاح Grandstream UCM API (POST /api format)
- **الحالة:** مكتمل ✅
- **تاريخ الإنجاز:** 2 أبريل 2026
- **الوصف:** الـ API القديم كان يستخدم `GET /cgi` خاطئ — أعدنا الكتابة لـ `POST /api` الجديد حسب التوثيق الرسمي
- **التفاصيل:**
  - **`backend/controllers/voipController.js`** (إعادة كتابة كاملة للـ API layer):
    - `callUcmApi()`: تحويل من GET query-string → POST JSON body `{"request": {..., "cookie": ucmCookie}}`
    - `ucmLogin()`: Challenge-Response auth — `MD5(challenge + password)` مع `version:"1.0"` + `url` field مطلوب في الـ login
    - `startCookieRefresh()` / `stopCookieRefresh()`: auto-refresh كل 8 دقائق (الـ session تنتهي بعد 10 دقائق)
    - `syncExtensions()`: إضافة `startCookieRefresh()` بعد login + تفعيل `options` field في `listAccount`
    - حقول جديدة من الـ API: `presence_status` (Idle/InUse/Busy/Ringing/Unavailable) + `addr` → `ip_address` (strip port)
    - معالجة خطأ lockout (status -121) مع رسالة واضحة
  - **`backend/config/initVoIP.js`**:
    - إضافة `ALTER TABLE voip_extensions ADD COLUMN IF NOT EXISTS presence_status VARCHAR(50)` (migration آمن)
  - **DB**: عمود `presence_status VARCHAR(50)` في جدول `voip_extensions`

### 23.2 ✅ إعادة تصميم احترافي لصفحة VoIP (Glass-card Dashboard)
- **الحالة:** مكتمل ✅
- **تاريخ الإنجاز:** 2 أبريل 2026
- **الوصف:** إعادة بناء كاملة لـ `VoIP.jsx` بتصميم glass-card احترافي مع KPIs وبطاقات امتدادات
- **التفاصيل:**
  - **`frontend/src/components/ITManagement/VoIP.jsx`** (إعادة كتابة كاملة):
    - **6 KPI Cards** (glass-card): الإجمالي / نشط / غير نشط / مرتبط بموظف / غير مرتبط / الأقسام
    - **ExtCard component**: رقم الامتداد بخط mono كبير + اسم + presence badge ملوّن + قسم + IP + نوع + موظف مرتبط / hover → أزرار Link + Delete
    - **Presence status config**: Idle (أخضر) / InUse+Busy (أحمر) / Ringing (كهرماني + animate-ping) / Unavailable (رمادي)
    - **Donut PieChart** (Recharts): مرتبط vs غير مرتبط
    - **Horizontal BarChart** (Recharts): توزيع بالأقسام
    - **Sidebar**: PBX connection card + الشارتات
    - **Modals** احترافية: Config + Link Employee + Sync Logs + Delete Confirm
    - **Lockout banner** مع زرار Unlock

### 23.3 ✅ تحويل الصفحة إلى نظام 3 تابات
- **الحالة:** مكتمل ✅
- **تاريخ الإنجاز:** 2 أبريل 2026
- **الوصف:** الصفحة كانت طويلة جداً — تم تقسيمها لـ 3 تابات مستقلة لتحسين تجربة المستخدم
- **التفاصيل:**
  - **Tab 1 — Overview**: KPIs + PBX status + الشارتات
  - **Tab 2 — Extensions**: البحث + الفلاتر + Department pills + عرض كارد/جدول toggle
  - **Tab 3 — Sync Logs**: سجل المزامنات (كان modal أصبح صفحة مستقلة)
  - أزرار Sync وSettings مثبتة دائماً في شريط التابات بغض النظر عن التاب النشط
  - Framer Motion transitions بين التابات

### 23.4 ✅ تثرية صفحة Overview بمحتوى تحليلي متقدم
- **الحالة:** مكتمل ✅
- **تاريخ الإنجاز:** 2 أبريل 2026
- **الوصف:** إضافة 4 عناصر جديدة لصفحة Overview لعرض بيانات تحليلية شاملة
- **التفاصيل:**
  - **Circular Progress Bars** (SVG): نسبة الربط بالموظفين % + نسبة الامتدادات النشطة %
  - **Presence Distribution Donut**: توزيع حالات الاتصال اللحظية (Idle/InUse/Busy/Ringing/Unavailable) مع legend ملوّن
  - **Sync History Bar Chart**: آخر 10 مزامنات (synced count + errors) من `voip_sync_logs`
  - **Unlinked Extensions Table**: جدول بالامتدادات غير المرتبطة مع زرار Link مباشر + dept + presence — لو الكل مرتبط تظهر رسالة خضراء
  - `fetchLogs()` أصبح يُستدعى في الـ `load()` الأولي (مش بس عند فتح تاب Logs)

---

## 🔲 المرحلة 24: Backlog — مهام مؤجلة

> هذه المهام معلومة ومخططة لكن لم يُبدأ بها بعد.

---

### 24.1 🔲 Feature-based Folder Structure (إعادة تنظيم المجلدات)
- **الحالة:** لم تبدأ 🔲
- **الأولوية:** 🟢 منخفضة
- **الوصف:** إعادة تنظيم الفرونت إند من file-type folders إلى feature folders
- **الوضع الحالي:**
  ```
  frontend/src/components/   ← 100+ ملف مختلط
  frontend/src/hooks/
  frontend/src/utils/
  ```
- **الهدف:**
  ```
  frontend/src/features/
    employees/
      EmployeeList.jsx
      EmployeeForm.jsx
      employeeApi.js
    devices/
      DeviceList.jsx
      DeviceForm.jsx
      deviceApi.js
    ...
  ```
- **الفايدة:** كل feature في مكان واحد — سهولة صيانة وإيجاد الملفات
- **الخطر:** إعادة كتابة 100+ import path — احتمال مشاكل في الـ routing لو لم يُنفَّذ بعناية
- **الشرط:** يُنفَّذ بعد الانتهاء من كل الـ features الجديدة

---

### 24.2 🔲 تضييق CORS — تحديد Origins المسموحة
- **الحالة:** لم تبدأ 🔲
- **الأولوية:** 🟡 متوسطة
- **الوصف:** تقليص نطاق CORS من "أي IP على الشبكة الداخلية" إلى origins محددة فقط
- **المشكلة الحالية في `backend/server.js`:**
  ```js
  // يسمح لأي جهاز على 10.x.x.x أو 192.168.x.x من أي port
  if (/^https?:\/\/(10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+)(:\d+)?$/.test(origin))
  ```
- **الحل:**
  - إضافة متغير بيئة `ALLOWED_ORIGINS` في `.env`
  - مثال: `ALLOWED_ORIGINS=http://10.1.0.50:5173,http://10.1.0.50`
  - تحديث `server.js` لقراءة القائمة وتطابقها بدل الـ regex الواسع
- **الفايدة:** أمان أعلى — يمنع أي جهاز آخر على الشبكة من عمل cross-origin requests
- **الملف:** `backend/server.js`

---

### 24.3 🔲 استبدال Puppeteer بـ pdfkit
- **الحالة:** لم تبدأ 🔲
- **الأولوية:** 🔵 تحسين
- **الوصف:** إزالة Puppeteer (يحمل Chromium كامل ~400MB) والاعتماد على pdfkit الموجود أصلاً
- **السبب:** `pdfkit` موجود ومستخدم في بعض الـ controllers — Puppeteer زيادة غير ضرورية
- **الملفات المتأثرة:**
  - أي controller يستخدم `puppeteer` لتوليد PDF
- **خطوات التنفيذ:**
  1. تحديد الـ controllers اللي تستخدم Puppeteer
  2. إعادة كتابة HTML → pdfkit layout لكل تقرير
  3. حذف `puppeteer` من `package.json`
  4. Docker image أخف بـ ~400MB
- **الفايدة:** Docker build أسرع + حجم أصغر + لا يحتاج Chromium في السيرفر

---

## 🔲 المرحلة 25: تحسينات موديول Servers

> مشاكل ونواقص مكتشفة بعد مراجعة شاملة للموديول — لم يُبدأ بها بعد.

---

### 25.1 🔲 إضافة init file لجداول Health
- **الحالة:** لم تبدأ 🔲
- **الأولوية:** 🔴 حرج
- **الوصف:** جداول `server_health_snapshots` و`server_health_alerts` ليس لها `CREATE TABLE` في أي init file — تم إنشاؤها مباشرة عبر psql، مما يعني أن fresh install سيفشل عند استخدام Health endpoints
- **الحل:** إضافة تعريف الجدولين في `backend/config/initDb.js` أو ملف `initServers.js` مستقل مع `CREATE TABLE IF NOT EXISTS`

---

### 25.2 🔲 إضافة أعمدة proxmox_vmid و proxmox_node في initDb.js
- **الحالة:** لم تبدأ 🔲
- **الأولوية:** 🔴 حرج
- **الوصف:** عمودا `proxmox_vmid` و`proxmox_node` في جدول `servers` غير موجودَين في `initDb.js` — أُضيفا مباشرة عبر psql، مما يكسر fresh install
- **الحل:** إضافة `ALTER TABLE servers ADD COLUMN IF NOT EXISTS proxmox_vmid ...` في init أو migration جديدة

---

### 25.3 🔲 إصلاح getServerStats — فلترة deleted_at
- **الحالة:** لم تبدأ 🔲
- **الأولوية:** 🟠 عالية
- **الوصف:** دالة `getServerStats` في `serversController.js` لا تفلتر `WHERE deleted_at IS NULL`، مما يجعل السيرفرات المحذوفة تُحتسب في الإحصائيات
- **الحل:** إضافة `WHERE deleted_at IS NULL` لكل queries في `getServerStats`

---

### 25.4 🔲 إصلاح KPI card "Providers" — key mismatch
- **الحالة:** لم تبدأ 🔲
- **الأولوية:** 🟠 عالية
- **الوصف:** الباكند يرجع `providers_count` لكن الفرونت يقرأ `stats.total_providers` — الكارت دايماً فاضي
- **الحل:** توحيد الاسم بين `serversController.js` و`Servers.jsx`

---

### 25.5 🔲 إضافة Search Bar على قائمة السيرفرات
- **الحالة:** لم تبدأ 🔲
- **الأولوية:** 🟡 متوسطة
- **الوصف:** لا يوجد بحث في واجهة السيرفرات — مع وجود عدد كبير من السيرفرات يصعب الإيجاد
- **الحل:** إضافة input بحث في الـ toolbar يفلتر بالاسم / IP / Provider / OS، مع debounce 300ms

---

### 25.6 🔲 تفعيل Health History Chart في الفرونت
- **الحالة:** لم تبدأ 🔲
- **الأولوية:** 🟡 متوسطة
- **الوصف:** endpoint `GET /health/:id/history` موجود ويرجع آخر 48 snapshot، لكن الـ HealthModal لا يستدعيه ولا يعرض الرسم البياني
- **الحل:** إضافة LineChart (Recharts) في تاب Stats بـ HealthModal يعرض تاريخ CPU/RAM/Disk %

---

### 25.7 🔲 إضافة حقل SSH Key في فورم الإضافة/التعديل
- **الحالة:** لم تبدأ 🔲
- **الأولوية:** 🟡 متوسطة
- **الوصف:** الباكند يقبل ويشفر `ssh_key` لكن الفورم في الفرونت لا يحتوي على هذا الحقل — المستخدم لا يستطيع حفظ SSH key
- **الحل:** إضافة textarea في قسم "بيانات الوصول" بالفورم مع toggle إظهار/إخفاء

---

### 25.8 🔲 إعادة تصميم الواجهة بـ Glass-card + Dark Mode
- **الحالة:** لم تبدأ 🔲
- **الأولوية:** 🔵 تحسين
- **الوصف:** الواجهة الحالية تستخدم `bg-white` بسيط بدون dark mode — لا تتناسب مع تصميم الموديولات الجديدة (NetworkIPs, VoIP, PrintManagement)
- **الحل:** إعادة تصميم الكروت بنمط glass-card المعتمد في المشروع:
  ```
  rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 backdrop-blur-xl
  ```

---

### 25.9 🔲 تغيير الـ Tab الافتراضي إلى Manual
- **الحالة:** لم تبدأ 🔲
- **الأولوية:** 🔵 تحسين
- **الوصف:** `serverTab` يبدأ افتراضياً بتاب "AD / Proxmox" — المستخدم الجديد يرى تاباً فارغاً بدل تاب "Manual" حيث يبدأ الإضافة
- **الحل:** تغيير `useState('ad')` إلى `useState('manual')` في `Servers.jsx`

---

### 📊 ملخص المرحلة 25

| # | المشكلة | الأولوية | الحالة |
|---|---------|---------|--------|
| 25.1 | Init file لجداول Health | 🔴 حرج | 🔲 |
| 25.2 | أعمدة proxmox في initDb.js | 🔴 حرج | 🔲 |
| 25.3 | getServerStats + deleted_at | 🟠 عالية | 🔲 |
| 25.4 | KPI Providers — key mismatch | 🟠 عالية | 🔲 |
| 25.5 | Search Bar | 🟡 متوسطة | 🔲 |
| 25.6 | Health History Chart | 🟡 متوسطة | 🔲 |
| 25.7 | SSH Key في الفورم | 🟡 متوسطة | 🔲 |
| 25.8 | Glass-card + Dark Mode | 🔵 تحسين | 🔲 |
| 25.9 | Tab افتراضي Manual | 🔵 تحسين | 🔲 |

---

## ✅ المرحلة 26: إدارة السويتشات + تنبيه تسجيل الدخول (8 أبريل 2026)

### 26.1 ✅ موديول Switch Management — SNMP Read-Only Monitoring

- **الحالة:** مكتمل ✅
- **الوصف:** موديول كامل لمراقبة سويتشات Cisco عبر SNMP v2c (قراءة فقط)
- **التفاصيل:**
  - **Topology:** CoreSW-Master (Nexus 3064T) + MGMT-DISTSW + PROD-DISTSW (Catalyst 3650-48PS) + 6 Access switches
  - **10 switches:** 10.1.20.1 → 10.1.20.11 (management VLAN 20), community: `SOBEK-RO`
  - **Backend:**
    - `backend/config/initSwitches.js` — 3 جداول: `switches`, `switch_ports`, `switch_alerts` + 4 indexes
    - `backend/utils/snmpSwitchClient.js` — SNMP client: `getSysInfo()` + `getPorts()` (IF-MIB + ifXTable، 64-bit counters، ifType filter: ethernetCsmacd + ieee8023adLag)
    - `backend/services/switchPollingService.js` — polling كل 2 دقيقة، alerts تلقائية (port_down / port_up / switch_offline / switch_online)، auto-resolve عند عودة الـ port
    - `backend/controllers/switchesController.js` — getAll, getStats, getAlerts, resolveAlert, resolveAllAlerts, getSwitchPorts, testConnection, pollNow, createSwitch, updateSwitch, deleteSwitch
    - `backend/routes/switches.js` — 11 Route مع permissions `switches_view` / `switches_manage`
    - `backend/server.js` — تسجيل الـ route + initSwitches + startSwitchPolling + graceful shutdown
  - **Frontend:**
    - `SwitchManagement.jsx` — glass-card UI مع 6 KPI cards + switch cards مجمعة بـ group + port visualization modal (grid ملون: أخضر=up, أحمر=down, رمادي=admin-down, سماوي=LAG) + alerts modal + CRUD + auto-refresh 30 ثانية
    - `App.jsx` — Route `/switches`
    - `Layout.jsx` — NavItem في Monitoring + SwitchNavIcon SVG
    - `PageHeader.jsx` — `/switches` → `monitoring`
    - `UserManagement.jsx` — permissions: `switches_view` + `switches_manage`
    - `ar.js` + `en.js` — ~35 مفتاح ترجمة: `switches.*` + `nav.switches` + `permSwitches`

### 26.2 ✅ تنبيه تسجيل الدخول بالإيميل (Login Notification Email)

- **الحالة:** مكتمل ✅
- **الوصف:** عند كل تسجيل دخول ناجح، يُرسل إيميل تنبيه للمستخدم نفسه بوقت الدخول وعنوان IP
- **التفاصيل:**
  - `backend/services/emailService.js` — دالة `sendLoginNotificationEmail({ fullName, email, ip, loginAt })`: إيميل HTML احترافي بتوقيت مصر (Africa/Cairo) + IP + اسم الحساب + تحذير "لم تكن أنت؟"
  - `backend/controllers/authController.js` — استدعاء `sendLoginNotificationEmail` بعد نجاح الـ login (local users + AD users)، مع دالة `getClientIp()` لقراءة IP من `x-forwarded-for` أو `remoteAddress`
  - الإيميل يُرسل async (لا يوقف تسجيل الدخول لو فشل الإرسال)

### 📊 ملخص المرحلة 26

| # | الميزة | الحالة |
|---|--------|--------|
| 26.1 | Switch Management — SNMP Monitoring | ✅ مكتمل |
| 26.2 | Login Notification Email | ✅ مكتمل |

---

## 🔲 المرحلة 27: مراقبة متقدمة للسويتشات — Advanced Switch Monitoring

### 27.1 ✅ MAC Address Table — جدول عناوين MAC
- **الحالة:** مكتمل ✅
- **تاريخ الانتهاء:** 8 أبريل 2026
- **الوصف:** قراءة MAC Address Table من السويتشات عبر SNMP لمعرفة أي جهاز متصل على أي بورت
- **التفاصيل:**
  - **Backend SNMP** (`snmpSwitchClient.js`): دوال جديدة `walkMacColumn()` + `walkBridgePort()` + `fetchVlanMacTable()` + `getMacTable()`
    - يدعم Cisco IOS: VTP VLAN discovery + community@vlan indexing + BRIDGE-MIB
    - يدعم NX-OS: Q-BRIDGE-MIB fallback
    - يقرأ: dot1dTpFdbAddress/Port/Status + dot1dBasePortIfIndex
  - **Backend Controller** (`switchesController.js`): endpoint `getMacTableCtrl` — يجلب MAC table من SNMP مباشرة، يربط ifIndex→ifName، يُثري البيانات من `network_ips` (IP, hostname, assigned_to, department)
  - **Backend Route** (`routes/switches.js`): `GET /:id/mac-table` بصلاحية `switches_view`
  - **Frontend** (`SwitchManagement.jsx`): تاب رابع "MAC Table" مع:
    - dropdown لاختيار السويتش + زر Fetch
    - بحث بـ MAC / IP / hostname / port / VLAN
    - جدول: MAC Address | VLAN | Port | IP | Hostname | Assigned To | Status
    - badges: عدد entries + learned count + VLAN count
    - حالة loading مع رسالة SNMP

### 27.2 ✅ LLDP/CDP Neighbors — اكتشاف الأجهزة المجاورة
- **الحالة:** مكتمل ✅
- **تاريخ الانتهاء:** 8 أبريل 2026
- **الوصف:** قراءة بيانات LLDP و CDP من SNMP لمعرفة السويتشات المتصلة ببعض
- **التفاصيل:**
  - **Backend SNMP** (`snmpSwitchClient.js`): دوال `walkLldpColumn()` + `walkCdpColumn()` + `parseCdpAddress()` + `getNeighbors()`
    - LLDP-MIB: remSysName, remPortId, remPortDesc, remSysDesc
    - CISCO-CDP-MIB: cacheDeviceId, cacheDevicePort, cachePlatform, cacheAddress
    - Deduplication: لو الجار موجود في LLDP و CDP، يُضاف مرة واحدة
  - **Backend Controller**: `getNeighborsCtrl` — يجلب LLDP+CDP، يربط localIfIndex→ifName، يطابق remote device مع السويتشات المسجلة
  - **Backend Route**: `GET /:id/neighbors` بصلاحية `switches_view`
  - **Frontend**: تاب خامس "Neighbors" مع:
    - dropdown لاختيار السويتش + زر Discover
    - بطاقات كارد لكل جار: local port ← protocol → remote port
    - badges: LLDP count + CDP count + known devices
    - تمييز الأجهزة المسجلة في النظام بعلامة "Registered"

### 27.3 ✅ Network Topology Map — خريطة الشبكة التفاعلية
- **الحالة:** مكتمل ✅
- **تاريخ الانتهاء:** 8 أبريل 2026
- **الوصف:** رسم تلقائي لتوبولوجي الشبكة من بيانات LLDP/CDP
- **التفاصيل:**
  - **Backend Controller**: `getTopology` — يجمع بيانات LLDP/CDP من كل السويتشات المتصلة بالتوازي، يبني nodes + links مع deduplication
  - **Backend Route**: `GET /switches/topology` بصلاحية `switches_view`
  - **Frontend**: تاب "Topology" مدمج يحتوي:
    - خريطة SVG تفاعلية: nodes (دوائر) ملونة حسب الحالة + links (خطوط) بين السويتشات
    - تخطيط شعاعي (radial layout) حسب المجموعات
    - Legend + إحصائيات (عدد السويتشات والروابط)
    - قسم اكتشاف الجيران لكل سويتش بالكروت (LLDP/CDP)

### 27.4 ✅ Bandwidth Utilization Heatmap — خريطة حرارية للترافيك
- **الحالة:** مكتمل
- **الوصف:** عرض كل البورتات ملونة حسب نسبة استهلاك الباندويث
- **ما تم تنفيذه:**
  - Backend: كويري `port_utilization` في getDashboard — أعلى 50 بورت بالترافيك مع السرعة والنوع
  - Frontend: شبكة مربعات ملونة حسب حجم الترافيك (أخضر → أصفر → برتقالي → أحمر)
  - Tooltip يعرض اسم البورت والسويتش والترافيك IN/OUT بالـ MB
  - Legend ملون يوضح مستويات الترافيك

### 27.5 ✅ Port Error Trends — تاريخ الأخطاء بالرسم البياني
- **الحالة:** مكتمل
- **الوصف:** رسم بياني لتطور أخطاء كل بورت مع الوقت
- **ما تم تنفيذه:**
  - Backend: كويري `error_trends` في getDashboard — أخطاء كل 30 دقيقة آخر 24 ساعة من `switch_port_history`
  - Frontend: AreaChart (Recharts) بخطين: RX Errors (أحمر) + TX Errors (برتقالي) مع gradient fill
  - عرض ضمن Dashboard tab في Row 5 جنب الـ Heatmap

### 27.6 ✅ Alert Notifications — إشعارات خارجية (Email + Telegram)
- **الحالة:** مكتمل
- **الوصف:** إرسال إشعارات فورية عند سقوط سويتش أو بورت + تقرير يومي
- **ما تم تنفيذه:**
  - Backend: `utils/telegramBot.js` — إرسال رسائل Telegram عبر HTTP (بدون مكتبة خارجية)
  - Backend: `sendSwitchAlertEmail` + `sendSwitchDailyReportEmail` في emailService.js
  - Backend: تكامل مع switchPollingService — إرسال إشعارات تلقائية عند كل تنبيه
  - Backend: `GET/PUT /switches/notify-settings` + `POST /switches/test-telegram`
  - DB: 10 أعمدة جديدة في `notification_preferences` (تفعيل/تعطيل كل نوع)
  - Frontend: لوحة إعدادات الإشعارات في تاب التنبيهات (Email + Telegram toggles + event types + daily report)
  - دعم تجربة اتصال Telegram مباشرة من الواجهة
  - تقرير يومي مجدول (يتم كل ساعة والتحقق من الوقت المحدد)

### 📊 ملخص المرحلة 27

| # | الميزة | الحالة |
|---|--------|--------|
| 27.1 | MAC Address Table | ✅ مكتمل |
| 27.2 | LLDP/CDP Neighbors | ✅ مكتمل |
| 27.3 | Network Topology Map | ✅ مكتمل |
| 27.4 | Bandwidth Utilization Heatmap | ✅ مكتمل |
| 27.5 | Port Error Trends | ✅ مكتمل |
| 27.6 | Alert Notifications (Email + Telegram) | ✅ مكتمل |

---

## 🔲 المرحلة 28 — Switch Advanced Monitoring (مونيتورنج متقدم)

> كل العمليات read-only عبر SNMP GET/WALK — لا تؤثر على أداء السويتشات

### 28.1 ✅ VLAN Overview — عرض شامل للـ VLANs
- **الحالة:** مكتمل
- **الوصف:** عرض كل الـ VLANs على كل سويتش مع توزيع البورتات
- **ما تم تنفيذه:**
  - Backend: `getVlans()` في snmpSwitchClient — Cisco VTP-MIB + Q-BRIDGE-MIB fallback
  - Backend: `vmMembershipTable` (access ports) + `vlanTrunkPortDynamicStatus` (trunk detection)
  - Backend: `getVlansCtrl` (per-switch) + `getVlanOverview` (all switches scan)
  - Routes: `GET /switches/vlans/overview` + `GET /switches/:id/vlans`
  - Frontend: تاب VLANs جديد بوضعين:
    - Overview: مسح كل السويتشات + كروت VLAN عالمية + جدول مقارنة
    - Per Switch: VLAN list + جدول Port Assignments (port, VLAN, mode, status, speed)

### 28.2 ✅ PoE Monitoring — مراقبة الطاقة
- **الحالة:** مكتمل
- **الوصف:** مراقبة استهلاك الطاقة PoE لكل بورت
- **ما تم تنفيذه:**
  - Backend: `getPoeStatus()` — POWER-ETHERNET-MIB + Cisco cpeExtPsePort (milliwatts per port)
  - PSE Module cards: nominal watts, used watts, percentage bar
  - Port table: status (delivering/searching/fault), power, max power, class
  - Auto-detect PoE support — shows "not supported" gracefully

### 28.3 ✅ Switch Health — صحة السويتش (CPU/Memory/Temp)
- **الحالة:** مكتمل
- **الوصف:** مراقبة CPU + Memory + Temperature لكل سويتش
- **ما تم تنفيذه:**
  - Backend: `getHealth()` — CISCO-PROCESS-MIB + MEMORY-POOL-MIB + ENVMON-MIB
  - CPU gauges (1 min + 5 min), Memory pools with percentage bars
  - Temperature sensors with threshold bars and state badges
  - Fan status + Power Supply status cards
  - `GET /switches/health/overview` — scan all online switches at once
  - Frontend: تاب "Health & PoE" مشترك مع overview cards + per-switch details

### 28.4 ✅ STP Status — حالة Spanning Tree
- **الحالة:** مكتمل ✅
- **الوصف:** عرض حالة STP وتنبيه عند Topology Changes
- **التفاصيل:**
  - Backend: `getStpStatus()` في snmpSwitchClient.js — BRIDGE-MIB scalars + per-port state
  - OIDs: dot1dStpDesignatedRoot, dot1dStpRootCost, dot1dStpRootPort, dot1dStpTopChanges, dot1dStpTimeSinceTopologyChange
  - Per-port: dot1dStpPortState, DesignatedRoot, DesignatedCost, DesignatedBridge, Priority, PathCost
  - Bridge ID parser: priority (2 bytes) + MAC (6 bytes)
  - Role heuristic: root/designated/alternate/disabled
  - Controller: `getStpCtrl` مع enrichment بأسماء البورتات
  - Route: `GET /:id/stp`
  - Frontend: تاب "STP" جديد — 4 KPI cards (Root Bridge, Priority, Root Cost, Topology Changes) + port table مع state/role/cost

### 28.5 ✅ Port Utilization Report — تقرير استخدام البورتات
- **الحالة:** مكتمل ✅
- **الوصف:** تقرير شامل باستخدام وحالة كل البورتات
- **التفاصيل:**
  - Backend: `getPortUtilization` — DB query لكل switch_ports مع enrichment
  - Global KPIs: total/up/unused/utilization %
  - Per-switch breakdown: utilization bar + unused/highTraffic/error counts
  - Top 20 traffic ports + unused ports (capacity planning) + error ports
  - Route: `GET /switches/port-utilization`
  - Frontend: تاب "Port Report" — group filter + KPIs + per-switch bars + 3 tables

### 28.6 ✅ Availability Report — تقرير التوافر
- **الحالة:** مكتمل ✅
- **الوصف:** تقرير نسبة Uptime لكل سويتش
- **التفاصيل:**
  - Backend: `getAvailability` — يحسب uptime % من switch_alerts (online/offline events)
  - حساب downtime + outage count + MTTR لكل سويتش
  - Timeline بياني hourly buckets للانقطاعات
  - فلتر بالفترة: 7/30/90 يوم
  - Route: `GET /switches/availability?days=30`
  - Frontend: تاب "Availability" — 3 KPIs + per-switch table بـ uptime bars + timeline chart

### 28.7 ✅ Port Security Monitoring — مراقبة أمان البورتات
- **الحالة:** مكتمل ✅
- **الوصف:** مراقبة MAC violations وأمان البورتات
- **التفاصيل:**
  - Backend: `getPortSecurity()` في snmpSwitchClient.js — CISCO-PORT-SECURITY-MIB
  - OIDs: cpsIfPortSecurityEnable, cpsIfPortSecurityStatus, cpsIfMaxSecureMacAddr, cpsIfCurrentSecureMacAddrCount, cpsIfViolationAction, cpsIfViolationCount, cpsIfSecureLastMacAddress
  - Controller: `getPortSecurityCtrl` مع enrichment بأسماء البورتات + network_ips lookup للـ violation MAC
  - Route: `GET /:id/port-security`
  - Frontend: تاب "Port Security" — 4 KPIs + violation alerts + full port table

### 📊 ملخص المرحلة 28

| # | الميزة | الحالة |
|---|--------|--------|
| 28.1 | VLAN Overview | ✅ مكتمل |
| 28.2 | PoE Monitoring | 🔲 لم يبدأ |
| 28.3 | Switch Health (CPU/Memory/Temp) | 🔲 لم يبدأ |
| 28.4 | STP Status | ✅ مكتمل |
| 28.5 | Port Utilization Report | ✅ مكتمل |
| 28.6 | Availability Report | ✅ مكتمل |
| 28.7 | Port Security Monitoring | ✅ مكتمل |


---

## المرحلة 29 — ميزات متعددة

### 29.1 ✅ SNMP Printer Email Alerts — تنبيهات البريد الإلكتروني للطابعات
- **الحالة:** مكتمل ✅
- **الوصف:** إرسال بريد إلكتروني عند اكتشاف مشاكل في الطابعات
- **التفاصيل:**
  - تنبيه عند انقطاع الطابعة (offline)
  - تنبيه عند خطأ أو ورق عالق (paper jam/error)
  - تنبيه عند تونر فارغ (≤5%)
  - تنبيه عند تونر منخفض (≤15%)
  - نظام dedup: مجموعة `emailAlertedPrinters` لمنع إرسال بريد متكرر
  - يمسح التنبيه عند العودة للوضع الطبيعي
  - ملف: `backend/services/printerPollingService.js`

### 29.2 ✅ CSAT — تقييم رضا العملاء بعد إغلاق التذاكر
- **الحالة:** مكتمل ✅
- **الوصف:** نظام تقييم كامل يُرسَل للمستخدم بعد إغلاق التذكرة
- **التفاصيل:**
  - جدول `ticket_csat` في قاعدة البيانات (initCSAT.js)
  - بريد إلكتروني تلقائي عند إغلاق/حل التذكرة بأزرار إيموجي (😞😐🙂😊🤩)
  - صفحة عامة `/feedback/:ticket_number` لاستقبال التقييم بدون تسجيل دخول
  - عرض التقييم داخل تفاصيل التذكرة في الإدارة
  - API: `POST /csat/:ticket_number` (عام)، `GET /csat/stats`، `GET /csat/ticket/:id` (admin)

### 29.3 ✅ Password Vault Folders — مجلدات/مجموعات كلمات المرور
- **الحالة:** مكتمل ✅
- **الوصف:** تنظيم كلمات المرور في مجلدات مع sidebar للتصفية
- **التفاصيل:**
  - جدول `vault_folders` + عمود `folder_id` في `password_vault` (initVaultFolders.js)
  - Sidebar يسار بمجلدات ملونة + عداد الإدخالات
  - فلاتر: الكل / المفضلة / بدون مجلد / مجلد محدد
  - إنشاء/تعديل/حذف المجلدات مع اختيار اللون
  - نقل أي إدخال لمجلد من كارد كلمة المرور (📂 نقل)
  - حقل مجلد في نموذج الإضافة/التعديل

### 📊 ملخص المرحلة 29

| # | الميزة | الحالة |
|---|--------|--------|
| 29.1 | SNMP Printer Email Alerts | ✅ مكتمل |
| 29.2 | CSAT — تقييم رضا العملاء | ✅ مكتمل |
| 29.3 | Password Vault Folders | ✅ مكتمل |

### 29.4 ✅ Printer Live Monitor Dashboard — تحسينات
- **الحالة:** مكتمل ✅
- **الوصف:** تحسين تاب "Live Monitor" في Print Management
- **التفاصيل:**
  - شريط ملخص علوي: إجمالي المراقَبة / Online / Offline / تحذير
  - زر "فحص فوري" (⚡) يشغل SNMP poll على الفور دون انتظار الـ 2 دقيقة
  - Backend endpoint: `POST /print-management/monitoring/force-poll`
  - Auto-refresh كل 30 ثانية + زر تحديث يدوي

### 29.5 ✅ داشبورد التقارير المتقدم
- **الحالة:** مكتمل ✅
- **الوصف:** صفحة تقارير تفاعلية شاملة بـ recharts
- **التفاصيل:**
  - مسار: `/reports` في الـ sidebar تحت داشبورد
  - 5 تابات:
    1. **🎫 التذاكر** — تريند شهري (AreaChart)، توزيع تصنيفات (BarChart)، توزيع أولويات (PieChart)
    2. **⏱ SLA** — تريند امتثال شهري (LineChart)، gauge امتثال دائري، أوقات متوسطة
    3. **👥 الفريق** — BarChart أداء الفنيين، جدول تفصيلي مع avg_resolution_hours وCSAT
    4. **🖥 الأجهزة** — PieChart حسب النوع، BarChart حسب القسم، تريند صيانة شهري
    5. **⭐ CSAT** — تريند متوسط التقييم الشهري، توزيع النجوم مع إيموجي
  - Backend: `backend/controllers/reportsController.js` + `backend/routes/reports.js`
  - Routes: `GET /reports/tickets/trend`, `/reports/sla`, `/reports/team`, `/reports/assets`, `/reports/csat`

### 29.6 ✅ إصلاح crash البيكند — reports route
- **الحالة:** مكتمل ✅
- **الوصف:** إصلاح `MODULE_NOT_FOUND` كان بيخلي البيكند يكرش عند الـ startup
- **التفاصيل:**
  - `backend/routes/reports.js` كان بيعمل `require('../middleware/permissions')` وهو ملف مش موجود
  - تم التصحيح: يستورد `requirePermission` من `../middleware/auth` زي باقي الروتات

### 29.7 ✅ Sidebar Accordion — سيكشنز قابلة للطي
- **الحالة:** مكتمل ✅
- **الوصف:** تحويل الـ Sidebar من "كل السيكشنز مفتوحة دايماً" إلى Accordion style
- **التفاصيل:**
  - كل السيكشنز تبدأ مقفلة عند فتح السيستم
  - لما تفتح صفحة — السيكشن اللي فيها بتفتح تلقائياً (useEffect على location.pathname)
  - لما تضغط على سيكشن — بتفتح وكل السيكشنز التانية بتتقفل (accordion)
  - ملف: `frontend/src/components/Layout.jsx`

### 29.9 ✅ Global Search — بحث شامل Ctrl+K
- **الحالة:** مكتمل ✅
- **تاريخ الانتهاء:** 6 مايو 2026
- **الوصف:** بحث موحد في كل السيستم بضغطة `Ctrl+K`
- **التفاصيل:**
  - **Backend:** `GET /api/v1/search?q=` — يبحث في 5 جداول دفعة واحدة بـ Promise.all
  - **بيبحث في:** التذاكر (رقم + عنوان + اسم) · الموظفين (اسم + إيميل + وظيفة) · الأجهزة (brand/model/asset_tag/serial) · الليسنزات (name/vendor) · المهام (title/description)
  - **Frontend:** `GlobalSearch.jsx` — overlay احترافي بـ backdrop blur
  - زر "بحث…" في الـ Topbar مع اختصار `⌘K`
  - Debounce 280ms — نتائج فورية
  - تنقل بالكيبورد: ↑↓ للتنقل، Enter للفتح، Esc للإغلاق
  - نتائج مجمعة حسب النوع مع أيقونة + لون مميز لكل قسم
  - Footer بعدد النتائج + hints للكيبورد
  - ملفات: `backend/controllers/searchController.js` + `backend/routes/search.js` + `frontend/src/components/GlobalSearch.jsx`
  - Commit: `889b13f`

### 29.8 ✅ Reports Dashboard — إعادة تصميم احترافية
- **الحالة:** مكتمل ✅
- **تاريخ الانتهاء:** 6 مايو 2026
- **الوصف:** إعادة تصميم كاملة لصفحة التقارير بـ Dashboard احترافي
- **التفاصيل:**
  - Sidebar عمودي ثابت (RTL) بـ 6 أقسام مع أيقونة + عنوان + وصف + نقطة ملونة
  - Topbar بـ breadcrumb للقسم الحالي + nav أفقي للموبايل
  - **6 أقسام:** نظرة عامة | التذاكر & SLA | أداء الفريق | الأجهزة | CSAT | الليسنزات
  - **نظرة عامة:** 6 KPI cards تجمع كل السيستم + تريند تذاكر + pie أجهزة + top 5 فنيين بـ progress bars
  - **التذاكر & SLA:** 4 KPIs + area chart + bar تصنيف + pie أولويات + SLA gauge دائري + trend مركّب
  - **الفريق:** 4 KPIs + bar مقارنة + جدول تفصيلي بـ progress bar إنجاز لكل فني
  - **الأجهزة:** 4 KPIs + pie نوع + bar أقسام + composed chart صيانة شهري
  - **CSAT:** 4 KPIs + composed trend + توزيع نجوم بـ emoji + animated progress bars
  - **الليسنزات:** 4 KPIs + pie نوع + bar مقاعد + قائمة منتهية قريباً ببادجات ملونة
  - AnimatePresence smooth transitions بين الأقسام
  - StatCard مع colored border accent + icon + glow خلفي
  - ملف: `frontend/src/components/Reports.jsx`
  - Commit: `04a891f`

### 30.0 ✅ سجل النشاطات — Timeline مرئي
- **الحالة:** مكتمل ✅
- **تاريخ الانتهاء:** 7 مايو 2026
- **الوصف:** إعادة تصميم كاملة لصفحة Activity Logs بتصميم Timeline تفاعلي
- **التفاصيل:**
  - Timeline عمودي مع خط رأسي وأيقونات ملونة لكل نوع عملية
  - تجميع السجلات بالتاريخ: اليوم / أمس / منذ X أيام / تاريخ
  - 10 أنواع عمليات بألوان مميزة: إنشاء (أخضر) / تعديل (أزرق) / حذف (أحمر) / دخول (نيلي) / خروج / تصدير / استيراد / تعيين / إلغاء تعيين / عرض
  - Stats pills في الأعلى: إحصائيات اليوم + 30 يوم لكل نوع عملية + الإجمالي
  - Filter panel قابل للطي: بحث + نوع العملية + نوع الكيان + نطاق تاريخ
  - Pagination احترافية بـ 40 سجل/صفحة
  - Framer Motion animations: fade-in مع delay متتالي لكل سجل
  - Dark mode كامل
  - ملف: `frontend/src/components/ActivityLogs.jsx`

### 30.1 ✅ Print Analytics — فلاتر وـ Pagination
- **الحالة:** مكتمل ✅
- **تاريخ الانتهاء:** 7 مايو 2026
- **الوصف:** تحسين تاب Analytics في Print Dashboard بفلاتر وترقيم صفحات
- **التفاصيل:**
  - Filter panel قابل للطي فوق جدول الوظائف: فلتر طابعة + بحث مستخدم + نطاق تاريخ
  - Pagination كاملة بدل limit=20 الثابت — 20 وظيفة/صفحة مع ناف بين الصفحات
  - Jobs count يُعرض في header الجدول
  - Stats ومخططات KPIs تبقى كما هي (لا تتغير بالفلاتر)
  - ملف: `frontend/src/components/ITManagement/PrintDashboard/components/AnalyticsTab.tsx`

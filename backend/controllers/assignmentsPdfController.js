const puppeteer = require('puppeteer');
const pool = require('../config/database');
const { getLogoHTML } = require('../utils/logoHelper');
const logger = require('../utils/logger');
const pdfTranslations = require('../config/pdfTranslations');

// Generate Assignments Report PDF
const generateAssignmentsReportPDF = async (req, res) => {
  try {
    const lang = req.query.lang === 'en' ? 'en' : 'ar';
    const T = pdfTranslations[lang];
    const dir = lang === 'ar' ? 'rtl' : 'ltr';
    const dateLocale = lang === 'ar' ? 'ar-SA' : 'en-GB';
    const fontImport = lang === 'ar'
      ? `@import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;600;700;800&display=swap');`
      : `@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');`;
    const fontFamily = lang === 'ar' ? "'Tajawal', 'Segoe UI', Tahoma, sans-serif" : "'Inter', 'Segoe UI', system-ui, sans-serif";
    const thAlign = dir === 'rtl' ? 'right' : 'left';
    // Fetch assignments with filters
    let query = `
      SELECT da.*, 
             d.asset_tag, d.brand, d.model, d.serial_number,
             dt.name as device_type_name,
             e.full_name as employee_name, e.employee_code,
             dep.name as department_name
      FROM device_assignments da
      LEFT JOIN devices d ON da.device_id = d.id
      LEFT JOIN device_types dt ON d.device_type_id = dt.id
      LEFT JOIN employees e ON da.employee_id = e.id
      LEFT JOIN departments dep ON e.department_id = dep.id
      ORDER BY da.assigned_date DESC
    `;
    
    const result = await pool.query(query);
    const assignments = result.rows;
    
    // Get statistics
    const statsResult = await pool.query(`
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN returned_date IS NULL THEN 1 END) as active,
        COUNT(CASE WHEN returned_date IS NOT NULL THEN 1 END) as returned,
        COUNT(DISTINCT employee_id) as unique_employees,
        COUNT(DISTINCT device_id) as unique_devices
      FROM device_assignments
    `);
    const stats = statsResult.rows[0];
    
    // Get department summary
    const deptResult = await pool.query(`
      SELECT dep.name, COUNT(da.id) as count
      FROM device_assignments da
      LEFT JOIN employees e ON da.employee_id = e.id
      LEFT JOIN departments dep ON e.department_id = dep.id
      WHERE da.returned_date IS NULL
      GROUP BY dep.id, dep.name
      ORDER BY count DESC
      LIMIT 6
    `);
    const departments = deptResult.rows;
    
    const today = new Date().toLocaleDateString(dateLocale, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'long'
    });
    
    const reportDate = new Date().toISOString().split('T')[0];

    const htmlContent = `
<!DOCTYPE html>
<html dir="${dir}" lang="${lang}">
<head>
  <meta charset="UTF-8">
  <title>${T.assign_title} - ${reportDate}</title>
  <style>
    ${fontImport}
    
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    @page {
      size: A4 landscape;
      margin: 8mm;
    }
    
    body {
      font-family: ${fontFamily};
      background: #fff;
      color: #1f2937;
      font-size: 10px;
      line-height: 1.4;
      direction: ${dir};
    }
    
    .page {
      padding: 12px;
      background: white;
    }
    
    .header {
      background: linear-gradient(135deg, #7c3aed 0%, #a855f7 50%, #8b5cf6 100%);
      color: white;
      padding: 18px 22px;
      border-radius: 12px;
      margin-bottom: 12px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    
    .header-right h1 {
      font-size: 22px;
      font-weight: 800;
      margin-bottom: 4px;
    }
    
    .header-right p {
      font-size: 13px;
      opacity: 0.9;
    }
    
    .header-left {
      text-align: left;
      font-size: 11px;
      opacity: 0.9;
    }
    
    .header-left .date {
      font-size: 10px;
      margin-top: 5px;
      background: rgba(255,255,255,0.2);
      padding: 4px 10px;
      border-radius: 15px;
    }
    
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 10px;
      margin-bottom: 12px;
    }
    
    .stat-card {
      background: white;
      border-radius: 10px;
      padding: 12px;
      text-align: center;
      border: 1px solid #e5e7eb;
      box-shadow: 0 2px 4px rgba(0,0,0,0.05);
    }
    
    .stat-card.total {
      background: linear-gradient(135deg, #7c3aed 0%, #a855f7 100%);
      color: white;
      border: none;
    }
    
    .stat-card.active {
      border-right: 4px solid #22c55e;
    }
    
    .stat-card.returned {
      border-right: 4px solid #6b7280;
    }
    
    .stat-card.employees {
      border-right: 4px solid #3b82f6;
    }
    
    .stat-card.devices {
      border-right: 4px solid #f59e0b;
    }
    
    .stat-number {
      font-size: 24px;
      font-weight: 800;
      display: block;
      margin-bottom: 2px;
    }
    
    .stat-label {
      font-size: 10px;
      opacity: 0.8;
    }
    
    .content-grid {
      display: grid;
      grid-template-columns: 200px 1fr;
      gap: 12px;
    }
    
    .sidebar {
      background: white;
      border-radius: 10px;
      border: 1px solid #e5e7eb;
      overflow: hidden;
    }
    
    .sidebar-header {
      padding: 10px 12px;
      font-weight: 700;
      font-size: 12px;
      background: linear-gradient(90deg, #f3e8ff 0%, #faf5ff 100%);
      border-bottom: 2px solid #a855f7;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    
    .dept-list {
      padding: 8px;
    }
    
    .dept-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 8px 10px;
      border-radius: 6px;
      margin-bottom: 4px;
      background: #f9fafb;
      border: 1px solid #e5e7eb;
    }
    
    .dept-name {
      font-weight: 600;
      color: #374151;
      font-size: 10px;
    }
    
    .dept-count {
      background: #7c3aed;
      color: white;
      padding: 2px 8px;
      border-radius: 10px;
      font-weight: 700;
      font-size: 10px;
    }
    
    .main-content {
      background: white;
      border-radius: 10px;
      border: 1px solid #e5e7eb;
      overflow: hidden;
    }
    
    .section-header {
      padding: 10px 14px;
      font-weight: 700;
      font-size: 13px;
      display: flex;
      align-items: center;
      gap: 8px;
      background: linear-gradient(90deg, #f3e8ff 0%, #faf5ff 100%);
      border-bottom: 2px solid #a855f7;
    }
    
    .section-header .icon {
      width: 26px;
      height: 26px;
      background: #7c3aed;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-size: 12px;
    }
    
    .table-container {
      overflow: hidden;
    }
    
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 9px;
    }
    
    thead {
      background: linear-gradient(90deg, #7c3aed 0%, #a855f7 100%);
      color: white;
    }
    
    th {
      padding: 8px 6px;
      text-align: ${thAlign};
      font-weight: 600;
      white-space: nowrap;
    }
    
    td {
      padding: 6px;
      border-bottom: 1px solid #e5e7eb;
      vertical-align: middle;
    }
    
    tr:hover {
      background: #faf5ff;
    }
    
    tr:nth-child(even) {
      background: #fafafa;
    }
    
    .status-badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 10px;
      font-size: 8px;
      font-weight: 600;
      white-space: nowrap;
    }
    
    .status-active {
      background: #dcfce7;
      color: #166534;
    }
    
    .status-returned {
      background: #f3f4f6;
      color: #4b5563;
    }
    
    .asset-tag {
      font-family: 'Consolas', monospace;
      background: #f1f5f9;
      padding: 2px 5px;
      border-radius: 4px;
      font-size: 8px;
      direction: ltr;
      display: inline-block;
    }
    
    .employee-cell {
      display: flex;
      flex-direction: column;
      gap: 1px;
    }
    
    .employee-name {
      font-weight: 600;
      color: #1f2937;
    }
    
    .employee-dept {
      font-size: 8px;
      color: #6b7280;
    }
    
    .device-cell {
      display: flex;
      flex-direction: column;
      gap: 1px;
    }
    
    .device-type {
      font-weight: 600;
      color: #7c3aed;
    }
    
    .device-model {
      font-size: 8px;
      color: #6b7280;
    }
    
    .date-cell {
      font-size: 9px;
      color: #374151;
    }
    
    .footer {
      background: linear-gradient(135deg, #7c3aed 0%, #8b5cf6 100%);
      color: white;
      padding: 10px 18px;
      border-radius: 10px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 12px;
      font-size: 9px;
    }
    
    .footer-left {
      opacity: 0.9;
    }
    
    .footer-right {
      display: flex;
      gap: 15px;
    }
    
    .footer-stat {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    
    .footer-stat span {
      font-weight: 700;
    }
    
    .no-data {
      text-align: center;
      padding: 25px;
      color: #6b7280;
    }
  </style>
</head>
<body>
  ${getLogoHTML('Sobek')}
  
  <div class="page">
    <!-- Header -->
    <div class="header">
      <div class="header-right">
        <h1>📋 ${T.assign_title}</h1>
        <p>${T.assign_subtitle}</p>
      </div>
      <div class="header-left">
        <div>${T.report_number}: IT-ASN-${reportDate.replace(/-/g, '')}</div>
        <div class="date">📅 ${today}</div>
      </div>
    </div>
    
    <!-- Statistics -->
    <div class="stats-grid">
      <div class="stat-card total">
        <span class="stat-number">${stats.total || 0}</span>
        <span class="stat-label">${T.assign_total}</span>
      </div>
      <div class="stat-card active">
        <span class="stat-number">${stats.active || 0}</span>
        <span class="stat-label">${T.assign_active}</span>
      </div>
      <div class="stat-card returned">
        <span class="stat-number">${stats.returned || 0}</span>
        <span class="stat-label">${T.assign_returned}</span>
      </div>
      <div class="stat-card employees">
        <span class="stat-number">${stats.unique_employees || 0}</span>
        <span class="stat-label">${T.assign_employees}</span>
      </div>
      <div class="stat-card devices">
        <span class="stat-number">${stats.unique_devices || 0}</span>
        <span class="stat-label">${T.assign_devices}</span>
      </div>
    </div>
    
    <!-- Content Grid -->
    <div class="content-grid">
      <!-- Sidebar - Departments -->
      <div class="sidebar">
        <div class="sidebar-header">
          <span>🏢</span> ${T.assign_by_dept}
        </div>
        <div class="dept-list">
          ${departments.length > 0 ? departments.map(dept => `
            <div class="dept-item">
              <span class="dept-name">${dept.name || T.unspecified}</span>
              <span class="dept-count">${dept.count || 0}</span>
            </div>
          `).join('') : `<div class="no-data">${T.assign_no_data}</div>`}
        </div>
      </div>
      
      <!-- Main Content - Assignments Table -->
      <div class="main-content">
        <div class="section-header">
          <div class="icon">📝</div>
          <span>${T.assign_list} (${assignments.length} ${T.assign_count_unit})</span>
        </div>
        <div class="table-container">
          ${assignments.length > 0 ? `
          <table>
            <thead>
              <tr>
                <th style="width: 20px">#</th>
                <th>${T.assign_col_employee}</th>
                <th>${T.assign_col_device}</th>
                <th>Asset Tag</th>
                <th>${T.assign_col_date}</th>
                <th>${T.assign_col_return}</th>
                <th>${T.assign_col_by}</th>
                <th>${T.assign_col_status}</th>
              </tr>
            </thead>
            <tbody>
              ${assignments.slice(0, 25).map((assignment, index) => `
                <tr>
                  <td style="text-align: center; font-weight: 600; color: #6b7280">${index + 1}</td>
                  <td>
                    <div class="employee-cell">
                      <span class="employee-name">${assignment.employee_name || '—'}</span>
                      <span class="employee-dept">${assignment.department_name || ''}</span>
                    </div>
                  </td>
                  <td>
                    <div class="device-cell">
                      <span class="device-type">${assignment.device_type_name || '—'}</span>
                      <span class="device-model">${assignment.brand || ''} ${assignment.model || ''}</span>
                    </div>
                  </td>
                  <td><span class="asset-tag">${assignment.asset_tag || '—'}</span></td>
                  <td class="date-cell">${assignment.assigned_date ? new Date(assignment.assigned_date).toLocaleDateString(dateLocale) : '—'}</td>
                  <td class="date-cell">${assignment.returned_date ? new Date(assignment.returned_date).toLocaleDateString(dateLocale) : '—'}</td>
                  <td style="font-size: 8px">${assignment.assigned_by || '—'}</td>
                  <td>
                    <span class="status-badge ${assignment.returned_date ? 'status-returned' : 'status-active'}">
                      ${assignment.returned_date ? T.assign_returned_badge : T.assign_active_badge}
                    </span>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          ${assignments.length > 25 ? `<div style="text-align: center; padding: 8px; color: #6b7280; font-size: 9px">... ${assignments.length - 25} ${T.assign_more}</div>` : ''}
          ` : `
          <div class="no-data">
            <p>${T.assign_no_records}</p>
          </div>
          `}
        </div>
      </div>
    </div>
    
    <!-- Footer -->
    <div class="footer">
      <div class="footer-left">
        ${T.assign_footer} | ${today}
      </div>
      <div class="footer-right">
        <div class="footer-stat">
          <span>✓</span> ${T.verified}
        </div>
        <div class="footer-stat">
          ${T.page} <span>1</span> ${T.of} <span>1</span>
        </div>
      </div>
    </div>
  </div>
</body>
</html>
    `;

    let browser;
    try {
      browser = await puppeteer.launch({
        headless: 'new',
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
          '--font-render-hinting=none'
        ]
      });

      const page = await browser.newPage();
      
      await page.setContent(htmlContent, { 
        waitUntil: 'networkidle0',
        timeout: 30000 
      });

      await page.evaluateHandle('document.fonts.ready');

      const pdfBuffer = await page.pdf({
        format: 'A4',
        landscape: true,
        printBackground: true,
        margin: {
          top: '5mm',
          right: '5mm',
          bottom: '5mm',
          left: '5mm'
        },
        preferCSSPageSize: true
      });

      await browser.close();

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=assignments_report_${reportDate}.pdf`);
      res.send(pdfBuffer);

    } catch (error) {
      logger.error('PDF Generation Error:', error);
      if (browser) await browser.close();
      res.status(500).json({ error: 'فشل في إنشاء ملف PDF', details: error.message });
    }
    
  } catch (error) {
    logger.error('Error generating assignments PDF:', error);
    res.status(500).json({ error: 'حدث خطأ في إنشاء التقرير' });
  }
};

// Generate Single Assignment Form PDF
const generateSingleAssignmentPDF = async (req, res) => {
  try {
    const { id } = req.params;
    const lang = req.query.lang === 'en' ? 'en' : 'ar';
    const dir = lang === 'ar' ? 'rtl' : 'ltr';
    const fontFamily = lang === 'ar'
      ? "'Tajawal', 'Segoe UI', Tahoma, sans-serif"
      : "'Inter', 'Segoe UI', system-ui, sans-serif";
    const fontImport = lang === 'ar'
      ? `@import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700&display=swap');`
      : `@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&display=swap');`;
    const dateLocale = lang === 'ar' ? 'ar-SA' : 'en-GB';

    const result = await pool.query(`
      SELECT da.*,
             d.asset_tag, d.brand, d.model, d.serial_number,
             d.cpu, d.ram, d.storage, d.os, d.ip_address, d.mac_address,
             dt.name as device_type_name, dt.name_ar as device_type_ar,
             e.full_name as employee_name, e.employee_code,
             dep.name as department_name
      FROM device_assignments da
      LEFT JOIN devices d ON da.device_id = d.id
      LEFT JOIN device_types dt ON d.device_type_id = dt.id
      LEFT JOIN employees e ON da.employee_id = e.id
      LEFT JOIN departments dep ON e.department_id = dep.id
      WHERE da.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Assignment not found' });
    }

    const a = result.rows[0];
    const { getLogoBase64 } = require('../utils/logoHelper');
    const logoBase64 = getLogoBase64();
    const today = new Date(a.assigned_date || new Date()).toLocaleDateString(dateLocale, {
      year: 'numeric', month: 'long', day: 'numeric'
    });

    const T = lang === 'ar' ? {
      it_dept: 'إدارة تقنية المعلومات',
      form_subtitle: 'نموذج استلام جهاز',
      form_number: 'رقم النموذج:',
      date: 'التاريخ:',
      employee_data: 'بيانات الموظف',
      device_data: 'بيانات الجهاز',
      credentials: 'بيانات الدخول',
      terms_title: 'الشروط والتعهدات',
      signatures: 'التوقيعات',
      name: 'الاسم',
      department: 'القسم',
      emp_id: 'الرقم الوظيفي',
      assign_date: 'تاريخ الاستلام',
      type: 'النوع',
      brand: 'الماركة',
      model: 'الطراز',
      serial: 'الرقم التسلسلي',
      condition: 'الحالة',
      valid: 'جيدة',
      cpu: 'المعالج',
      ram: 'الذاكرة',
      storage: 'التخزين',
      os: 'نظام التشغيل',
      win_user: 'مستخدم Windows',
      win_pass: 'كلمة مرور Windows',
      email: 'البريد الإلكتروني',
      email_pass: 'كلمة مرور البريد',
      cred_warning: 'سري للغاية - لا تشاركه مع أحد',
      term_1: 'أتعهد بالحفاظ على الجهاز واستخدامه لأغراض العمل فقط.',
      term_2: 'أتحمل مسؤولية أي أضرار ناتجة عن إهمالي.',
      term_3: 'أتعهد بإعادة الجهاز عند انتهاء الخدمة أو الطلب.',
      term_4: 'لا يحق لي إعارة الجهاز لأي شخص آخر.',
      term_5: 'أتعهد بإبلاغ القسم فور فقدان أو تلف الجهاز.',
      emp_signature: 'توقيع الموظف',
      it_signature: 'توقيع مسؤول تقنية المعلومات',
      date_line: 'التاريخ: .....................',
      footer: 'نظام إدارة تقنية المعلومات — سري وخاص بالموظف'
    } : {
      it_dept: 'IT Department',
      form_subtitle: 'Device Assignment Form',
      form_number: 'Form No:',
      date: 'Date:',
      employee_data: 'Employee Information',
      device_data: 'Device Details',
      credentials: 'Login Credentials',
      terms_title: 'Terms & Acknowledgment',
      signatures: 'Signatures',
      name: 'Name',
      department: 'Department',
      emp_id: 'Employee ID',
      assign_date: 'Assignment Date',
      type: 'Type',
      brand: 'Brand',
      model: 'Model',
      serial: 'Serial No.',
      condition: 'Condition',
      valid: 'Good',
      cpu: 'Processor',
      ram: 'RAM',
      storage: 'Storage',
      os: 'OS',
      win_user: 'Windows User',
      win_pass: 'Windows Password',
      email: 'Email Account',
      email_pass: 'Email Password',
      cred_warning: 'Strictly Confidential — Do not share',
      term_1: 'I commit to maintaining the device and using it for work purposes only.',
      term_2: 'I bear responsibility for any damage caused by my negligence.',
      term_3: 'I commit to returning the device upon end of service or request.',
      term_4: 'I may not lend the device to anyone else.',
      term_5: 'I commit to reporting immediately if the device is lost or damaged.',
      emp_signature: 'Employee Signature',
      it_signature: 'IT Officer Signature',
      date_line: 'Date: .....................',
      footer: 'IT Management System — Confidential'
    };

    const deviceTypeName = lang === 'ar' ? (a.device_type_ar || a.device_type_name || '—') : (a.device_type_name || a.device_type_ar || '—');

    const htmlContent = `<!DOCTYPE html>
<html dir="${dir}" lang="${lang}">
<head>
  <meta charset="UTF-8">
  <style>
    ${fontImport}
    * { margin: 0; padding: 0; box-sizing: border-box; }
    @page { size: A4; margin: 8mm; }
    body { font-family: ${fontFamily}; font-size: 11px; line-height: 1.4; color: #1f2937; direction: ${dir}; }
    .page { width: 210mm; max-height: 287mm; padding: 8mm 10mm; margin: 0 auto; background: white; }
    .header { background: #1e3a8a; color: white; padding: 12px 15px; border-radius: 8px; margin-bottom: 10px; text-align: center; }
    .header-inner { display: flex; align-items: center; justify-content: center; gap: 14px; }
    .header h1 { font-size: 18px; font-weight: 700; margin-bottom: 2px; }
    .header p { font-size: 12px; opacity: 0.9; }
    .meta-bar { display: flex; justify-content: space-between; background: #f1f5f9; padding: 8px 12px; border-radius: 6px; margin-bottom: 10px; font-size: 11px; }
    .meta-bar strong { color: #3b82f6; }
    .section { border: 1px solid #e5e7eb; border-radius: 6px; margin-bottom: 8px; overflow: hidden; }
    .section-header { padding: 6px 12px; font-weight: 700; font-size: 12px; }
    .section-header.blue { background: #dbeafe; color: #1e40af; border-bottom: 2px solid #3b82f6; }
    .section-header.green { background: #dcfce7; color: #166534; border-bottom: 2px solid #22c55e; }
    .section-header.amber { background: #fef3c7; color: #92400e; border-bottom: 2px solid #f59e0b; }
    .section-header.pink { background: #fce7f3; color: #9d174d; border-bottom: 2px solid #ec4899; }
    .section-body { padding: 10px 12px; }
    .data-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px 20px; }
    .data-item { display: flex; align-items: baseline; gap: 6px; font-size: 11px; border-bottom: 1px dotted #e5e7eb; padding-bottom: 5px; }
    .data-item .label { color: #6b7280; font-weight: 500; min-width: 70px; flex-shrink: 0; }
    .data-item .value { font-weight: 600; color: #1f2937; }
    .data-item .value.ltr { direction: ltr; font-family: 'Consolas', monospace; }
    .hw-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px 20px; margin-top: 8px; padding-top: 8px; border-top: 1px dashed #d1d5db; }
    .hw-item { background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 5px; padding: 5px 8px; }
    .hw-item.full { grid-column: span 2; }
    .hw-item .label { font-size: 9px; color: #0369a1; text-transform: uppercase; font-weight: 600; }
    .hw-item .value { font-weight: 600; color: #1f2937; font-size: 11px; margin-top: 2px; }
    .hw-item .value.ltr { direction: ltr; font-family: 'Consolas', monospace; }
    .cred-warning { background: #fef3c7; border: 1px solid #fcd34d; border-radius: 4px; padding: 5px 8px; margin-bottom: 6px; font-size: 10px; color: #92400e; }
    .cred-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; }
    .cred-box { background: #f9fafb; padding: 6px 8px; border-radius: 4px; border: 1px solid #e5e7eb; }
    .cred-box .label { font-size: 9px; color: #6b7280; text-transform: uppercase; }
    .cred-box .value { font-family: 'Consolas', monospace; font-weight: 600; direction: ltr; text-align: left; font-size: 11px; }
    .terms-list { list-style: none; padding: 0; columns: 2; column-gap: 15px; }
    .terms-list li { padding: 3px 0; padding-${dir === 'rtl' ? 'right' : 'left'}: 15px; position: relative; font-size: 10px; color: #4b5563; break-inside: avoid; }
    .terms-list li::before { content: '✓'; position: absolute; ${dir === 'rtl' ? 'right' : 'left'}: 0; color: #22c55e; font-weight: bold; }
    .signatures { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-top: 10px; }
    .signature-box { text-align: center; padding: 10px; border: 1px dashed #d1d5db; border-radius: 8px; background: #fafafa; }
    .signature-title { color: #6b7280; font-weight: 600; font-size: 11px; margin-bottom: 25px; }
    .signature-line { border-top: 2px solid #374151; margin: 0 10px; padding-top: 6px; }
    .signature-name { font-weight: 700; font-size: 11px; }
    .signature-date { font-size: 9px; color: #9ca3af; margin-top: 2px; }
    .footer { background: #1e3a8a; color: white; padding: 8px 15px; border-radius: 6px; text-align: center; font-size: 10px; margin-top: 10px; }
    .status-badge { display: inline-block; background: #dcfce7; color: #166534; padding: 2px 8px; border-radius: 10px; font-size: 10px; font-weight: 600; }
  </style>
</head>
<body>
<div class="page">
  <div class="header">
    <div class="header-inner">
      ${logoBase64 ? `<img src="${logoBase64}" alt="logo" style="max-height:50px;max-width:100px;object-fit:contain;" />` : ''}
      <div>
        <h1>${T.it_dept}</h1>
        <p>${T.form_subtitle}</p>
      </div>
    </div>
  </div>

  <div class="meta-bar">
    <div><strong>${T.form_number}</strong> IT-ASN-${String(a.id || '000').padStart(4, '0')}</div>
    <div><strong>${T.date}</strong> ${today}</div>
  </div>

  <div class="section">
    <div class="section-header blue">👤 ${T.employee_data}</div>
    <div class="section-body">
      <div class="data-grid">
        <div class="data-item"><span class="label">${T.name}</span><span class="value">${a.employee_name || '—'}</span></div>
        <div class="data-item"><span class="label">${T.department}</span><span class="value">${a.department_name || '—'}</span></div>
        <div class="data-item"><span class="label">${T.emp_id}</span><span class="value">${a.employee_code || '—'}</span></div>
        <div class="data-item"><span class="label">${T.assign_date}</span><span class="value">${today}</span></div>
      </div>
    </div>
  </div>

  <div class="section">
    <div class="section-header green">💻 ${T.device_data}</div>
    <div class="section-body">
      <div class="data-grid">
        <div class="data-item"><span class="label">${T.type}</span><span class="value">${deviceTypeName}</span></div>
        <div class="data-item"><span class="label">Asset Tag</span><span class="value ltr">${a.asset_tag || '—'}</span></div>
        <div class="data-item"><span class="label">${T.brand}</span><span class="value">${a.brand || '—'}</span></div>
        <div class="data-item"><span class="label">${T.model}</span><span class="value">${a.model || '—'}</span></div>
        <div class="data-item"><span class="label">${T.serial}</span><span class="value ltr">${a.serial_number || '—'}</span></div>
        <div class="data-item"><span class="label">${T.condition}</span><span class="status-badge">${T.valid}</span></div>
      </div>
      ${(a.cpu || a.ram || a.storage || a.os || a.ip_address || a.mac_address) ? `
      <div class="hw-grid">
        ${a.cpu ? `<div class="hw-item full"><div class="label">⚡ ${T.cpu}</div><div class="value ltr">${a.cpu}</div></div>` : ''}
        ${a.ram ? `<div class="hw-item"><div class="label">💾 ${T.ram}</div><div class="value">${a.ram}</div></div>` : ''}
        ${a.storage ? `<div class="hw-item"><div class="label">💿 ${T.storage}</div><div class="value">${a.storage}</div></div>` : ''}
        ${a.os ? `<div class="hw-item full"><div class="label">🖥️ ${T.os}</div><div class="value">${a.os}</div></div>` : ''}
        ${a.ip_address ? `<div class="hw-item"><div class="label">🌐 IP Address</div><div class="value ltr">${a.ip_address}</div></div>` : ''}
        ${a.mac_address ? `<div class="hw-item"><div class="label">📡 MAC Address</div><div class="value ltr">${a.mac_address}</div></div>` : ''}
      </div>` : ''}
    </div>
  </div>

  ${(a.windows_username || a.email_account) ? `
  <div class="section">
    <div class="section-header amber">🔐 ${T.credentials}</div>
    <div class="section-body">
      <div class="cred-warning">${T.cred_warning}</div>
      <div class="cred-grid">
        ${a.windows_username ? `<div class="cred-box"><div class="label">${T.win_user}</div><div class="value">${a.windows_username}</div></div>` : ''}
        ${a.windows_password ? `<div class="cred-box"><div class="label">${T.win_pass}</div><div class="value">${a.windows_password}</div></div>` : ''}
        ${a.email_account ? `<div class="cred-box"><div class="label">${T.email}</div><div class="value">${a.email_account}</div></div>` : ''}
        ${a.email_password ? `<div class="cred-box"><div class="label">${T.email_pass}</div><div class="value">${a.email_password}</div></div>` : ''}
      </div>
    </div>
  </div>` : ''}

  <div class="section">
    <div class="section-header pink">📋 ${T.terms_title}</div>
    <div class="section-body">
      <ul class="terms-list">
        <li>${T.term_1}</li>
        <li>${T.term_2}</li>
        <li>${T.term_3}</li>
        <li>${T.term_4}</li>
        <li>${T.term_5}</li>
      </ul>
    </div>
  </div>

  <div class="signatures">
    <div class="signature-box">
      <div class="signature-title">${T.emp_signature}</div>
      <div class="signature-line">
        <div class="signature-name">${a.employee_name || '.....................'}</div>
        <div class="signature-date">${T.date_line}</div>
      </div>
    </div>
    <div class="signature-box">
      <div class="signature-title">${T.it_signature}</div>
      <div class="signature-line">
        <div class="signature-name">${a.assigned_by || '.....................'}</div>
        <div class="signature-date">${T.date_line}</div>
      </div>
    </div>
  </div>

  <div class="footer">${T.footer}</div>
</div>
</body>
</html>`;

    const browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
    });
    const page = await browser.newPage();
    await page.setContent(htmlContent, { waitUntil: 'networkidle0', timeout: 30000 });
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '8mm', bottom: '8mm', left: '8mm', right: '8mm' }
    });
    await browser.close();

    const filename = `assignment_IT-ASN-${String(a.id).padStart(4, '0')}_${(a.employee_name || 'employee').replace(/\s+/g, '_')}.pdf`;
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${encodeURIComponent(filename)}"`,
      'Content-Length': pdfBuffer.length
    });
    res.send(pdfBuffer);
  } catch (error) {
    logger.error('Error generating single assignment PDF:', error);
    res.status(500).json({ error: 'حدث خطأ في إنشاء نموذج التسليم' });
  }
};

module.exports = {
  generateAssignmentsReportPDF,
  generateSingleAssignmentPDF
};

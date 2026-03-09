/**
 * Phase 19.2 — Print Management Report Export (PDF + Excel)
 */
const pool = require('../config/database');
const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');
const path = require('path');
const logger = require('../utils/logger');

// ─── Excel Export ───────────────────────────────────
exports.exportExcel = async (req, res) => {
  try {
    const { type = 'monthly', from, to, department_id, printer_id } = req.query;

    // Build date filter
    let dateFilter = '';
    const params = [];
    if (from) { params.push(from); dateFilter += ` AND j.completed_at >= $${params.length}`; }
    if (to) { params.push(to); dateFilter += ` AND j.completed_at <= $${params.length}`; }
    if (department_id) { params.push(department_id); dateFilter += ` AND p.department_id = $${params.length}`; }
    if (printer_id) { params.push(printer_id); dateFilter += ` AND j.printer_id = $${params.length}`; }

    // Get summary stats
    const statsQuery = await pool.query(`
      SELECT 
        COUNT(*)::int AS total_jobs,
        COALESCE(SUM(j.pages), 0)::int AS total_pages,
        COALESCE(SUM(j.color_pages), 0)::int AS color_pages,
        COALESCE(SUM(j.bw_pages), 0)::int AS bw_pages,
        COUNT(DISTINCT j.username)::int AS unique_users,
        COUNT(DISTINCT j.printer_id)::int AS active_printers,
        COALESCE(SUM(j.bw_pages * COALESCE(cs.bw_cost_per_page, 0.05) + j.color_pages * COALESCE(cs.color_cost_per_page, 0.25)), 0)::numeric(12,2) AS total_cost
      FROM printer_print_jobs j
      LEFT JOIN printers p ON p.id = j.printer_id
      LEFT JOIN printer_cost_settings cs ON cs.printer_id = j.printer_id
      WHERE 1=1 ${dateFilter}
    `, params);

    // Get jobs list 
    const jobsQuery = await pool.query(`
      SELECT j.*, p.name AS printer_name, d.name AS department_name,
        COALESCE(j.bw_pages * COALESCE(cs.bw_cost_per_page, 0.05) + j.color_pages * COALESCE(cs.color_cost_per_page, 0.25), 0)::numeric(12,2) AS job_cost
      FROM printer_print_jobs j
      LEFT JOIN printers p ON p.id = j.printer_id
      LEFT JOIN departments d ON d.id = p.department_id
      LEFT JOIN printer_cost_settings cs ON cs.printer_id = j.printer_id
      WHERE 1=1 ${dateFilter}
      ORDER BY j.completed_at DESC NULLS LAST
      LIMIT 5000
    `, params);

    // Get dept breakdown
    const deptQuery = await pool.query(`
      SELECT d.name AS department_name,
        COALESCE(SUM(j.pages), 0)::int AS total_pages,
        COALESCE(SUM(j.color_pages), 0)::int AS color_pages,
        COALESCE(SUM(j.bw_pages), 0)::int AS bw_pages,
        COUNT(*)::int AS total_jobs,
        COALESCE(SUM(j.bw_pages * COALESCE(cs.bw_cost_per_page, 0.05) + j.color_pages * COALESCE(cs.color_cost_per_page, 0.25)), 0)::numeric(12,2) AS total_cost
      FROM departments d
      JOIN printers p ON p.department_id = d.id
      JOIN printer_print_jobs j ON j.printer_id = p.id ${dateFilter ? 'AND 1=1 ' + dateFilter : ''}
      LEFT JOIN printer_cost_settings cs ON cs.printer_id = p.id
      GROUP BY d.id, d.name
      ORDER BY total_cost DESC
    `, params);

    const stats = statsQuery.rows[0];
    const jobs = jobsQuery.rows;
    const depts = deptQuery.rows;

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'IT Print Management System';
    workbook.created = new Date();

    // ── Sheet 1: Summary ──
    const summarySheet = workbook.addWorksheet('ملخص التقرير', {
      properties: { tabColor: { argb: '7C3AED' } },
      views: [{ rightToLeft: true }]
    });

    summarySheet.columns = [
      { header: 'البيان', key: 'label', width: 30 },
      { header: 'القيمة', key: 'value', width: 25 },
    ];

    const hdrRow = summarySheet.getRow(1);
    hdrRow.font = { bold: true, color: { argb: 'FFFFFF' }, size: 12 };
    hdrRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '7C3AED' } };
    hdrRow.alignment = { vertical: 'middle', horizontal: 'center' };
    hdrRow.height = 28;

    const summaryData = [
      ['إجمالي المهام', stats.total_jobs],
      ['إجمالي الصفحات', stats.total_pages],
      ['صفحات ملونة', stats.color_pages],
      ['صفحات أبيض/أسود', stats.bw_pages],
      ['مستخدمون نشطون', stats.unique_users],
      ['طابعات مستخدمة', stats.active_printers],
      ['التكلفة الإجمالية (EGP)', stats.total_cost],
      ['الفترة', `${from || 'الكل'} — ${to || 'الآن'}`],
    ];
    summaryData.forEach(([label, value], i) => {
      const row = summarySheet.addRow({ label, value });
      if (i % 2 === 0) row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F3F4F6' } };
      row.alignment = { vertical: 'middle', horizontal: 'center' };
    });

    // ── Sheet 2: Department Breakdown ──
    if (depts.length > 0) {
      const deptSheet = workbook.addWorksheet('الأقسام', {
        properties: { tabColor: { argb: '10B981' } },
        views: [{ rightToLeft: true }]
      });
      deptSheet.columns = [
        { header: 'القسم', key: 'department_name', width: 25 },
        { header: 'المهام', key: 'total_jobs', width: 12 },
        { header: 'الصفحات', key: 'total_pages', width: 15 },
        { header: 'ملون', key: 'color_pages', width: 12 },
        { header: 'أبيض/أسود', key: 'bw_pages', width: 15 },
        { header: 'التكلفة (EGP)', key: 'total_cost', width: 18 },
      ];
      const dhdr = deptSheet.getRow(1);
      dhdr.font = { bold: true, color: { argb: 'FFFFFF' }, size: 11 };
      dhdr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '10B981' } };
      dhdr.alignment = { vertical: 'middle', horizontal: 'center' };
      dhdr.height = 25;
      depts.forEach((d, i) => {
        const row = deptSheet.addRow(d);
        if (i % 2 === 0) row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F0FDF4' } };
        row.alignment = { vertical: 'middle', horizontal: 'center' };
      });
      deptSheet.eachRow(r => r.eachCell(c => {
        c.border = { top: { style: 'thin', color: { argb: 'D1D5DB' } }, bottom: { style: 'thin', color: { argb: 'D1D5DB' } }, left: { style: 'thin', color: { argb: 'D1D5DB' } }, right: { style: 'thin', color: { argb: 'D1D5DB' } } };
      }));
    }

    // ── Sheet 3: All Jobs ──
    const jobsSheet = workbook.addWorksheet('مهام الطباعة', {
      properties: { tabColor: { argb: '3B82F6' } },
      views: [{ rightToLeft: true }]
    });
    jobsSheet.columns = [
      { header: 'رقم المهمة', key: 'job_id', width: 14 },
      { header: 'الطابعة', key: 'printer_name', width: 22 },
      { header: 'القسم', key: 'department_name', width: 20 },
      { header: 'المستخدم', key: 'username', width: 20 },
      { header: 'الجهاز', key: 'client_host', width: 22 },
      { header: 'المستند', key: 'document_name', width: 30 },
      { header: 'النسخ', key: 'copies', width: 10 },
      { header: 'الصفحات', key: 'pages', width: 10 },
      { header: 'ملون', key: 'color_pages', width: 10 },
      { header: 'أبيض/أسود', key: 'bw_pages', width: 12 },
      { header: 'الحالة', key: 'job_status', width: 12 },
      { header: 'المصدر', key: 'source', width: 12 },
      { header: 'التكلفة', key: 'job_cost', width: 12 },
      { header: 'التاريخ', key: 'completed_at', width: 18 },
    ];
    const jhdr = jobsSheet.getRow(1);
    jhdr.font = { bold: true, color: { argb: 'FFFFFF' }, size: 11 };
    jhdr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '3B82F6' } };
    jhdr.alignment = { vertical: 'middle', horizontal: 'center' };
    jhdr.height = 25;

    jobs.forEach((j, i) => {
      const row = jobsSheet.addRow({
        ...j,
        completed_at: j.completed_at ? new Date(j.completed_at).toLocaleString('ar-EG') : '—',
      });
      if (i % 2 === 0) row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'EFF6FF' } };
      row.alignment = { vertical: 'middle', horizontal: 'center' };
    });

    jobsSheet.eachRow(r => r.eachCell(c => {
      c.border = { top: { style: 'thin', color: { argb: 'D1D5DB' } }, bottom: { style: 'thin', color: { argb: 'D1D5DB' } }, left: { style: 'thin', color: { argb: 'D1D5DB' } }, right: { style: 'thin', color: { argb: 'D1D5DB' } } };
    }));

    // Add total row
    jobsSheet.addRow([]);
    const totalRow = jobsSheet.addRow({
      printer_name: 'الإجمالي',
      pages: stats.total_pages,
      color_pages: stats.color_pages,
      bw_pages: stats.bw_pages,
      job_cost: stats.total_cost,
    });
    totalRow.font = { bold: true, size: 12 };
    totalRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'E5E7EB' } };

    const date = new Date().toISOString().split('T')[0];
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=print_report_${date}.xlsx`);
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    logger.error('Print Excel export error:', error);
    res.status(500).json({ error: 'حدث خطأ في تصدير الملف' });
  }
};

// ─── PDF Export ──────────────────────────────────────
exports.exportPDF = async (req, res) => {
  try {
    const { from, to, department_id, printer_id } = req.query;

    let dateFilter = '';
    const params = [];
    if (from) { params.push(from); dateFilter += ` AND j.completed_at >= $${params.length}`; }
    if (to) { params.push(to); dateFilter += ` AND j.completed_at <= $${params.length}`; }
    if (department_id) { params.push(department_id); dateFilter += ` AND p.department_id = $${params.length}`; }
    if (printer_id) { params.push(printer_id); dateFilter += ` AND j.printer_id = $${params.length}`; }

    // Stats
    const { rows: [stats] } = await pool.query(`
      SELECT 
        COUNT(*)::int AS total_jobs,
        COALESCE(SUM(j.pages), 0)::int AS total_pages,
        COALESCE(SUM(j.color_pages), 0)::int AS color_pages,
        COALESCE(SUM(j.bw_pages), 0)::int AS bw_pages,
        COUNT(DISTINCT j.username)::int AS unique_users,
        COUNT(DISTINCT j.printer_id)::int AS active_printers,
        COALESCE(SUM(j.bw_pages * COALESCE(cs.bw_cost_per_page, 0.05) + j.color_pages * COALESCE(cs.color_cost_per_page, 0.25)), 0)::numeric(12,2) AS total_cost
      FROM printer_print_jobs j
      LEFT JOIN printers p ON p.id = j.printer_id
      LEFT JOIN printer_cost_settings cs ON cs.printer_id = j.printer_id
      WHERE 1=1 ${dateFilter}
    `, params);

    // Dept breakdown
    const { rows: depts } = await pool.query(`
      SELECT d.name AS department_name,
        COALESCE(SUM(j.pages), 0)::int AS total_pages,
        COUNT(*)::int AS total_jobs,
        COALESCE(SUM(j.bw_pages * COALESCE(cs.bw_cost_per_page, 0.05) + j.color_pages * COALESCE(cs.color_cost_per_page, 0.25)), 0)::numeric(12,2) AS total_cost
      FROM departments d
      JOIN printers p ON p.department_id = d.id
      JOIN printer_print_jobs j ON j.printer_id = p.id ${dateFilter ? 'AND 1=1 ' + dateFilter : ''}
      LEFT JOIN printer_cost_settings cs ON cs.printer_id = p.id
      GROUP BY d.id, d.name ORDER BY total_cost DESC LIMIT 15
    `, params);

    // Top users
    const { rows: users } = await pool.query(`
      SELECT j.username,
        COALESCE(SUM(j.pages), 0)::int AS total_pages,
        COALESCE(SUM(j.bw_pages * COALESCE(cs.bw_cost_per_page, 0.05) + j.color_pages * COALESCE(cs.color_cost_per_page, 0.25)), 0)::numeric(12,2) AS total_cost
      FROM printer_print_jobs j
      LEFT JOIN printers p ON p.id = j.printer_id
      LEFT JOIN printer_cost_settings cs ON cs.printer_id = j.printer_id
      WHERE j.username IS NOT NULL ${dateFilter}
      GROUP BY j.username ORDER BY total_cost DESC LIMIT 15
    `, params);

    const doc = new PDFDocument({ size: 'A4', margin: 50, bufferPages: true });
    const fontPath = path.join(__dirname, '../fonts/Tajawal-Regular.ttf');
    const fontBoldPath = path.join(__dirname, '../fonts/Tajawal-Bold.ttf');

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=print_report_${new Date().toISOString().split('T')[0]}.pdf`);
    doc.pipe(res);

    try {
      doc.registerFont('Arabic', fontPath);
      doc.registerFont('ArabicBold', fontBoldPath);
    } catch (_) {
      logger.warn('Arabic font not found, using default');
    }

    // Title
    const titleFont = doc.registeredFonts?.ArabicBold ? 'ArabicBold' : 'Helvetica-Bold';
    const bodyFont = doc.registeredFonts?.Arabic ? 'Arabic' : 'Helvetica';

    doc.font(titleFont).fontSize(22).fillColor('#7c3aed')
       .text('Print Management Report', { align: 'center' });
    doc.moveDown(0.3);
    doc.font(bodyFont).fontSize(10).fillColor('#6b7280')
       .text(`Report Date: ${new Date().toLocaleDateString('en-US')}  |  Period: ${from || 'All'} to ${to || 'Now'}`, { align: 'center' });
    doc.moveDown(1);

    // Summary Box
    doc.font(titleFont).fontSize(14).fillColor('#1e40af').text('Summary', { align: 'left' });
    doc.moveDown(0.5);
    doc.font(bodyFont).fontSize(11).fillColor('#374151');

    const summaryLines = [
      `Total Jobs: ${stats.total_jobs}  |  Total Pages: ${Number(stats.total_pages).toLocaleString()}`,
      `Color Pages: ${Number(stats.color_pages).toLocaleString()}  |  B&W Pages: ${Number(stats.bw_pages).toLocaleString()}`,
      `Active Users: ${stats.unique_users}  |  Active Printers: ${stats.active_printers}`,
      `Total Cost: ${Number(stats.total_cost).toLocaleString()} EGP`,
    ];
    summaryLines.forEach(line => { doc.text(line, { align: 'left' }); doc.moveDown(0.3); });
    doc.moveDown(1);

    // Department breakdown
    if (depts.length > 0) {
      doc.font(titleFont).fontSize(14).fillColor('#059669').text('Department Breakdown', { align: 'left' });
      doc.moveDown(0.5);
      doc.font(bodyFont).fontSize(10).fillColor('#1f2937');
      depts.forEach(d => {
        doc.text(`${d.department_name}  —  ${Number(d.total_pages).toLocaleString()} pages  |  ${d.total_jobs} jobs  |  ${Number(d.total_cost).toLocaleString()} EGP`, { align: 'left' });
        doc.moveDown(0.3);
      });
      doc.moveDown(1);
    }

    // Top users
    if (users.length > 0) {
      if (doc.y > 650) doc.addPage();
      doc.font(titleFont).fontSize(14).fillColor('#7c3aed').text('Top Users', { align: 'left' });
      doc.moveDown(0.5);
      doc.font(bodyFont).fontSize(10).fillColor('#1f2937');
      users.forEach((u, i) => {
        doc.text(`${i + 1}. ${u.username}  —  ${Number(u.total_pages).toLocaleString()} pages  |  ${Number(u.total_cost).toLocaleString()} EGP`, { align: 'left' });
        doc.moveDown(0.2);
      });
    }

    doc.end();
  } catch (error) {
    logger.error('Print PDF export error:', error);
    if (!res.headersSent) res.status(500).json({ error: 'حدث خطأ في تصدير التقرير' });
  }
};

const pool = require('../config/database');
const logger = require('../utils/logger');

// ── Ticket Monthly Trend (last 12 months) ─────────────────────────────────
exports.getTicketTrend = async (req, res) => {
  try {
    const { rows: monthly } = await pool.query(`
      SELECT
        TO_CHAR(DATE_TRUNC('month', created_at), 'YYYY-MM') AS month,
        COUNT(*)::int                                        AS total,
        COUNT(*) FILTER (WHERE status IN ('resolved','closed'))::int AS resolved,
        COUNT(*) FILTER (WHERE priority = 'urgent')::int    AS urgent,
        COUNT(*) FILTER (WHERE priority = 'high')::int      AS high
      FROM tickets
      WHERE created_at >= NOW() - INTERVAL '12 months'
      GROUP BY DATE_TRUNC('month', created_at)
      ORDER BY 1
    `);

    const { rows: byCategory } = await pool.query(`
      SELECT
        COALESCE(category, 'other') AS category,
        COUNT(*)::int               AS count
      FROM tickets
      WHERE created_at >= NOW() - INTERVAL '12 months'
      GROUP BY category
      ORDER BY count DESC
    `);

    const { rows: byPriority } = await pool.query(`
      SELECT priority, COUNT(*)::int AS count
      FROM tickets
      GROUP BY priority
      ORDER BY count DESC
    `);

    const { rows: summary } = await pool.query(`
      SELECT
        COUNT(*)::int                                                         AS total,
        COUNT(*) FILTER (WHERE status IN ('resolved','closed'))::int          AS resolved,
        COUNT(*) FILTER (WHERE status NOT IN ('resolved','closed'))::int      AS open,
        COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE)::int               AS today,
        COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE - INTERVAL '7 days')::int AS week,
        ROUND(AVG(EXTRACT(EPOCH FROM (resolved_at - created_at))/3600) FILTER (WHERE resolved_at IS NOT NULL))::int AS avg_resolution_hours
      FROM tickets
    `);

    res.json({ monthly, by_category: byCategory, by_priority: byPriority, summary: summary[0] });
  } catch (err) {
    logger.error('[reportsController] getTicketTrend:', err.message);
    res.status(500).json({ error: 'فشل تحميل تقارير التذاكر' });
  }
};

// ── Team Performance ───────────────────────────────────────────────────────
exports.getTeamPerformance = async (req, res) => {
  try {
    const { rows: team } = await pool.query(`
      SELECT
        COALESCE(assigned_to_name, 'غير معين')                             AS name,
        COUNT(*)::int                                                        AS total,
        COUNT(*) FILTER (WHERE status IN ('resolved','closed'))::int         AS resolved,
        COUNT(*) FILTER (WHERE status NOT IN ('resolved','closed'))::int     AS open,
        ROUND(AVG(EXTRACT(EPOCH FROM (resolved_at - created_at))/3600) FILTER (WHERE resolved_at IS NOT NULL))::int AS avg_resolution_hours,
        COUNT(*) FILTER (WHERE priority = 'urgent')::int                    AS urgent_count,
        COUNT(*) FILTER (WHERE response_breached = true)::int               AS sla_breaches
      FROM tickets
      GROUP BY assigned_to_name
      ORDER BY resolved DESC
      LIMIT 15
    `);

    const { rows: csatTeam } = await pool.query(`
      SELECT
        COALESCE(t.assigned_to_name, 'غير معين') AS name,
        ROUND(AVG(c.rating)::numeric, 1)::float   AS avg_csat,
        COUNT(c.id)::int                           AS csat_count
      FROM ticket_csat c
      JOIN tickets t ON t.id = c.ticket_id
      WHERE t.assigned_to_name IS NOT NULL
      GROUP BY t.assigned_to_name
    `).catch(() => ({ rows: [] }));

    const csatMap = Object.fromEntries(csatTeam.map(r => [r.name, { avg_csat: r.avg_csat, csat_count: r.csat_count }]));
    const enriched = team.map(r => ({ ...r, ...(csatMap[r.name] || { avg_csat: null, csat_count: 0 }) }));

    res.json(enriched);
  } catch (err) {
    logger.error('[reportsController] getTeamPerformance:', err.message);
    res.status(500).json({ error: 'فشل تحميل أداء الفريق' });
  }
};

// ── SLA Trend (monthly compliance last 12 months) ─────────────────────────
exports.getSLATrend = async (req, res) => {
  try {
    const { rows: monthly } = await pool.query(`
      SELECT
        TO_CHAR(DATE_TRUNC('month', created_at), 'YYYY-MM')                                AS month,
        COUNT(*) FILTER (WHERE sla_policy_id IS NOT NULL)::int                              AS total,
        COUNT(*) FILTER (WHERE resolution_breached = false AND status IN ('resolved','closed') AND sla_policy_id IS NOT NULL)::int AS met,
        COUNT(*) FILTER (WHERE resolution_breached = true)::int                             AS breached
      FROM tickets
      WHERE created_at >= NOW() - INTERVAL '12 months'
      GROUP BY DATE_TRUNC('month', created_at)
      ORDER BY 1
    `);

    const { rows: overall } = await pool.query(`
      SELECT
        COUNT(*) FILTER (WHERE sla_policy_id IS NOT NULL)::int        AS total_sla,
        COUNT(*) FILTER (WHERE response_breached = true)::int         AS response_breaches,
        COUNT(*) FILTER (WHERE resolution_breached = true)::int       AS resolution_breaches,
        COUNT(*) FILTER (WHERE escalated = true)::int                 AS escalated,
        ROUND(AVG(EXTRACT(EPOCH FROM (first_response_at - created_at))/60) FILTER (WHERE first_response_at IS NOT NULL))::int AS avg_response_min,
        ROUND(AVG(EXTRACT(EPOCH FROM (resolved_at - created_at))/60) FILTER (WHERE resolved_at IS NOT NULL))::int AS avg_resolution_min
      FROM tickets
    `);

    res.json({ monthly, overall: overall[0] });
  } catch (err) {
    logger.error('[reportsController] getSLATrend:', err.message);
    res.status(500).json({ error: 'فشل تحميل تقارير SLA' });
  }
};

// ── Asset Stats ─────────────────────────────────────────────────────────
exports.getAssetStats = async (req, res) => {
  try {
    const { rows: byType } = await pool.query(`
      SELECT
        COALESCE(dt.name_ar, 'غير محدد') AS type,
        COUNT(d.id)::int AS count,
        COUNT(d.id) FILTER (WHERE d.status IN ('active','assigned'))::int AS active,
        COUNT(d.id) FILTER (WHERE d.status = 'maintenance')::int AS maintenance
      FROM devices d
      LEFT JOIN device_types dt ON dt.id = d.device_type_id
      WHERE d.is_active = true
      GROUP BY dt.name_ar
      ORDER BY count DESC
    `);

    const { rows: byDept } = await pool.query(`
      SELECT
        COALESCE(dep.name, 'غير محدد') AS department,
        COUNT(d.id)::int AS count
      FROM devices d
      LEFT JOIN device_assignments da ON da.device_id = d.id AND da.is_current = true
      LEFT JOIN employees e ON e.id = da.employee_id
      LEFT JOIN departments dep ON dep.id = e.department_id
      WHERE d.is_active = true
      GROUP BY dep.name
      ORDER BY count DESC
      LIMIT 12
    `);

    const { rows: maintenanceTrend } = await pool.query(`
      SELECT
        TO_CHAR(DATE_TRUNC('month', start_date), 'YYYY-MM') AS month,
        COUNT(*)::int AS count,
        COALESCE(SUM(cost),0)::numeric AS total_cost
      FROM maintenance_records
      WHERE start_date >= NOW() - INTERVAL '12 months'
      GROUP BY DATE_TRUNC('month', start_date)
      ORDER BY 1
    `);

    const { rows: summary } = await pool.query(`
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE status IN ('active','assigned'))::int AS active,
        COUNT(*) FILTER (WHERE status = 'maintenance')::int AS in_maintenance,
        COUNT(*) FILTER (WHERE status = 'retired')::int AS retired,
        COUNT(*) FILTER (WHERE warranty_end IS NOT NULL AND warranty_end BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '90 days')::int AS expiring_warranty
      FROM devices
      WHERE is_active = true
    `);

    res.json({ by_type: byType, by_department: byDept, maintenance_trend: maintenanceTrend, summary: summary[0] });
  } catch (err) {
    logger.error('[reportsController] getAssetStats:', err.message);
    res.status(500).json({ error: 'فشل تحميل تقارير الأصول' });
  }
};

// ── CSAT Summary ───────────────────────────────────────────────────────────
exports.getCSATSummary = async (req, res) => {
  try {
    const { rows: monthly } = await pool.query(`
      SELECT
        TO_CHAR(DATE_TRUNC('month', c.submitted_at), 'YYYY-MM') AS month,
        ROUND(AVG(c.rating)::numeric, 2)::float AS avg_rating,
        COUNT(*)::int AS count
      FROM ticket_csat c
      WHERE c.submitted_at >= NOW() - INTERVAL '12 months'
      GROUP BY DATE_TRUNC('month', c.submitted_at)
      ORDER BY 1
    `).catch(() => ({ rows: [] }));

    const { rows: dist } = await pool.query(`
      SELECT rating, COUNT(*)::int AS count
      FROM ticket_csat
      GROUP BY rating ORDER BY rating
    `).catch(() => ({ rows: [] }));

    const { rows: overall } = await pool.query(`
      SELECT
        COUNT(*)::int                       AS total,
        ROUND(AVG(rating)::numeric, 2)::float AS avg_rating,
        COUNT(*) FILTER (WHERE rating >= 4)::int AS positive,
        COUNT(*) FILTER (WHERE rating <= 2)::int AS negative
      FROM ticket_csat
    `).catch(() => ({ rows: [{ total: 0, avg_rating: null, positive: 0, negative: 0 }] }));

    res.json({ monthly, distribution: dist, overall: overall[0] });
  } catch (err) {
    logger.error('[reportsController] getCSATSummary:', err.message);
    res.status(500).json({ error: 'فشل تحميل تقارير CSAT' });
  }
};

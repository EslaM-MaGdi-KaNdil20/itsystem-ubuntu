const pool = require('../config/database');
const logger = require('../utils/logger');

const getDashboardStats = async (req, res) => {
  try {
    // ═══════════════ RUN ALL QUERIES IN PARALLEL ═══════════════
    const [
      devicesResult,
      devicesByType,
      employeesResult,
      departmentsResult,
      maintenanceResult,
      assignmentsResult,
      subscriptionsResult,
      inventoryResult,
      activitiesResult,
      ticketsResult,
      costsTrendResult,
      maintenanceMonthly,
      devicesMonthly,
      empByDept,
      ticketsMonthly,
      warrantyExpiring,
      tasksStats,
      licensesResult,
      serversResult,
      emailAccountsResult,
      networkResult,
      topDeviceDepts,
      subCostBreakdown,
      ticketAvgResolution,
      recentTickets,
      nvrStatsResult,
    ] = await Promise.all([
      // 1. Devices stats
      pool.query(`
        SELECT 
          COUNT(*) as total_devices,
          COUNT(CASE WHEN status = 'active' THEN 1 END) as active_devices,
          COUNT(CASE WHEN status = 'maintenance' THEN 1 END) as maintenance_devices,
          COUNT(CASE WHEN status = 'retired' THEN 1 END) as retired_devices,
          COUNT(CASE WHEN status = 'inactive' THEN 1 END) as inactive_devices
        FROM devices WHERE is_active = true
      `),
      // 2. Devices by type
      pool.query(`
        SELECT dt.name_ar as type, COUNT(d.id) as count
        FROM device_types dt
        LEFT JOIN devices d ON dt.id = d.device_type_id AND d.is_active = true
        GROUP BY dt.id, dt.name_ar
        ORDER BY count DESC
      `),
      // 3. Employees stats
      pool.query(`
        SELECT 
          COUNT(*) as total_employees,
          COUNT(CASE WHEN is_active = true THEN 1 END) as active_employees,
          COUNT(CASE WHEN is_active = false THEN 1 END) as inactive_employees,
          COUNT(CASE WHEN hire_date >= CURRENT_DATE - INTERVAL '30 days' THEN 1 END) as new_this_month
        FROM employees
      `),
      // 4. Departments
      pool.query(`SELECT COUNT(*) as total_departments FROM departments`),
      // 5. Maintenance (last 30 days)
      pool.query(`
        SELECT 
          COUNT(*) as total_maintenance,
          COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_maintenance,
          COUNT(CASE WHEN status = 'in_progress' THEN 1 END) as in_progress_maintenance,
          COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_maintenance,
          SUM(COALESCE(cost, 0)) as total_cost
        FROM maintenance_records
        WHERE start_date >= CURRENT_DATE - INTERVAL '30 days'
      `),
      // 6. Assignments
      pool.query(`
        SELECT 
          COUNT(*) as total_assignments,
          COUNT(CASE WHEN is_current = true THEN 1 END) as active_assignments
        FROM device_assignments
      `),
      // 7. Subscriptions
      pool.query(`
        SELECT 
          COUNT(*) as total_subscriptions,
          COUNT(CASE WHEN status = 'active' THEN 1 END) as active_subscriptions,
          COUNT(CASE WHEN status = 'active' AND end_date <= CURRENT_DATE + INTERVAL '30 days' THEN 1 END) as expiring_soon,
          SUM(CASE WHEN billing_cycle = 'monthly' THEN COALESCE(cost, 0) ELSE 0 END) as monthly_cost,
          SUM(CASE WHEN billing_cycle = 'yearly' THEN COALESCE(cost, 0) ELSE 0 END) as yearly_cost
        FROM subscriptions
      `),
      // 8. Inventory
      pool.query(`
        SELECT 
          COUNT(*) as total_products,
          SUM(current_stock) as total_quantity,
          COUNT(CASE WHEN current_stock <= min_stock_alert THEN 1 END) as low_stock_items
        FROM products
      `),
      // 9. Recent activities (from activity_logs table)
      pool.query(`
        SELECT action, entity_type as type, entity_name, details, created_at as timestamp, user_name
        FROM activity_logs
        ORDER BY created_at DESC
        LIMIT 12
      `).catch(() => pool.query(`
        SELECT 
          'device' as type,
          'تم إضافة جهاز جديد: ' || serial_number as description,
          created_at as timestamp
        FROM devices WHERE created_at IS NOT NULL
        UNION ALL
        SELECT 'employee', 'تم إضافة موظف: ' || full_name, created_at FROM employees WHERE created_at IS NOT NULL
        UNION ALL
        SELECT 'maintenance', 'سجل صيانة: ' || description, created_at FROM maintenance_records WHERE created_at IS NOT NULL
        ORDER BY timestamp DESC LIMIT 12
      `)),
      // 10. Tickets
      pool.query(`
        SELECT
          COUNT(*) as total_tickets,
          COUNT(*) FILTER (WHERE status IN ('new','open','in_progress')) as open_tickets,
          COUNT(*) FILTER (WHERE status = 'in_progress') as in_progress_tickets,
          COUNT(*) FILTER (WHERE status IN ('resolved','closed')) as resolved_tickets,
          COUNT(*) FILTER (WHERE priority = 'urgent' AND status NOT IN ('resolved','closed')) as urgent_open,
          COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE) as today_tickets,
          COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE - INTERVAL '7 days') as week_tickets
        FROM tickets
      `),
      // 11. Costs trend (6 months)
      pool.query(`
        SELECT TO_CHAR(created_at, 'YYYY-MM') as month, SUM(COALESCE(cost, 0)) as total_cost
        FROM maintenance_records
        WHERE created_at >= CURRENT_DATE - INTERVAL '6 months'
        GROUP BY TO_CHAR(created_at, 'YYYY-MM')
        ORDER BY month
      `),
      // 12. Maintenance monthly
      pool.query(`
        SELECT
          TO_CHAR(DATE_TRUNC('month', gs.month), 'MM/YYYY') as month_label,
          TO_CHAR(DATE_TRUNC('month', gs.month), 'YYYY-MM') as month_key,
          COUNT(mr.id)::int as count,
          COALESCE(SUM(mr.cost), 0)::int as cost
        FROM generate_series(DATE_TRUNC('month', CURRENT_DATE - INTERVAL '5 months'), DATE_TRUNC('month', CURRENT_DATE), '1 month') AS gs(month)
        LEFT JOIN maintenance_records mr ON DATE_TRUNC('month', mr.created_at) = DATE_TRUNC('month', gs.month)
        GROUP BY gs.month ORDER BY gs.month
      `),
      // 13. Devices monthly
      pool.query(`
        SELECT
          TO_CHAR(DATE_TRUNC('month', gs.month), 'MM/YYYY') as month_label,
          COUNT(d.id)::int as count
        FROM generate_series(DATE_TRUNC('month', CURRENT_DATE - INTERVAL '5 months'), DATE_TRUNC('month', CURRENT_DATE), '1 month') AS gs(month)
        LEFT JOIN devices d ON DATE_TRUNC('month', d.created_at) = DATE_TRUNC('month', gs.month)
        GROUP BY gs.month ORDER BY gs.month
      `),
      // 14. Employees by department
      pool.query(`
        SELECT dept.name as dept, COUNT(e.id)::int as count
        FROM departments dept
        LEFT JOIN employees e ON e.department_id = dept.id AND e.is_active = true
        GROUP BY dept.id, dept.name HAVING COUNT(e.id) > 0
        ORDER BY count DESC LIMIT 8
      `),
      // 15. Tickets monthly
      pool.query(`
        SELECT
          TO_CHAR(DATE_TRUNC('month', gs.month), 'MM/YYYY') as month_label,
          COUNT(t.id)::int as total,
          COUNT(t.id) FILTER (WHERE t.status IN ('resolved','closed'))::int as resolved
        FROM generate_series(DATE_TRUNC('month', CURRENT_DATE - INTERVAL '5 months'), DATE_TRUNC('month', CURRENT_DATE), '1 month') AS gs(month)
        LEFT JOIN tickets t ON DATE_TRUNC('month', t.created_at) = DATE_TRUNC('month', gs.month)
        GROUP BY gs.month ORDER BY gs.month
      `),
      // 16. Warranty expiring (60 days)
      pool.query(`
        SELECT d.id, d.brand || ' ' || d.model as name, d.asset_tag,
          d.warranty_end, (d.warranty_end - CURRENT_DATE)::int as days_left,
          dt.name as device_type
        FROM devices d
        LEFT JOIN device_types dt ON d.device_type_id = dt.id
        WHERE d.warranty_end IS NOT NULL AND d.warranty_end >= CURRENT_DATE AND d.warranty_end <= CURRENT_DATE + INTERVAL '60 days'
        ORDER BY d.warranty_end ASC LIMIT 10
      `),
      // 17. Tasks
      pool.query(`
        SELECT
          COUNT(*)::int as total,
          COUNT(*) FILTER (WHERE status = 'todo')::int as todo,
          COUNT(*) FILTER (WHERE status = 'in_progress')::int as in_progress,
          COUNT(*) FILTER (WHERE status = 'review')::int as review,
          COUNT(*) FILTER (WHERE status = 'done')::int as done,
          COUNT(*) FILTER (WHERE due_date < CURRENT_DATE AND status != 'done')::int as overdue
        FROM tasks
      `),

      // ═══════════════ NEW STATS ═══════════════

      // 18. Licenses
      pool.query(`
        SELECT
          COUNT(*)::int as total,
          COUNT(*) FILTER (WHERE status = 'active')::int as active,
          COUNT(*) FILTER (WHERE expiry_date IS NOT NULL AND expiry_date <= CURRENT_DATE + INTERVAL '30 days' AND expiry_date >= CURRENT_DATE)::int as expiring_soon,
          COUNT(*) FILTER (WHERE expiry_date IS NOT NULL AND expiry_date < CURRENT_DATE)::int as expired
        FROM licenses
      `).catch(() => ({ rows: [{ total: 0, active: 0, expiring_soon: 0, expired: 0 }] })),

      // 19. Servers
      pool.query(`
        SELECT
          COUNT(*)::int as total,
          COUNT(*) FILTER (WHERE status = 'online')::int as online,
          COUNT(*) FILTER (WHERE status = 'offline')::int as offline,
          COUNT(*) FILTER (WHERE status = 'maintenance')::int as maintenance
        FROM servers
      `).catch(() => ({ rows: [{ total: 0, online: 0, offline: 0, maintenance: 0 }] })),

      // 20. Email accounts
      pool.query(`
        SELECT
          COUNT(*)::int as total,
          COUNT(*) FILTER (WHERE status = 'active')::int as active,
          COALESCE(AVG(CASE WHEN quota_limit > 0 THEN (quota_used::float / quota_limit * 100) END), 0)::int as avg_usage_pct,
          COUNT(*) FILTER (WHERE quota_limit > 0 AND (quota_used::float / quota_limit) > 0.85)::int as near_full
        FROM email_accounts
      `).catch(() => ({ rows: [{ total: 0, active: 0, avg_usage_pct: 0, near_full: 0 }] })),

      // 21. Network IPs
      pool.query(`
        SELECT
          COUNT(*)::int as total,
          COUNT(*) FILTER (WHERE status = 'active')::int as active,
          COUNT(*) FILTER (WHERE status = 'available')::int as available,
          COUNT(*) FILTER (WHERE status = 'reserved')::int as reserved
        FROM network_ips
      `).catch(() => ({ rows: [{ total: 0, active: 0, available: 0, reserved: 0 }] })),

      // 22. Top departments by devices
      pool.query(`
        SELECT dept.name as dept, COUNT(DISTINCT da.device_id)::int as device_count
        FROM departments dept
        JOIN employees e ON e.department_id = dept.id AND e.is_active = true
        JOIN device_assignments da ON da.employee_id = e.id AND da.is_current = true
        GROUP BY dept.id, dept.name
        ORDER BY device_count DESC LIMIT 5
      `).catch(() => ({ rows: [] })),

      // 23. Subscription cost breakdown
      pool.query(`
        SELECT 
          COALESCE(category, provider, 'أخرى') as name,
          SUM(COALESCE(cost, 0))::numeric(10,2) as total_cost,
          COUNT(*)::int as count
        FROM subscriptions WHERE status = 'active'
        GROUP BY COALESCE(category, provider, 'أخرى')
        ORDER BY total_cost DESC LIMIT 6
      `).catch(() => ({ rows: [] })),

      // 24. Average ticket resolution time
      pool.query(`
        SELECT COALESCE(AVG(EXTRACT(EPOCH FROM (updated_at - created_at)) / 3600), 0)::int as avg_hours
        FROM tickets
        WHERE status IN ('resolved', 'closed') AND updated_at IS NOT NULL
      `).catch(() => ({ rows: [{ avg_hours: 0 }] })),

      // 25. Recent tickets
      pool.query(`
        SELECT id, ticket_number, title, status, priority, created_at
        FROM tickets ORDER BY created_at DESC LIMIT 5
      `).catch(() => ({ rows: [] })),

      // 26. NVR / Camera stats
      pool.query(`
        SELECT
          (SELECT COUNT(*) FROM nvr_devices)::int                                          AS total_nvr,
          (SELECT COUNT(*) FROM nvr_devices WHERE status = 'online')::int                  AS online_nvr,
          (SELECT COUNT(*) FROM nvr_devices WHERE status = 'offline')::int                 AS offline_nvr,
          (SELECT COUNT(*) FROM nvr_channels)::int                                         AS total_cameras,
          (SELECT COUNT(*) FROM nvr_channels WHERE is_online = true)::int                  AS online_cameras,
          (SELECT COUNT(*) FROM nvr_channels WHERE is_online = false)::int                 AS offline_cameras,
          (SELECT COUNT(*) FROM nvr_alerts WHERE resolved = false)::int                    AS active_alerts,
          (SELECT COALESCE(SUM(capacity_gb),0)::numeric(10,1) FROM nvr_hdd_status)        AS total_hdd_gb,
          (SELECT COALESCE(SUM(capacity_gb - COALESCE(free_space_gb,0)),0)::numeric(10,1) FROM nvr_hdd_status) AS used_hdd_gb
      `).catch(() => ({ rows: [{}] })),
    ]);

    // ═══════════════ FORMAT ACTIVITIES ═══════════════
    const activities = activitiesResult.rows.map(a => {
      if (a.entity_name) {
        return {
          type: a.type?.toLowerCase() || 'other',
          description: `${a.action || ''}: ${a.entity_name || ''}`,
          timestamp: a.timestamp,
          user: a.user_name
        };
      }
      return a;
    });

    // ═══════════════ HEALTH SCORE ═══════════════
    const health = calculateHealthScore({
      devices: devicesResult.rows[0],
      tickets: ticketsResult.rows[0],
      servers: serversResult.rows[0],
      subscriptions: subscriptionsResult.rows[0],
      licenses: licensesResult.rows[0],
    });

    res.json({
      devices: { ...devicesResult.rows[0], by_type: devicesByType.rows },
      employees: employeesResult.rows[0],
      departments: departmentsResult.rows[0],
      maintenance: maintenanceResult.rows[0],
      assignments: assignmentsResult.rows[0],
      subscriptions: subscriptionsResult.rows[0],
      inventory: inventoryResult.rows[0],
      tickets: {
        ...ticketsResult.rows[0],
        avg_resolution_hours: ticketAvgResolution.rows[0]?.avg_hours || 0,
        recent: recentTickets.rows,
      },
      tasks: tasksStats.rows[0],
      licenses: licensesResult.rows[0],
      servers: serversResult.rows[0],
      email_accounts: emailAccountsResult.rows[0],
      network: networkResult.rows[0],
      nvr: nvrStatsResult.rows[0] || {},
      recent_activities: activities,
      costs_trend: costsTrendResult.rows,
      health_score: health,
      charts: {
        maintenance_monthly: maintenanceMonthly.rows,
        devices_monthly: devicesMonthly.rows,
        emp_by_dept: empByDept.rows,
        tickets_monthly: ticketsMonthly.rows,
        warranty_expiring: warrantyExpiring.rows,
        top_device_depts: topDeviceDepts.rows,
        sub_cost_breakdown: subCostBreakdown.rows,
      }
    });

  } catch (error) {
    logger.error('Error fetching dashboard stats:', error);
    res.status(500).json({ error: 'حدث خطأ في جلب إحصائيات لوحة التحكم' });
  }
};

/**
 * Calculate system health score (0-100)
 */
function calculateHealthScore({ devices, tickets, servers, subscriptions, licenses }) {
  let score = 100;
  const d = devices || {};
  const t = tickets || {};
  const s = servers || {};
  const sub = subscriptions || {};
  const lic = licenses || {};

  // Deduct for problem devices (max -20)
  const totalDevices = parseInt(d.total_devices) || 1;
  const problemDevices = (parseInt(d.maintenance_devices) || 0) + (parseInt(d.retired_devices) || 0);
  score -= Math.min(20, Math.round((problemDevices / totalDevices) * 30));

  // Deduct for open tickets (max -25)
  score -= Math.min(15, (parseInt(t.open_tickets) || 0));
  score -= Math.min(10, (parseInt(t.urgent_open) || 0) * 3);

  // Deduct for offline servers (max -20)
  const totalServers = parseInt(s.total) || 0;
  if (totalServers > 0) {
    score -= Math.min(20, Math.round(((parseInt(s.offline) || 0) / totalServers) * 30));
  }

  // Deduct for expiring subscriptions (max -10)
  score -= Math.min(10, (parseInt(sub.expiring_soon) || 0) * 3);

  // Deduct for expired licenses (max -10)
  score -= Math.min(10, (parseInt(lic.expired) || 0) * 3);

  return Math.max(0, Math.min(100, score));
}

module.exports = { getDashboardStats };

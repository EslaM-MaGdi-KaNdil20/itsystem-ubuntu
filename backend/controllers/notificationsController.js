const pool = require('../config/database');
const logger = require('../utils/logger');

// ══════════════════════════════════════════════════════════════════════════════
// GENERATOR — scans DB and creates new notifications if not already present
// ══════════════════════════════════════════════════════════════════════════════

exports.generate = async () => {
  try {
    // ── 1. License expiry ─────────────────────────────────────────────────────
    //    Notify 60, 30, 7 days before expiry (one notification per threshold)
    const licResult = await pool.query(`
      SELECT id, name, vendor, expiry_date,
        (expiry_date - CURRENT_DATE) AS days_left
      FROM licenses
      WHERE expiry_date IS NOT NULL
        AND expiry_date >= CURRENT_DATE
        AND expiry_date <= CURRENT_DATE + INTERVAL '60 days'
    `);

    for (const lic of licResult.rows) {
      const days = parseInt(lic.days_left);
      let threshold = null;
      if      (days <= 7)  threshold = 7;
      else if (days <= 30) threshold = 30;
      else if (days <= 60) threshold = 60;
      if (!threshold) continue;

      // unique key: don't re-insert same threshold notification
      const exists = await pool.query(`
        SELECT 1 FROM notifications
        WHERE type = 'license_expiry'
          AND ref_id = $1
          AND message LIKE $2
          AND created_at >= CURRENT_DATE - INTERVAL '1 day'
      `, [lic.id, `%${threshold} يوم%`]);

      if (!exists.rows.length) {
        const urgency = days <= 7 ? '🔴' : days <= 30 ? '🟠' : '🟡';
        await pool.query(`
          INSERT INTO notifications (type, title, message, link, ref_id, title_en, message_en)
          VALUES ($1, $2, $3, $4, $5, $6, $7)
        `, [
          'license_expiry',
          `${urgency} ليسنز هينتهي خلال ${days} يوم`,
          `ليسنز "${lic.name}" من ${lic.vendor} هينتهي في ${new Date(lic.expiry_date).toLocaleDateString('ar-EG')} — باقي ${days} يوم — المطلوب التجديد قبل ${threshold} يوم`,
          '/licenses',
          lic.id,
          `${urgency} License expires in ${days} day(s)`,
          `License "${lic.name}" by ${lic.vendor} expires on ${new Date(lic.expiry_date).toLocaleDateString('en-US')} — ${days} day(s) left — renew before ${threshold} days`
        ]);
      }
    }

    // ── 2. Warranty expiry ────────────────────────────────────────────────────
    //    Notify 30 days before warranty_end
    const warrantyResult = await pool.query(`
      SELECT id, brand, model, asset_tag, warranty_end,
        (warranty_end - CURRENT_DATE) AS days_left
      FROM devices
      WHERE warranty_end IS NOT NULL
        AND warranty_end >= CURRENT_DATE
        AND warranty_end <= CURRENT_DATE + INTERVAL '30 days'
    `);

    for (const dev of warrantyResult.rows) {
      const days = parseInt(dev.days_left);
      const exists = await pool.query(`
        SELECT 1 FROM notifications
        WHERE type = 'warranty_expiry'
          AND ref_id = $1
          AND created_at >= CURRENT_DATE - INTERVAL '3 days'
      `, [dev.id]);

      if (!exists.rows.length) {
        const label = `${dev.brand} ${dev.model}${dev.asset_tag ? ' (' + dev.asset_tag + ')' : ''}`;
        const urgency = days <= 7 ? '🔴' : '🟠';
        await pool.query(`
          INSERT INTO notifications (type, title, message, link, ref_id, title_en, message_en)
          VALUES ($1, $2, $3, $4, $5, $6, $7)
        `, [
          'warranty_expiry',
          `${urgency} ضمان جهاز هينتهي خلال ${days} يوم`,
          `ضمان الجهاز "${label}" هينتهي في ${new Date(dev.warranty_end).toLocaleDateString('ar-EG')} — باقي ${days} يوم`,
          '/devices',
          dev.id,
          `${urgency} Device warranty expires in ${days} day(s)`,
          `Warranty for "${label}" expires on ${new Date(dev.warranty_end).toLocaleDateString('en-US')} — ${days} day(s) left`
        ]);
      }
    }

    // ── 3. Stale tickets (open > 24h with no comment/update) ─────────────────
    const staleResult = await pool.query(`
      SELECT t.id, t.ticket_number, t.title, t.status,
        EXTRACT(EPOCH FROM (NOW() - t.updated_at))/3600 AS hours_open
      FROM tickets t
      WHERE t.status IN ('new', 'open')
        AND t.updated_at < NOW() - INTERVAL '24 hours'
        AND NOT EXISTS (
          SELECT 1 FROM ticket_comments tc
          WHERE tc.ticket_id = t.id
            AND tc.created_at > NOW() - INTERVAL '24 hours'
        )
    `);

    for (const ticket of staleResult.rows) {
      const hours = Math.round(parseFloat(ticket.hours_open));
      const exists = await pool.query(`
        SELECT 1 FROM notifications
        WHERE type = 'ticket_stale'
          AND ref_id = $1
          AND created_at >= CURRENT_DATE - INTERVAL '1 day'
      `, [ticket.id]);

      if (!exists.rows.length) {
        await pool.query(`
          INSERT INTO notifications (type, title, message, link, ref_id, title_en, message_en)
          VALUES ($1, $2, $3, $4, $5, $6, $7)
        `, [
          'ticket_stale',
          `⏰ تذكرة متأخرة بدون رد`,
          `التذكرة #${ticket.ticket_number} "${ticket.title}" مفتوحة منذ ${hours} ساعة بدون استجابة`,
          '/tickets',
          ticket.id,
          `⏰ Stale ticket — no reply`,
          `Ticket #${ticket.ticket_number} "${ticket.title}" has been open for ${hours} hour(s) with no response`
        ]);
      }
    }

    logger.debug('🔔 Notifications generated');
  } catch (err) {
    logger.error('❌ Error generating notifications:', err.message);
  }
};

// ══════════════════════════════════════════════════════════════════════════════
// API HANDLERS
// ══════════════════════════════════════════════════════════════════════════════

// GET /api/notifications
exports.getAll = async (req, res) => {
  try {
    const userId = req.user?.id || null;
    const result = await pool.query(`
      SELECT * FROM notifications
      WHERE (user_id IS NULL OR user_id = $1)
      ORDER BY is_read ASC, created_at DESC
      LIMIT 100
    `, [userId]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'حدث خطأ' });
  }
};

// GET /api/notifications/unread-count
exports.getUnreadCount = async (req, res) => {
  try {
    const userId = req.user?.id || null;
    const result = await pool.query(
      `SELECT COUNT(*)::int AS count FROM notifications WHERE is_read = false AND (user_id IS NULL OR user_id = $1)`,
      [userId]
    );
    res.json({ count: result.rows[0].count });
  } catch (err) {
    res.status(500).json({ error: 'حدث خطأ' });
  }
};

// PUT /api/notifications/:id/read
exports.markRead = async (req, res) => {
  try {
    await pool.query(
      `UPDATE notifications SET is_read = true WHERE id = $1`,
      [req.params.id]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'حدث خطأ' });
  }
};

// PUT /api/notifications/read-all
exports.markAllRead = async (req, res) => {
  try {
    await pool.query(`UPDATE notifications SET is_read = true WHERE is_read = false`);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'حدث خطأ' });
  }
};

// DELETE /api/notifications/clear-read
exports.clearRead = async (req, res) => {
  try {
    await pool.query(`DELETE FROM notifications WHERE is_read = true`);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'حدث خطأ' });
  }
};

// GET /api/notifications/:id/context
// Returns notification + full context data based on type (for Notification Detail Drawer)
exports.getContext = async (req, res) => {
  try {
    const { id } = req.params;
    const notifResult = await pool.query('SELECT * FROM notifications WHERE id=$1', [id]);
    if (!notifResult.rows.length) return res.status(404).json({ error: 'Notification not found' });
    const notif = notifResult.rows[0];

    // Mark as read
    await pool.query('UPDATE notifications SET is_read=true WHERE id=$1', [id]);

    const context = { notification: { ...notif, is_read: true } };

    if (notif.ref_id) {
      try {
        switch (notif.type) {

          case 'license_expiry': {
            const r = await pool.query(`
              SELECT l.*, e.full_name AS assigned_to_name
              FROM licenses l
              LEFT JOIN employees e ON e.id = l.assigned_employee_id
              WHERE l.id = $1
            `, [notif.ref_id]);
            context.license = r.rows[0] || null;
            break;
          }

          case 'email_quota': {
            const r = await pool.query(`
              SELECT ea.*, d.name_ar AS department_name
              FROM email_accounts ea
              LEFT JOIN departments d ON ea.department_id = d.id
              WHERE ea.id = $1
            `, [notif.ref_id]);
            context.emailAccount = r.rows[0] || null;
            break;
          }

          case 'server_health_alert': {
            const alertResult = await pool.query(`
              SELECT sha.*,
                s.name AS server_name, s.public_ip, s.os, s.cpu AS server_cpu,
                s.ram AS server_ram, s.storage AS server_storage,
                s.server_type, s.proxmox_vmid, s.proxmox_node,
                s.provider, s.location, s.status AS server_status, s.id AS server_id
              FROM server_health_alerts sha
              JOIN servers s ON s.id = sha.server_id
              WHERE sha.id = $1
            `, [notif.ref_id]);
            context.serverAlert = alertResult.rows[0] || null;
            // Also get latest health snapshot
            if (alertResult.rows[0]) {
              const snap = await pool.query(`
                SELECT * FROM server_health_snapshots WHERE server_id=$1 ORDER BY recorded_at DESC LIMIT 1
              `, [alertResult.rows[0].server_id]);
              context.healthSnapshot = snap.rows[0] || null;
            }
            break;
          }

          case 'ad_computer_error': {
            const r = await pool.query(`
              SELECT ace.*,
                ac.ip_address, ac.os_version, ac.ram_gb,
                ac.disk_size_gb, ac.disk_free_gb, ac.last_seen
              FROM ad_computer_errors ace
              LEFT JOIN ad_computers ac ON ac.name = ace.computer_name
              WHERE ace.id = $1
            `, [notif.ref_id]);
            context.adError = r.rows[0] || null;
            break;
          }

          case 'sla_breach': {
            const r = await pool.query('SELECT * FROM tickets WHERE id=$1', [notif.ref_id]);
            context.ticket = r.rows[0] || null;
            break;
          }

          case 'task_assigned': {
            const r = await pool.query(`
              SELECT t.*, e.full_name AS assigned_to_name
              FROM tasks t
              LEFT JOIN employees e ON e.id = t.assigned_to
              WHERE t.id = $1
            `, [notif.ref_id]);
            context.task = r.rows[0] || null;
            break;
          }

        }
      } catch (contextErr) {
        logger.error('Context fetch error:', contextErr.message);
      }
    }

    res.json(context);
  } catch (error) {
    logger.error('getContext error:', error);
    res.status(500).json({ error: error.message });
  }
};

const pool = require('../config/database');

exports.globalSearch = async (req, res) => {
  const q = (req.query.q || '').trim();
  if (!q || q.length < 2) {
    return res.json({ tickets: [], employees: [], devices: [], licenses: [], tasks: [] });
  }

  const like = `%${q}%`;

  try {
    const [tickets, employees, devices, licenses, tasks] = await Promise.all([
      pool.query(
        `SELECT id, ticket_number, title, status, priority
         FROM tickets
         WHERE ticket_number ILIKE $1 OR title ILIKE $1 OR requester_name ILIKE $1
         ORDER BY created_at DESC LIMIT 5`,
        [like]
      ),
      pool.query(
        `SELECT e.id, e.full_name, e.email, e.job_title, d.name AS department
         FROM employees e
         LEFT JOIN departments d ON e.department_id = d.id
         WHERE e.is_active = true
           AND (e.full_name ILIKE $1 OR e.email ILIKE $1 OR e.job_title ILIKE $1 OR e.phone ILIKE $1)
         LIMIT 5`,
        [like]
      ),
      pool.query(
        `SELECT d.id, d.brand, d.model, d.asset_tag, d.serial_number,
                dt.name AS device_type, dt.name_ar AS device_type_ar
         FROM devices d
         LEFT JOIN device_types dt ON d.device_type_id = dt.id
         WHERE d.brand ILIKE $1 OR d.model ILIKE $1
            OR d.asset_tag ILIKE $1 OR d.serial_number ILIKE $1
            OR d.hostname ILIKE $1
         LIMIT 5`,
        [like]
      ),
      pool.query(
        `SELECT id, name, vendor, type, expiry_date
         FROM licenses
         WHERE name ILIKE $1 OR vendor ILIKE $1
         LIMIT 5`,
        [like]
      ),
      pool.query(
        `SELECT id, title, status, priority
         FROM tasks
         WHERE title ILIKE $1 OR description ILIKE $1
         ORDER BY created_at DESC LIMIT 5`,
        [like]
      ),
    ]);

    res.json({
      tickets: tickets.rows,
      employees: employees.rows,
      devices: devices.rows,
      licenses: licenses.rows,
      tasks: tasks.rows,
    });
  } catch (err) {
    console.error('Global search error:', err);
    res.status(500).json({ error: 'Search failed' });
  }
};

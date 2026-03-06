require('dotenv').config();
const pool = require('./config/database');

(async () => {
  try {
    // Delete references for old default users
    const users = await pool.query(
      "SELECT id, email FROM users WHERE email IN ('super@itsystem.com', 'admin@itsystem.com')"
    );
    for (const u of users.rows) {
      await pool.query('DELETE FROM activity_logs WHERE user_id = $1', [u.id]);
      await pool.query('DELETE FROM notifications WHERE user_id = $1', [u.id]);
      console.log('Cleaned refs for', u.email);
    }

    // Delete old default users
    const del = await pool.query(
      "DELETE FROM users WHERE email IN ('super@itsystem.com', 'admin@itsystem.com')"
    );
    console.log('Deleted', del.rowCount, 'old default users');

    // Verify current users
    const res = await pool.query(
      'SELECT id, email, username, role, force_password_change FROM users'
    );
    console.log('Current users:', JSON.stringify(res.rows, null, 2));

    process.exit(0);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
})();

const bcrypt = require('bcrypt');
const pool = require('./config/database');
async function resetPwd() {
  const hash = await bcrypt.hash('Test@1234', 10);
  await pool.query('UPDATE users SET password = $1 WHERE username = $2', [hash, 'itsys']);
  console.log('Password reset done');
  process.exit(0);
}
resetPwd();

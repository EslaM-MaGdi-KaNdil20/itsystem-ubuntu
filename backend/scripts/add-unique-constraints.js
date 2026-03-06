/**
 * Add UNIQUE constraints where missing.
 * Safe to re-run — checks for existing constraints first.
 */
require('dotenv').config();
const pool = require('./config/database');

const constraints = [
  { table: 'employees', column: 'email', name: 'uq_employees_email' },
  { table: 'devices', column: 'serial_number', name: 'uq_devices_serial_number' },
  { table: 'servers', column: 'hostname', name: 'uq_servers_hostname' },
  { table: 'ad_users', column: 'sam_account_name', name: 'uq_ad_users_sam_account_name' },
];

async function main() {
  console.log('━━━ Adding UNIQUE constraints ━━━');
  for (const c of constraints) {
    try {
      // Check if constraint already exists
      const check = await pool.query(
        `SELECT 1 FROM information_schema.table_constraints 
         WHERE table_name = $1 AND constraint_name = $2`,
        [c.table, c.name]
      );
      if (check.rows.length > 0) {
        console.log(`  ⏭️  ${c.name} already exists`);
        continue;
      }
      // Check for duplicates before adding
      const dups = await pool.query(
        `SELECT ${c.column}, COUNT(*) FROM ${c.table} WHERE ${c.column} IS NOT NULL GROUP BY ${c.column} HAVING COUNT(*) > 1`
      );
      if (dups.rows.length > 0) {
        console.log(`  ⚠️  ${c.name} — ${dups.rows.length} duplicate values found, skipping`);
        continue;
      }
      await pool.query(
        `ALTER TABLE ${c.table} ADD CONSTRAINT ${c.name} UNIQUE (${c.column})`
      );
      console.log(`  ✅ ${c.name}`);
    } catch (error) {
      console.error(`  ❌ ${c.name}: ${error.message}`);
    }
  }
  console.log('━━━ Done ━━━');
  await pool.end();
}

main();

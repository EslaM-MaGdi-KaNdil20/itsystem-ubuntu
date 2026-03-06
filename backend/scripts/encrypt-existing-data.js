/**
 * Migration script: Encrypt existing plaintext sensitive data in the database.
 * Run once after deploying the encryption changes.
 * Safe to re-run — skips already-encrypted values (format: hex:hex).
 * 
 * Usage: cd backend && node scripts/encrypt-existing-data.js
 */

require('dotenv').config();
const pool = require('../config/database');
const { encrypt } = require('../utils/encryption');

// Check if a value looks already encrypted (hex:hex format)
function isAlreadyEncrypted(value) {
  if (!value) return true; // null/empty — skip
  return /^[0-9a-f]{32}:[0-9a-f]+$/i.test(value);
}

async function migrateTable(tableName, idColumn, fields) {
  console.log(`\n🔄 Migrating ${tableName}...`);
  const rows = await pool.query(`SELECT ${idColumn}, ${fields.join(', ')} FROM ${tableName}`);
  let updated = 0;

  for (const row of rows.rows) {
    const updates = [];
    const values = [];
    let idx = 1;

    for (const field of fields) {
      const val = row[field];
      if (val && !isAlreadyEncrypted(val)) {
        updates.push(`${field} = $${idx++}`);
        values.push(encrypt(val));
      }
    }

    if (updates.length > 0) {
      values.push(row[idColumn]);
      await pool.query(
        `UPDATE ${tableName} SET ${updates.join(', ')} WHERE ${idColumn} = $${idx}`,
        values
      );
      updated++;
    }
  }

  console.log(`   ✅ ${tableName}: ${updated}/${rows.rows.length} rows encrypted`);
}

async function main() {
  console.log('━━━ Encrypting existing plaintext data ━━━');

  try {
    await migrateTable('device_assignments', 'id', ['windows_password', 'email_password']);
    await migrateTable('ad_config', 'id', ['bind_password']);
    await migrateTable('hosting_config', 'id', ['api_token']);
    await migrateTable('proxmox_config', 'id', ['token_secret']);
    await migrateTable('voip_config', 'id', ['password']);
    await migrateTable('servers', 'id', ['password_encrypted', 'ssh_key']);
    await migrateTable('password_vault', 'id', ['password_encrypted']);

    console.log('\n━━━ Migration complete! ━━━');
  } catch (error) {
    console.error('Migration error:', error);
  } finally {
    await pool.end();
  }
}

main();

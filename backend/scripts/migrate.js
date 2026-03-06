const pool = require('../config/database');
const fs = require('fs');
const path = require('path');

const MIGRATIONS_DIR = path.join(__dirname, '..', 'migrations');
const MIGRATIONS_TABLE = 'schema_migrations';

async function ensureMigrationsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS ${MIGRATIONS_TABLE} (
      id SERIAL PRIMARY KEY,
      filename VARCHAR(255) NOT NULL UNIQUE,
      applied_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);
}

async function getAppliedMigrations() {
  const { rows } = await pool.query(
    `SELECT filename FROM ${MIGRATIONS_TABLE} ORDER BY id`
  );
  return new Set(rows.map(r => r.filename));
}

async function getPendingMigrations() {
  const applied = await getAppliedMigrations();
  const files = fs.readdirSync(MIGRATIONS_DIR)
    .filter(f => f.endsWith('.sql') && !f.endsWith('.down.sql'))
    .sort();
  return files.filter(f => !applied.has(f));
}

async function runMigrations() {
  await ensureMigrationsTable();
  const pending = await getPendingMigrations();

  if (pending.length === 0) {
    console.log('✅ No pending migrations.');
    return;
  }

  console.log(`📦 Running ${pending.length} migration(s)...`);

  for (const file of pending) {
    const filePath = path.join(MIGRATIONS_DIR, file);
    const sql = fs.readFileSync(filePath, 'utf8');
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query(
        `INSERT INTO ${MIGRATIONS_TABLE} (filename) VALUES ($1)`,
        [file]
      );
      await client.query('COMMIT');
      console.log(`  ✅ ${file}`);
    } catch (err) {
      await client.query('ROLLBACK');
      console.error(`  ❌ ${file}: ${err.message}`);
      throw err; // stop on first failure
    } finally {
      client.release();
    }
  }

  console.log('✅ All migrations applied.');
}

async function rollbackLast() {
  await ensureMigrationsTable();
  const { rows } = await pool.query(
    `SELECT filename FROM ${MIGRATIONS_TABLE} ORDER BY id DESC LIMIT 1`
  );
  if (rows.length === 0) {
    console.log('No migrations to rollback.');
    return;
  }

  const file = rows[0].filename;
  const downFile = file.replace('.sql', '.down.sql');
  const downPath = path.join(MIGRATIONS_DIR, downFile);

  if (!fs.existsSync(downPath)) {
    console.error(`❌ No rollback file found: ${downFile}`);
    return;
  }

  const sql = fs.readFileSync(downPath, 'utf8');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(sql);
    await client.query(
      `DELETE FROM ${MIGRATIONS_TABLE} WHERE filename = $1`,
      [file]
    );
    await client.query('COMMIT');
    console.log(`↩️  Rolled back: ${file}`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(`❌ Rollback failed for ${file}: ${err.message}`);
    throw err;
  } finally {
    client.release();
  }
}

async function status() {
  await ensureMigrationsTable();
  const applied = await getAppliedMigrations();
  const files = fs.readdirSync(MIGRATIONS_DIR)
    .filter(f => f.endsWith('.sql') && !f.endsWith('.down.sql'))
    .sort();

  console.log('\n📋 Migration Status:');
  console.log('─'.repeat(60));
  for (const f of files) {
    const mark = applied.has(f) ? '✅' : '⬜';
    console.log(`  ${mark} ${f}`);
  }
  console.log('─'.repeat(60));
  console.log(`  Total: ${files.length} | Applied: ${applied.size} | Pending: ${files.length - applied.size}\n`);
}

// CLI usage
const command = process.argv[2];
if (command === 'up' || command === 'migrate') {
  runMigrations().then(() => process.exit(0)).catch(() => process.exit(1));
} else if (command === 'down' || command === 'rollback') {
  rollbackLast().then(() => process.exit(0)).catch(() => process.exit(1));
} else if (command === 'status') {
  status().then(() => process.exit(0)).catch(() => process.exit(1));
} else {
  console.log('Usage: node scripts/migrate.js <up|down|status>');
  process.exit(0);
}

module.exports = { runMigrations, rollbackLast, status };

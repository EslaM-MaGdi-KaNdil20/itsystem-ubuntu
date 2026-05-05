const pool = require('./database');

const initVaultFolders = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS vault_folders (
        id         SERIAL PRIMARY KEY,
        name       VARCHAR(100) NOT NULL,
        color      VARCHAR(20)  DEFAULT '#6366f1',
        icon       VARCHAR(50)  DEFAULT 'folder',
        created_at TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Add folder_id column to password_vault if it doesn't exist
    await pool.query(`
      ALTER TABLE password_vault
        ADD COLUMN IF NOT EXISTS folder_id INTEGER REFERENCES vault_folders(id) ON DELETE SET NULL;
    `);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_vault_folder_id ON password_vault(folder_id);`);
  } catch (err) {
    console.error('[initVaultFolders] Error:', err.message);
  }
};

module.exports = initVaultFolders;

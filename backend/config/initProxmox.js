const pool = require('./database');

async function initProxmox() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS proxmox_config (
        id SERIAL PRIMARY KEY,
        label VARCHAR(100) DEFAULT 'Proxmox Server',
        host VARCHAR(255) NOT NULL,
        port INTEGER DEFAULT 8006,
        token_id VARCHAR(255) NOT NULL,
        token_secret TEXT NOT NULL,
        node_name VARCHAR(100),
        verify_ssl BOOLEAN DEFAULT false,
        is_active BOOLEAN DEFAULT true,
        created_by INTEGER REFERENCES users(id),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS proxmox_snapshots (
        id SERIAL PRIMARY KEY,
        config_id INTEGER REFERENCES proxmox_config(id) ON DELETE CASCADE,
        snapshot_type VARCHAR(50) NOT NULL,
        data JSONB NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS proxmox_alerts (
        id SERIAL PRIMARY KEY,
        config_id INTEGER REFERENCES proxmox_config(id) ON DELETE CASCADE,
        alert_type VARCHAR(50) NOT NULL,
        severity VARCHAR(20) DEFAULT 'warning',
        message TEXT NOT NULL,
        resource_id VARCHAR(100),
        resource_name VARCHAR(200),
        threshold_value DECIMAL(10,2),
        current_value DECIMAL(10,2),
        is_read BOOLEAN DEFAULT false,
        resolved_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS proxmox_thresholds (
        id SERIAL PRIMARY KEY,
        config_id INTEGER REFERENCES proxmox_config(id) ON DELETE CASCADE,
        metric VARCHAR(50) NOT NULL,
        warning_threshold DECIMAL(5,2) DEFAULT 80.00,
        critical_threshold DECIMAL(5,2) DEFAULT 95.00,
        enabled BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);

    console.log('✅ Proxmox tables ready');
  } catch (error) {
    console.error('❌ Proxmox init error:', error.message);
  }
}

module.exports = initProxmox;

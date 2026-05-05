const pool = require('./database');

const initNVR = async () => {
  try {
    // NVR/DVR devices
    await pool.query(`
      CREATE TABLE IF NOT EXISTS nvr_devices (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        ip VARCHAR(50) NOT NULL,
        port INTEGER DEFAULT 80,
        username VARCHAR(100) NOT NULL,
        password TEXT NOT NULL,
        brand VARCHAR(50) DEFAULT 'Hikvision',
        location VARCHAR(200),
        enabled BOOLEAN DEFAULT true,
        last_poll TIMESTAMP,
        status VARCHAR(20) DEFAULT 'unknown',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Camera channels per NVR
    await pool.query(`
      CREATE TABLE IF NOT EXISTS nvr_channels (
        id SERIAL PRIMARY KEY,
        nvr_id INTEGER REFERENCES nvr_devices(id) ON DELETE CASCADE,
        channel_id VARCHAR(20) NOT NULL,
        name VARCHAR(200),
        status VARCHAR(20) DEFAULT 'unknown',
        ip_address VARCHAR(50),
        mac_address VARCHAR(50),
        manufacturer VARCHAR(100),
        model VARCHAR(100),
        firmware VARCHAR(100),
        is_online BOOLEAN DEFAULT false,
        last_seen TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(nvr_id, channel_id)
      );
    `);

    // HDD status per NVR
    await pool.query(`
      CREATE TABLE IF NOT EXISTS nvr_hdd_status (
        id SERIAL PRIMARY KEY,
        nvr_id INTEGER REFERENCES nvr_devices(id) ON DELETE CASCADE,
        hdd_id VARCHAR(20) NOT NULL,
        name VARCHAR(100),
        status VARCHAR(30) DEFAULT 'unknown',
        capacity_gb NUMERIC(10,2),
        free_space_gb NUMERIC(10,2),
        type VARCHAR(20),
        is_healthy BOOLEAN DEFAULT true,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(nvr_id, hdd_id)
      );
    `);

    // Alert history
    await pool.query(`
      CREATE TABLE IF NOT EXISTS nvr_alerts (
        id SERIAL PRIMARY KEY,
        nvr_id INTEGER REFERENCES nvr_devices(id) ON DELETE CASCADE,
        type VARCHAR(30) NOT NULL,
        resource_id VARCHAR(50),
        resource_name VARCHAR(200),
        message TEXT,
        severity VARCHAR(20) DEFAULT 'warning',
        resolved BOOLEAN DEFAULT false,
        resolved_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    console.log('✅ NVR monitoring tables created/verified');
  } catch (err) {
    console.error('❌ NVR init error:', err.message);
  }
};

module.exports = initNVR;

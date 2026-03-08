const pool = require('./database');

const initOmada = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS omada_config (
        id SERIAL PRIMARY KEY,
        controller_url VARCHAR(500) NOT NULL,
        omadac_id VARCHAR(255),
        client_id VARCHAR(255),
        client_secret TEXT,
        username VARCHAR(255),
        password TEXT,
        site_name VARCHAR(255) DEFAULT 'Default',
        site_id VARCHAR(255),
        is_active BOOLEAN DEFAULT true,
        last_sync_at TIMESTAMPTZ,
        last_sync_status VARCHAR(50),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Add new columns if upgrading from old schema
    await pool.query(`ALTER TABLE omada_config ADD COLUMN IF NOT EXISTS client_id VARCHAR(255)`);
    await pool.query(`ALTER TABLE omada_config ADD COLUMN IF NOT EXISTS client_secret TEXT`);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS omada_aps (
        id SERIAL PRIMARY KEY,
        mac VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(255),
        ip_address VARCHAR(50),
        model VARCHAR(100),
        firmware VARCHAR(100),
        status INTEGER DEFAULT 0,
        clients_count INTEGER DEFAULT 0,
        uptime BIGINT DEFAULT 0,
        tx_bytes BIGINT DEFAULT 0,
        rx_bytes BIGINT DEFAULT 0,
        cpu_used INTEGER DEFAULT 0,
        mem_used INTEGER DEFAULT 0,
        site_id VARCHAR(255),
        site_name VARCHAR(255),
        last_seen_at TIMESTAMPTZ,
        synced_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await pool.query(`ALTER TABLE omada_aps ADD COLUMN IF NOT EXISTS site_id VARCHAR(255)`);
    await pool.query(`ALTER TABLE omada_aps ADD COLUMN IF NOT EXISTS site_name VARCHAR(255)`);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS omada_clients (
        id SERIAL PRIMARY KEY,
        mac VARCHAR(50) NOT NULL,
        hostname VARCHAR(255),
        ip_address VARCHAR(50),
        ssid VARCHAR(255),
        ap_mac VARCHAR(50),
        ap_name VARCHAR(255),
        signal_level INTEGER DEFAULT 0,
        signal_rank INTEGER DEFAULT 0,
        rx_rate BIGINT DEFAULT 0,
        tx_rate BIGINT DEFAULT 0,
        traffic_down BIGINT DEFAULT 0,
        traffic_up BIGINT DEFAULT 0,
        uptime BIGINT DEFAULT 0,
        active BOOLEAN DEFAULT true,
        site_id VARCHAR(255),
        site_name VARCHAR(255),
        last_seen_at TIMESTAMPTZ DEFAULT NOW(),
        synced_at TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE(mac)
      );
    `);

    await pool.query(`ALTER TABLE omada_clients ADD COLUMN IF NOT EXISTS site_id VARCHAR(255)`);
    await pool.query(`ALTER TABLE omada_clients ADD COLUMN IF NOT EXISTS site_name VARCHAR(255)`);

    // Phase 16.5: Additional device/client fields from Omada API
    await pool.query(`ALTER TABLE omada_aps ADD COLUMN IF NOT EXISTS channel_2g INTEGER DEFAULT 0`);
    await pool.query(`ALTER TABLE omada_aps ADD COLUMN IF NOT EXISTS channel_5g INTEGER DEFAULT 0`);
    await pool.query(`ALTER TABLE omada_aps ADD COLUMN IF NOT EXISTS tx_power_2g INTEGER DEFAULT 0`);
    await pool.query(`ALTER TABLE omada_aps ADD COLUMN IF NOT EXISTS tx_power_5g INTEGER DEFAULT 0`);
    await pool.query(`ALTER TABLE omada_aps ADD COLUMN IF NOT EXISTS radio_mode_2g VARCHAR(50)`);
    await pool.query(`ALTER TABLE omada_aps ADD COLUMN IF NOT EXISTS radio_mode_5g VARCHAR(50)`);
    await pool.query(`ALTER TABLE omada_aps ADD COLUMN IF NOT EXISTS led_setting INTEGER DEFAULT 0`);
    await pool.query(`ALTER TABLE omada_aps ADD COLUMN IF NOT EXISTS mesh_role VARCHAR(50)`);
    await pool.query(`ALTER TABLE omada_aps ADD COLUMN IF NOT EXISTS uplink_mac VARCHAR(50)`);

    await pool.query(`ALTER TABLE omada_clients ADD COLUMN IF NOT EXISTS os VARCHAR(100)`);
    await pool.query(`ALTER TABLE omada_clients ADD COLUMN IF NOT EXISTS device_type VARCHAR(100)`);
    await pool.query(`ALTER TABLE omada_clients ADD COLUMN IF NOT EXISTS device_category VARCHAR(100)`);
    await pool.query(`ALTER TABLE omada_clients ADD COLUMN IF NOT EXISTS band VARCHAR(20)`);
    await pool.query(`ALTER TABLE omada_clients ADD COLUMN IF NOT EXISTS wifi_mode VARCHAR(50)`);
    await pool.query(`ALTER TABLE omada_clients ADD COLUMN IF NOT EXISTS channel INTEGER DEFAULT 0`);
    await pool.query(`ALTER TABLE omada_clients ADD COLUMN IF NOT EXISTS radio_id INTEGER DEFAULT 0`);
    await pool.query(`ALTER TABLE omada_clients ADD COLUMN IF NOT EXISTS vlan_id INTEGER DEFAULT 0`);

    await pool.query(`ALTER TABLE omada_client_history ADD COLUMN IF NOT EXISTS os VARCHAR(100)`);
    await pool.query(`ALTER TABLE omada_client_history ADD COLUMN IF NOT EXISTS band VARCHAR(20)`);
    await pool.query(`ALTER TABLE omada_client_history ADD COLUMN IF NOT EXISTS wifi_mode VARCHAR(50)`);
    await pool.query(`ALTER TABLE omada_client_history ADD COLUMN IF NOT EXISTS channel INTEGER DEFAULT 0`);

    // Client device insights index
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_omada_clients_band ON omada_clients(band)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_omada_clients_os ON omada_clients(os)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_omada_clients_wifi ON omada_clients(wifi_mode)`);

    // Client connection history — snapshot per sync
    await pool.query(`
      CREATE TABLE IF NOT EXISTS omada_client_history (
        id SERIAL PRIMARY KEY,
        mac VARCHAR(50) NOT NULL,
        hostname VARCHAR(255),
        ip_address VARCHAR(50),
        ssid VARCHAR(255),
        ap_mac VARCHAR(50),
        ap_name VARCHAR(255),
        signal_level INTEGER DEFAULT 0,
        rx_rate BIGINT DEFAULT 0,
        tx_rate BIGINT DEFAULT 0,
        traffic_down BIGINT DEFAULT 0,
        traffic_up BIGINT DEFAULT 0,
        site_id VARCHAR(255),
        site_name VARCHAR(255),
        seen_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_omada_aps_status ON omada_aps(status);
      CREATE INDEX IF NOT EXISTS idx_omada_aps_site ON omada_aps(site_id);
      CREATE INDEX IF NOT EXISTS idx_omada_clients_ap ON omada_clients(ap_mac);
      CREATE INDEX IF NOT EXISTS idx_omada_clients_active ON omada_clients(active);
      CREATE INDEX IF NOT EXISTS idx_omada_clients_site ON omada_clients(site_id);
      CREATE INDEX IF NOT EXISTS idx_omada_history_mac ON omada_client_history(mac);
      CREATE INDEX IF NOT EXISTS idx_omada_history_seen ON omada_client_history(seen_at);
      CREATE INDEX IF NOT EXISTS idx_omada_history_ap ON omada_client_history(ap_mac);
    `);

    // Cleanup old history (keep last 30 days)
    await pool.query(`DELETE FROM omada_client_history WHERE seen_at < NOW() - INTERVAL '30 days'`);

    console.log('✅ Omada tables created/verified');
  } catch (error) {
    console.error('❌ Error initializing Omada tables:', error);
  }
};

module.exports = initOmada;


const pool = require('./database');

const initSwitches = async () => {
  // جدول السويتشات — Inventory
  await pool.query(`
    CREATE TABLE IF NOT EXISTS switches (
      id                SERIAL PRIMARY KEY,
      name              VARCHAR(255) NOT NULL,
      ip_address        VARCHAR(45)  NOT NULL UNIQUE,
      location          VARCHAR(255),
      group_name        VARCHAR(100),
      model             VARCHAR(255),
      os_version        VARCHAR(255),
      snmp_community    VARCHAR(255) NOT NULL DEFAULT 'public',
      snmp_version      VARCHAR(10)  NOT NULL DEFAULT 'v2c',
      snmp_port         INTEGER DEFAULT 161,
      status            VARCHAR(50)  DEFAULT 'unknown',
      uptime_seconds    BIGINT,
      sys_name          VARCHAR(255),
      sys_descr         TEXT,
      total_ports       INTEGER DEFAULT 0,
      active_ports      INTEGER DEFAULT 0,
      polling_enabled   BOOLEAN DEFAULT true,
      last_polled_at    TIMESTAMPTZ,
      created_at        TIMESTAMPTZ DEFAULT NOW(),
      updated_at        TIMESTAMPTZ DEFAULT NOW()
    )
  `);

  // جدول البورتات — حالة كل بورت لكل سويتش
  await pool.query(`
    CREATE TABLE IF NOT EXISTS switch_ports (
      id               SERIAL PRIMARY KEY,
      switch_id        INTEGER NOT NULL REFERENCES switches(id) ON DELETE CASCADE,
      if_index         INTEGER NOT NULL,
      if_name          VARCHAR(255),
      if_alias         VARCHAR(255),
      if_type          INTEGER DEFAULT 6,
      if_speed_mbps    INTEGER DEFAULT 0,
      if_admin_status  VARCHAR(20) DEFAULT 'unknown',
      if_oper_status   VARCHAR(20) DEFAULT 'unknown',
      in_octets        BIGINT  DEFAULT 0,
      out_octets       BIGINT  DEFAULT 0,
      in_errors        BIGINT  DEFAULT 0,
      out_errors       BIGINT  DEFAULT 0,
      last_updated_at  TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(switch_id, if_index)
    )
  `);

  // جدول التنبيهات — سقوط/عودة البورتات والسويتشات
  await pool.query(`
    CREATE TABLE IF NOT EXISTS switch_alerts (
      id          SERIAL PRIMARY KEY,
      switch_id   INTEGER NOT NULL REFERENCES switches(id) ON DELETE CASCADE,
      if_index    INTEGER,
      if_name     VARCHAR(255),
      alert_type  VARCHAR(50) NOT NULL,
      message     TEXT,
      is_resolved BOOLEAN DEFAULT false,
      is_read     BOOLEAN DEFAULT false,
      resolved_at TIMESTAMPTZ,
      created_at  TIMESTAMPTZ DEFAULT NOW()
    )
  `);

  // سجل تاريخ الترافيك — لرسم بيانات الداشبورد
  await pool.query(`
    CREATE TABLE IF NOT EXISTS switch_port_history (
      id          SERIAL PRIMARY KEY,
      switch_id   INTEGER NOT NULL REFERENCES switches(id) ON DELETE CASCADE,
      if_index    INTEGER NOT NULL,
      in_octets   BIGINT DEFAULT 0,
      out_octets  BIGINT DEFAULT 0,
      in_errors   BIGINT DEFAULT 0,
      out_errors  BIGINT DEFAULT 0,
      polled_at   TIMESTAMPTZ DEFAULT NOW()
    )
  `);

  await pool.query(`CREATE INDEX IF NOT EXISTS idx_switch_ports_switch   ON switch_ports(switch_id)`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_switch_alerts_switch  ON switch_alerts(switch_id)`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_switch_alerts_unread  ON switch_alerts(is_resolved) WHERE is_resolved = false`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_switches_status       ON switches(status)`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_sph_switch_time       ON switch_port_history(switch_id, polled_at)`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_sph_polled_at         ON switch_port_history(polled_at)`);

  console.log('✅ Switches tables created/verified');
};

module.exports = initSwitches;

const pool = require('./database');

const initPrinterMonitoring = async () => {
  try {
    // SNMP config per printer
    await pool.query(`
      CREATE TABLE IF NOT EXISTS printer_snmp_config (
        id SERIAL PRIMARY KEY,
        printer_id INTEGER REFERENCES printers(id) ON DELETE CASCADE UNIQUE,
        community VARCHAR(100) NOT NULL DEFAULT 'public',
        snmp_version VARCHAR(10) NOT NULL DEFAULT 'v2c',
        port INTEGER DEFAULT 161,
        ipp_enabled BOOLEAN DEFAULT true,
        ipp_port INTEGER DEFAULT 631,
        enabled BOOLEAN DEFAULT true,
        last_error TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT snmp_version_check CHECK (snmp_version IN ('v1','v2c'))
      );
    `);

    // Live status (upsert every poll)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS printer_live_status (
        id SERIAL PRIMARY KEY,
        printer_id INTEGER REFERENCES printers(id) ON DELETE CASCADE UNIQUE,
        reachable BOOLEAN DEFAULT false,
        status VARCHAR(30) DEFAULT 'unknown',
        status_detail TEXT,
        printer_status VARCHAR(30),
        error_states JSONB DEFAULT '[]',
        toner_levels JSONB DEFAULT '[]',
        page_count INTEGER,
        sys_descr TEXT,
        sys_name VARCHAR(255),
        raw_data JSONB,
        polled_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // History snapshots for analytics/charts (every 15 min)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS printer_status_history (
        id SERIAL PRIMARY KEY,
        printer_id INTEGER REFERENCES printers(id) ON DELETE CASCADE,
        status VARCHAR(30),
        reachable BOOLEAN,
        toner_levels JSONB DEFAULT '[]',
        page_count INTEGER,
        error_code TEXT,
        recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Print jobs log (from IPP or manual entry)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS printer_print_jobs (
        id SERIAL PRIMARY KEY,
        printer_id INTEGER REFERENCES printers(id) ON DELETE CASCADE,
        job_id VARCHAR(100),
        username VARCHAR(255),
        document_name TEXT,
        pages INTEGER DEFAULT 0,
        color_pages INTEGER DEFAULT 0,
        bw_pages INTEGER DEFAULT 0,
        copies INTEGER DEFAULT 1,
        sides VARCHAR(50),
        color_mode VARCHAR(50),
        client_host VARCHAR(255),
        job_status VARCHAR(50) DEFAULT 'completed',
        started_at TIMESTAMP,
        completed_at TIMESTAMP,
        source VARCHAR(30) DEFAULT 'ipp',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT job_source_check CHECK (source IN ('ipp','print_server','manual'))
      );
    `);

    // Ensure new columns exist for old installations
    await pool.query(`ALTER TABLE printer_print_jobs ADD COLUMN IF NOT EXISTS copies INTEGER DEFAULT 1;`);
    await pool.query(`ALTER TABLE printer_print_jobs ADD COLUMN IF NOT EXISTS sides VARCHAR(50);`);
    await pool.query(`ALTER TABLE printer_print_jobs ADD COLUMN IF NOT EXISTS color_mode VARCHAR(50);`);
    await pool.query(`ALTER TABLE printer_print_jobs ADD COLUMN IF NOT EXISTS client_host VARCHAR(255);`);

    // Indexes
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_printer_live_printer_id ON printer_live_status(printer_id);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_printer_history_printer_id ON printer_status_history(printer_id);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_printer_history_recorded_at ON printer_status_history(recorded_at);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_print_jobs_printer_id ON printer_print_jobs(printer_id);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_print_jobs_username ON printer_print_jobs(username);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_print_jobs_completed_at ON printer_print_jobs(completed_at);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_print_jobs_client_host ON printer_print_jobs(client_host);`);
    await pool.query(`
      DELETE FROM printer_print_jobs a
      USING printer_print_jobs b
      WHERE a.id < b.id
        AND a.printer_id = b.printer_id
        AND a.job_id = b.job_id
        AND a.job_id IS NOT NULL;
    `);
    await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS uq_print_jobs_printer_job_id ON printer_print_jobs(printer_id, job_id) WHERE job_id IS NOT NULL;`);

    console.log('✅ Printer monitoring tables initialized');
  } catch (err) {
    console.error('Error initializing printer monitoring tables:', err.message);
  }
};

module.exports = initPrinterMonitoring;

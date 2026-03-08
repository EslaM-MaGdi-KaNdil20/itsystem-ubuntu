const pool = require('./database');

const initPrintManagement = async () => {
  try {
    // Main printers table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS printers (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        model VARCHAR(255),
        brand VARCHAR(100),
        serial_number VARCHAR(100),
        ip_address VARCHAR(50),
        location VARCHAR(255),
        department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL,
        type VARCHAR(50) DEFAULT 'laser',
        color_support BOOLEAN DEFAULT false,
        connection_type VARCHAR(50) DEFAULT 'network',
        status VARCHAR(30) DEFAULT 'active',
        purchase_date DATE,
        warranty_end DATE,
        total_pages_printed INTEGER DEFAULT 0,
        monthly_duty_cycle INTEGER,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT printer_type_check CHECK (type IN ('laser','inkjet','thermal','dot_matrix','multifunction')),
        CONSTRAINT printer_status_check CHECK (status IN ('active','inactive','maintenance','retired')),
        CONSTRAINT printer_conn_check CHECK (connection_type IN ('network','usb','wireless','bluetooth'))
      );
    `);

    // Ink/Toner supplies
    await pool.query(`
      CREATE TABLE IF NOT EXISTS printer_supplies (
        id SERIAL PRIMARY KEY,
        printer_id INTEGER REFERENCES printers(id) ON DELETE CASCADE,
        supply_type VARCHAR(50) NOT NULL DEFAULT 'toner',
        color VARCHAR(50) DEFAULT 'black',
        model_number VARCHAR(100),
        current_level INTEGER DEFAULT 100,
        status VARCHAR(30) DEFAULT 'ok',
        installed_at DATE,
        expected_yield INTEGER,
        pages_printed_since INTEGER DEFAULT 0,
        cost DECIMAL(10,2),
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT supply_type_check CHECK (supply_type IN ('toner','ink','drum','fuser','maintenance_kit')),
        CONSTRAINT supply_status_check CHECK (status IN ('ok','low','critical','empty','replaced'))
      );
    `);

    // Print quotas per department
    await pool.query(`
      CREATE TABLE IF NOT EXISTS print_quotas (
        id SERIAL PRIMARY KEY,
        department_id INTEGER REFERENCES departments(id) ON DELETE CASCADE,
        monthly_limit INTEGER NOT NULL DEFAULT 1000,
        current_usage INTEGER DEFAULT 0,
        color_limit INTEGER DEFAULT 200,
        color_usage INTEGER DEFAULT 0,
        period_start DATE NOT NULL DEFAULT CURRENT_DATE,
        period_end DATE,
        status VARCHAR(20) DEFAULT 'active',
        alert_threshold INTEGER DEFAULT 80,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT quota_status_check CHECK (status IN ('active','exceeded','disabled'))
      );
    `);

    // Maintenance log
    await pool.query(`
      CREATE TABLE IF NOT EXISTS printer_maintenance_log (
        id SERIAL PRIMARY KEY,
        printer_id INTEGER REFERENCES printers(id) ON DELETE CASCADE,
        maintenance_type VARCHAR(50) NOT NULL,
        description TEXT,
        performed_by VARCHAR(255),
        cost DECIMAL(10,2),
        performed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        next_maintenance DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Cost settings per printer
    await pool.query(`
      CREATE TABLE IF NOT EXISTS printer_cost_settings (
        id SERIAL PRIMARY KEY,
        printer_id INTEGER REFERENCES printers(id) ON DELETE CASCADE UNIQUE,
        bw_cost_per_page DECIMAL(10,4) NOT NULL DEFAULT 0.05,
        color_cost_per_page DECIMAL(10,4) NOT NULL DEFAULT 0.25,
        currency VARCHAR(10) DEFAULT 'EGP',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Department print budgets
    await pool.query(`
      CREATE TABLE IF NOT EXISTS dept_print_budgets (
        id SERIAL PRIMARY KEY,
        department_id INTEGER REFERENCES departments(id) ON DELETE CASCADE,
        monthly_budget DECIMAL(12,2) NOT NULL DEFAULT 0,
        period_month DATE NOT NULL DEFAULT date_trunc('month', CURRENT_DATE),
        spent DECIMAL(12,2) DEFAULT 0,
        currency VARCHAR(10) DEFAULT 'EGP',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(department_id, period_month)
      );
    `);

    // ── Phase 19.3: Maintenance Scheduling ──
    await pool.query(`
      CREATE TABLE IF NOT EXISTS printer_maintenance_schedule (
        id SERIAL PRIMARY KEY,
        printer_id INTEGER NOT NULL REFERENCES printers(id) ON DELETE CASCADE,
        maintenance_type VARCHAR(100) NOT NULL,
        interval_days INTEGER,
        interval_pages INTEGER,
        last_performed TIMESTAMP,
        next_due TIMESTAMP,
        vendor_id INTEGER REFERENCES vendors(id) ON DELETE SET NULL,
        notes TEXT,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // ── Phase 19.6: Print Policy Engine ──
    await pool.query(`
      CREATE TABLE IF NOT EXISTS print_policies (
        id SERIAL PRIMARY KEY,
        name VARCHAR(200) NOT NULL,
        department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL,
        user_pattern VARCHAR(200),
        color_allowed BOOLEAN DEFAULT true,
        duplex_required BOOLEAN DEFAULT false,
        daily_page_limit INTEGER,
        monthly_page_limit INTEGER,
        allowed_hours_start TIME,
        allowed_hours_end TIME,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Indexes
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_printers_status ON printers(status)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_printers_dept ON printers(department_id)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_printer_supplies_printer ON printer_supplies(printer_id)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_printer_supplies_status ON printer_supplies(status)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_print_quotas_dept ON print_quotas(department_id)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_printer_maint_printer ON printer_maintenance_log(printer_id)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_printer_cost_printer ON printer_cost_settings(printer_id)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_dept_budgets_dept ON dept_print_budgets(department_id)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_dept_budgets_month ON dept_print_budgets(period_month)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_maint_schedule_printer ON printer_maintenance_schedule(printer_id)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_maint_schedule_due ON printer_maintenance_schedule(next_due)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_print_policies_dept ON print_policies(department_id)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_print_policies_active ON print_policies(is_active)`);

    console.log('✅ Print Management tables created/verified');
  } catch (error) {
    console.error('❌ Error initializing Print Management tables:', error);
  }
};

module.exports = initPrintManagement;

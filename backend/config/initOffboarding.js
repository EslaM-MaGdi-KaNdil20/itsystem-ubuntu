const pool = require('./database');

async function initOffboarding() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS offboarding_checklists (
      id SERIAL PRIMARY KEY,
      employee_id INTEGER REFERENCES employees(id),
      employee_name VARCHAR(255),
      department_name VARCHAR(255),
      job_title VARCHAR(255),
      initiated_by INTEGER REFERENCES users(id),
      initiated_by_name VARCHAR(255),
      last_working_day DATE,
      status VARCHAR(20) DEFAULT 'in_progress',
      notes TEXT,
      created_at TIMESTAMP DEFAULT NOW(),
      completed_at TIMESTAMP
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS offboarding_items (
      id SERIAL PRIMARY KEY,
      checklist_id INTEGER REFERENCES offboarding_checklists(id) ON DELETE CASCADE,
      category VARCHAR(50),
      item_type VARCHAR(100),
      ref_id INTEGER,
      title TEXT NOT NULL,
      description TEXT,
      status VARCHAR(20) DEFAULT 'pending',
      completed_by INTEGER REFERENCES users(id),
      completed_by_name VARCHAR(255),
      completed_at TIMESTAMP,
      notes TEXT,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  // Indexes
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_offboarding_employee ON offboarding_checklists(employee_id)`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_offboarding_items_checklist ON offboarding_items(checklist_id)`);

  console.log('✅ Offboarding tables created/verified');
}

module.exports = initOffboarding;

/**
 * Database Indexes — Performance Optimization
 * Creates missing indexes on frequently queried columns.
 * Safe to run multiple times (IF NOT EXISTS).
 */
const pool = require('./database');

async function initIndexes() {
  const indexes = [
    // ── devices ──
    'CREATE INDEX IF NOT EXISTS idx_devices_status ON devices (status)',
    'CREATE INDEX IF NOT EXISTS idx_devices_type ON devices (device_type_id)',
    'CREATE INDEX IF NOT EXISTS idx_devices_active ON devices (is_active)',
    'CREATE INDEX IF NOT EXISTS idx_devices_serial ON devices (serial_number)',
    'CREATE INDEX IF NOT EXISTS idx_devices_warranty ON devices (warranty_end) WHERE warranty_end IS NOT NULL',
    'CREATE INDEX IF NOT EXISTS idx_devices_created ON devices (created_at)',

    // ── employees ──
    'CREATE INDEX IF NOT EXISTS idx_employees_dept ON employees (department_id)',
    'CREATE INDEX IF NOT EXISTS idx_employees_active ON employees (is_active)',
    'CREATE INDEX IF NOT EXISTS idx_employees_name ON employees (full_name)',
    'CREATE INDEX IF NOT EXISTS idx_employees_email ON employees (email) WHERE email IS NOT NULL',
    'CREATE INDEX IF NOT EXISTS idx_employees_created ON employees (created_at)',

    // ── device_assignments ──
    'CREATE INDEX IF NOT EXISTS idx_assignments_device ON device_assignments (device_id)',
    'CREATE INDEX IF NOT EXISTS idx_assignments_employee ON device_assignments (employee_id)',
    'CREATE INDEX IF NOT EXISTS idx_assignments_current ON device_assignments (is_current)',
    'CREATE INDEX IF NOT EXISTS idx_assignments_device_current ON device_assignments (device_id, is_current)',
    'CREATE INDEX IF NOT EXISTS idx_assignments_employee_current ON device_assignments (employee_id, is_current)',

    // ── maintenance_records ──
    'CREATE INDEX IF NOT EXISTS idx_maintenance_device ON maintenance_records (device_id)',
    'CREATE INDEX IF NOT EXISTS idx_maintenance_status ON maintenance_records (status)',
    'CREATE INDEX IF NOT EXISTS idx_maintenance_start ON maintenance_records (start_date)',
    'CREATE INDEX IF NOT EXISTS idx_maintenance_created ON maintenance_records (created_at)',

    // ── tickets ──
    'CREATE INDEX IF NOT EXISTS idx_tickets_priority ON tickets (priority)',
    'CREATE INDEX IF NOT EXISTS idx_tickets_created ON tickets (created_at)',
    'CREATE INDEX IF NOT EXISTS idx_tickets_status_priority ON tickets (status, priority)',

    // ── subscriptions ──
    'CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions (status)',
    'CREATE INDEX IF NOT EXISTS idx_subscriptions_end ON subscriptions (end_date)',
    'CREATE INDEX IF NOT EXISTS idx_subscriptions_active_end ON subscriptions (status, end_date) WHERE status = \'active\'',

    // ── products (inventory) ──
    'CREATE INDEX IF NOT EXISTS idx_products_category ON products (category_id)',
    'CREATE INDEX IF NOT EXISTS idx_products_low_stock ON products (current_stock, min_stock_alert)',

    // ── servers ──
    'CREATE INDEX IF NOT EXISTS idx_servers_status ON servers (status)',

    // ── network_ips ──
    'CREATE INDEX IF NOT EXISTS idx_network_ips_status ON network_ips (status)',
    'CREATE INDEX IF NOT EXISTS idx_network_ips_subnet ON network_ips (subnet_mask)',

    // ── email_accounts ──
    'CREATE INDEX IF NOT EXISTS idx_email_accounts_domain ON email_accounts (domain)',
    'CREATE INDEX IF NOT EXISTS idx_email_accounts_status ON email_accounts (status)',

    // ── password_vault ──
    'CREATE INDEX IF NOT EXISTS idx_vault_category ON password_vault (category)',

    // ── licenses ──
    'CREATE INDEX IF NOT EXISTS idx_licenses_expiry ON licenses (expiry_date) WHERE expiry_date IS NOT NULL',
    'CREATE INDEX IF NOT EXISTS idx_licenses_vendor ON licenses (vendor)',

    // ── tasks ──
    'CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks (status)',
    'CREATE INDEX IF NOT EXISTS idx_tasks_assigned ON tasks (assigned_to)',
    'CREATE INDEX IF NOT EXISTS idx_tasks_due ON tasks (due_date) WHERE status != \'done\'',

    // ── ad_computers ──
    'CREATE INDEX IF NOT EXISTS idx_ad_computers_employee ON ad_computers (assigned_employee_id) WHERE assigned_employee_id IS NOT NULL',

    // ── maintenance_schedules ──
    'CREATE INDEX IF NOT EXISTS idx_maint_sched_next ON maintenance_schedules (next_due)',
    'CREATE INDEX IF NOT EXISTS idx_maint_sched_active ON maintenance_schedules (is_active)',
  ];

  let created = 0;
  for (const sql of indexes) {
    try {
      await pool.query(sql);
      created++;
    } catch (err) {
      // Some tables might not exist yet — skip silently
      if (err.code !== '42P01') { // 42P01 = undefined table
        console.warn(`⚠️ Index warning: ${err.message}`);
      }
    }
  }
  console.log(`✅ Database indexes verified (${created}/${indexes.length} indexes)`);
}

module.exports = initIndexes;

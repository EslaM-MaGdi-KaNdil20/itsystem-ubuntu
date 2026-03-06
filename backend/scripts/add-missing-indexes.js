/**
 * Add missing indexes for foreign key columns and search fields.
 * Safe to re-run — uses IF NOT EXISTS.
 * 
 * Usage: cd backend && node scripts/add-missing-indexes.js
 */

require('dotenv').config();
const pool = require('../config/database');

const indexes = [
  // device_assignments
  'CREATE INDEX IF NOT EXISTS idx_device_assignments_device_id ON device_assignments(device_id)',
  'CREATE INDEX IF NOT EXISTS idx_device_assignments_employee_id ON device_assignments(employee_id)',
  'CREATE INDEX IF NOT EXISTS idx_device_assignments_is_current ON device_assignments(is_current)',
  
  // devices
  'CREATE INDEX IF NOT EXISTS idx_devices_device_type_id ON devices(device_type_id)',
  'CREATE INDEX IF NOT EXISTS idx_devices_status ON devices(status)',
  'CREATE INDEX IF NOT EXISTS idx_devices_is_active ON devices(is_active)',
  
  // employees
  'CREATE INDEX IF NOT EXISTS idx_employees_department_id ON employees(department_id)',
  'CREATE INDEX IF NOT EXISTS idx_employees_is_active ON employees(is_active)',
  'CREATE INDEX IF NOT EXISTS idx_employees_email ON employees(email)',
  
  // tickets
  'CREATE INDEX IF NOT EXISTS idx_tickets_requester_id ON tickets(requester_id)',
  'CREATE INDEX IF NOT EXISTS idx_tickets_assigned_to ON tickets(assigned_to)',
  'CREATE INDEX IF NOT EXISTS idx_tickets_device_id ON tickets(device_id)',
  'CREATE INDEX IF NOT EXISTS idx_tickets_status ON tickets(status)',
  'CREATE INDEX IF NOT EXISTS idx_tickets_priority ON tickets(priority)',
  
  // accessory_assignments
  'CREATE INDEX IF NOT EXISTS idx_accessory_assignments_accessory_id ON accessory_assignments(accessory_id)',
  'CREATE INDEX IF NOT EXISTS idx_accessory_assignments_employee_id ON accessory_assignments(employee_id)',
  
  // license_assignments
  'CREATE INDEX IF NOT EXISTS idx_license_assignments_license_id ON license_assignments(license_id)',
  'CREATE INDEX IF NOT EXISTS idx_license_assignments_device_id ON license_assignments(device_id)',
  'CREATE INDEX IF NOT EXISTS idx_license_assignments_employee_id ON license_assignments(employee_id)',
  
  // maintenance_records
  'CREATE INDEX IF NOT EXISTS idx_maintenance_records_device_id ON maintenance_records(device_id)',
  'CREATE INDEX IF NOT EXISTS idx_maintenance_records_status ON maintenance_records(status)',
  
  // maintenance_schedules
  'CREATE INDEX IF NOT EXISTS idx_maintenance_schedules_device_id ON maintenance_schedules(device_id)',
  
  // activity_logs
  'CREATE INDEX IF NOT EXISTS idx_activity_logs_user_id ON activity_logs(user_id)',
  'CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON activity_logs(created_at DESC)',
  
  // notifications
  'CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id)',
  'CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read)',
  
  // tasks
  'CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to ON tasks(assigned_to)',
  'CREATE INDEX IF NOT EXISTS idx_tasks_created_by ON tasks(created_by)',
  'CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status)',
  
  // email_accounts
  'CREATE INDEX IF NOT EXISTS idx_email_accounts_employee_id ON email_accounts(employee_id)',
  
  // ad_users
  'CREATE INDEX IF NOT EXISTS idx_ad_users_sam_account_name ON ad_users(sam_account_name)',
  'CREATE INDEX IF NOT EXISTS idx_ad_users_ad_guid ON ad_users(ad_guid)',
  
  // voip_extensions
  'CREATE INDEX IF NOT EXISTS idx_voip_extensions_employee_id ON voip_extensions(employee_id)',
  
  // servers
  'CREATE INDEX IF NOT EXISTS idx_servers_status ON servers(status)',
  
  // subscriptions
  'CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status)',
  'CREATE INDEX IF NOT EXISTS idx_subscriptions_end_date ON subscriptions(end_date)',
];

async function main() {
  console.log('━━━ Adding missing database indexes ━━━');
  let success = 0;
  let skipped = 0;

  for (const sql of indexes) {
    try {
      await pool.query(sql);
      const match = sql.match(/idx_\w+/);
      console.log(`  ✅ ${match ? match[0] : 'index'}`);
      success++;
    } catch (error) {
      if (error.message.includes('does not exist')) {
        console.log(`  ⏭️  Skipped (table not found): ${sql.substring(0, 60)}...`);
        skipped++;
      } else {
        console.error(`  ❌ ${error.message}: ${sql.substring(0, 60)}...`);
      }
    }
  }

  console.log(`\n━━━ Done: ${success} created, ${skipped} skipped ━━━`);
  await pool.end();
}

main();

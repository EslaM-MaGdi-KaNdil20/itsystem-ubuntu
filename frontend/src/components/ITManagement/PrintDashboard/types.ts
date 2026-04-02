export interface Department { id: number; name: string; }

export interface Printer {
  id: number; name: string; brand: string; model: string; serial_number: string;
  ip_address: string; printer_type: 'laser' | 'inkjet' | 'dot_matrix';
  status: 'active' | 'maintenance' | 'retired'; department_id: number | null;
  department_name: string; location: string; notes: string;
  monthly_duty_cycle: number | null; purchase_date: string; warranty_end: string;
  last_activity_at: string; last_activity_user: string; last_activity_document: string;
  last_activity_job_id: string; last_activity_client_host: string;
}

export interface Supply {
  id: number; printer_id: number; printer_name: string; supply_type: string;
  color_name: string; current_level: number; max_capacity: number;
  level_percent: number; status: 'ok' | 'low' | 'critical' | 'empty';
  ordered_at: string; received_at: string;
}

export interface Quota {
  id: number; department_id?: number; employee_id?: number;
  department_name?: string; employee_name?: string;
  quota_type: string; limit_value: number; current_usage: number; period_start: string;
}

export interface TonerLevel {
  level: number; max: number; percent: number; description: string;
}

export interface LiveStatus {
  id: number; printer_id: number; name: string; ip_address: string;
  department_name: string; status: string; status_detail: string;
  toner_levels: Record<string, TonerLevel> | null;
  error_code: string; polled_at: string;
  snmp_enabled: boolean; community: string; snmp_version: string;
  snmp_port: number; ipp_enabled: boolean; ipp_port: number;
}

export interface PrintJob {
  id: number; printer_id: number; printer_name: string; username: string;
  document_name: string; pages: number; color_pages: number; bw_pages: number;
  job_status: string; started_at: string; completed_at: string; job_id: string;
  copies: number; sides: string; color_mode: string; client_host: string; source: string;
}

export interface PrintStats {
  total: number; active: number; maintenance: number; retired: number;
  total_supplies: number; low_supplies: number; critical_supplies: number;
  empty_supplies: number; quota_alerts: number;
  by_type: { printer_type: string; count: number }[];
  by_dept: { department_name: string; count: number }[];
}

export interface ExecSummary {
  fleet: { total: number; active: number; maintenance: number; retired: number; monitored: number };
  current_month: { jobs: number; pages: number; color_pages: number; bw_pages: number; cost: number; active_users: number; active_printers: number };
  previous_month: { jobs: number; pages: number; cost: number };
  top_departments: { department_name: string; jobs: number; pages: number; cost: number }[];
  unused_printers: { id: number; name: string; department_name: string }[];
  low_supplies: { printer_name: string; supply_type: string; color_name: string; level_percent: number; status: string }[];
}

export interface JobStats {
  top_users: { username: string; total_pages: number; color_pages: number }[];
  daily_trend: { day: string; formatted_day: string; pages: number; jobs: number }[];
  color_vs_bw: { color: number; bw: number };
  total_jobs: number; total_pages: number; active_users: number;
  recent_jobs: PrintJob[];
}

export interface CostSettings {
  id: number; printer_id: number; printer_name: string;
  bw_page_cost: number; color_page_cost: number; paper_cost: number;
}

export interface DeptBudget {
  id: number; department_id: number; department_name: string;
  monthly_budget: number; current_spend: number;
}

export interface CostByDept {
  department_name: string; total_cost: number; bw_cost: number; color_cost: number; total_pages: number;
}
export interface CostByUser {
  username: string; total_cost: number; total_pages: number; color_pages: number;
}

export interface MaintenanceSchedule {
  id: number; printer_id: number; printer_name: string; schedule_type: string;
  interval_days: number; interval_pages: number;
  last_performed_at: string; next_due: string;
  vendor_id: number; vendor_name: string; notes: string;
  status: 'pending' | 'overdue' | 'completed';
}

export interface PrintPolicy {
  id: number; name: string; department_id: number; department_name: string;
  allow_color: boolean; require_duplex: boolean;
  daily_page_limit: number; monthly_page_limit: number;
  allowed_hours_start: string; allowed_hours_end: string;
}

export interface PolicyViolation {
  username: string; document_name: string; violation_type: string;
  pages: number; occurred_at: string; printer_name: string;
}

export interface PrinterTicket {
  id: number; ticket_number: string; title: string; status: string;
  priority: string; created_at: string; device_id: number; printer_name: string;
}

export interface SnmpForm {
  community: string; snmp_version: string; snmp_port: number;
  ipp_enabled: boolean; ipp_port: number;
}

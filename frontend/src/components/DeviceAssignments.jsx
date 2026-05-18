import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast, Toaster } from 'react-hot-toast';
import { useLang } from '../contexts/LanguageContext';
import { validate } from '../utils/validate';
import { LOGO_BASE64 } from '../utils/logoBase64';
import DeviceDetailsModal from './DeviceDetailsModal';
import { useApiQuery } from '../hooks/useApi';
import { useQueryClient } from '@tanstack/react-query';
import PageHeader from './PageHeader';

const API_URL = `/api`;

export default function DeviceAssignments() {
  const { t, lang } = useLang();
  const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
  const queryClient = useQueryClient();
  const fetchData = () => queryClient.invalidateQueries({ queryKey: ['assignedDevices'] }) && queryClient.invalidateQueries({ queryKey: ['availableDevices'] });
  const { data: assignedDevices = [] } = useApiQuery('assignedDevices', '/devices?status=assigned');
  const { data: availableDevices = [] } = useApiQuery('availableDevices', '/devices?status=available');
  const devices = [...(Array.isArray(assignedDevices) ? assignedDevices : []), ...(Array.isArray(availableDevices) ? availableDevices : [])];
  const { data: employeesRaw = [] } = useApiQuery('assignEmployees', '/employees');
  const employees = Array.isArray(employeesRaw) ? employeesRaw : [];
  const { data: accessoriesRaw = [] } = useApiQuery('assignAccessories', '/accessories');
  const accessories = Array.isArray(accessoriesRaw) ? accessoriesRaw : [];
  const { data: licensesRaw = [] } = useApiQuery('assignLicenses', '/licenses');
  const availableLicenses = Array.isArray(licensesRaw) ? licensesRaw.filter(l => Number(l.available_count) > 0) : [];
  const loading = false;

  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [selectedAccessories, setSelectedAccessories] = useState([]);
  const [selectedLicenses, setSelectedLicenses] = useState([]);
  
  const [assignForm, setAssignForm] = useState({
    device_id: '',
    employee_id: '',
    computer_name: '',
    assigned_date: new Date().toISOString().split('T')[0],
    windows_username: '',
    windows_password: '',
    email_account: '',
    email_password: '',
    assigned_by: '',
    notes: ''
  });
  const [formErrors, setFormErrors] = useState({});

  const handleAssign = async (e) => {
    e.preventDefault();
    const errors = validate(assignForm, {
      device_id: { required: true, requiredMessage: t('devices.device_required') || 'الجهاز مطلوب' },
      employee_id: { required: true, requiredMessage: t('employees.employee_required') || 'الموظف مطلوب' },
    });
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    setFormErrors({});
    try {
      const res = await fetch(`${API_URL}/devices/assign`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(assignForm)
      });

      if (res.ok) {
        const assignmentData = await res.json();
        
        // إضافة الملحقات المختارة للتسليم
        if (selectedAccessories.length > 0 && assignmentData.id) {
          await fetch(`${API_URL}/accessories/assignment/bulk`, {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              assignment_id: assignmentData.id,
              accessories: selectedAccessories.map(accId => ({
                accessory_id: accId,
                quantity: 1,
                condition: 'new'
              }))
            })
          });
        }

        // Assign selected licenses
        if (selectedLicenses.length > 0) {
          const licenseHeaders = { 'Content-Type': 'application/json' };
          await Promise.allSettled(
            selectedLicenses.map(licId =>
              fetch(`${API_URL}/licenses/assignments/assign`, {
                method: 'POST',
                credentials: 'include',
                headers: licenseHeaders,
                body: JSON.stringify({
                  license_id: licId,
                  employee_id: assignForm.employee_id || null,
                  device_id: assignForm.device_id || null,
                  assigned_date: new Date().toISOString().split('T')[0]
                })
              })
            )
          );
        }

        toast.success(t('assignments.assign_success') + (selectedLicenses.length ? ` ${t('assignments.assign_licenses_suffix').replace('{count}', selectedLicenses.length)}` : ''));
        fetchData();
        closeAssignModal();
      } else {
        const error = await res.json();
        toast.error(error.error || t('assignments.assign_error'));
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error(t('assignments.connection_error'));
    }
  };

  const handleSyncSpecsFromAD = async () => {
    if (!selectedDevice) return;
    try {
      const res = await fetch(`${API_URL}/devices/${selectedDevice.id}/sync-specs-from-ad`, {
        method: 'POST',
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success(data.message || 'تم تحديث المواصفات');
      // Update local selectedDevice state with new specs
      if (data.device) {
        setSelectedDevice(prev => ({ ...prev, ...data.device }));
      }
      fetchData();
    } catch (err) {
      toast.error(err.message || 'خطأ في مزامنة المواصفات');
    }
  };

  const handleReturn = async () => {
    try {
      const res = await fetch(`${API_URL}/devices/return`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assignment_id: selectedAssignment.id,
          notes: t('assignments.return_note')
        })
      });

      if (res.ok) {
        fetchData();
        setShowReturnModal(false);
        setSelectedAssignment(null);
      } else {
        const error = await res.json();
        alert(error.error);
      }
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const openAssignModal = (device = null) => {
    setSelectedDevice(device);
    setAssignForm({
      device_id: device?.id || '',
      employee_id: '',
      computer_name: '',
      assigned_date: new Date().toISOString().split('T')[0],
      windows_username: '',
      windows_password: '',
      email_account: '',
      email_password: '',
      assigned_by: '',
      notes: ''
    });
    setShowAssignModal(true);
  };

  const closeAssignModal = () => {
    setShowAssignModal(false);
    setSelectedDevice(null);
    setAssignForm({
      device_id: '',
      employee_id: '',
      computer_name: '',
      assigned_date: new Date().toISOString().split('T')[0],
      windows_username: '',
      windows_password: '',
      email_account: '',
      email_password: '',
      assigned_by: '',
      notes: ''
    });
    setSelectedAccessories([]);
    setSelectedLicenses([]);
  };

  // Export to Excel
  const exportToExcel = async () => {
    try {
      toast.loading(t('assignments.downloading_file'), { id: 'export' });
      const response = await fetch(`${API_URL}/assignments/export/excel`, { credentials: 'include', headers: { 'Content-Type': 'application/json' } });
      if (!response.ok) throw new Error('Export failed');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `assignments_${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
      toast.success(t('assignments.file_downloaded'), { id: 'export' });
    } catch (error) {
      console.error('Error:', error);
      toast.error(t('assignments.export_error'), { id: 'export' });
    }
  };

  // Export to PDF
  const exportToPDF = async () => {
    try {
      toast.loading(t('assignments.generating_report'), { id: 'export-pdf' });
      const response = await fetch(`${API_URL}/assignments/export/pdf?lang=${lang}`, { credentials: 'include', headers: { 'Content-Type': 'application/json' } });
      if (!response.ok) throw new Error('PDF export failed');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `assignments_report_${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
      toast.success(t('assignments.report_downloaded'), { id: 'export-pdf' });
    } catch (error) {
      console.error('Error:', error);
      toast.error(t('assignments.report_error'), { id: 'export-pdf' });
    }
  };

  const viewDeviceDetails = async (deviceId) => {
    try {
      const res = await fetch(`${API_URL}/devices/${deviceId}`, { credentials: 'include', headers: { 'Content-Type': 'application/json' } });
      const data = await res.json();
      setSelectedAssignment(data.current_assignment);
      setSelectedDevice(data);
      setShowReturnModal(true);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  // Print Assignment Form directly
  const downloadAssignmentPDF = async (device, assignment) => {
    // Open print window directly
    printAssignmentForm(device, assignment);
  };

  // Fallback Print Assignment Form
  const printAssignmentForm = (device, assignment) => {
    const today = new Date().toLocaleDateString(locale, {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    const printWindow = window.open('', '_blank', 'width=800,height=600');
    
    printWindow.document.write(`
<!DOCTYPE html>
<html dir="${lang === 'ar' ? 'rtl' : 'ltr'}" lang="${lang}">
<head>
  <meta charset="UTF-8">
  <title>${t('assignments.print_title_prefix')} - ${assignment.employee_name || t('assignments.print_device_fallback')}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700&display=swap');
    
    * { margin: 0; padding: 0; box-sizing: border-box; }
    
    @page { size: A4; margin: 8mm; }
    
    body {
      font-family: 'Tajawal', sans-serif;
      font-size: 11px;
      line-height: 1.4;
      color: #1f2937;
      direction: rtl;
    }
    
    .page {
      width: 210mm;
      max-height: 287mm;
      padding: 8mm 10mm;
      margin: 0 auto;
      background: white;
    }
    
    .header {
      background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%);
      color: white;
      padding: 12px 15px;
      border-radius: 8px;
      margin-bottom: 10px;
      text-align: center;
    }
    
    .header h1 { font-size: 18px; font-weight: 700; margin-bottom: 2px; }
    .header p { font-size: 12px; opacity: 0.9; }
    
    .meta-bar {
      display: flex;
      justify-content: space-between;
      background: #f1f5f9;
      padding: 8px 12px;
      border-radius: 6px;
      margin-bottom: 10px;
      font-size: 11px;
    }
    
    .meta-bar strong { color: #3b82f6; }
    
    .section {
      border: 1px solid #e5e7eb;
      border-radius: 6px;
      margin-bottom: 8px;
      overflow: hidden;
    }
    
    .section-header {
      padding: 6px 12px;
      font-weight: 700;
      font-size: 12px;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    
    .section-header.blue { background: #dbeafe; color: #1e40af; border-bottom: 2px solid #3b82f6; }
    .section-header.green { background: #dcfce7; color: #166534; border-bottom: 2px solid #22c55e; }
    .section-header.amber { background: #fef3c7; color: #92400e; border-bottom: 2px solid #f59e0b; }
    .section-header.pink { background: #fce7f3; color: #9d174d; border-bottom: 2px solid #ec4899; }
    
    .section-body { padding: 10px 12px; }
    
    /* Compact inline data rows */
    .data-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 8px 20px;
      margin-bottom: 4px;
    }
    
    .data-item {
      display: flex;
      align-items: baseline;
      gap: 6px;
      font-size: 11px;
      border-bottom: 1px dotted #e5e7eb;
      padding-bottom: 5px;
    }
    
    .data-item .label {
      color: #6b7280;
      font-weight: 500;
      min-width: 70px;
      flex-shrink: 0;
    }
    
    .data-item .value {
      font-weight: 600;
      color: #1f2937;
    }
    
    .data-item .value.ltr {
      direction: ltr;
      font-family: 'Consolas', monospace;
    }
    
    .hw-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 6px 20px;
      margin-top: 8px;
      padding-top: 8px;
      border-top: 1px dashed #d1d5db;
    }
    
    .hw-item {
      background: #f0f9ff;
      border: 1px solid #bae6fd;
      border-radius: 5px;
      padding: 5px 8px;
    }
    
    .hw-item.full { grid-column: span 2; }
    
    .hw-item .label { font-size: 9px; color: #0369a1; text-transform: uppercase; font-weight: 600; }
    .hw-item .value { font-weight: 600; color: #1f2937; font-size: 11px; margin-top: 2px; }
    .hw-item .value.ltr { direction: ltr; font-family: 'Consolas', monospace; }
    
    /* Credentials compact */
    .cred-warning {
      background: #fef3c7;
      border: 1px solid #fcd34d;
      border-radius: 4px;
      padding: 5px 8px;
      margin-bottom: 6px;
      font-size: 10px;
      color: #92400e;
    }
    
    .cred-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 6px;
    }
    
    .cred-box {
      background: #f9fafb;
      padding: 6px 8px;
      border-radius: 4px;
      border: 1px solid #e5e7eb;
    }
    
    .cred-box .label { font-size: 9px; color: #6b7280; text-transform: uppercase; }
    .cred-box .value { font-family: 'Consolas', monospace; font-weight: 600; direction: ltr; text-align: left; font-size: 11px; }
    
    /* Terms compact */
    .terms-list {
      list-style: none;
      padding: 0;
      columns: 2;
      column-gap: 15px;
    }
    
    .terms-list li {
      padding: 3px 0;
      padding-right: 15px;
      position: relative;
      font-size: 10px;
      color: #4b5563;
      break-inside: avoid;
    }
    
    .terms-list li::before {
      content: '✓';
      position: absolute;
      right: 0;
      color: #22c55e;
      font-weight: bold;
      font-size: 10px;
    }
    
    /* Signatures compact */
    .signatures {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 15px;
      margin-top: 10px;
    }
    
    .signature-box {
      text-align: center;
      padding: 10px;
      border: 1px dashed #d1d5db;
      border-radius: 8px;
      background: #fafafa;
    }
    
    .signature-title {
      color: #6b7280;
      font-weight: 600;
      font-size: 11px;
      margin-bottom: 25px;
    }
    
    .signature-line {
      border-top: 2px solid #374151;
      margin: 0 10px;
      padding-top: 6px;
    }
    
    .signature-name { font-weight: 700; font-size: 11px; }
    .signature-date { font-size: 9px; color: #9ca3af; margin-top: 2px; }
    
    .footer {
      background: #1e3a8a;
      color: white;
      padding: 8px 15px;
      border-radius: 6px;
      text-align: center;
      font-size: 10px;
      margin-top: 10px;
    }
    
    .status-badge {
      display: inline-block;
      background: #dcfce7;
      color: #166534;
      padding: 2px 8px;
      border-radius: 10px;
      font-size: 10px;
      font-weight: 600;
    }
    
    @media print {
      body { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
      .page { padding: 0; width: 100%; max-height: none; }
      .header { background: #1e3a8a !important; }
      .footer { background: #1e3a8a !important; }
    }
  </style>
</head>
<body>
  <div class="page">
    <div class="header">
      <div style="display:flex;align-items:center;justify-content:center;gap:14px;">
        <img src="${LOGO_BASE64}" alt="logo"
          style="max-height:50px;max-width:100px;object-fit:contain;" />
        <div>
          <h1>${t('assignments.print_it_dept')}</h1>
          <p>${t('assignments.print_form_subtitle')}</p>
        </div>
      </div>
    </div>
    
    <div class="meta-bar">
      <div><strong>${t('assignments.print_form_number')}</strong> IT-ASN-${String(assignment.id || '000').padStart(4, '0')}</div>
      <div><strong>${t('assignments.print_date')}</strong> ${assignment.assigned_date || today}</div>
    </div>
    
    <!-- بيانات الموظف -->
    <div class="section">
      <div class="section-header blue">👤 ${t('assignments.print_employee_data')}</div>
      <div class="section-body">
        <div class="data-grid">
          <div class="data-item"><span class="label">${t('assignments.print_name')}</span> <span class="value">${assignment.employee_name || '—'}</span></div>
          <div class="data-item"><span class="label">${t('assignments.print_department')}</span> <span class="value">${assignment.department_name || '—'}</span></div>
          <div class="data-item"><span class="label">${t('assignments.print_emp_id')}</span> <span class="value">${assignment.employee_id || '—'}</span></div>
          <div class="data-item"><span class="label">${t('assignments.print_assign_date')}</span> <span class="value">${assignment.assigned_date || today}</span></div>
        </div>
      </div>
    </div>
    
    <!-- بيانات الجهاز والمعدات -->
    <div class="section">
      <div class="section-header green">💻 ${t('assignments.print_device_data')}</div>
      <div class="section-body">
        <div class="data-grid">
          <div class="data-item"><span class="label">${t('assignments.print_type')}</span> <span class="value">${lang === 'ar' ? (device.device_type_ar || device.device_type_name) : (device.device_type || device.device_type_name || device.device_type_ar) || '—'}</span></div>
          <div class="data-item"><span class="label">Asset Tag</span> <span class="value ltr">${device.asset_tag || '—'}</span></div>
          <div class="data-item"><span class="label">${t('assignments.print_brand')}</span> <span class="value">${device.brand || '—'}</span></div>
          <div class="data-item"><span class="label">${t('assignments.print_model')}</span> <span class="value">${device.model || '—'}</span></div>
          <div class="data-item"><span class="label">${t('assignments.print_serial')}</span> <span class="value ltr">${device.serial_number || '—'}</span></div>
          <div class="data-item"><span class="label">${t('assignments.print_condition')}</span> <span class="status-badge">${t('assignments.print_valid')}</span></div>
        </div>
        ${(device.cpu || device.ram || device.storage || device.os || device.ip_address || device.mac_address) ? `
        <div class="hw-grid">
          ${device.cpu ? `<div class="hw-item full"><div class="label">⚡ ${t('assignments.print_cpu') || 'المعالج'}</div><div class="value ltr">${device.cpu}</div></div>` : ''}
          ${device.ram ? `<div class="hw-item"><div class="label">💾 ${t('assignments.print_ram') || 'الذاكرة'}</div><div class="value">${device.ram}</div></div>` : ''}
          ${device.storage ? `<div class="hw-item"><div class="label">💿 ${t('assignments.print_storage') || 'التخزين'}</div><div class="value">${device.storage}</div></div>` : ''}
          ${device.os ? `<div class="hw-item full"><div class="label">🖥️ ${t('assignments.print_os') || 'نظام التشغيل'}</div><div class="value">${device.os}</div></div>` : ''}
          ${device.ip_address ? `<div class="hw-item"><div class="label">🌐 IP Address</div><div class="value ltr">${device.ip_address}</div></div>` : ''}
          ${device.mac_address ? `<div class="hw-item"><div class="label">📡 MAC Address</div><div class="value ltr">${device.mac_address}</div></div>` : ''}
        </div>
        ` : ''}
      </div>
    </div>
    
    ${(assignment.windows_username || assignment.email_account) ? `
    <!-- بيانات الدخول - مضغوطة -->
    <div class="section">
      <div class="section-header amber">🔐 ${t('assignments.print_credentials')}</div>
      <div class="section-body">
        <div class="cred-warning">${t('assignments.print_cred_warning')}</div>
        <div class="cred-grid">
          ${assignment.windows_username ? `<div class="cred-box"><div class="label">${t('assignments.print_win_user')}</div><div class="value">${assignment.windows_username}</div></div>` : ''}
          ${assignment.windows_password ? `<div class="cred-box"><div class="label">${t('assignments.print_win_pass')}</div><div class="value">${assignment.windows_password}</div></div>` : ''}
          ${assignment.email_account ? `<div class="cred-box"><div class="label">${t('assignments.print_email')}</div><div class="value">${assignment.email_account}</div></div>` : ''}
          ${assignment.email_password ? `<div class="cred-box"><div class="label">${t('assignments.print_email_pass')}</div><div class="value">${assignment.email_password}</div></div>` : ''}
        </div>
      </div>
    </div>
    ` : ''}
    
    <!-- التعهدات - مضغوطة في عمودين -->
    <div class="section">
      <div class="section-header pink">📋 ${t('assignments.print_terms_title')}</div>
      <div class="section-body">
        <ul class="terms-list">
          <li>${t('assignments.print_term_1')}</li>
          <li>${t('assignments.print_term_2')}</li>
          <li>${t('assignments.print_term_3')}</li>
          <li>${t('assignments.print_term_4')}</li>
          <li>${t('assignments.print_term_5')}</li>
        </ul>
      </div>
    </div>
    
    <!-- التوقيعات -->
    <div class="signatures">
      <div class="signature-box">
        <div class="signature-title">${t('assignments.print_emp_signature')}</div>
        <div class="signature-line">
          <div class="signature-name">${assignment.employee_name || '.....................'}</div>
          <div class="signature-date">${t('assignments.print_date_line')}</div>
        </div>
      </div>
      <div class="signature-box">
        <div class="signature-title">${t('assignments.print_it_signature')}</div>
        <div class="signature-line">
          <div class="signature-name">${assignment.assigned_by || '.....................'}</div>
          <div class="signature-date">${t('assignments.print_date_line')}</div>
        </div>
      </div>
    </div>
    
    <div class="footer">
      ${t('assignments.print_footer')}
    </div>
  </div>
  
  <script>
    window.onload = function() { setTimeout(function() { window.print(); }, 300); };
  </script>
</body>
</html>
    `);
    
    printWindow.document.close();
  };

  const filteredAssigned = devices.filter(d => d.status === 'assigned');
  const filteredAvailable = devices.filter(d => d.status === 'available');

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <Toaster position="top-center" />
      <PageHeader title={t('assignments.title')} subtitle={t('assignments.subtitle')}>
        <button
          onClick={exportToExcel}
          className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          {t('assignments.export_excel')}
        </button>
        <button
          onClick={exportToPDF}
          className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
          </svg>
          {t('assignments.export_pdf')}
        </button>
        <button
          onClick={() => openAssignModal()}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          {t('assignments.assign_device')}
        </button>
      </PageHeader>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <p className="text-3xl font-bold text-blue-600">{filteredAssigned.length}</p>
          <p className="text-sm text-gray-500">{t('assignments.devices_assigned')}</p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <p className="text-3xl font-bold text-green-600">{filteredAvailable.length}</p>
          <p className="text-sm text-gray-500">{t('assignments.devices_available')}</p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <p className="text-3xl font-bold text-purple-600">{employees.length}</p>
          <p className="text-sm text-gray-500">{t('assignments.employees_count')}</p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <p className="text-3xl font-bold text-gray-600">{devices.length}</p>
          <p className="text-sm text-gray-500">{t('assignments.total_devices')}</p>
        </div>
      </div>

      {/* Assigned Devices Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-800">{t('assignments.assigned_devices_title')}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-start text-sm font-medium text-gray-600">{t('assignments.device_col')}</th>
                <th className="px-4 py-3 text-start text-sm font-medium text-gray-600">Asset Tag</th>
                <th className="px-4 py-3 text-start text-sm font-medium text-gray-600">{lang === 'ar' ? 'اسم الجهاز' : 'Machine Name'}</th>
                <th className="px-4 py-3 text-start text-sm font-medium text-gray-600">{t('assignments.assigned_to')}</th>
                <th className="px-4 py-3 text-start text-sm font-medium text-gray-600">{t('assignments.assign_date')}</th>
                <th className="px-4 py-3 text-start text-sm font-medium text-gray-600">{t('assignments.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredAssigned.map((device) => (
                <tr key={device.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div>
                      <p className="font-medium text-gray-800">{lang === 'ar' ? device.device_type_ar : (device.device_type || device.device_type_ar)}</p>
                      <p className="text-sm text-gray-500">{device.brand} {device.model}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm font-medium">{device.asset_tag || '-'}</td>
                  <td className="px-4 py-3">
                    {device.computer_name
                      ? <span className="text-xs font-mono bg-cyan-50 text-cyan-700 px-2 py-1 rounded-lg border border-cyan-200">{device.computer_name}</span>
                      : <span className="text-gray-400 text-xs">-</span>}
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-sm text-gray-800">{device.assigned_to || '-'}</p>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">
                    {device.assigned_date ? new Date(device.assigned_date).toLocaleDateString(locale) : '-'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button
                        onClick={() => viewDeviceDetails(device.id)}
                        className="text-xs bg-blue-100 text-blue-700 px-3 py-1 rounded-lg hover:bg-blue-200 transition"
                      >
                        {t('assignments.view_details')}
                      </button>
                      <button
                        onClick={() => { setSelectedAssignment({ id: device.current_assignment_id, device_name: `${device.brand} ${device.model}`, asset_tag: device.asset_tag }); setShowReturnModal(true); }}
                        className="text-xs bg-orange-100 text-orange-700 px-3 py-1 rounded-lg hover:bg-orange-200 transition"
                        disabled={!device.current_assignment_id}
                      >
                        {t('assignments.return_device')}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredAssigned.length === 0 && (
            <div className="text-center py-12">
              <svg className="w-16 h-16 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              <p className="text-gray-500">{t('assignments.no_assigned_devices')}</p>
            </div>
          )}
        </div>
      </div>

      {/* Assign Modal */}
      <AnimatePresence>
        {showAssignModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 font-sans"
            onClick={(e) => e.target === e.currentTarget && closeAssignModal()}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            >
              {/* Modal Header */}
              <div className="bg-gradient-to-l from-blue-600 to-indigo-700 p-6 text-white flex justify-between items-center shrink-0">
                <div className="flex items-center gap-3">
                  <div className="bg-white/20 p-2 rounded-lg backdrop-blur-md">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">{t('assignments.assign_new_device')}</h2>
                    <p className="text-blue-100 text-xs opacity-90">{t('assignments.assign_form_hint')}</p>
                  </div>
                </div>
                <button 
                  onClick={closeAssignModal}
                  className="text-white/70 hover:text-white hover:bg-white/10 p-2 rounded-full transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Modal Body */}
              <div className="overflow-y-auto flex-1 p-6 md:p-8 custom-scrollbar">
                <form id="assignForm" onSubmit={handleAssign} className="space-y-8">
                  
                  {/* Main Info Section */}
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                       <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                        {t('assignments.device_to_assign')}
                      </label>
                      <div className="relative">
                        <select
                          value={assignForm.device_id}
                          onChange={(e) => setAssignForm({ ...assignForm, device_id: e.target.value })}
                          className="w-full pl-4 pr-10 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all appearance-none text-gray-700 font-medium"
                          required
                        >
                          <option value="">{t('assignments.select_device')}</option>
                          {filteredAvailable.map(device => (
                            <option key={device.id} value={device.id}>
                              {lang === 'ar' ? device.device_type_ar : (device.device_type || device.device_type_ar)} | {device.brand} {device.model} ({device.asset_tag || 'No Tag'})
                            </option>
                          ))}
                        </select>
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500">
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                        {t('assignments.receiving_employee')}
                      </label>
                      <div className="relative">
                        <select
                          value={assignForm.employee_id}
                          onChange={(e) => {
                            const selectedEmp = employees.find(emp => emp.id === parseInt(e.target.value));
                            setAssignForm({ 
                              ...assignForm, 
                              employee_id: e.target.value,
                              email_account: selectedEmp?.email || ''
                            });
                          }}
                          className="w-full pl-4 pr-10 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all appearance-none text-gray-700 font-medium"
                          required
                        >
                          <option value="">{t('assignments.select_employee')}</option>
                          {employees.map(emp => (
                            <option key={emp.id} value={emp.id}>
                              {emp.full_name} {emp.department_name ? `— ${emp.department_name}` : ''}
                            </option>
                          ))}
                        </select>
                         <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500">
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Machine Name + Assigned Date */}
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-500"></span>
                        {lang === 'ar' ? 'اسم الجهاز (Machine Name)' : 'Machine Name'}
                      </label>
                      <input
                        type="text"
                        value={assignForm.computer_name}
                        onChange={(e) => setAssignForm({ ...assignForm, computer_name: e.target.value.toUpperCase() })}
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-all font-mono text-sm text-gray-700"
                        placeholder="SBK0001"
                        dir="ltr"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                        {lang === 'ar' ? 'تاريخ التسليم' : 'Assigned Date'}
                      </label>
                      <input
                        type="date"
                        value={assignForm.assigned_date}
                        onChange={(e) => setAssignForm({ ...assignForm, assigned_date: e.target.value })}
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-700"
                      />
                    </div>
                  </div>

                  <hr className="border-gray-100" />

                  {/* Credentials Section */}
                  <div className="bg-amber-50/50 rounded-2xl p-6 border border-amber-100">
                    <div className="flex items-center gap-2 mb-4 text-amber-800">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                      </svg>
                      <h3 className="font-bold text-sm">{t('assignments.credentials_optional')}</h3>
                    </div>
                    
                    <div className="grid md:grid-cols-2 gap-5">
                      <div className="relative group">
                        <label className="absolute -top-2.5 right-3 bg-amber-50 px-2 text-xs font-semibold text-amber-700 transition-all group-focus-within:text-amber-600">
                          Windows User
                        </label>
                        <input
                          type="text"
                          value={assignForm.windows_username}
                          onChange={(e) => setAssignForm({ ...assignForm, windows_username: e.target.value })}
                          className="w-full px-4 py-3 bg-white border border-amber-200 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none transition-all placeholder-gray-300 text-left font-mono text-sm"
                          placeholder="j.smith"
                          dir="ltr"
                        />
                      </div>
                      <div className="relative group">
                        <label className="absolute -top-2.5 right-3 bg-amber-50 px-2 text-xs font-semibold text-amber-700 transition-all group-focus-within:text-amber-600">
                          Windows Password
                        </label>
                        <input
                          type="text"
                          value={assignForm.windows_password}
                          onChange={(e) => setAssignForm({ ...assignForm, windows_password: e.target.value })}
                          className="w-full px-4 py-3 bg-white border border-amber-200 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none transition-all placeholder-gray-300 text-left font-mono text-sm"
                          placeholder="••••••••"
                          dir="ltr"
                        />
                      </div>

                      <div className="relative group">
                        <label className="absolute -top-2.5 right-3 bg-amber-50 px-2 text-xs font-semibold text-amber-700 transition-all group-focus-within:text-amber-600">
                          Email Address
                        </label>
                        <input
                          type="email"
                          value={assignForm.email_account}
                          onChange={(e) => setAssignForm({ ...assignForm, email_account: e.target.value })}
                          className="w-full px-4 py-3 bg-white border border-amber-200 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none transition-all placeholder-gray-300 text-left font-mono text-sm"
                          placeholder="name@company.com"
                          dir="ltr"
                        />
                      </div>
                      <div className="relative group">
                        <label className="absolute -top-2.5 right-3 bg-amber-50 px-2 text-xs font-semibold text-amber-700 transition-all group-focus-within:text-amber-600">
                          Email Password
                        </label>
                        <input
                          type="text"
                          value={assignForm.email_password}
                          onChange={(e) => setAssignForm({ ...assignForm, email_password: e.target.value })}
                          className="w-full px-4 py-3 bg-white border border-amber-200 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none transition-all placeholder-gray-300 text-left font-mono text-sm"
                          placeholder="••••••••"
                          dir="ltr"
                        />
                      </div>
                    </div>
                  </div>


                  {/* Accessories Section */}
                  <div className="bg-teal-50/50 rounded-2xl p-6 border border-teal-100">
                    <div className="flex items-center gap-2 mb-4 text-teal-800">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                      </svg>
                      <h3 className="font-bold text-sm">{t('assignments.accessories_with_device')}</h3>
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                      {accessories.map(acc => (
                        <label 
                          key={acc.id}
                          className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${
                            selectedAccessories.includes(acc.id)
                              ? 'border-teal-500 bg-teal-100/50 shadow-sm'
                              : 'border-gray-200 bg-white hover:border-teal-300 hover:bg-teal-50/30'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={selectedAccessories.includes(acc.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedAccessories([...selectedAccessories, acc.id]);
                              } else {
                                setSelectedAccessories(selectedAccessories.filter(id => id !== acc.id));
                              }
                            }}
                            className="w-4 h-4 text-teal-600 bg-gray-100 border-gray-300 rounded focus:ring-teal-500"
                          />
                          <div className="flex-1 min-w-0">
                            <span className="block font-medium text-gray-800 text-sm truncate">{acc.name_ar || acc.name}</span>
                            <span className="block text-xs text-gray-500">{acc.category}</span>
                          </div>
                        </label>
                      ))}
                    </div>
                    
                    {selectedAccessories.length > 0 && (
                      <div className="mt-4 pt-4 border-t border-teal-200">
                        <div className="flex items-center gap-2 text-teal-700">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                          <span className="text-sm font-medium">{t('assignments.accessories_selected').replace('{count}', selectedAccessories.length)}</span>
                        </div>
                      </div>
                    )}
                  </div>
                  {/* Licenses Section */}
                  {availableLicenses.length > 0 && (
                    <div className="bg-indigo-50/50 rounded-2xl p-6 border border-indigo-100">
                      <div className="flex items-center gap-2 mb-4 text-indigo-800">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" stroke="currentColor" strokeWidth="2" fill="none" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 11V7a5 5 0 0 1 10 0v4" />
                        </svg>
                        <h3 className="font-bold text-sm">{t('assignments.licenses_optional')}</h3>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {availableLicenses.map(lic => (
                          <label
                            key={lic.id}
                            className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${
                              selectedLicenses.includes(lic.id)
                                ? 'border-indigo-500 bg-indigo-100/50 shadow-sm'
                                : 'border-gray-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/30'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={selectedLicenses.includes(lic.id)}
                              onChange={(e) => {
                                if (e.target.checked) setSelectedLicenses(prev => [...prev, lic.id]);
                                else setSelectedLicenses(prev => prev.filter(id => id !== lic.id));
                              }}
                              className="w-4 h-4 text-indigo-600 bg-gray-100 border-gray-300 rounded focus:ring-indigo-500"
                            />
                            <div className="flex-1 min-w-0">
                              <span className="block font-semibold text-gray-800 text-sm truncate">{lic.name}</span>
                              <span className="block text-xs text-gray-500">{lic.vendor} — {lic.available_count} {t('assignments.copies_available')}</span>
                            </div>
                          </label>
                        ))}
                      </div>
                      {selectedLicenses.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-indigo-200 flex items-center gap-2 text-indigo-700">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                          <span className="text-sm font-medium">{t('assignments.licenses_will_assign').replace('{count}', selectedLicenses.length)}</span>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700">{t('assignments.assigned_by')}</label>
                      <input
                        type="text"
                        value={assignForm.assigned_by}
                        onChange={(e) => setAssignForm({ ...assignForm, assigned_by: e.target.value })}
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                        placeholder={t('assignments.responsible_name_placeholder')}
                      />
                    </div>
                     <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700">{t('assignments.additional_notes')}</label>
                      <input
                        value={assignForm.notes}
                        onChange={(e) => setAssignForm({ ...assignForm, notes: e.target.value })}
                         className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                        placeholder={t('assignments.notes_placeholder')}
                      />
                    </div>
                  </div>
                </form>
              </div>

              {/* Footer */}
              <div className="p-4 md:p-6 border-t border-gray-100 bg-gray-50 flex gap-3 shrink-0">
                <button
                  onClick={closeAssignModal}
                  className="flex-1 px-6 py-3 rounded-xl bg-white border border-gray-200 text-gray-700 font-semibold hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm"
                >
                  {t('assignments.cancel_action')}
                </button>
                <button
                  type="submit"
                  form="assignForm"
                  className="flex-[2] px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg shadow-blue-200 flex items-center justify-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  {t('assignments.confirm_assign')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Return/Details Modal */}
      <AnimatePresence>
        {showReturnModal && selectedDevice && (
          <DeviceDetailsModal
            selectedDevice={selectedDevice}
            selectedAssignment={selectedAssignment}
            onReturn={handleReturn}
            onPrintPDF={downloadAssignmentPDF}
            onSyncSpecs={handleSyncSpecsFromAD}
            onClose={() => setShowReturnModal(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

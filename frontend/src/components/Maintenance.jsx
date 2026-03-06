import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast, Toaster } from 'react-hot-toast';
import { apiGet, apiPost, apiPut, apiDelete } from '../utils/api';
import { useLang } from '../contexts/LanguageContext';
import Pagination from './Pagination';

const API_URL = `${window.location.protocol}//${window.location.hostname}:3000/api`;

const statusColors = {
  pending: { bg: 'bg-yellow-100', text: 'text-yellow-700' },
  in_progress: { bg: 'bg-blue-100', text: 'text-blue-700' },
  completed: { bg: 'bg-green-100', text: 'text-green-700' },
  cancelled: { bg: 'bg-red-100', text: 'text-red-700' }
};

export default function Maintenance() {
  const { t, lang } = useLang();

  const statusLabels = {
    pending: t('maint.status_pending'),
    in_progress: t('maint.status_in_progress'),
    completed: t('maint.status_completed'),
    cancelled: t('maint.status_cancelled'),
  };

  const [records, setRecords] = useState([]);
  const [devices, setDevices] = useState([]);
  const [maintTypes, setMaintTypes] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [recordToDelete, setRecordToDelete] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showTypesModal, setShowTypesModal] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [filterStatus, setFilterStatus] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [paginationData, setPaginationData] = useState(null);
  
  const [formData, setFormData] = useState({
    device_id: '',
    maintenance_type: '',
    description: '',
    start_date: new Date().toISOString().split('T')[0],
    end_date: '',
    performed_by: '',
    cost: '',
    status: 'pending',
    notes: ''
  });

  useEffect(() => {
    fetchData();
    fetchStats();
    fetchMaintTypes();
  }, [filterStatus, page]);

  const fetchMaintTypes = async () => {
    try {
      const data = await apiGet('/maintenance/types');
      if (data.success) setMaintTypes(data.data);
    } catch (error) {
      console.error('Error fetching maintenance types:', error);
    }
  };

  const fetchData = async () => {
    try {
      const params = new URLSearchParams({ page, pageSize: 20 });
      if (filterStatus) params.set('status', filterStatus);
      
      const [recordsData, devicesData] = await Promise.all([
        apiGet(`/maintenance?${params}`),
        apiGet('/devices')
      ]);
      
      if (recordsData.pagination) {
        setRecords(recordsData.data);
        setPaginationData(recordsData.pagination);
      } else {
        setRecords(recordsData);
        setPaginationData(null);
      }
      setDevices(devicesData);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const data = await apiGet(`/maintenance/stats?month=${selectedMonth}&year=${selectedYear}`);
      setStats(data);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingRecord) {
        await apiPut(`/maintenance/${editingRecord.id}`, formData);
      } else {
        await apiPost('/maintenance', formData);
      }

      fetchData();
      fetchStats();
      closeModal();
      toast.success(editingRecord ? t('maint.updated_success') : t('maint.added_success'));
    } catch (error) {
      console.error('Error:', error);
      toast.error(error.message || t('maint.error_occurred'));
    }
  };

  const openDeleteModal = (record) => {
    setRecordToDelete(record);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!recordToDelete) return;

    try {
      await apiDelete(`/maintenance/${recordToDelete.id}`);
      fetchData();
      fetchStats();
      toast.success(t('maint.deleted_success'));
      setShowDeleteModal(false);
      setRecordToDelete(null);
    } catch (error) {
      console.error('Error:', error);
      toast.error(error.message || t('maint.error_occurred'));
    }
  };

  const openModal = (record = null) => {
    if (record) {
      setEditingRecord(record);
      setFormData({
        device_id: record.device_id || '',
        maintenance_type: record.maintenance_type || '',
        description: record.description || '',
        start_date: record.start_date ? record.start_date.split('T')[0] : '',
        end_date: record.end_date ? record.end_date.split('T')[0] : '',
        performed_by: record.performed_by || '',
        cost: record.cost || '',
        status: record.status || 'pending',
        notes: record.notes || ''
      });
    } else {
      setEditingRecord(null);
      setFormData({
        device_id: '',
        maintenance_type: '',
        description: '',
        start_date: new Date().toISOString().split('T')[0],
        end_date: '',
        performed_by: '',
        cost: '',
        status: 'pending',
        notes: ''
      });
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingRecord(null);
  };

  // Export Maintenance Report PDF
  const exportMaintenancePDF = async () => {
    try {
      toast.loading(t('maint.generating_report'), { id: 'pdf-export' });
      
      const queryParams = new URLSearchParams();
      if (filterStatus) queryParams.append('status', filterStatus);
      if (dateFrom) queryParams.append('start_date', dateFrom);
      if (dateTo) queryParams.append('end_date', dateTo);
      
      const response = await fetch(`${API_URL}/maintenance/export/pdf?${queryParams.toString()}`, { credentials: 'include', headers: { 'Content-Type': 'application/json' } });
      
      if (!response.ok) {
        throw new Error(t('maint.report_failed'));
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      
      // Create filename with filter info
      let filename = 'maintenance_report';
      if (dateFrom || dateTo) {
        filename += `_${dateFrom || 'start'}_to_${dateTo || 'end'}`;
      }
      if (filterStatus) {
        filename += `_${filterStatus}`;
      }
      filename += '.pdf';
      
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast.success(t('maint.report_downloaded'), { id: 'pdf-export' });
    } catch (error) {
      console.error('Error exporting PDF:', error);
      toast.error(t('maint.report_error'), { id: 'pdf-export' });
    }
  };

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
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">{t('maint.title')}</h1>
          <p className="text-gray-600 mt-1">{t('maint.subtitle')}</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={exportMaintenancePDF}
            className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
            {t('maint.pdf_report')}
          </button>
          <button
            onClick={() => setShowTypesModal(true)}
            className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            {t('maint.manage_types')}
          </button>
          <button
            onClick={() => openModal()}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            {t('maint.add_maintenance')}
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <p className="text-2xl font-bold text-gray-800">{stats.totals?.total_records || 0}</p>
            <p className="text-xs text-gray-500">{t('maint.total_records')}</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <p className="text-2xl font-bold text-yellow-600">{stats.totals?.pending || 0}</p>
            <p className="text-xs text-gray-500">{t('maint.status_pending')}</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <p className="text-2xl font-bold text-blue-600">{stats.totals?.in_progress || 0}</p>
            <p className="text-xs text-gray-500">{t('maint.status_in_progress')}</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <p className="text-2xl font-bold text-green-600">{stats.totals?.completed || 0}</p>
            <p className="text-xs text-gray-500">{t('maint.status_completed')}</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <p className="text-2xl font-bold text-purple-600">{parseFloat(stats.totals?.total_cost || 0).toLocaleString()}</p>
            <p className="text-xs text-gray-500">{t('maint.total_cost')}</p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">{t('maint.status')}</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">{t('maint.all_statuses')}</option>
              {Object.entries(statusColors).map(([key, value]) => (
                <option key={key} value={key}>{statusLabels[key]}</option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">{t('maint.date_from')}</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">{t('maint.date_to')}</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          
          <div className="flex items-end">
            <button
              onClick={() => {
                setFilterStatus('');
                setDateFrom('');
                setDateTo('');
              }}
              className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
            >
              {t('maint.clear_filter')}
            </button>
          </div>
        </div>
      </div>

      {/* Month/Year Stats Filters */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <select
          value={selectedMonth}
          onChange={(e) => {
            setSelectedMonth(parseInt(e.target.value));
            fetchStats();
          }}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          {[...Array(12)].map((_, i) => (
            <option key={i + 1} value={i + 1}>
              {new Date(2000, i).toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US', { month: 'long' })}
            </option>
          ))}
        </select>
        <select
          value={selectedYear}
          onChange={(e) => {
            setSelectedYear(parseInt(e.target.value));
            fetchStats();
          }}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          {[...Array(5)].map((_, i) => {
            const year = new Date().getFullYear() - 2 + i;
            return <option key={year} value={year}>{year}</option>;
          })}
        </select>
      </div>

      {/* Records Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-start text-sm font-medium text-gray-600">{t('maint.device')}</th>
                <th className="px-4 py-3 text-start text-sm font-medium text-gray-600">{t('maint.type')}</th>
                <th className="px-4 py-3 text-start text-sm font-medium text-gray-600">{t('maint.description')}</th>
                <th className="px-4 py-3 text-start text-sm font-medium text-gray-600">{t('maint.date')}</th>
                <th className="px-4 py-3 text-start text-sm font-medium text-gray-600">{t('maint.technician')}</th>
                <th className="px-4 py-3 text-start text-sm font-medium text-gray-600">{t('maint.cost')}</th>
                <th className="px-4 py-3 text-start text-sm font-medium text-gray-600">{t('maint.status')}</th>
                <th className="px-4 py-3 text-start text-sm font-medium text-gray-600">{t('maint.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {records.map((record) => (
                <tr key={record.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div>
                      <p className="font-medium text-gray-800 text-sm">{record.device_type_ar}</p>
                      <p className="text-xs text-gray-500">{record.brand} {record.model}</p>
                      <p className="text-xs text-gray-400">{record.asset_tag}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm">{record.maintenance_type || '-'}</td>
                  <td className="px-4 py-3 text-sm text-gray-600 max-w-xs truncate">
                    {record.description || '-'}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">
                    {record.start_date ? new Date(record.start_date).toLocaleDateString('ar-SA') : '-'}
                  </td>
                  <td className="px-4 py-3 text-sm">{record.performed_by || '-'}</td>
                  <td className="px-4 py-3 text-sm">{record.cost ? `${parseFloat(record.cost).toLocaleString()}` : '-'}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      statusColors[record.status]?.bg
                    } ${statusColors[record.status]?.text}`}>
                      {statusLabels[record.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <button
                        onClick={() => openModal(record)}
                        className="p-1.openDeleteModal(recor:text-blue-600 hover:bg-blue-50 rounded"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleDelete(record.id)}
                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {records.length === 0 && (
          <div className="text-center py-12">
            <svg className="w-16 h-16 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <p className="text-gray-500">{t('maint.no_records')}</p>
          </div>
        )}

        {paginationData && (
          <Pagination
            page={paginationData.page}
            totalPages={paginationData.totalPages}
            totalCount={paginationData.totalCount}
            onPageChange={setPage}
          />
        )}
      </div>

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={(e) => e.target === e.currentTarget && closeModal()}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl w-full max-w-lg shadow-xl max-h-[90vh] overflow-y-auto"
            >
              <div className="p-6 border-b border-gray-100 sticky top-0 bg-white">
                <h2 className="text-xl font-bold text-gray-800">
                  {editingRecord ? t('maint.edit_record') : t('maint.add_new')}
                </h2>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('maint.device_required')}</label>
                  <select
                    value={formData.device_id}
                    onChange={(e) => setFormData({ ...formData, device_id: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                    disabled={editingRecord}
                  >
                    <option value="">{t('maint.select_device')}</option>
                    {devices.map(device => (
                      <option key={device.id} value={device.id}>
                        {device.device_type_ar} - {device.brand} {device.model} ({device.asset_tag || t('maint.no_asset_tag')})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('maint.type')}</label>
                  <select
                    value={formData.maintenance_type}
                    onChange={(e) => setFormData({ ...formData, maintenance_type: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">{t('maint.select_type')}</option>
                    {maintTypes.map(type => (
                      <option key={type.id} value={lang === 'ar' ? type.name_ar : type.name}>
                        {lang === 'ar' ? type.name_ar : type.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('maint.description')}</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    rows="3"
                    placeholder={t('maint.description_placeholder')}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('maint.start_date')}</label>
                    <input
                      type="date"
                      value={formData.start_date}
                      onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('maint.end_date')}</label>
                    <input
                      type="date"
                      value={formData.end_date}
                      onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('maint.technician_label')}</label>
                    <input
                      type="text"
                      value={formData.performed_by}
                      onChange={(e) => setFormData({ ...formData, performed_by: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('maint.cost')}</label>
                    <input
                      type="number"
                      value={formData.cost}
                      onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      step="0.01"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('maint.status')}</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {Object.entries(statusColors).map(([key, value]) => (
                      <option key={key} value={key}>{statusLabels[key]}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('maint.notes')}</label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    rows="2"
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="submit"
                    className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition"
                  >
                    {editingRecord ? t('maint.update') : t('maint.add')}
                  </button>
                  <button
                    type="button"
                    onClick={closeModal}
                    className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg hover:bg-gray-200 transition"
                  >

        {/* Delete Confirmation Modal */}
        {showDeleteModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={(e) => e.target === e.currentTarget && setShowDeleteModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-xl shadow-xl max-w-md w-full p-6"
            >
              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4">
                  <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">{t('maint.confirm_delete_title')}</h3>
                <p className="text-gray-500 mb-6">
                  {t('maint.confirm_delete_message')}
                </p>
                <div className="flex gap-3 w-full">
                  <button
                    onClick={confirmDelete}
                    className="flex-1 bg-red-600 text-white py-2 rounded-lg hover:bg-red-700 transition font-medium"
                  >
                    {t('maint.yes_delete')}
                  </button>
                  <button
                    onClick={() => setShowDeleteModal(false)}
                    className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg hover:bg-gray-200 transition font-medium"
                  >
                    {t('maint.cancel')}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
                    {t('maint.cancel')}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Manage Types Modal */}
      <AnimatePresence>
        {showTypesModal && (
          <ManageTypesModal
            onClose={() => setShowTypesModal(false)}
            maintTypes={maintTypes}
            onTypesChanged={fetchMaintTypes}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Manage Maintenance Types Modal ──────────────────────────────────────────
function ManageTypesModal({ onClose, maintTypes, onTypesChanged }) {
  const { t, lang } = useLang();
  const [newName, setNewName] = useState('');
  const [newNameAr, setNewNameAr] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newName.trim() || !newNameAr.trim()) {
      toast.error(t('maint.type_name_required'));
      return;
    }
    setSaving(true);
    try {
      const res = await apiPost('/maintenance/types', { name: newName.trim(), name_ar: newNameAr.trim() });
      if (res.success) {
        toast.success(t('maint.type_added'));
        setNewName('');
        setNewNameAr('');
        onTypesChanged();
      } else {
        toast.error(res.message || t('maint.type_add_error'));
      }
    } catch (err) {
      toast.error(t('maint.type_add_error'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    setDeletingId(id);
    try {
      const res = await apiDelete(`/maintenance/types/${id}`);
      if (res.success) {
        toast.success(t('maint.type_deleted'));
        onTypesChanged();
      } else {
        toast.error(res.message || t('maint.type_delete_error'));
      }
    } catch (err) {
      toast.error(t('maint.type_delete_error'));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white rounded-2xl w-full max-w-lg shadow-xl max-h-[85vh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="p-6 border-b border-gray-100 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-t-2xl flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold">{t('maint.types_title')}</h2>
            <p className="text-purple-200 text-sm mt-0.5">{t('maint.types_subtitle')}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-lg transition">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Add Form */}
        <form onSubmit={handleAdd} className="p-5 border-b border-gray-100 bg-gray-50">
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">{t('maint.type_name_en')}</label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder={t('maint.type_name_en_placeholder')}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">{t('maint.type_name_ar')}</label>
              <input
                type="text"
                dir="rtl"
                value={newNameAr}
                onChange={(e) => setNewNameAr(e.target.value)}
                placeholder={t('maint.type_name_ar_placeholder')}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full bg-purple-600 hover:bg-purple-700 text-white py-2 rounded-lg text-sm font-semibold transition flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
            </svg>
            {saving ? '...' : t('maint.add_type')}
          </button>
        </form>

        {/* Types List */}
        <div className="flex-1 overflow-y-auto p-5">
          {maintTypes.length === 0 ? (
            <p className="text-center text-gray-400 py-8 text-sm">{t('maint.no_types')}</p>
          ) : (
            <div className="space-y-2">
              {maintTypes.map((type) => (
                <div key={type.id} className="flex items-center justify-between bg-white border border-gray-100 rounded-xl px-4 py-3 shadow-sm hover:shadow-md transition group">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center font-bold text-sm">
                      {type.id}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-800 text-sm">{lang === 'ar' ? type.name_ar : type.name}</p>
                      <p className="text-xs text-gray-400">{lang === 'ar' ? type.name : type.name_ar}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDelete(type.id)}
                    disabled={deletingId === type.id}
                    className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition opacity-0 group-hover:opacity-100 disabled:opacity-50"
                  >
                    {deletingId === type.id ? (
                      <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

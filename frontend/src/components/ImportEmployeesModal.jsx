import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { useLang } from '../contexts/LanguageContext';

const API_URL = `${window.location.protocol}//${window.location.hostname}:3000/api`;

export default function ImportEmployeesModal({ isOpen, onClose, onSuccess }) {
  const { t, lang } = useLang();
  const [step, setStep] = useState(1); // 1: upload, 2: preview, 3: result
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [previewData, setPreviewData] = useState(null);
  const [importResult, setImportResult] = useState(null);
  const fileInputRef = useRef(null);

  const handleClose = () => {
    setStep(1);
    setFile(null);
    setPreviewData(null);
    setImportResult(null);
    onClose();
  };

  const downloadTemplate = async () => {
    try {
      toast.loading(t('importEmployees.downloadingTemplate'), { id: 'template' });
      const response = await fetch(`${API_URL}/employees/import/template`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}`, 'Content-Type': 'application/json' } });
      if (!response.ok) throw new Error('Failed to download template');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'employees_import_template.xlsx';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
      toast.success(t('importEmployees.templateDownloaded'), { id: 'template' });
    } catch (error) {
      console.error('Error:', error);
      toast.error(t('importEmployees.templateError'), { id: 'template' });
    }
  };

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && (droppedFile.name.endsWith('.xlsx') || droppedFile.name.endsWith('.xls') || droppedFile.name.endsWith('.csv'))) {
      setFile(droppedFile);
    } else {
      toast.error(t('importEmployees.uploadExcelOrCSV'));
    }
  };

  const handlePreview = async () => {
    if (!file) {
      toast.error(t('importEmployees.selectFileFirst'));
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(`${API_URL}/employees/import/preview`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        body: formData
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || t('importEmployees.fileProcessError'));
      }

      setPreviewData(data);
      setStep(2);
    } catch (error) {
      console.error('Error:', error);
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async () => {
    if (!file) return;

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(`${API_URL}/employees/import/execute`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        body: formData
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || t('importEmployees.importDataError'));
      }

      setImportResult(data);
      setStep(3);
      toast.success(data.message);
      
      if (onSuccess) {
        onSuccess();
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-xl font-bold">{t('importEmployees.title')}</h2>
                <p className="text-blue-100 text-sm mt-1">
                  {step === 1 && t('importEmployees.step1')}
                  {step === 2 && t('importEmployees.step2')}
                  {step === 3 && t('importEmployees.step3')}
                </p>
              </div>
              <button
                onClick={handleClose}
                className="text-white hover:bg-white/20 rounded-lg p-2 transition"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            {/* Progress Steps */}
            <div className="flex justify-center mt-4">
              <div className="flex items-center gap-2">
                {[1, 2, 3].map((s) => (
                  <div key={s} className="flex items-center">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold
                      ${step >= s ? 'bg-white text-blue-600' : 'bg-blue-500 text-white'}`}>
                      {step > s ? '✓' : s}
                    </div>
                    {s < 3 && <div className={`w-12 h-1 mx-1 ${step > s ? 'bg-white' : 'bg-blue-500'}`} />}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="p-6 overflow-y-auto max-h-[60vh]">
            {/* Step 1: Upload */}
            {step === 1 && (
              <div className="space-y-6">
                {/* Download Template */}
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                      <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-blue-900">{t('importEmployees.downloadTemplate')}</h3>
                      <p className="text-sm text-blue-700">{t('importEmployees.downloadTemplateDesc')}</p>
                    </div>
                    <button
                      onClick={downloadTemplate}
                      className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition text-sm"
                    >
                      {t('importEmployees.downloadBtn')}
                    </button>
                  </div>
                </div>

                {/* File Upload Area */}
                <div
                  onDrop={handleDrop}
                  onDragOver={(e) => e.preventDefault()}
                  className={`border-2 border-dashed rounded-xl p-8 text-center transition
                    ${file ? 'border-green-400 bg-green-50' : 'border-gray-300 hover:border-blue-400 hover:bg-blue-50'}`}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileSelect}
                    accept=".xlsx,.xls,.csv"
                    className="hidden"
                  />
                  
                  {file ? (
                    <div className="space-y-3">
                      <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                        <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <div>
                        <p className="font-semibold text-green-700">{file.name}</p>
                        <p className="text-sm text-green-600">{(file.size / 1024).toFixed(1)} KB</p>
                      </div>
                      <button
                        onClick={() => setFile(null)}
                        className="text-red-600 hover:text-red-700 text-sm"
                      >
                        {t('importEmployees.removeFile')}
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
                        <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                        </svg>
                      </div>
                      <div>
                        <p className="text-gray-600">{t('importEmployees.dragFileHere')}</p>
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          className="text-blue-600 font-semibold hover:underline"
                        >
                          {t('importEmployees.chooseFile')}
                        </button>
                      </div>
                      <p className="text-sm text-gray-500">{t('importEmployees.supportedFormats')}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Step 2: Preview */}
            {step === 2 && previewData && (
              <div className="space-y-6">
                {/* Summary Cards */}
                <div className="grid grid-cols-4 gap-4">
                  <div className="bg-gray-50 rounded-xl p-4 text-center">
                    <div className="text-2xl font-bold text-gray-700">{previewData.summary.total}</div>
                    <div className="text-sm text-gray-500">{t('importEmployees.totalRows')}</div>
                  </div>
                  <div className="bg-green-50 rounded-xl p-4 text-center">
                    <div className="text-2xl font-bold text-green-600">{previewData.summary.valid}</div>
                    <div className="text-sm text-green-600">{t('importEmployees.newRecords')}</div>
                  </div>
                  <div className="bg-blue-50 rounded-xl p-4 text-center">
                    <div className="text-2xl font-bold text-blue-600">{previewData.summary.updates}</div>
                    <div className="text-sm text-blue-600">{t('importEmployees.updateRecords')}</div>
                  </div>
                  <div className="bg-red-50 rounded-xl p-4 text-center">
                    <div className="text-2xl font-bold text-red-600">{previewData.summary.invalid}</div>
                    <div className="text-sm text-red-600">{t('importEmployees.errorRecords')}</div>
                  </div>
                </div>

                {/* Valid Records */}
                {previewData.valid.length > 0 && (
                  <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                    <h3 className="font-semibold text-green-800 mb-3">
                      {t('importEmployees.willAdd').replace('{count}', previewData.valid.length)}
                    </h3>
                    <div className="max-h-40 overflow-y-auto">
                      <table className="w-full text-sm">
                        <thead className="text-green-700">
                          <tr>
                            <th className="text-start p-2">{t('importEmployees.code')}</th>
                            <th className="text-start p-2">{t('importEmployees.nameCol')}</th>
                            <th className="text-start p-2">{t('importEmployees.deptCol')}</th>
                            <th className="text-start p-2">{t('importEmployees.jobCol')}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {previewData.valid.map((emp, i) => (
                            <tr key={i} className="border-t border-green-200">
                              <td className="p-2">{emp.employee_code || '-'}</td>
                              <td className="p-2">{emp.full_name}</td>
                              <td className="p-2">{emp.department || '-'}</td>
                              <td className="p-2">{emp.job_title || '-'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Updates */}
                {previewData.updates.length > 0 && (
                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                    <h3 className="font-semibold text-blue-800 mb-3">
                      {t('importEmployees.willUpdate').replace('{count}', previewData.updates.length)}
                    </h3>
                    <div className="max-h-40 overflow-y-auto">
                      <table className="w-full text-sm">
                        <thead className="text-blue-700">
                          <tr>
                            <th className="text-start p-2">{t('importEmployees.code')}</th>
                            <th className="text-start p-2">{t('importEmployees.nameCol')}</th>
                            <th className="text-start p-2">{t('importEmployees.deptCol')}</th>
                            <th className="text-start p-2">{t('importEmployees.jobCol')}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {previewData.updates.map((emp, i) => (
                            <tr key={i} className="border-t border-blue-200">
                              <td className="p-2">{emp.employee_code}</td>
                              <td className="p-2">{emp.full_name}</td>
                              <td className="p-2">{emp.department || '-'}</td>
                              <td className="p-2">{emp.job_title || '-'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Invalid Records */}
                {previewData.invalid.length > 0 && (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                    <h3 className="font-semibold text-red-800 mb-3">
                      {t('importEmployees.errorsSkipped').replace('{count}', previewData.invalid.length)}
                    </h3>
                    <div className="max-h-40 overflow-y-auto">
                      <table className="w-full text-sm">
                        <thead className="text-red-700">
                          <tr>
                            <th className="text-start p-2">{t('importEmployees.rowCol')}</th>
                            <th className="text-start p-2">{t('importEmployees.nameCol')}</th>
                            <th className="text-start p-2">{t('importEmployees.errorsCol')}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {previewData.invalid.map((emp, i) => (
                            <tr key={i} className="border-t border-red-200">
                              <td className="p-2">{emp.row}</td>
                              <td className="p-2">{emp.full_name || '-'}</td>
                              <td className="p-2 text-red-600">{emp.errors.join(lang === 'ar' ? '، ' : ', ')}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Step 3: Result */}
            {step === 3 && importResult && (
              <div className="text-center space-y-6">
                <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                  <svg className="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                
                <div>
                  <h3 className="text-xl font-bold text-gray-800">{t('importEmployees.importSuccess')}</h3>
                  <p className="text-gray-600 mt-2">{importResult.message}</p>
                </div>

                <div className="grid grid-cols-3 gap-4 max-w-md mx-auto">
                  <div className="bg-green-50 rounded-xl p-4">
                    <div className="text-2xl font-bold text-green-600">{importResult.results.inserted}</div>
                    <div className="text-sm text-green-600">{t('importEmployees.added')}</div>
                  </div>
                  <div className="bg-blue-50 rounded-xl p-4">
                    <div className="text-2xl font-bold text-blue-600">{importResult.results.updated}</div>
                    <div className="text-sm text-blue-600">{t('importEmployees.updated')}</div>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-4">
                    <div className="text-2xl font-bold text-gray-600">{importResult.results.skipped}</div>
                    <div className="text-sm text-gray-600">{t('importEmployees.skipped')}</div>
                  </div>
                </div>

                {importResult.results.errors.length > 0 && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 text-start">
                    <h4 className="font-semibold text-yellow-800 mb-2">{t('importEmployees.warnings')}</h4>
                    <ul className="text-sm text-yellow-700 list-disc list-inside">
                      {importResult.results.errors.map((err, i) => (
                        <li key={i}>{t('importEmployees.rowError').replace('{row}', err.row).replace('{error}', err.error)}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="border-t p-4 flex justify-between items-center bg-gray-50">
            <button
              onClick={step === 1 ? handleClose : () => setStep(step - 1)}
              className="px-6 py-2 text-gray-600 hover:text-gray-800 transition"
              disabled={loading || step === 3}
            >
              {step === 1 ? t('importEmployees.cancel') : step === 3 ? '' : t('importEmployees.previous')}
            </button>

            {step === 1 && (
              <button
                onClick={handlePreview}
                disabled={!file || loading}
                className={`px-6 py-2 rounded-lg transition flex items-center gap-2
                  ${file && !loading
                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'}`}
              >
                {loading ? (
                  <>
                    <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    {t('importEmployees.processing')}
                  </>
                ) : (
                  <>
                    {t('importEmployees.preview')}
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  </>
                )}
              </button>
            )}

            {step === 2 && (
              <button
                onClick={handleImport}
                disabled={loading || (previewData.summary.valid === 0 && previewData.summary.updates === 0)}
                className={`px-6 py-2 rounded-lg transition flex items-center gap-2
                  ${!loading && (previewData.summary.valid > 0 || previewData.summary.updates > 0)
                    ? 'bg-green-600 text-white hover:bg-green-700'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'}`}
              >
                {loading ? (
                  <>
                    <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    {t('importEmployees.importing')}
                  </>
                ) : (
                  <>
                    {t('importEmployees.confirmImport')}
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </>
                )}
              </button>
            )}

            {step === 3 && (
              <button
                onClick={handleClose}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
              >
                {t('importEmployees.close')}
              </button>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

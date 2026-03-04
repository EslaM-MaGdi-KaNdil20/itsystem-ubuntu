import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { useLang } from '../contexts/LanguageContext';

const API_URL = `${window.location.protocol}//${window.location.hostname}:3000/api`;

export default function ImportDevicesModal({ isOpen, onClose, onSuccess }) {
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
      toast.loading(t('importDevices.downloadingTemplate'), { id: 'template' });
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/devices/import/template`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to download template');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'devices_import_template.xlsx';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
      toast.success(t('importDevices.templateDownloaded'), { id: 'template' });
    } catch (error) {
      console.error('Error:', error);
      toast.error(t('importDevices.templateError'), { id: 'template' });
    }
  };

  const handleFileSelect = (e) => {
    const f = e.target.files[0];
    if (f) setFile(f);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f && (f.name.endsWith('.xlsx') || f.name.endsWith('.xls') || f.name.endsWith('.csv'))) {
      setFile(f);
    } else {
      toast.error(t('importDevices.invalidFileType'));
    }
  };

  const handlePreview = async () => {
    if (!file) { toast.error(t('importDevices.selectFileFirst')); return; }
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch(`${API_URL}/devices/import/preview`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || t('importDevices.processError'));
      setPreviewData(data);
      setStep(2);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async () => {
    if (!file) return;
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch(`${API_URL}/devices/import/execute`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || t('importDevices.importError'));
      setImportResult(data);
      setStep(3);
      toast.success(data.message);
      if (onSuccess) onSuccess();
    } catch (error) {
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
          <div className="bg-gradient-to-r from-purple-600 to-purple-700 text-white p-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-xl font-bold">{t('importDevices.title')}</h2>
                <p className="text-purple-100 text-sm mt-1">
                  {step === 1 && t('importDevices.step1')}
                  {step === 2 && t('importDevices.step2')}
                  {step === 3 && t('importDevices.step3')}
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
                      ${step >= s ? 'bg-white text-purple-600' : 'bg-purple-500 text-white'}`}>
                      {step > s ? '✓' : s}
                    </div>
                    {s < 3 && <div className={`w-12 h-1 mx-1 ${step > s ? 'bg-white' : 'bg-purple-500'}`} />}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="p-6 overflow-y-auto max-h-[60vh]">

            {/* ── Step 1: Upload ── */}
            {step === 1 && (
              <div className="space-y-6">
                {/* Download Template */}
                <div className="bg-purple-50 border border-purple-200 rounded-xl p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                      <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-purple-900">{t('importDevices.downloadTemplateTitle')}</h3>
                      <p className="text-sm text-purple-700">
                        {t('importDevices.downloadTemplateDesc')}
                      </p>
                    </div>
                    <button
                      onClick={downloadTemplate}
                      className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition text-sm whitespace-nowrap"
                    >
                      {t('importDevices.downloadBtn')}
                    </button>
                  </div>
                </div>

                {/* Info box */}
                <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 text-sm text-yellow-800">
                  <p className="font-semibold mb-1">{t('importDevices.requiredFieldsTitle')}</p>
                  <p>{t('importDevices.requiredFieldsDesc')}</p>
                  <p className="mt-1 font-semibold">{t('importDevices.assetTagNote')}</p>
                </div>

                {/* File Upload Area */}
                <div
                  onDrop={handleDrop}
                  onDragOver={(e) => e.preventDefault()}
                  className={`border-2 border-dashed rounded-xl p-8 text-center transition
                    ${file ? 'border-green-400 bg-green-50' : 'border-gray-300 hover:border-purple-400 hover:bg-purple-50'}`}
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
                      <button onClick={() => setFile(null)} className="text-red-600 hover:text-red-700 text-sm">
                        {t('importDevices.removeFile')}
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
                        <p className="text-gray-600">{t('importDevices.dragFile')}</p>
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          className="text-purple-600 font-semibold hover:underline"
                        >
                          {t('importDevices.chooseFile')}
                        </button>
                      </div>
                      <p className="text-sm text-gray-500">{t('importDevices.supportedFormats')}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ── Step 2: Preview ── */}
            {step === 2 && previewData && (
              <div className="space-y-6">
                {/* Summary Cards */}
                <div className="grid grid-cols-4 gap-4">
                  <div className="bg-gray-50 rounded-xl p-4 text-center">
                    <div className="text-2xl font-bold text-gray-700">{previewData.summary.total}</div>
                    <div className="text-sm text-gray-500">{t('importDevices.totalRows')}</div>
                  </div>
                  <div className="bg-green-50 rounded-xl p-4 text-center">
                    <div className="text-2xl font-bold text-green-600">{previewData.summary.valid}</div>
                    <div className="text-sm text-green-600">{t('importDevices.newDevice')}</div>
                  </div>
                  <div className="bg-blue-50 rounded-xl p-4 text-center">
                    <div className="text-2xl font-bold text-blue-600">{previewData.summary.updates}</div>
                    <div className="text-sm text-blue-600">{t('importDevices.update')}</div>
                  </div>
                  <div className="bg-red-50 rounded-xl p-4 text-center">
                    <div className="text-2xl font-bold text-red-600">{previewData.summary.invalid}</div>
                    <div className="text-sm text-red-600">{t('importDevices.errors')}</div>
                  </div>
                </div>

                {/* Valid Records */}
                {previewData.valid.length > 0 && (
                  <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                    <h3 className="font-semibold text-green-800 mb-3">
                      {t('importDevices.willAdd').replace('{count}', previewData.valid.length)}
                    </h3>
                    <div className="max-h-48 overflow-y-auto">
                      <table className="w-full text-sm">
                        <thead className="text-green-700 sticky top-0 bg-green-50">
                          <tr>
                            <th className="text-start p-2">Asset Tag</th>
                            <th className="text-start p-2">{t('importDevices.brand')}</th>
                            <th className="text-start p-2">{t('importDevices.model')}</th>
                            <th className="text-start p-2">{t('importDevices.type')}</th>
                            <th className="text-start p-2">{t('importDevices.status')}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {previewData.valid.map((d, i) => (
                            <tr key={i} className="border-t border-green-200">
                              <td className="p-2">{d.asset_tag || '-'}</td>
                              <td className="p-2">{d.brand}</td>
                              <td className="p-2">{d.model}</td>
                              <td className="p-2">{d.device_type_name}</td>
                              <td className="p-2">{d.status}</td>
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
                      {t('importDevices.willUpdate').replace('{count}', previewData.updates.length)}
                    </h3>
                    <div className="max-h-48 overflow-y-auto">
                      <table className="w-full text-sm">
                        <thead className="text-blue-700 sticky top-0 bg-blue-50">
                          <tr>
                            <th className="text-start p-2">Asset Tag</th>
                            <th className="text-start p-2">{t('importDevices.brand')}</th>
                            <th className="text-start p-2">{t('importDevices.model')}</th>
                            <th className="text-start p-2">{t('importDevices.type')}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {previewData.updates.map((d, i) => (
                            <tr key={i} className="border-t border-blue-200">
                              <td className="p-2">{d.asset_tag}</td>
                              <td className="p-2">{d.brand}</td>
                              <td className="p-2">{d.model}</td>
                              <td className="p-2">{d.device_type_name}</td>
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
                      {t('importDevices.willSkip').replace('{count}', previewData.invalid.length)}
                    </h3>
                    <div className="max-h-48 overflow-y-auto">
                      <table className="w-full text-sm">
                        <thead className="text-red-700 sticky top-0 bg-red-50">
                          <tr>
                            <th className="text-start p-2">{t('importDevices.row')}</th>
                            <th className="text-start p-2">{t('importDevices.brandModel')}</th>
                            <th className="text-start p-2">{t('importDevices.errorsCol')}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {previewData.invalid.map((d, i) => (
                            <tr key={i} className="border-t border-red-200">
                              <td className="p-2">{d.row}</td>
                              <td className="p-2">{[d.brand, d.model].filter(Boolean).join(' ') || '-'}</td>
                              <td className="p-2 text-red-600">{d.errors.join(lang === 'ar' ? '، ' : ', ')}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ── Step 3: Result ── */}
            {step === 3 && importResult && (
              <div className="text-center space-y-6">
                <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                  <svg className="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>

                <div>
                  <h3 className="text-xl font-bold text-gray-800">{t('importDevices.importSuccess')}</h3>
                  <p className="text-gray-600 mt-2">{importResult.message}</p>
                </div>

                <div className="grid grid-cols-3 gap-4 max-w-md mx-auto">
                  <div className="bg-green-50 rounded-xl p-4">
                    <div className="text-2xl font-bold text-green-600">{importResult.results.inserted}</div>
                    <div className="text-sm text-green-600">{t('importDevices.added')}</div>
                  </div>
                  <div className="bg-blue-50 rounded-xl p-4">
                    <div className="text-2xl font-bold text-blue-600">{importResult.results.updated}</div>
                    <div className="text-sm text-blue-600">{t('importDevices.updated')}</div>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-4">
                    <div className="text-2xl font-bold text-gray-600">{importResult.results.skipped}</div>
                    <div className="text-sm text-gray-600">{t('importDevices.skipped')}</div>
                  </div>
                </div>

                {importResult.results.errors.length > 0 && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 text-start">
                    <h4 className="font-semibold text-yellow-800 mb-2">{t('importDevices.warnings')}</h4>
                    <ul className="text-sm text-yellow-700 list-disc list-inside">
                      {importResult.results.errors.map((err, i) => (
                        <li key={i}>{t('importDevices.rowError').replace('{row}', err.row).replace('{error}', err.error)}</li>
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
              {step === 1 ? t('importDevices.cancel') : step === 3 ? '' : t('importDevices.previous')}
            </button>

            {step === 1 && (
              <button
                onClick={handlePreview}
                disabled={!file || loading}
                className={`px-6 py-2 rounded-lg transition flex items-center gap-2
                  ${file && !loading
                    ? 'bg-purple-600 text-white hover:bg-purple-700'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'}`}
              >
                {loading ? (
                  <>
                    <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    {t('importDevices.processing')}
                  </>
                ) : (
                  <>
                    {t('importDevices.preview')}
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
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    {t('importDevices.importing')}
                  </>
                ) : (
                  <>
                    {t('importDevices.confirmImport')}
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
                className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
              >
                {t('importDevices.close')}
              </button>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

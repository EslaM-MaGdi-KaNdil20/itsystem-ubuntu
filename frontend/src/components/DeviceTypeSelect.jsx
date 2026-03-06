import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { useLang } from '../contexts/LanguageContext';

const API_URL = `${window.location.protocol}//${window.location.hostname}:3000/api`;

const ICON_MAP = {
  computer:  '🖥️',
  laptop:    '💻',
  monitor:   '🖥️',
  printer:   '🖨️',
  server:    '🗄️',
  switch:    '🔀',
  phone:     '📞',
  camera:    '📷',
  router:    '📡',
  wifi:      '📶',
  ups:       '🔋',
  scanner:   '🔍',
  tablet:    '📱',
  mobile:    '📱',
  other:     '📦',
};

const ICON_OPTIONS = [
  { value: 'computer',  label: '🖥️ Computer' },
  { value: 'laptop',    label: '💻 Laptop' },
  { value: 'monitor',   label: '🖥️ Monitor' },
  { value: 'printer',   label: '🖨️ Printer' },
  { value: 'server',    label: '🗄️ Server' },
  { value: 'switch',    label: '🔀 Switch' },
  { value: 'phone',     label: '📞 Phone' },
  { value: 'camera',    label: '📷 Camera' },
  { value: 'router',    label: '📡 Router' },
  { value: 'wifi',      label: '📶 Access Point' },
  { value: 'ups',       label: '🔋 UPS' },
  { value: 'scanner',   label: '🔍 Scanner' },
  { value: 'tablet',    label: '📱 Tablet' },
  { value: 'other',     label: '📦 Other' },
];

function DeviceTypeSelect({ deviceTypes, value, onChange, onTypeAdded, required = false }) {
  const { t, lang } = useLang();
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [showAddNew, setShowAddNew] = useState(false);
  const [showManage, setShowManage] = useState(false);
  const [newType, setNewType] = useState({ name: '', name_ar: '', icon: 'other' });
  const [editingType, setEditingType] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const inputRef = useRef(null);
  const dropdownRef = useRef(null);

  const selectedType = deviceTypes.find(d => d.id == value);

  const filtered = deviceTypes.filter(d => {
    const q = search.toLowerCase();
    return d.name.toLowerCase().includes(q) || (d.name_ar || '').includes(search);
  });

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
        setShowAddNew(false);
        setShowManage(false);
        setEditingType(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const authHeaders = {
    'Content-Type': 'application/json',
  };

  const handleAdd = async () => {
    if (!newType.name.trim()) {
      toast.error(t('deviceTypeSelect.enterName'));
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/devices/types`, {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders,
        body: JSON.stringify(newType),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(t('deviceTypeSelect.addedSuccess'));
        onChange(data.data.id);
        setNewType({ name: '', name_ar: '', icon: 'other' });
        setShowAddNew(false);
        setIsOpen(false);
        if (onTypeAdded) onTypeAdded();
      } else {
        toast.error(data.error || t('deviceTypeSelect.addError'));
      }
    } catch {
      toast.error(t('deviceTypeSelect.addError'));
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (id) => {
    if (!editingType.name.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/devices/types/${id}`, {
        method: 'PUT',
        credentials: 'include',
        headers: authHeaders,
        body: JSON.stringify(editingType),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(t('deviceTypeSelect.updatedSuccess'));
        setEditingType(null);
        if (onTypeAdded) onTypeAdded();
      } else {
        toast.error(data.error || t('deviceTypeSelect.updateError'));
      }
    } catch {
      toast.error(t('deviceTypeSelect.updateError'));
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (id) => {
    setDeleteTargetId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    try {
      const res = await fetch(`${API_URL}/devices/types/${deleteTargetId}`, { method: 'DELETE', credentials: 'include', headers: authHeaders });
      const data = await res.json();
      if (data.success) {
        toast.success(t('deviceTypeSelect.deletedSuccess'));
        if (value == deleteTargetId) onChange('');
        if (onTypeAdded) onTypeAdded();
      } else {
        toast.error(data.error || t('deviceTypeSelect.deleteError'));
      }
    } catch {
      toast.error(t('deviceTypeSelect.deleteError'));
    } finally { setShowDeleteModal(false); setDeleteTargetId(null); }
  };

  const displayName = (type) => lang === 'ar' ? (type.name_ar || type.name) : type.name;

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Trigger */}
      <div
        className={`w-full bg-gray-50 border rounded-lg px-3 py-2 cursor-pointer flex items-center justify-between hover:border-gray-400 transition-colors ${
          !value && required ? 'border-gray-300' : value ? 'border-blue-400' : 'border-gray-300'
        }`}
        onClick={() => { setIsOpen(!isOpen); setShowAddNew(false); setShowManage(false); setEditingType(null); }}
      >
        {selectedType ? (
          <span className="flex items-center gap-2 text-gray-800 text-sm">
            <span>{ICON_MAP[selectedType.icon] || '📦'}</span>
            <span>{displayName(selectedType)}</span>
          </span>
        ) : (
          <span className="text-gray-400 text-sm">{t('deviceTypeSelect.placeholder')}</span>
        )}
        <svg className={`w-4 h-4 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
        </svg>
      </div>

      {/* Dropdown */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="absolute z-[100] w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden"
            style={{ minWidth: '220px' }}
          >
            {/* Search */}
            <div className="p-2 border-b border-gray-100">
              <input
                ref={inputRef}
                type="text"
                placeholder={t('deviceTypeSelect.searchPlaceholder')}
                className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onClick={(e) => e.stopPropagation()}
              />
            </div>

            {/* List */}
            <div className="max-h-52 overflow-y-auto">
              {filtered.length === 0 ? (
                <p className="px-4 py-3 text-gray-400 text-sm text-center">{t('deviceTypeSelect.noMatch')}</p>
              ) : (
                filtered.map(type => (
                  <div
                    key={type.id}
                    className={`px-3 py-2.5 hover:bg-blue-50 cursor-pointer flex items-center justify-between transition-colors ${value == type.id ? 'bg-blue-50 text-blue-600' : 'text-gray-700'}`}
                    onClick={() => { onChange(type.id); setIsOpen(false); setSearch(''); }}
                  >
                    <span className="flex items-center gap-2 text-sm">
                      <span className="text-base">{ICON_MAP[type.icon] || '📦'}</span>
                      <span className="font-medium">{displayName(type)}</span>
                    </span>
                    {value == type.id && (
                      <svg className="w-4 h-4 text-blue-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Footer actions */}
            <div className="border-t border-gray-100">
              {!showAddNew && !showManage ? (
                <div className="flex">
                  <button
                    type="button"
                    className="flex-1 px-3 py-2.5 text-blue-600 hover:bg-blue-50 text-sm font-medium flex items-center justify-center gap-1 transition-colors"
                    onClick={(e) => { e.stopPropagation(); setShowAddNew(true); }}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                    </svg>
                    {t('deviceTypeSelect.addNew')}
                  </button>
                  <div className="w-px bg-gray-100" />
                  <button
                    type="button"
                    className="px-3 py-2.5 text-gray-500 hover:bg-gray-50 text-sm flex items-center gap-1 transition-colors"
                    onClick={(e) => { e.stopPropagation(); setShowManage(true); setIsOpen(true); }}
                    title={t('deviceTypeSelect.manage')}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    {t('deviceTypeSelect.manage')}
                  </button>
                </div>
              ) : showAddNew ? (
                /* Add New Form */
                <div className="p-3 space-y-2 bg-gray-50" onClick={(e) => e.stopPropagation()}>
                  <p className="text-xs font-semibold text-gray-600 mb-2">{t('deviceTypeSelect.addNewTitle')}</p>
                  <input
                    type="text"
                    placeholder={t('deviceTypeSelect.nameEn')}
                    className="w-full bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                    value={newType.name}
                    onChange={(e) => setNewType({ ...newType, name: e.target.value })}
                    dir="ltr"
                  />
                  <input
                    type="text"
                    placeholder={t('deviceTypeSelect.nameAr')}
                    className="w-full bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                    value={newType.name_ar}
                    onChange={(e) => setNewType({ ...newType, name_ar: e.target.value })}
                    dir="rtl"
                  />
                  <select
                    className="w-full bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                    value={newType.icon}
                    onChange={(e) => setNewType({ ...newType, icon: e.target.value })}
                  >
                    {ICON_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                  <div className="flex gap-2">
                    <button type="button" className="flex-1 px-3 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg text-sm font-medium"
                      onClick={() => { setShowAddNew(false); setNewType({ name: '', name_ar: '', icon: 'other' }); }}>
                      {t('deviceTypeSelect.cancel')}
                    </button>
                    <button type="button" className="flex-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium disabled:opacity-50"
                      onClick={handleAdd} disabled={loading}>
                      {loading ? t('deviceTypeSelect.saving') : t('deviceTypeSelect.addBtn')}
                    </button>
                  </div>
                </div>
              ) : (
                /* Manage Types */
                <div className="p-2 space-y-1 max-h-64 overflow-y-auto bg-gray-50" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-between mb-2 px-1">
                    <p className="text-xs font-semibold text-gray-600">{t('deviceTypeSelect.manageTitle')}</p>
                    <button type="button" className="text-gray-400 hover:text-gray-600 text-xs"
                      onClick={() => { setShowManage(false); setEditingType(null); }}>✕</button>
                  </div>
                  {deviceTypes.map(type => (
                    <div key={type.id} className="bg-white rounded-lg border border-gray-200 p-2">
                      {editingType?.id === type.id ? (
                        <div className="space-y-1">
                          <input type="text" className="w-full border border-gray-200 rounded px-2 py-1 text-sm outline-none focus:ring-1 focus:ring-blue-500"
                            value={editingType.name} dir="ltr"
                            onChange={(e) => setEditingType({ ...editingType, name: e.target.value })} />
                          <input type="text" className="w-full border border-gray-200 rounded px-2 py-1 text-sm outline-none focus:ring-1 focus:ring-blue-500"
                            value={editingType.name_ar} dir="rtl"
                            onChange={(e) => setEditingType({ ...editingType, name_ar: e.target.value })} />
                          <select className="w-full border border-gray-200 rounded px-2 py-1 text-sm outline-none focus:ring-1 focus:ring-blue-500"
                            value={editingType.icon}
                            onChange={(e) => setEditingType({ ...editingType, icon: e.target.value })}>
                            {ICON_OPTIONS.map(opt => (
                              <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                          </select>
                          <div className="flex gap-1">
                            <button type="button" className="flex-1 px-2 py-1 bg-gray-100 hover:bg-gray-200 rounded text-xs text-gray-600"
                              onClick={() => setEditingType(null)}>{t('deviceTypeSelect.cancel')}</button>
                            <button type="button" className="flex-1 px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs disabled:opacity-50"
                              onClick={() => handleUpdate(type.id)} disabled={loading}>{t('deviceTypeSelect.save')}</button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5 text-sm text-gray-700">
                            <span>{ICON_MAP[type.icon] || '📦'}</span>
                            <span className="font-medium">{lang === 'ar' ? (type.name_ar || type.name) : type.name}</span>
                            {type.name_ar && lang !== 'ar' && <span className="text-gray-400 text-xs">/ {type.name_ar}</span>}
                          </span>
                          <div className="flex gap-1">
                            <button type="button" className="p-1 text-blue-500 hover:bg-blue-50 rounded" title={t('deviceTypeSelect.edit')}
                              onClick={() => setEditingType({ id: type.id, name: type.name, name_ar: type.name_ar || '', icon: type.icon || 'other' })}>
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                            </button>
                            <button type="button" className="p-1 text-red-500 hover:bg-red-50 rounded" title={t('deviceTypeSelect.delete')}
                              onClick={() => handleDelete(type.id)}>
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showDeleteModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4"
            onClick={() => { setShowDeleteModal(false); setDeleteTargetId(null); }}>
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }} transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
              <div className="flex flex-col items-center text-center gap-4">
                <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center">
                  <svg className="w-7 h-7 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900">{t('deviceTypeSelect.deleteTitle')}</h3>
                  <p className="text-sm text-gray-500 mt-1">{t('deviceTypeSelect.confirmDelete')}</p>
                </div>
                <div className="flex gap-3 w-full">
                  <button onClick={() => { setShowDeleteModal(false); setDeleteTargetId(null); }}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-xl text-gray-600 hover:bg-gray-50 font-medium text-sm">
                    {t('deviceTypeSelect.cancel')}
                  </button>
                  <button onClick={confirmDelete}
                    className="flex-1 px-4 py-2 bg-red-600 text-white rounded-xl hover:bg-red-700 font-medium text-sm">
                    {t('deviceTypeSelect.delete')}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default DeviceTypeSelect;

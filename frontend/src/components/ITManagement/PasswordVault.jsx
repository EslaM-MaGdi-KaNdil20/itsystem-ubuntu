import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast, Toaster } from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useLang } from '../../contexts/LanguageContext';
import { apiPost, apiPut } from '../../utils/api';
import { useApiQuery } from '../../hooks/useApi';
import PageHeader from '../PageHeader';
const API_URL = `/api`;

/* ── Folder Sidebar ── */
const FOLDER_COLORS = ['#6366f1','#0ea5e9','#10b981','#f59e0b','#ef4444','#8b5cf6','#ec4899','#14b8a6'];

function FolderSidebar({ folders, selected, onSelect, onNewFolder, onEdit, onDelete }) {
  const totalAll = folders.reduce((s, f) => s + (f.entry_count || 0), 0);
  return (
    <div className="w-52 flex-shrink-0 flex flex-col gap-1">
      <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider px-3 mb-1">المجلدات</p>
      {[
        { id: 'all', label: '🔐 الكل', count: null },
        { id: 'favorites', label: '⭐ المفضلة', count: null },
        { id: 'none', label: '📂 بدون مجلد', count: null },
      ].map(item => (
        <button key={item.id} onClick={() => onSelect(item.id)}
          className={`w-full text-right px-3 py-2 rounded-xl text-sm transition-all flex items-center justify-between gap-2 ${selected === item.id ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-semibold' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
          <span>{item.label}</span>
        </button>
      ))}
      <div className="border-t border-slate-200 dark:border-slate-700 my-2" />
      {folders.map(f => (
        <div key={f.id} className="group relative">
          <button onClick={() => onSelect(`folder_${f.id}`)}
            className={`w-full text-right px-3 py-2 rounded-xl text-sm transition-all flex items-center justify-between gap-2 ${selected === `folder_${f.id}` ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-semibold' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
            <span className="flex items-center gap-2 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: f.color || '#6366f1' }} />
              <span className="truncate">{f.name}</span>
            </span>
            <span className="text-[10px] text-slate-400 bg-slate-100 dark:bg-slate-700 rounded-full px-1.5 py-0.5">{f.entry_count || 0}</span>
          </button>
          <div className="absolute left-1 top-1/2 -translate-y-1/2 hidden group-hover:flex gap-1">
            <button onClick={(e) => { e.stopPropagation(); onEdit(f); }} className="p-0.5 text-slate-400 hover:text-indigo-500 text-[10px]">✏️</button>
            <button onClick={(e) => { e.stopPropagation(); onDelete(f); }} className="p-0.5 text-slate-400 hover:text-red-500 text-[10px]">🗑️</button>
          </div>
        </div>
      ))}
      <button onClick={onNewFolder} className="mt-2 w-full px-3 py-2 rounded-xl text-sm text-indigo-600 dark:text-indigo-400 border border-dashed border-indigo-300 dark:border-indigo-700 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-all flex items-center gap-2">
        <span>+ مجلد جديد</span>
      </button>
    </div>
  );
}

/* ── Folder Modal ── */
function FolderModal({ initial, onSave, onClose }) {
  const [name, setName] = useState(initial?.name || '');
  const [color, setColor] = useState(initial?.color || FOLDER_COLORS[0]);
  const saving = false;
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-sm p-6" onClick={e => e.stopPropagation()}>
        <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">{initial ? 'تعديل المجلد' : 'مجلد جديد'}</h3>
        <input value={name} onChange={e => setName(e.target.value)} placeholder="اسم المجلد" className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-sm mb-4" autoFocus />
        <div className="flex gap-2 flex-wrap mb-5">
          {FOLDER_COLORS.map(c => (
            <button key={c} onClick={() => setColor(c)} className={`w-7 h-7 rounded-full border-2 transition-all ${color === c ? 'border-white scale-125 shadow-lg' : 'border-transparent'}`} style={{ backgroundColor: c }} />
          ))}
        </div>
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 px-4 py-2 border rounded-xl text-sm text-slate-600">إلغاء</button>
          <button onClick={() => { if (name.trim()) onSave({ name: name.trim(), color }); }} className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium">حفظ</button>
        </div>
      </div>
    </div>
  );
}

/* ── Move to Folder dropdown ── */
function MoveToFolder({ entryId, currentFolderId, folders, onMoved }) {
  const [open, setOpen] = useState(false);
  const move = async (fid) => {
    try {
      await fetch(`${API_URL}/password-vault/${entryId}/move`, {
        method: 'PATCH', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ folder_id: fid }),
      });
      onMoved(); setOpen(false);
    } catch { toast.error('فشل النقل'); }
  };
  return (
    <div className="relative">
      <button onClick={() => setOpen(o => !o)} className="text-xs text-indigo-500 hover:text-indigo-700 flex items-center gap-1">📂 نقل</button>
      {open && (
        <div className="absolute left-0 bottom-full mb-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-30 min-w-[140px] py-1 text-sm">
          <button onClick={() => move(null)} className="w-full text-right px-3 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300">📂 بدون مجلد</button>
          {folders.map(f => (
            <button key={f.id} onClick={() => move(f.id)} className="w-full text-right px-3 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2 text-slate-700 dark:text-slate-200">
              <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: f.color }} />
              {f.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const PasswordVault = () => {
  const { t, lang } = useLang();
  const locale = lang === 'ar' ? 'ar-EG' : 'en-US';

  // Folder state
  const [selectedFolder, setSelectedFolder] = useState('all');
  const [folderModal, setFolderModal] = useState(null); // null | 'new' | folder-object (edit)
  const { data: folders = [], refetch: fetchFolders } = useApiQuery('vaultFolders', '/password-vault/folders');

  // Build query params based on folder selection
  const buildQuery = () => {
    const p = new URLSearchParams();
    if (selectedFolder === 'favorites') p.set('is_favorite', '1');
    else if (selectedFolder === 'none') p.set('folder_id', 'none');
    else if (selectedFolder.startsWith('folder_')) p.set('folder_id', selectedFolder.replace('folder_', ''));
    return p.toString() ? `?${p}` : '';
  };

  const [filterCategory, setFilterCategory] = useState('');
  const { data: passwords = [], isLoading: loading, refetch: fetchPasswords } = useApiQuery(
    ['passwords', selectedFolder, filterCategory],
    `/password-vault${buildQuery()}${filterCategory ? `${buildQuery() ? '&' : '?'}category=${filterCategory}` : ''}`
  );
  const { data: stats = null, refetch: fetchStats } = useApiQuery('passwordStats', '/password-vault/stats');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingPassword, setEditingPassword] = useState(null);
  const [visiblePasswords, setVisiblePasswords] = useState({});
  const [searchTerm, setSearchTerm] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);

  const categories = ['social', 'email', 'banking', 'hosting', 'software', 'vpn', 'other'];

  const pwSchema = z.object({
    title: z.string().min(1),
    username: z.string().min(1),
    password: z.string().optional().default(''),
    url: z.string().optional().default(''),
    category: z.string().optional().default(''),
    service_type: z.string().optional().default(''),
    notes: z.string().optional().default(''),
    tags: z.string().optional().default(''),
    folder_id: z.any().optional(),
  });

  const pwDefaults = { title: '', username: '', password: '', url: '', category: '', service_type: '', notes: '', tags: '', folder_id: '' };

  const { register, handleSubmit, reset, formState: { errors: formErrors } } = useForm({
    resolver: zodResolver(pwSchema),
    defaultValues: pwDefaults,
  });

  const onSubmit = async (data) => {
    try {
      const payload = { ...data, folder_id: data.folder_id ? parseInt(data.folder_id) : null };
      if (editingPassword) {
        await apiPut(`/password-vault/${editingPassword.id}`, payload);
      } else {
        await apiPost('/password-vault', payload);
      }
      toast.success(editingPassword ? t('passwordVault.passwordUpdated') : t('passwordVault.passwordAdded'));
      setShowAddModal(false);
      setShowEditModal(false);
      resetForm();
      fetchPasswords();
      fetchStats();
      fetchFolders();
    } catch (error) {
      console.error('Error:', error);
      toast.error(t('passwordVault.error'));
    }
  };

  const handleDelete = (id) => {
    setDeleteTargetId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    try {
      const response = await fetch(`${API_URL}/password-vault/${deleteTargetId}`, { method: 'DELETE', credentials: 'include', headers: { 'Content-Type': 'application/json' } });
      if (response.ok) {
        toast.success(t('passwordVault.passwordDeleted'));
        fetchPasswords();
        fetchStats();
        fetchFolders();
      }
    } catch (error) {
      toast.error(t('passwordVault.deleteFailed'));
    } finally { setShowDeleteModal(false); setDeleteTargetId(null); }
  };

  const togglePasswordVisibility = async (id) => {
    if (visiblePasswords[id]) {
      setVisiblePasswords(prev => { const n = { ...prev }; delete n[id]; return n; });
    } else {
      try {
        const response = await fetch(`${API_URL}/password-vault/${id}/reveal`, { credentials: 'include' });
        if (!response.ok) throw new Error();
        const data = await response.json();
        setVisiblePasswords(prev => ({ ...prev, [id]: data.password }));
      } catch {
        toast.error(t('passwordVault.loadError'));
      }
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success(t('passwordVault.copied'));
  };

  const toggleFavorite = async (id) => {
    try {
      await fetch(`${API_URL}/password-vault/${id}/favorite`, { method: 'PUT', credentials: 'include', headers: { 'Content-Type': 'application/json' } });
      fetchPasswords();
    } catch (error) {
      toast.error(t('passwordVault.favoriteFailed'));
    }
  };

  const resetForm = () => {
    reset(pwDefaults);
    setEditingPassword(null);
  };

  const openEditModal = (item) => {
    setEditingPassword(item);
    reset({
      title: item.title || '',
      username: item.username || '',
      password: '',
      url: item.url || '',
      category: item.category || '',
      service_type: item.service_type || '',
      notes: item.notes || '',
      tags: item.tags || '',
      folder_id: item.folder_id ? String(item.folder_id) : '',
    });
    setShowEditModal(true);
  };

  // Folder CRUD handlers
  const saveFolder = async (data) => {
    try {
      if (folderModal && folderModal !== 'new') {
        await fetch(`${API_URL}/password-vault/folders/${folderModal.id}`, {
          method: 'PUT', credentials: 'include', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
        toast.success('تم تحديث المجلد');
      } else {
        await fetch(`${API_URL}/password-vault/folders`, {
          method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
        toast.success('تم إنشاء المجلد');
      }
      setFolderModal(null);
      fetchFolders();
    } catch { toast.error('فشل حفظ المجلد'); }
  };

  const deleteFolder = async (f) => {
    if (!window.confirm(`حذف مجلد "${f.name}"؟ ستظل كلمات المرور موجودة بدون مجلد.`)) return;
    try {
      await fetch(`${API_URL}/password-vault/folders/${f.id}`, { method: 'DELETE', credentials: 'include' });
      toast.success('تم حذف المجلد');
      if (selectedFolder === `folder_${f.id}`) setSelectedFolder('all');
      fetchFolders();
      fetchPasswords();
    } catch { toast.error('فشل الحذف'); }
  };

  const filteredPasswords = passwords.filter(p => {
    const q = searchTerm.toLowerCase();
    return !q || p.title?.toLowerCase().includes(q) || p.username?.toLowerCase().includes(q);
  });

  if (loading) {
    return <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
    </div>;
  }

  return (
    <div className="p-6 max-w-7xl mx-auto" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <Toaster position="top-center" />

      <PageHeader title={t('passwordVault.title')} subtitle={t('passwordVault.subtitle')} />

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[
            { label: t('passwordVault.totalPasswords'), value: stats.total_passwords, color: 'from-indigo-500 to-indigo-600' },
            { label: t('passwordVault.favorites'), value: stats.favorite_passwords, color: 'from-amber-500 to-amber-600' },
            { label: 'المجلدات', value: folders.length, color: 'from-purple-500 to-purple-600' },
            { label: t('passwordVault.categories'), value: stats.total_categories, color: 'from-emerald-500 to-emerald-600' },
          ].map((kpi, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              className={`bg-gradient-to-r ${kpi.color} rounded-xl p-5 text-white`}>
              <div className="text-xs opacity-80 mb-1">{kpi.label}</div>
              <div className="text-3xl font-bold">{kpi.value ?? '—'}</div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Main Layout: Sidebar + Content */}
      <div className="flex gap-5">
        {/* Sidebar */}
        <FolderSidebar
          folders={folders}
          selected={selectedFolder}
          onSelect={(id) => { setSelectedFolder(id); setSearchTerm(''); }}
          onNewFolder={() => setFolderModal('new')}
          onEdit={(f) => setFolderModal(f)}
          onDelete={deleteFolder}
        />

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Toolbar */}
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 mb-4 flex flex-wrap gap-3 items-center justify-between shadow-sm">
            <div className="flex gap-3 flex-wrap">
              <input type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder={t('passwordVault.searchPlaceholder')} className="px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none" />
              <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className="px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-white">
                <option value="">{t('passwordVault.allCategories')}</option>
                {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
              </select>
            </div>
            <button onClick={() => setShowAddModal(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-lg text-sm font-medium transition-colors">{t('passwordVault.addPassword')}</button>
          </div>

          {/* Cards grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            <AnimatePresence mode="popLayout">
              {filteredPasswords.map((item) => (
                <motion.div key={item.id} layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
                  className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-3">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-slate-900 dark:text-white truncate">{item.title}</h3>
                      <div className="flex items-center gap-2 mt-0.5">
                        {item.category && <span className="text-[10px] px-2 py-0.5 bg-slate-100 dark:bg-slate-700 text-slate-500 rounded-full">{item.category}</span>}
                        {item.folder_name && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full text-white flex items-center gap-1" style={{ backgroundColor: item.folder_color || '#6366f1' }}>
                            <span className="w-1.5 h-1.5 rounded-full bg-white/60" />{item.folder_name}
                          </span>
                        )}
                      </div>
                    </div>
                    <button onClick={() => toggleFavorite(item.id)} className={`text-xl flex-shrink-0 ml-2 ${item.is_favorite ? 'text-amber-400' : 'text-slate-300 dark:text-slate-600'}`}>★</button>
                  </div>

                  <div className="space-y-2 mb-3">
                    <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-900/40 rounded-lg p-2">
                      <span className="text-xs text-slate-500">{t('passwordVault.userLabel')}</span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs text-slate-700 dark:text-slate-200">{item.username}</span>
                        <button onClick={() => copyToClipboard(item.username)} className="text-indigo-400 hover:text-indigo-600 text-xs">📋</button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-900/40 rounded-lg p-2">
                      <span className="text-xs text-slate-500">{t('passwordVault.passwordLabel')}</span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs text-slate-700 dark:text-slate-200">{visiblePasswords[item.id] || '••••••••'}</span>
                        <button onClick={() => togglePasswordVisibility(item.id)} className="text-indigo-400 hover:text-indigo-600 text-xs">{visiblePasswords[item.id] ? '🙈' : '👁️'}</button>
                        <button onClick={() => { if (visiblePasswords[item.id]) copyToClipboard(visiblePasswords[item.id]); else toast.error(t('passwordVault.revealFirst')); }} className="text-indigo-400 hover:text-indigo-600 text-xs">📋</button>
                      </div>
                    </div>
                    {item.url && (
                      <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-900/40 rounded-lg p-2">
                        <span className="text-xs text-slate-500">{t('passwordVault.urlLabel')}</span>
                        <a href={item.url} target="_blank" rel="noopener noreferrer" className="text-indigo-500 hover:underline text-xs truncate max-w-[120px]">{item.url}</a>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-between items-center pt-2 border-t border-slate-100 dark:border-slate-700">
                    <MoveToFolder entryId={item.id} currentFolderId={item.folder_id} folders={folders} onMoved={() => { fetchPasswords(); fetchFolders(); }} />
                    <div className="flex gap-3">
                      <button onClick={() => openEditModal(item)} className="text-indigo-600 hover:text-indigo-800 text-xs font-medium">{t('passwordVault.edit')}</button>
                      <button onClick={() => handleDelete(item.id)} className="text-red-500 hover:text-red-700 text-xs font-medium">{t('passwordVault.delete')}</button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {filteredPasswords.length === 0 && (
            <div className="text-center py-16 text-slate-400 dark:text-slate-500">
              <div className="text-4xl mb-3">🔐</div>
              <p className="text-sm">لا توجد كلمات مرور في هذا القسم</p>
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Modal */}
      <AnimatePresence>
        {(showAddModal || showEditModal) && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} onClick={(e) => e.stopPropagation()} className="bg-white dark:bg-slate-800 rounded-2xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
              <h2 className="text-xl font-bold mb-5 text-slate-900 dark:text-white">{editingPassword ? t('passwordVault.editTitle') : t('passwordVault.addTitle')}</h2>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                {[
                  { label: t('passwordVault.titleLabel'), key: 'title', type: 'text' },
                  { label: t('passwordVault.usernameLabel'), key: 'username', type: 'text' },
                  { label: `${t('passwordVault.passwordFieldLabel')}${editingPassword ? '' : ' *'}`, key: 'password', type: 'password', placeholder: editingPassword ? t('passwordVault.passwordKeepPlaceholder') : '' },
                  { label: t('passwordVault.urlFieldLabel'), key: 'url', type: 'url' },
                ].map(({ label, key, type, placeholder }) => (
                  <div key={key}>
                    <label className="block text-sm font-medium mb-1 text-slate-700 dark:text-slate-300">{label}</label>
                    <input type={type} {...register(key)} placeholder={placeholder} className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-sm text-slate-900 dark:text-white" />
                  </div>
                ))}
                <div>
                  <label className="block text-sm font-medium mb-1 text-slate-700 dark:text-slate-300">{t('passwordVault.categoryLabel')}</label>
                  <select {...register('category')} className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-sm text-slate-900 dark:text-white">
                    <option value="">{t('passwordVault.selectCategory')}</option>
                    {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1 text-slate-700 dark:text-slate-300">المجلد</label>
                  <select {...register('folder_id')} className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-sm text-slate-900 dark:text-white">
                    <option value="">— بدون مجلد —</option>
                    {folders.map(f => (
                      <option key={f.id} value={f.id}>{f.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1 text-slate-700 dark:text-slate-300">{t('passwordVault.notesLabel')}</label>
                  <textarea {...register('notes')} className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-sm text-slate-900 dark:text-white" rows="2" />
                </div>
                <div className="flex justify-end gap-4 mt-6">
                  <button type="button" onClick={() => { setShowAddModal(false); setShowEditModal(false); resetForm(); }} className="px-6 py-2 border border-slate-300 dark:border-slate-600 rounded-xl text-sm text-slate-600 dark:text-slate-300">{t('passwordVault.cancel')}</button>
                  <button type="submit" className="px-6 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700">{editingPassword ? t('passwordVault.update') : t('passwordVault.add')}</button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Modal */}
      <AnimatePresence>
        {showDeleteModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => { setShowDeleteModal(false); setDeleteTargetId(null); }}>
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()} className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md p-6">
              <div className="flex flex-col items-center text-center gap-4">
                <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center">
                  <svg className="w-7 h-7 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">{t('passwordVault.deleteTitle')}</h3>
                  <p className="text-sm text-slate-500 mt-1">{t('passwordVault.confirmDelete')}</p>
                </div>
                <div className="flex gap-3 w-full">
                  <button onClick={() => { setShowDeleteModal(false); setDeleteTargetId(null); }}
                    className="flex-1 px-4 py-2.5 border border-slate-300 dark:border-slate-600 rounded-xl text-slate-600 dark:text-slate-300 font-medium">{t('passwordVault.cancelDelete')}</button>
                  <button onClick={confirmDelete} className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-xl font-medium">{t('passwordVault.yesDelete')}</button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Folder Modal */}
      <AnimatePresence>
        {folderModal && (
          <FolderModal
            initial={folderModal === 'new' ? null : folderModal}
            onSave={saveFolder}
            onClose={() => setFolderModal(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default PasswordVault;

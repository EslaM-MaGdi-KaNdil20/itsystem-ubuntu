import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast, Toaster } from 'react-hot-toast';
import { useLang } from '../../contexts/LanguageContext';

const API_URL = `${window.location.protocol}//${window.location.hostname}:3000/api`;

const PasswordVault = () => {
  const { t, lang } = useLang();
  const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
  const [passwords, setPasswords] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingPassword, setEditingPassword] = useState(null);
  const [visiblePasswords, setVisiblePasswords] = useState({});
  const [filterCategory, setFilterCategory] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);

  const [formData, setFormData] = useState({
    title: '',
    username: '',
    password: '',
    url: '',
    category: '',
    service_type: '',
    notes: '',
    tags: ''
  });

  const categories = ['social', 'email', 'banking', 'hosting', 'software', 'vpn', 'other'];

  const fetchPasswords = async () => {
    try {
      const params = new URLSearchParams();
      if (filterCategory) params.append('category', filterCategory);
      
      const response = await fetch(`${API_URL}/password-vault?${params.toString()}`, { credentials: 'include', headers: { 'Content-Type': 'application/json' } });
      const data = await response.json();
      setPasswords(data);
    } catch (error) {
      console.error('Error:', error);
      toast.error(t('passwordVault.loadError'));
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch(`${API_URL}/password-vault/stats`, { credentials: 'include', headers: { 'Content-Type': 'application/json' } });
      const data = await response.json();
      setStats(data);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  useEffect(() => {
    fetchPasswords();
    fetchStats();
  }, [filterCategory]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const url = editingPassword 
        ? `${API_URL}/password-vault/${editingPassword.id}`
        : `${API_URL}/password-vault`;
      
      const method = editingPassword ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        toast.success(editingPassword ? t('passwordVault.passwordUpdated') : t('passwordVault.passwordAdded'));
        setShowAddModal(false);
        setShowEditModal(false);
        resetForm();
        fetchPasswords();
        fetchStats();
      }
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
      }
    } catch (error) {
      toast.error(t('passwordVault.deleteFailed'));
    } finally { setShowDeleteModal(false); setDeleteTargetId(null); }
  };

  const togglePasswordVisibility = async (id) => {
    if (visiblePasswords[id]) {
      // Hide password
      setVisiblePasswords(prev => { const n = { ...prev }; delete n[id]; return n; });
    } else {
      // Reveal password from API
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
    setFormData({ title: '', username: '', password: '', url: '', category: '', service_type: '', notes: '', tags: '' });
    setEditingPassword(null);
  };

  const openEditModal = (item) => {
    setEditingPassword(item);
    setFormData({
      title: item.title || '',
      username: item.username || '',
      password: '',
      url: item.url || '',
      category: item.category || '',
      service_type: item.service_type || '',
      notes: item.notes || '',
      tags: item.tags || ''
    });
    setShowEditModal(true);
  };

  const filteredPasswords = passwords.filter(p => 
    p.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.username?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
    </div>;
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <Toaster position="top-center" />
      
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">{t('passwordVault.title')}</h1>
        <p className="text-gray-600">{t('passwordVault.subtitle')}</p>
      </div>

      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg p-6 text-white">
            <div className="text-sm opacity-90">{t('passwordVault.totalPasswords')}</div>
            <div className="text-3xl font-bold mt-2">{stats.total_passwords}</div>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-gradient-to-r from-yellow-500 to-yellow-600 rounded-lg p-6 text-white">
            <div className="text-sm opacity-90">{t('passwordVault.favorites')}</div>
            <div className="text-3xl font-bold mt-2">{stats.favorite_passwords}</div>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg p-6 text-white">
            <div className="text-sm opacity-90">{t('passwordVault.categories')}</div>
            <div className="text-3xl font-bold mt-2">{stats.total_categories}</div>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-gradient-to-r from-green-500 to-green-600 rounded-lg p-6 text-white">
            <div className="text-sm opacity-90">{t('passwordVault.lastUpdate')}</div>
            <div className="text-lg font-bold mt-2">{stats.last_accessed ? new Date(stats.last_accessed).toLocaleDateString(locale) : '-'}</div>
          </motion.div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-md p-4 mb-6">
        <div className="flex flex-wrap gap-4 items-center justify-between">
          <div className="flex gap-4">
            <input type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder={t('passwordVault.searchPlaceholder')} className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500" />
            <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500">
              <option value="">{t('passwordVault.allCategories')}</option>
              {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
            </select>
          </div>
          <button onClick={() => setShowAddModal(true)} className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700">{t('passwordVault.addPassword')}</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <AnimatePresence>
          {filteredPasswords.map((item) => (
            <motion.div key={item.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="bg-white rounded-lg shadow-md p-4 hover:shadow-lg transition-shadow">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h3 className="font-bold text-lg text-gray-800">{item.title}</h3>
                  <p className="text-sm text-gray-500">{item.category}</p>
                </div>
                <button onClick={() => toggleFavorite(item.id)} className={`text-2xl ${item.is_favorite ? 'text-yellow-500' : 'text-gray-300'}`}>★</button>
              </div>
              
              <div className="space-y-2 mb-4">
                <div className="flex items-center justify-between bg-gray-50 rounded p-2">
                  <span className="text-sm text-gray-600">{t('passwordVault.userLabel')}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm">{item.username}</span>
                    <button onClick={() => copyToClipboard(item.username)} className="text-blue-500 hover:text-blue-700">📋</button>
                  </div>
                </div>
                <div className="flex items-center justify-between bg-gray-50 rounded p-2">
                  <span className="text-sm text-gray-600">{t('passwordVault.passwordLabel')}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm">{visiblePasswords[item.id] || '••••••••'}</span>
                    <button onClick={() => togglePasswordVisibility(item.id)} className="text-blue-500 hover:text-blue-700">{visiblePasswords[item.id] ? '🙈' : '👁️'}</button>
                    <button onClick={() => { if (visiblePasswords[item.id]) copyToClipboard(visiblePasswords[item.id]); else toast.error(t('passwordVault.revealFirst')); }} className="text-blue-500 hover:text-blue-700">📋</button>
                  </div>
                </div>
                {item.url && (
                  <div className="flex items-center justify-between bg-gray-50 rounded p-2">
                    <span className="text-sm text-gray-600">{t('passwordVault.urlLabel')}</span>
                    <a href={item.url} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline text-sm truncate max-w-[150px]">{item.url}</a>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <button onClick={() => openEditModal(item)} className="text-blue-600 hover:text-blue-800 text-sm">{t('passwordVault.edit')}</button>
                <button onClick={() => handleDelete(item.id)} className="text-red-600 hover:text-red-800 text-sm">{t('passwordVault.delete')}</button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {(showAddModal || showEditModal) && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} onClick={(e) => e.stopPropagation()} className="bg-white rounded-lg p-6 max-w-md w-full">
              <h2 className="text-2xl font-bold mb-6">{editingPassword ? t('passwordVault.editTitle') : t('passwordVault.addTitle')}</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">{t('passwordVault.titleLabel')}</label>
                  <input type="text" required value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} className="w-full px-4 py-2 border rounded-lg" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">{t('passwordVault.usernameLabel')}</label>
                  <input type="text" required value={formData.username} onChange={(e) => setFormData({...formData, username: e.target.value})} className="w-full px-4 py-2 border rounded-lg" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">{t('passwordVault.passwordFieldLabel')} {!editingPassword && '*'}</label>
                  <input type="password" required={!editingPassword} value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} className="w-full px-4 py-2 border rounded-lg" placeholder={editingPassword ? t('passwordVault.passwordKeepPlaceholder') : ''} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">{t('passwordVault.urlFieldLabel')}</label>
                  <input type="url" value={formData.url} onChange={(e) => setFormData({...formData, url: e.target.value})} className="w-full px-4 py-2 border rounded-lg" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">{t('passwordVault.categoryLabel')}</label>
                  <select value={formData.category} onChange={(e) => setFormData({...formData, category: e.target.value})} className="w-full px-4 py-2 border rounded-lg">
                    <option value="">{t('passwordVault.selectCategory')}</option>
                    {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">{t('passwordVault.notesLabel')}</label>
                  <textarea value={formData.notes} onChange={(e) => setFormData({...formData, notes: e.target.value})} className="w-full px-4 py-2 border rounded-lg" rows="2" />
                </div>
                <div className="flex justify-end gap-4 mt-6">
                  <button type="button" onClick={() => { setShowAddModal(false); setShowEditModal(false); resetForm(); }} className="px-6 py-2 border rounded-lg">{t('passwordVault.cancel')}</button>
                  <button type="submit" className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">{editingPassword ? t('passwordVault.update') : t('passwordVault.add')}</button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showDeleteModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => { setShowDeleteModal(false); setDeleteTargetId(null); }}>
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }} transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
              <div className="flex flex-col items-center text-center gap-4">
                <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center">
                  <svg className="w-7 h-7 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">{t('passwordVault.deleteTitle')}</h3>
                  <p className="text-sm text-gray-500 mt-1">{t('passwordVault.confirmDelete')}</p>
                </div>
                <div className="flex gap-3 w-full">
                  <button onClick={() => { setShowDeleteModal(false); setDeleteTargetId(null); }}
                    className="flex-1 px-4 py-2.5 border border-gray-300 rounded-xl text-gray-600 hover:bg-gray-50 font-medium">
                    {t('passwordVault.cancelDelete')}
                  </button>
                  <button onClick={confirmDelete}
                    className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-xl hover:bg-red-700 font-medium">
                    {t('passwordVault.yesDelete')}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default PasswordVault;

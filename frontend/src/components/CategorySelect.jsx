import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { useLang } from '../contexts/LanguageContext';

function CategorySelect({ categories, value, onChange, onCategoryAdded }) {
  const { t, lang } = useLang();
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [showAddNew, setShowAddNew] = useState(false);
  const [newCategory, setNewCategory] = useState({ name_ar: '', name_en: '', description_ar: '', description_en: '' });
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  const dropdownRef = useRef(null);

  // Get category display name based on language
  const getCatName = (cat) => lang === 'en' && cat.name_en ? cat.name_en : (cat.name_ar || cat.name || '');

  // Get selected category name
  const selectedCategory = categories.find(c => c.id == value);
  
  // Filter categories based on search
  const filteredCategories = categories.filter(cat => {
    const s = search.toLowerCase();
    return (cat.name_ar || '').toLowerCase().includes(s) || (cat.name_en || '').toLowerCase().includes(s);
  });

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
        setShowAddNew(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleAddCategory = async () => {
    if (!newCategory.name_ar.trim()) {
      toast.error(t('categorySelect.enterName'));
      return;
    }
    
    setLoading(true);
    try {
      const response = await fetch(`${window.location.protocol}//${window.location.hostname}:3000/api/categories`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCategory)
      });
      
      const data = await response.json();
      
      if (data.success) {
        toast.success(t('categorySelect.addedSuccess'));
        onChange(data.data.id); // Select the new category
        setNewCategory({ name_ar: '', name_en: '', description_ar: '', description_en: '' });
        setShowAddNew(false);
        setIsOpen(false);
        if (onCategoryAdded) onCategoryAdded(); // Refresh categories list
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(t('categorySelect.addError'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Input Field */}
      <div 
        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 cursor-pointer flex items-center justify-between hover:border-slate-300 transition-colors"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className={selectedCategory ? 'text-slate-800' : 'text-slate-400'}>
          {selectedCategory ? getCatName(selectedCategory) : t('categorySelect.placeholder')}
        </span>
        <svg className={`w-5 h-5 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
        </svg>
      </div>

      {/* Dropdown */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute z-50 w-full mt-2 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden"
          >
            {/* Search Input */}
            <div className="p-3 border-b border-slate-100">
              <input
                ref={inputRef}
                type="text"
                placeholder={t('categorySelect.searchPlaceholder')}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onClick={(e) => e.stopPropagation()}
              />
            </div>

            {/* Categories List */}
            <div className="max-h-48 overflow-y-auto">
              {/* Clear Selection Option */}
              <div
                className="px-4 py-2.5 hover:bg-slate-50 cursor-pointer text-slate-400 text-sm flex items-center"
                onClick={() => {
                  onChange('');
                  setIsOpen(false);
                }}
              >
                <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
                {t('categorySelect.noCategory')}
              </div>
              
              {filteredCategories.length === 0 ? (
                <div className="px-4 py-3 text-slate-400 text-sm text-center">
                  {t('categorySelect.noMatch')}
                </div>
              ) : (
                filteredCategories.map(cat => (
                  <div
                    key={cat.id}
                    className={`px-4 py-2.5 hover:bg-blue-50 cursor-pointer flex items-center justify-between transition-colors ${
                      value == cat.id ? 'bg-blue-50 text-blue-600' : 'text-slate-700'
                    }`}
                    onClick={() => {
                      onChange(cat.id);
                      setIsOpen(false);
                      setSearch('');
                    }}
                  >
                    <span className="font-medium">{getCatName(cat)}</span>
                    {value == cat.id && (
                      <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Add New Category Section */}
            <div className="border-t border-slate-100">
              {!showAddNew ? (
                <button
                  type="button"
                  className="w-full px-4 py-3 text-blue-600 hover:bg-blue-50 text-sm font-medium flex items-center justify-center transition-colors"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowAddNew(true);
                  }}
                >
                  <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                  </svg>
                  {t('categorySelect.addNew')}
                </button>
              ) : (
                <div className="p-3 space-y-3 bg-slate-50" onClick={(e) => e.stopPropagation()}>
                  <input
                    type="text"
                    placeholder={t('categorySelect.newCategoryNameAr')}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    value={newCategory.name_ar}
                    onChange={(e) => setNewCategory({ ...newCategory, name_ar: e.target.value })}
                  />
                  <input
                    type="text"
                    dir="ltr"
                    placeholder={t('categorySelect.newCategoryNameEn')}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    value={newCategory.name_en}
                    onChange={(e) => setNewCategory({ ...newCategory, name_en: e.target.value })}
                  />
                  <textarea
                    placeholder={t('categorySelect.descOptionalAr')}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
                    rows="2"
                    value={newCategory.description_ar}
                    onChange={(e) => setNewCategory({ ...newCategory, description_ar: e.target.value })}
                  ></textarea>
                  <textarea
                    dir="ltr"
                    placeholder={t('categorySelect.descOptionalEn')}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
                    rows="2"
                    value={newCategory.description_en}
                    onChange={(e) => setNewCategory({ ...newCategory, description_en: e.target.value })}
                  ></textarea>
                  <div className="flex space-x-2 space-x-reverse">
                    <button
                      type="button"
                      className="flex-1 px-3 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-sm font-medium transition-colors"
                      onClick={() => {
                        setShowAddNew(false);
                        setNewCategory({ name_ar: '', name_en: '', description_ar: '', description_en: '' });
                      }}
                    >
                      {t('categorySelect.cancelBtn')}
                    </button>
                    <button
                      type="button"
                      className="flex-1 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                      onClick={handleAddCategory}
                      disabled={loading}
                    >
                      {loading ? t('categorySelect.adding') : t('categorySelect.addBtn')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default CategorySelect;

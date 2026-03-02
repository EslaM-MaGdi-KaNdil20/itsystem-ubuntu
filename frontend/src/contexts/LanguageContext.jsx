import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import ar from '../locales/ar';
import en from '../locales/en';

const LanguageContext = createContext();

const languages = { ar, en };
const RTL_LANGS = ['ar'];

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    return localStorage.getItem('lang') || 'ar';
  });

  useEffect(() => {
    localStorage.setItem('lang', lang);
    const dir = RTL_LANGS.includes(lang) ? 'rtl' : 'ltr';
    document.documentElement.setAttribute('dir', dir);
    document.documentElement.setAttribute('lang', lang);
  }, [lang]);

  const t = useCallback((key, fallback) => {
    const keys = key.split('.');
    let value = languages[lang];
    for (const k of keys) {
      value = value?.[k];
      if (value === undefined) break;
    }
    if (value !== undefined) return value;
    // Fallback to Arabic
    let arValue = languages.ar;
    for (const k of keys) {
      arValue = arValue?.[k];
      if (arValue === undefined) break;
    }
    return arValue ?? fallback ?? key;
  }, [lang]);

  const toggleLang = () => setLang(prev => prev === 'ar' ? 'en' : 'ar');
  const isRTL = RTL_LANGS.includes(lang);

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, toggleLang, isRTL }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLang() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLang must be used within LanguageProvider');
  return context;
}

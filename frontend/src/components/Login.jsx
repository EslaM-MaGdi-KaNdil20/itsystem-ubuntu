import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { useTheme } from '../contexts/ThemeContext';
import { useLang } from '../contexts/LanguageContext';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [checkingSetup, setCheckingSetup] = useState(true);
  const navigate = useNavigate();
  const { darkMode } = useTheme();
  const { t, lang, toggleLang } = useLang();

  useEffect(() => {
    const user = localStorage.getItem('user');
    if (user) {
      navigate('/dashboard');
      return;
    }
    // Check if system needs initial setup
    fetch(`${window.location.protocol}//${window.location.hostname}:3000/api/auth/check-setup`, { credentials: 'include' })
      .then(r => r.json())
      .then(data => {
        if (data.needsSetup) {
          navigate('/setup');
        } else {
          setCheckingSetup(false);
        }
      })
      .catch(() => setCheckingSetup(false));
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    console.log('🔐 Attempting login...');

    try {
      console.log('📡 Sending login request to:', `${window.location.protocol}//${window.location.hostname}:3000/api/auth/login`);
      const response = await fetch(`${window.location.protocol}//${window.location.hostname}:3000/api/auth/login`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      console.log('✅ Response received:', response.status);
      const data = await response.json();
      console.log('📦 Response data:', data);

      if (data.success) {
        localStorage.setItem('user', JSON.stringify(data.user));
        
        // Check if user must change password on first login
        if (data.user.force_password_change) {
          toast.success(t('auth.must_change_password'));
          navigate('/force-change-password');
        } else {
          toast.success(t('auth.login_success'));
          navigate('/dashboard');
        }
      } else {
        if (data.errorType === 'USER_NOT_FOUND') {
          toast.error(t('auth.email_not_found'));
        } else if (data.errorType === 'WRONG_PASSWORD') {
          toast.error(t('auth.wrong_password'));
        } else {
          toast.error(data.message || t('auth.login_error'));
        }
      }
    } catch (error) {
      console.error('❌ Login error:', error);
      toast.error(t('auth.server_error'));
    } finally {
      console.log('✅ Login process finished');
      setLoading(false);
    }
  };

  if (checkingSetup) {
    return <div className={`min-h-screen flex items-center justify-center ${darkMode ? 'bg-slate-900' : 'bg-slate-50'}`}>
      <div className="animate-spin h-8 w-8 border-4 border-indigo-500 border-t-transparent rounded-full"></div>
    </div>;
  }

  return (
    <div className={`min-h-screen flex items-center justify-center p-4 relative overflow-hidden ${darkMode ? 'bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900' : 'bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50'}`} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      {/* Language Toggle */}
      <button onClick={toggleLang}
        className={`absolute top-4 ${lang === 'ar' ? 'left-4' : 'right-4'} z-20 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${darkMode ? 'bg-slate-700 text-slate-200 hover:bg-slate-600' : 'bg-white/80 text-slate-600 hover:bg-white'} backdrop-blur-sm border ${darkMode ? 'border-slate-600' : 'border-slate-200'}`}>
        {lang === 'ar' ? 'EN' : 'عربي'}
      </button>

      {/* Animated Background Blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            rotate: [0, 90, 0],
            borderRadius: ["30%", "50%", "30%"],
          }}
          transition={{ duration: 20, repeat: Infinity }}
          className={`absolute top-0 left-0 w-96 h-96 blur-3xl ${darkMode ? 'bg-gradient-to-br from-blue-500/10 to-cyan-500/10' : 'bg-gradient-to-br from-blue-300/20 to-cyan-300/20'}`}
        />
        <motion.div
          animate={{
            scale: [1, 1.3, 1],
            rotate: [0, -90, 0],
            borderRadius: ["40%", "60%", "40%"],
          }}
          transition={{ duration: 25, repeat: Infinity }}
          className={`absolute bottom-0 right-0 w-96 h-96 blur-3xl ${darkMode ? 'bg-gradient-to-br from-purple-500/10 to-pink-500/10' : 'bg-gradient-to-br from-purple-300/20 to-pink-300/20'}`}
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md relative z-10"
      >
        <div className={`backdrop-blur-xl rounded-3xl border p-8 shadow-2xl ${darkMode ? 'bg-slate-800/95 border-slate-700/50 shadow-slate-900/50' : 'bg-white/95 border-slate-200/50 shadow-slate-300/50'}`}>
          {/* Logo */}
          <div className="flex justify-center mb-8">
            <div className="w-20 h-20 bg-gradient-to-tr from-blue-600 to-cyan-500 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/30">
              <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
              </svg>
            </div>
          </div>

          {/* Title */}
          <div className="text-center mb-8">
            <h1 className={`text-3xl font-bold mb-2 ${darkMode ? 'text-white' : 'text-slate-900'}`}>{t('auth.welcome')}</h1>
            <p className={darkMode ? 'text-slate-400' : 'text-slate-600'}>{t('auth.subtitle')}</p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>{t('auth.email_or_username')}</label>
              <input
                type="text"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`w-full border-2 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all ${darkMode ? 'bg-slate-700 border-slate-600 text-white placeholder-slate-400' : 'bg-white border-slate-200 text-slate-900'}`}
                placeholder={t('auth.email_placeholder')}
                dir="ltr"
              />
            </div>

            <div>
              <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>{t('auth.password')}</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full border-2 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all ${darkMode ? 'bg-slate-700 border-slate-600 text-white placeholder-slate-400' : 'bg-white border-slate-200 text-slate-900'}`}
                placeholder="••••••••"
                dir="ltr"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-blue-600 to-cyan-500 text-white py-3.5 rounded-xl font-bold hover:shadow-lg hover:shadow-blue-500/40 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-[1.02] active:scale-[0.98]"
            >
              {loading ? (
                <span className="flex items-center justify-center space-x-2 space-x-reverse">
                  <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>{t('auth.logging_in')}</span>
                </span>
              ) : (
                t('auth.login_btn')
              )}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}

export default Login;

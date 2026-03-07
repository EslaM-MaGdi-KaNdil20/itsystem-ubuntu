import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { useTheme } from '../contexts/ThemeContext';
import { useLang } from '../contexts/LanguageContext';
import { FiUser, FiLock, FiMonitor, FiDatabase, FiShield, FiSettings } from 'react-icons/fi';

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

    try {
      const response = await fetch(`${window.location.protocol}//${window.location.hostname}:3000/api/auth/login`, {
        method: 'POST',
        credentials: 'include', // this ensures the HTTP-only cookie is saved/sent
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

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
      setLoading(false);
    }
  };

  if (checkingSetup) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${darkMode ? 'bg-slate-900' : 'bg-slate-50'}`}>
        <div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex ${darkMode ? 'bg-slate-900' : 'bg-slate-50'}`} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      {/* Left/Brand Side (Hidden on Mobile) */}
      <div className={`hidden lg:flex w-5/12 p-12 flex-col justify-between relative overflow-hidden ${darkMode ? 'bg-slate-900 border-r border-slate-800' : 'bg-white border-r border-slate-200'} shadow-2xl`}>
        {/* Animated Background Gradients */}
        <div className="absolute inset-0 pointer-events-none">
          <motion.div animate={{ scale: [1, 1.2, 1], rotate: [0, 90, 0] }} transition={{ duration: 25, repeat: Infinity }} className={`absolute -top-20 -left-20 w-96 h-96 blur-[100px] rounded-full ${darkMode ? 'bg-blue-600/20' : 'bg-blue-400/20'}`} />
          <motion.div animate={{ scale: [1, 1.3, 1], rotate: [0, -90, 0] }} transition={{ duration: 30, repeat: Infinity }} className={`absolute bottom-10 -right-20 w-96 h-96 blur-[100px] rounded-full ${darkMode ? 'bg-cyan-600/20' : 'bg-cyan-400/20'}`} />
        </div>

        <div className="relative z-10">
          <div className="w-16 h-16 bg-gradient-to-tr from-blue-600 to-cyan-500 rounded-2xl flex items-center justify-center shadow-xl shadow-blue-500/30 mb-8">
            <FiSettings className="w-8 h-8 text-white animate-spin-slow" />
          </div>
          <h1 className={`text-5xl font-extrabold mb-6 leading-tight ${darkMode ? 'text-white' : 'text-slate-900'}`}>
            {lang === 'ar' ? 'أهلاً بك مجدداً في' : 'Welcome back to'}<br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-500 to-cyan-500">IT Management</span>
          </h1>
          <p className={`text-lg max-w-md ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
            {lang === 'ar' 
              ? 'الوصول إلى لوحة التحكم الخاصة بك للتحكم في الخوادم والأجهزة والمزيد.' 
              : 'Access your secure dashboard to manage your infrastructure and workflows.'}
          </p>
        </div>

        {/* Floating Modules Display */}
        <div className="relative h-64 z-10 mt-12 w-full">
          {[
            { icon: FiMonitor, text: lang === 'ar' ? 'الأصول' : 'Assets', x: '10%', y: '10%', delay: 0 },
            { icon: FiDatabase, text: lang === 'ar' ? 'الخوادم' : 'Servers', x: '60%', y: '30%', delay: 0.2 },
            { icon: FiShield, text: lang === 'ar' ? 'الأمان' : 'Security', x: '30%', y: '60%', delay: 0.4 },
          ].map((item, i) => (
            <motion.div
              key={i}
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: item.delay, duration: 0.8, type: 'spring' }}
              className={`absolute p-4 rounded-2xl flex items-center gap-4 shadow-xl backdrop-blur-md border ${darkMode ? 'bg-slate-800/80 border-slate-700 text-white' : 'bg-white/80 border-slate-100 text-slate-800'}`}
              style={{ left: item.x, top: item.y }}
            >
              <div className={`p-3 rounded-xl ${darkMode ? 'bg-slate-700' : 'bg-blue-50'}`}>
                <item.icon className={darkMode ? 'text-cyan-400' : 'text-blue-600'} size={24} />
              </div>
              <span className="font-bold">{item.text}</span>
            </motion.div>
          ))}
        </div>
        
        <div className="relative z-10 flex items-center justify-between mt-auto pt-8">
          <span className="text-sm font-medium opacity-50">version 1.0.0</span>
        </div>
      </div>

      {/* Right/Form Side */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-12 relative overflow-hidden">
        {/* Language Toggle */}
        <button onClick={toggleLang}
          className={`absolute top-6 ${lang === 'ar' ? 'left-6' : 'right-6'} z-20 px-4 py-2 rounded-xl text-sm font-bold transition-all shadow-sm ${darkMode ? 'bg-slate-800 text-slate-200 hover:bg-slate-700 border border-slate-700' : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'}`}>
          {lang === 'ar' ? 'English' : 'عربي'}
        </button>

        {/* Mobile Background Blobs */}
        <div className="lg:hidden absolute inset-0 pointer-events-none z-0">
          <div className={`absolute top-0 right-0 w-64 h-64 blur-[80px] rounded-full opacity-30 ${darkMode ? 'bg-blue-600' : 'bg-blue-300'}`} />
          <div className={`absolute bottom-0 left-0 w-64 h-64 blur-[80px] rounded-full opacity-30 ${darkMode ? 'bg-cyan-600' : 'bg-cyan-300'}`} />
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md relative z-10"
        >
          {/* Header Mobile Only */}
          <div className="lg:hidden text-center mb-10">
            <div className="w-16 h-16 mx-auto bg-gradient-to-tr from-blue-600 to-cyan-500 rounded-2xl flex items-center justify-center shadow-xl shadow-blue-500/30 mb-4">
              <FiSettings className="w-8 h-8 text-white mt-1" />
            </div>
            <h1 className={`text-3xl font-bold mb-2 ${darkMode ? 'text-white' : 'text-slate-900'}`}>{t('auth.welcome')}</h1>
            <p className={darkMode ? 'text-slate-400' : 'text-slate-600'}>{t('auth.subtitle')}</p>
          </div>

          <div className="mb-10 text-center lg:text-left hidden lg:block">
            <h2 className={`text-3xl font-bold mb-3 ${darkMode ? 'text-white' : 'text-slate-800'}`}>
              {t('auth.welcome')}
            </h2>
            <p className={`text-lg ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              {t('auth.subtitle')}
            </p>
          </div>

          <div className={`rounded-3xl p-8 backdrop-blur-xl border ${darkMode ? 'bg-slate-900/60 border-slate-700/50 shadow-2xl shadow-black/50' : 'bg-white/80 border-white shadow-xl shadow-slate-200/50'}`}>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className={`block text-sm font-semibold mb-2 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                  {t('auth.email_or_username')}
                </label>
                <div className="relative group">
                  <div className={`absolute inset-y-0 ${lang === 'ar' ? 'right-0 pr-4' : 'left-0 pl-4'} flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-500 transition-colors`}>
                    <FiUser size={20} />
                  </div>
                  <input
                    type="text"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`w-full border-2 rounded-xl py-3.5 ${lang === 'ar' ? 'pr-12 pl-4' : 'pl-12 pr-4'} focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 outline-none transition-all font-medium ${darkMode ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'}`}
                    placeholder={t('auth.email_placeholder')}
                    dir="ltr"
                  />
                </div>
              </div>

              <div>
                <label className={`block text-sm font-semibold mb-2 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                  {t('auth.password')}
                </label>
                <div className="relative group">
                  <div className={`absolute inset-y-0 ${lang === 'ar' ? 'right-0 pr-4' : 'left-0 pl-4'} flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-500 transition-colors`}>
                    <FiLock size={20} />
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`w-full border-2 rounded-xl py-3.5 ${lang === 'ar' ? 'pr-12 pl-4' : 'pl-12 pr-4'} focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 outline-none transition-all font-medium ${darkMode ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'}`}
                    placeholder="••••••••"
                    dir="ltr"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-blue-600 to-cyan-500 text-white py-4 rounded-xl font-bold text-lg hover:shadow-lg hover:shadow-blue-500/40 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed transform hover:-translate-y-0.5 active:translate-y-0"
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      {t('auth.logging_in')}
                    </span>
                  ) : (
                    t('auth.login_btn')
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Secure Note */}
          <div className="mt-8 text-center flex items-center justify-center gap-2 opacity-70">
            <FiShield className={darkMode ? 'text-slate-400' : 'text-slate-500'} />
            <span className={`text-sm ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              {lang === 'ar' ? 'الوصول محمي ومراقب' : 'Access is secure and monitored'}
            </span>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export default Login;

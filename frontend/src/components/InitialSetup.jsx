import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { useTheme } from '../contexts/ThemeContext';
import { useLang } from '../contexts/LanguageContext';
import { FiUser, FiMail, FiLock, FiCheckCircle, FiShield, FiArrowRight, FiArrowLeft, FiMonitor, FiDatabase, FiSettings } from 'react-icons/fi';

function InitialSetup() {
  const [form, setForm] = useState({ username: '', email: '', full_name: '', password: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [checking, setChecking] = useState(true);
  const navigate = useNavigate();
  const { darkMode } = useTheme();
  const { t, lang } = useLang();

  // Guard: redirect to login if system already has an admin
  useEffect(() => {
    fetch(`${window.location.protocol}//${window.location.hostname}:3000/api/auth/check-setup`, { credentials: 'include' })
      .then(r => r.json())
      .then(data => {
        if (!data.needsSetup) {
          navigate('/login', { replace: true });
        } else {
          setChecking(false);
        }
      })
      .catch(() => setChecking(false));
  }, [navigate]);

  if (checking) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${darkMode ? 'bg-slate-900' : 'bg-slate-50'}`}>
        <div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  const handleChange = (field) => (e) => setForm(prev => ({ ...prev, [field]: e.target.value }));

  const nextStep = () => {
    if (step === 1) {
      if (!form.full_name.trim()) {
        toast.error(t('setup.full_name') + ' ' + t('setup.username_required').split(' ')[1]); // fallback requirement
        return;
      }
      if (!form.email.trim() || !/\S+@\S+\.\S+/.test(form.email)) {
        toast.error(t('setup.email_invalid'));
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (!form.username.trim()) {
        toast.error(t('setup.username_required'));
        return;
      }
      if (form.password.length < 6) {
        toast.error(t('setup.password_min'));
        return;
      }
      if (form.password !== form.confirmPassword) {
        toast.error(t('setup.passwords_mismatch'));
        return;
      }
      setStep(3);
    }
  };

  const prevStep = () => {
    if (step > 1) setStep(step - 1);
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${window.location.protocol}//${window.location.hostname}:3000/api/auth/initial-setup`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: form.username.trim(),
          email: form.email.trim(),
          full_name: form.full_name.trim() || form.username.trim(),
          password: form.password,
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success(t('setup.success'));
        setTimeout(() => navigate('/login'), 1500);
      } else {
        toast.error(data.error || t('setup.error'));
        setStep(2); // Go back to check inputs
      }
    } catch {
      toast.error(t('setup.server_error'));
    } finally {
      setLoading(false);
    }
  };

  // Helper for step indicators
  const StepIndicator = ({ num, label, icon: Icon }) => (
    <div className={`flex flex-col items-center gap-2 relative z-10 ${step >= num ? (darkMode ? 'text-blue-400' : 'text-blue-600') : (darkMode ? 'text-slate-600' : 'text-slate-400')}`}>
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-500 shadow-lg
        ${step >= num 
          ? 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-blue-500/30 font-bold scale-110' 
          : (darkMode ? 'bg-slate-800' : 'bg-white')}`}
      >
        <Icon size={20} className={step >= num ? 'text-white' : ''} />
      </div>
      <span className="text-xs font-semibold tracking-wider uppercase opacity-80">{label}</span>
    </div>
  );

  return (
    <div className={`min-h-screen flex ${darkMode ? 'bg-slate-900' : 'bg-slate-50'}`} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      {/* Left/Brand Side (Hidden on Mobile) */}
      <div className={`hidden lg:flex w-5/12 p-12 flex-col justify-between relative overflow-hidden ${darkMode ? 'bg-slate-900 border-r border-slate-800' : 'bg-white border-r border-slate-200'} shadow-2xl`}>
        {/* Animated Background */}
        <div className="absolute inset-0 pointer-events-none">
          <motion.div animate={{ scale: [1, 1.2, 1], rotate: [0, 90, 0] }} transition={{ duration: 25, repeat: Infinity }} className={`absolute -top-20 -left-20 w-96 h-96 blur-[100px] rounded-full ${darkMode ? 'bg-blue-600/20' : 'bg-blue-400/20'}`} />
          <motion.div animate={{ scale: [1, 1.3, 1], rotate: [0, -90, 0] }} transition={{ duration: 30, repeat: Infinity }} className={`absolute bottom-10 -right-20 w-96 h-96 blur-[100px] rounded-full ${darkMode ? 'bg-indigo-600/20' : 'bg-indigo-400/20'}`} />
        </div>

        <div className="relative z-10">
          <div className="w-16 h-16 bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-2xl flex items-center justify-center shadow-xl shadow-blue-500/30 mb-8">
            <FiSettings className="w-8 h-8 text-white animate-spin-slow" />
          </div>
          <h1 className={`text-5xl font-extrabold mb-6 leading-tight ${darkMode ? 'text-white' : 'text-slate-900'}`}>
            {lang === 'ar' ? 'أهلاً بك في' : 'Welcome to'}<br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-500 to-indigo-600">IT Management</span><br/>
            {lang === 'ar' ? 'الخاص بك' : 'Workspace'}
          </h1>
          <p className={`text-lg max-w-md ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
            {lang === 'ar' 
              ? 'قم بإعداد حساب الإدارة الرئيسي الخاص بك للتحكم الكامل في الخوادم، المستخدمين، الأجهزة، والمزيد من مكان واحد.' 
              : 'Setup your primary administrator account to get full control over your servers, users, devices, and more from one place.'}
          </p>
        </div>

        {/* Feature Cards Floating */}
        <div className="relative h-64 z-10 mt-12 w-full">
          {[
            { icon: FiMonitor, text: 'Assets', x: '10%', y: '10%', delay: 0 },
            { icon: FiDatabase, text: 'Servers', x: '60%', y: '30%', delay: 0.2 },
            { icon: FiShield, text: 'Security', x: '30%', y: '60%', delay: 0.4 },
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
                <item.icon className={darkMode ? 'text-blue-400' : 'text-blue-600'} size={24} />
              </div>
              <span className="font-bold">{item.text}</span>
            </motion.div>
          ))}
        </div>
        
        <div className="relative z-10 text-sm font-medium opacity-50">
          version 1.0.0
        </div>
      </div>

      {/* Right/Form Side */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-12 relative overflow-hidden">
        {/* Background blobs for mobile */}
        <div className="lg:hidden absolute inset-0 pointer-events-none">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-slate-900 dark:to-slate-800 opacity-50 z-[-1]" />
        </div>

        <div className="w-full max-w-xl relative z-10">
          {/* Header Mobile Only */}
          <div className="lg:hidden text-center mb-10">
            <div className="w-16 h-16 mx-auto bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-2xl flex items-center justify-center shadow-xl shadow-blue-500/30 mb-4">
               <FiSettings className="w-8 h-8 text-white mt-1" />
            </div>
            <h1 className={`text-3xl font-bold mb-2 ${darkMode ? 'text-white' : 'text-slate-900'}`}>{t('setup.title')}</h1>
            <p className={darkMode ? 'text-slate-400' : 'text-slate-600'}>{t('setup.subtitle')}</p>
          </div>

          <div className="mb-12">
            <h2 className={`text-3xl font-bold mb-3 ${darkMode ? 'text-white' : 'text-slate-800'} hidden lg:block`}>
              {t('setup.title')}
            </h2>
            <p className={`text-lg hidden lg:block ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              {t('setup.subtitle')}
            </p>
          </div>

          {/* Stepper */}
          <div className="mb-12 relative">
            <div className={`absolute top-6 left-12 right-12 h-1 rounded ${darkMode ? 'bg-slate-800' : 'bg-slate-200'}`}>
              <motion.div 
                className="h-full bg-gradient-to-r from-blue-500 to-indigo-600" 
                initial={{ width: '0%' }}
                animate={{ width: step === 1 ? '0%' : step === 2 ? '50%' : '100%' }}
                transition={{ duration: 0.5 }}
              />
            </div>
            <div className="flex justify-between relative px-2">
              <StepIndicator num={1} label={lang === 'ar' ? 'البيانات' : 'Profile'} icon={FiUser} />
              <StepIndicator num={2} label={lang === 'ar' ? 'الأمان' : 'Security'} icon={FiShield} />
              <StepIndicator num={3} label={lang === 'ar' ? 'تأكيد' : 'Complete'} icon={FiCheckCircle} />
            </div>
          </div>

          {/* Form Area */}
          <div className={`rounded-3xl p-8 backdrop-blur-xl border ${darkMode ? 'bg-slate-900/50 border-slate-700/50 shadow-2xl shadow-black/50' : 'bg-white/80 border-white shadow-xl shadow-slate-200/50'}`}>
            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: lang === 'ar' ? -50 : 50 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: lang === 'ar' ? 50 : -50 }}
                  className="space-y-6"
                >
                  <div>
                    <label className={`block text-sm font-semibold mb-2 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                      {t('setup.full_name')}
                    </label>
                    <div className="relative">
                      <FiUser className={`absolute top-3.5 ${lang === 'ar' ? 'right-4' : 'left-4'} w-5 h-5 ${darkMode ? 'text-slate-500' : 'text-slate-400'}`} />
                      <input
                        type="text"
                        value={form.full_name}
                        onChange={handleChange('full_name')}
                        className={`w-full border-2 rounded-xl py-3 ${lang === 'ar' ? 'pr-12 pl-4' : 'pl-12 pr-4'} focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all font-medium ${darkMode ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'}`}
                        placeholder={t('setup.full_name_placeholder')}
                      />
                    </div>
                  </div>
                  <div>
                    <label className={`block text-sm font-semibold mb-2 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                      {t('setup.email')} <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <FiMail className={`absolute top-3.5 ${lang === 'ar' ? 'right-4' : 'left-4'} w-5 h-5 ${darkMode ? 'text-slate-500' : 'text-slate-400'}`} />
                      <input
                        type="email"
                        required
                        value={form.email}
                        onChange={handleChange('email')}
                        className={`w-full border-2 rounded-xl py-3 ${lang === 'ar' ? 'pr-12 pl-4' : 'pl-12 pr-4'} focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all font-medium ${darkMode ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'}`}
                        placeholder="admin@company.com"
                        dir="ltr"
                      />
                    </div>
                  </div>
                </motion.div>
              )}

              {step === 2 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, x: lang === 'ar' ? -50 : 50 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: lang === 'ar' ? 50 : -50 }}
                  className="space-y-6"
                >
                  <div>
                    <label className={`block text-sm font-semibold mb-2 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                      {t('setup.username')} <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <FiUser className={`absolute top-3.5 ${lang === 'ar' ? 'right-4' : 'left-4'} w-5 h-5 ${darkMode ? 'text-slate-500' : 'text-slate-400'}`} />
                      <input
                        type="text"
                        required
                        value={form.username}
                        onChange={handleChange('username')}
                        className={`w-full border-2 rounded-xl py-3 ${lang === 'ar' ? 'pr-12 pl-4' : 'pl-12 pr-4'} focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all font-medium ${darkMode ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'}`}
                        placeholder={t('setup.username_placeholder')}
                        dir="ltr"
                      />
                    </div>
                  </div>
                  <div>
                    <label className={`block text-sm font-semibold mb-2 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                      {t('setup.password')} <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <FiLock className={`absolute top-3.5 ${lang === 'ar' ? 'right-4' : 'left-4'} w-5 h-5 ${darkMode ? 'text-slate-500' : 'text-slate-400'}`} />
                      <input
                        type="password"
                        required
                        value={form.password}
                        onChange={handleChange('password')}
                        className={`w-full border-2 rounded-xl py-3 ${lang === 'ar' ? 'pr-12 pl-4' : 'pl-12 pr-4'} focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all font-medium ${darkMode ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'}`}
                        placeholder="••••••••"
                        dir="ltr"
                        minLength={6}
                      />
                    </div>
                  </div>
                  <div>
                    <label className={`block text-sm font-semibold mb-2 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                      {t('setup.confirm_password')} <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <FiLock className={`absolute top-3.5 ${lang === 'ar' ? 'right-4' : 'left-4'} w-5 h-5 ${darkMode ? 'text-slate-500' : 'text-slate-400'}`} />
                      <input
                        type="password"
                        required
                        value={form.confirmPassword}
                        onChange={handleChange('confirmPassword')}
                        className={`w-full border-2 rounded-xl py-3 ${lang === 'ar' ? 'pr-12 pl-4' : 'pl-12 pr-4'} focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all font-medium ${darkMode ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'}`}
                        placeholder="••••••••"
                        dir="ltr"
                        minLength={6}
                      />
                    </div>
                  </div>
                </motion.div>
              )}

              {step === 3 && (
                <motion.div
                  key="step3"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-center py-6"
                >
                  <div className="w-24 h-24 mx-auto bg-green-100/10 rounded-full flex items-center justify-center mb-6">
                    <FiCheckCircle className="w-16 h-16 text-green-500" />
                  </div>
                  <h3 className={`text-2xl font-bold mb-2 ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                    {lang === 'ar' ? 'كل شيء جاهز للبدء' : 'All Set to Launch'}
                  </h3>
                  <p className={`mb-8 ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    {lang === 'ar' 
                      ? 'لقد قمنا بتجهيز حساب المشرف الخاص بك. اضغط على الزر أدناه لإكمال التثبيت والبدء.' 
                      : 'Your admin profile is ready. Click below to complete the setup and log in.'}
                  </p>
                  
                  <div className={`p-4 rounded-xl text-left border ${darkMode ? 'bg-slate-800/80 border-slate-700' : 'bg-blue-50 border-blue-100'} inline-block min-w-[280px]`}>
                    <div className="flex items-center gap-3 mb-2">
                       <span className="text-blue-500 opacity-80"><FiUser /></span>
                       <span className={`font-semibold ${darkMode ? 'text-white' : 'text-slate-800'}`}>{form.username}</span>
                    </div>
                    <div className="flex items-center gap-3">
                       <span className="text-blue-500 opacity-80"><FiMail /></span>
                       <span className={`font-semibold ${darkMode ? 'text-white' : 'text-slate-800'}`}>{form.email}</span>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Navigation Buttons */}
            <div className="mt-10 flex justify-between gap-4">
              {step > 1 && (
                <button
                  type="button"
                  onClick={prevStep}
                  disabled={loading}
                  className={`flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-bold transition-all ${darkMode ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                >
                  {lang === 'ar' ? <FiArrowRight /> : <FiArrowLeft />}
                  {lang === 'ar' ? 'السابق' : 'Back'}
                </button>
              )}
              
              <button
                type="button"
                onClick={step === 3 ? handleSubmit : nextStep}
                disabled={loading}
                className={`flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3.5 rounded-xl font-bold hover:shadow-lg hover:shadow-blue-500/40 transition-all duration-300 disabled:opacity-50 transform hover:scale-[1.02] active:scale-[0.98] ${step === 1 ? 'w-full' : ''}`}
              >
                {loading ? (
                   <span className="flex items-center gap-2">
                     <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                       <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                       <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                     </svg>
                     {t('setup.saving')}
                   </span>
                ) : (
                  <>
                    {step === 3 ? t('setup.submit') : (lang === 'ar' ? 'التالي' : 'Next')}
                    {step < 3 && (lang === 'ar' ? <FiArrowLeft /> : <FiArrowRight />)}
                  </>
                )}
              </button>
            </div>
          </div>
          
          <div className="mt-8 text-center opacity-60 flex items-center justify-center gap-2">
            <FiShield className={darkMode ? 'text-slate-400' : 'text-slate-500'} />
            <span className={`text-sm ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              {lang === 'ar' ? 'البيانات محمية بتشفير AES-256' : 'Data is protected with AES-256 encryption'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default InitialSetup;

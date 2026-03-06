// Sentry must be imported first
import './sentry'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import * as Sentry from '@sentry/react'
import './index.css'
import App from './App.jsx'
import { ThemeProvider } from './contexts/ThemeContext'
import { LanguageProvider } from './contexts/LanguageContext'
import QueryProvider from './QueryProvider'

const FallbackComponent = () => (
  <div style={{ padding: '2rem', textAlign: 'center', fontFamily: 'sans-serif' }}>
    <h1>حدث خطأ غير متوقع</h1>
    <p>يرجى تحديث الصفحة أو المحاولة لاحقاً</p>
    <button onClick={() => window.location.reload()} style={{ padding: '0.5rem 1rem', cursor: 'pointer' }}>
      تحديث الصفحة
    </button>
  </div>
)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Sentry.ErrorBoundary fallback={FallbackComponent}>
      <ThemeProvider>
        <LanguageProvider>
          <QueryProvider>
            <App />
          </QueryProvider>
        </LanguageProvider>
      </ThemeProvider>
    </Sentry.ErrorBoundary>
  </StrictMode>,
)

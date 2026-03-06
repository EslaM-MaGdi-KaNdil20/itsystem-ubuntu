import React from 'react';
import { useLang } from '../contexts/LanguageContext';

class ErrorBoundaryInner extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return this.props.fallback
        ? this.props.fallback({ error: this.state.error, resetError: this.handleReset })
        : (
          <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-6">
            <div className="text-center max-w-md">
              <div className="text-6xl mb-4">⚠️</div>
              <h2 className="text-xl font-bold text-gray-800 dark:text-gray-200 mb-2">
                {this.props.t?.crash_title || 'Something went wrong'}
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                {this.props.t?.crash_message || 'An unexpected error occurred. Please try refreshing.'}
              </p>
              <div className="space-x-3 space-x-reverse">
                <button
                  onClick={() => window.location.reload()}
                  className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                >
                  {this.props.t?.crash_reload || 'Reload Page'}
                </button>
                <button
                  onClick={this.handleReset}
                  className="px-5 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition"
                >
                  {this.props.t?.crash_retry || 'Try Again'}
                </button>
              </div>
            </div>
          </div>
        );
    }

    return this.props.children;
  }
}

// Wrapper to pass translations via hook
export default function ErrorBoundary({ children, fallback }) {
  const { t } = useLang();
  return (
    <ErrorBoundaryInner t={t} fallback={fallback}>
      {children}
    </ErrorBoundaryInner>
  );
}

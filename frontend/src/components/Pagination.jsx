import { useLang } from '../contexts/LanguageContext';

/**
 * Shared pagination bar.
 * Props:
 *   page        – current page (1-based)
 *   totalPages  – total number of pages
 *   totalCount  – total number of items
 *   onPageChange(newPage) – callback
 */
export default function Pagination({ page, totalPages, totalCount, onPageChange }) {
  const { lang } = useLang();

  if (!totalPages || totalPages <= 1) return null;

  const pageLabel = lang === 'ar'
    ? `صفحة ${page} من ${totalPages} (${(totalCount ?? 0).toLocaleString()} سجل)`
    : `Page ${page} of ${totalPages} (${(totalCount ?? 0).toLocaleString()} records)`;

  return (
    <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100">
      <div className="text-sm text-gray-500">
        {pageLabel}
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page === 1}
          className="p-2 rounded-lg border border-gray-200 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
        </button>
        <button
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page === totalPages}
          className="p-2 rounded-lg border border-gray-200 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
        </button>
      </div>
    </div>
  );
}

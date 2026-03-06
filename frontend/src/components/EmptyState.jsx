import { useLang } from '../contexts/LanguageContext';

export default function EmptyState({ icon, title, description, action }) {
  const { t } = useLang();
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4">
      <div className="text-6xl mb-4 opacity-30">{icon || '📋'}</div>
      <h3 className="text-lg font-semibold text-gray-500 mb-2">
        {title || t('common.no_data') || 'لا توجد بيانات'}
      </h3>
      {description && (
        <p className="text-sm text-gray-400 mb-4 text-center max-w-sm">{description}</p>
      )}
      {action && (
        <button
          onClick={action.onClick}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}

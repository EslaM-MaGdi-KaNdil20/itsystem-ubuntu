import { useState, useEffect, useCallback } from 'react';
import { apiGet } from '../utils/api';

/**
 * Custom hook for data fetching with loading, error, and refetch support.
 *
 * @param {string} endpoint  — API endpoint (e.g. '/employees')
 * @param {object} [options]
 * @param {boolean} [options.immediate=true] — fetch on mount
 * @param {Array} [options.deps=[]] — extra dependencies to trigger refetch
 * @returns {{ data, loading, error, refetch }}
 */
export default function useFetch(endpoint, { immediate = true, deps = [] } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState(null);

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await apiGet(endpoint);
      setData(result);
    } catch (err) {
      setError(err.message || 'حدث خطأ');
    } finally {
      setLoading(false);
    }
  }, [endpoint]);

  useEffect(() => {
    if (immediate) {
      refetch();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refetch, ...deps]);

  return { data, loading, error, refetch };
}

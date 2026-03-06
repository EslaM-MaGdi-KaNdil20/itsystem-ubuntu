import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost, apiPut, apiDelete } from '../utils/api';

/**
 * Hook for GET queries with React Query.
 * @param {string|Array} key - Query key (string or array)
 * @param {string} endpoint - API endpoint (e.g., '/employees')
 * @param {object} [options] - React Query options (enabled, staleTime, etc.)
 */
export function useApiQuery(key, endpoint, options = {}) {
  return useQuery({
    queryKey: Array.isArray(key) ? key : [key],
    queryFn: () => apiGet(endpoint),
    ...options,
  });
}

/**
 * Hook for POST mutations.
 * @param {string} endpoint - API endpoint
 * @param {object} [options] - { invalidateKeys, onSuccess, onError }
 */
export function useApiPost(endpoint, options = {}) {
  const queryClient = useQueryClient();
  const { invalidateKeys = [], onSuccess, onError, ...rest } = options;

  return useMutation({
    mutationFn: (data) => apiPost(endpoint, data),
    onSuccess: (...args) => {
      invalidateKeys.forEach((key) =>
        queryClient.invalidateQueries({ queryKey: Array.isArray(key) ? key : [key] })
      );
      onSuccess?.(...args);
    },
    onError,
    ...rest,
  });
}

/**
 * Hook for PUT mutations.
 * @param {string|function} endpoint - API endpoint or function receiving variables
 * @param {object} [options] - { invalidateKeys, onSuccess, onError }
 */
export function useApiPut(endpoint, options = {}) {
  const queryClient = useQueryClient();
  const { invalidateKeys = [], onSuccess, onError, ...rest } = options;

  return useMutation({
    mutationFn: ({ id, data }) => {
      const url = typeof endpoint === 'function' ? endpoint({ id, data }) : `${endpoint}/${id}`;
      return apiPut(url, data);
    },
    onSuccess: (...args) => {
      invalidateKeys.forEach((key) =>
        queryClient.invalidateQueries({ queryKey: Array.isArray(key) ? key : [key] })
      );
      onSuccess?.(...args);
    },
    onError,
    ...rest,
  });
}

/**
 * Hook for DELETE mutations.
 * @param {string} endpoint - API endpoint base
 * @param {object} [options] - { invalidateKeys, onSuccess, onError }
 */
export function useApiDelete(endpoint, options = {}) {
  const queryClient = useQueryClient();
  const { invalidateKeys = [], onSuccess, onError, ...rest } = options;

  return useMutation({
    mutationFn: (id) => apiDelete(`${endpoint}/${id}`),
    onSuccess: (...args) => {
      invalidateKeys.forEach((key) =>
        queryClient.invalidateQueries({ queryKey: Array.isArray(key) ? key : [key] })
      );
      onSuccess?.(...args);
    },
    onError,
    ...rest,
  });
}

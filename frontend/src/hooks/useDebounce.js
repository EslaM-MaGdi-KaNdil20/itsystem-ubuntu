import { useState, useEffect } from 'react';

/**
 * Debounce a value by the specified delay in ms.
 * Usage: const debouncedSearch = useDebounce(searchTerm, 300);
 */
export function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

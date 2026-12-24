import { useEffect, useState } from 'react';

/**
 * Custom hook #2: Debounces fast-changing values (e.g. search inputs)
 * before triggering server-side queries.
 */
export function useDebounce(value, delayMs = 280) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

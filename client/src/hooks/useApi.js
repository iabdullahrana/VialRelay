import { useCallback, useEffect, useRef, useState } from 'react';
import { apiClient, extractApiErrorMessage } from '../api/client.js';

/**
 * Custom hook #1: Generic async API request hook with AbortController cleanup,
 * loading/error/data state, and manual execute/refetch triggers.
 */
export function useApi(url, { method = 'GET', params = null, immediate = true } = {}) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(immediate);
  const abortRef = useRef(null);
  const paramsKey = JSON.stringify(params);

  const execute = useCallback(
    async (override = {}) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsLoading(true);
      setError(null);

      try {
        const res = await apiClient.request({
          url: override.url ?? url,
          method: override.method ?? method,
          params: override.params ?? params,
          data: override.data,
          signal: controller.signal,
        });
        setData(res.data);
        return { data: res.data, error: null };
      } catch (err) {
        if (err?.code === 'ERR_CANCELED') {
          return { data: null, error: null };
        }
        const message = extractApiErrorMessage(err);
        setError(message);
        return { data: null, error: message };
      } finally {
        if (abortRef.current === controller) {
          setIsLoading(false);
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [url, method, paramsKey],
  );

  useEffect(() => {
    if (immediate && url) {
      execute();
    }
    return () => {
      abortRef.current?.abort();
    };
  }, [execute, immediate, url]);

  return { data, error, isLoading, execute, refetch: execute, setData };
}

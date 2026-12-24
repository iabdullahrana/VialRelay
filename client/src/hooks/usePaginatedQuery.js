import { useCallback, useMemo, useState } from 'react';
import { useApi } from './useApi.js';
import { useDebounce } from './useDebounce.js';

/**
 * Custom hook #3: Manages server-paginated list endpoints with debounced search,
 * arbitrary filters, and clean page reset whenever filters change.
 */
export function usePaginatedQuery(endpoint, initialFilters = {}, limit = 12) {
  const [page, setPage] = useState(1);
  const [search, setSearchState] = useState('');
  const [filters, setFiltersState] = useState(initialFilters);
  const debouncedSearch = useDebounce(search, 280);

  const params = useMemo(() => {
    const cleaned = { page, limit };
    if (debouncedSearch.trim()) {
      cleaned.q = debouncedSearch.trim();
    }
    for (const [key, val] of Object.entries(filters)) {
      if (val !== undefined && val !== null && val !== '') {
        cleaned[key] = val;
      }
    }
    return cleaned;
  }, [page, limit, debouncedSearch, filters]);

  const { data, error, isLoading, refetch } = useApi(endpoint, { params });

  const setSearch = useCallback((nextValue) => {
    setSearchState(nextValue);
    setPage(1);
  }, []);

  const updateFilter = useCallback((key, value) => {
    setFiltersState((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  }, []);

  const resetFilters = useCallback(() => {
    setSearchState('');
    setFiltersState(initialFilters);
    setPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    items: data?.data ?? [],
    meta: data?.meta ?? { total: 0, page: 1, limit, totalPages: 1 },
    error,
    isLoading,
    page,
    setPage,
    search,
    setSearch,
    filters,
    updateFilter,
    resetFilters,
    refetch,
  };
}

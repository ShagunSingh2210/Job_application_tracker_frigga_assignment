import { useCallback, useEffect, useState } from 'react';
import * as applicationsApi from '../api/applications.js';
import { useDebouncedValue } from './useDebouncedValue.js';

const PAGE_SIZE = 10;
const SEARCH_DELAY_MS = 300;

/**
 * All application data and actions for the page, in one place.
 * Holds the list, pagination, stats and request status; debounces search; cancels stale
 * requests; and refreshes the list and stats after every change.
 *
 * @returns {{
 *   items: object[],
 *   pagination: { page: number, limit: number, total: number, totalPages: number },
 *   stats: { total: number, byStatus: Record<string, number>, interviewRate: number } | null,
 *   status: 'idle' | 'loading' | 'success' | 'error',
 *   error: string,
 *   hasLoaded: boolean,
 *   query: string,
 *   activeQuery: string,
 *   statusFilter: string,
 *   setQuery: (value: string) => void,
 *   setStatusFilter: (value: string) => void,
 *   setPage: (page: number) => void,
 *   clearFilters: () => void,
 *   reload: () => void,
 *   createApplication: (data: object) => Promise<object>,
 *   updateApplication: (id: string, data: object) => Promise<object>,
 *   deleteApplication: (id: string) => Promise<void>,
 * }}
 */
export function useApplications() {
  const [query, setQueryValue] = useState('');
  const [statusFilter, setStatusFilterValue] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: PAGE_SIZE, total: 0, totalPages: 0 });
  const [stats, setStats] = useState(null);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const [hasLoaded, setHasLoaded] = useState(false);
  // Changing this number is how we ask both effects below to fetch again.
  const [reloadKey, setReloadKey] = useState(0);

  // The search box updates `query` on every keystroke; requests use the settled value.
  const activeQuery = useDebouncedValue(query.trim(), SEARCH_DELAY_MS);

  // Load the current page of the list whenever the search, filter, page or reloadKey changes.
  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');

    applicationsApi
      .list({ q: activeQuery, status: statusFilter, page, limit: PAGE_SIZE }, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) {
          return;
        }
        // The page became empty (for example its last item was deleted): step back.
        if (result.data.length === 0 && page > 1) {
          setPage(Math.max(1, result.totalPages));
          return;
        }
        setItems(result.data);
        setPagination({ page: result.page, limit: result.limit, total: result.total, totalPages: result.totalPages });
        setError('');
        setStatus('success');
        setHasLoaded(true);
      })
      .catch((requestError) => {
        // A cancelled request is expected (a newer one replaced it), never an error to show.
        if (controller.signal.aborted) {
          return;
        }
        setError(requestError.message);
        setStatus('error');
      });

    // Runs before the next request starts, so a slow old response can never overwrite a newer one.
    return () => controller.abort();
  }, [activeQuery, statusFilter, page, reloadKey]);

  // Load the summary numbers on first render and after every change.
  useEffect(() => {
    const controller = new AbortController();
    applicationsApi
      .stats(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setStats(result);
        }
      })
      .catch(() => {
        // Connection problems are already reported by the list request above;
        // the stats simply keep their last known values.
      });
    return () => controller.abort();
  }, [reloadKey]);

  const setQuery = useCallback((value) => {
    setQueryValue(value);
    setPage(1);
  }, []);

  const setStatusFilter = useCallback((value) => {
    setStatusFilterValue(value);
    setPage(1);
  }, []);

  const clearFilters = useCallback(() => {
    setQueryValue('');
    setStatusFilterValue('');
    setPage(1);
  }, []);

  const reload = useCallback(() => {
    setReloadKey((key) => key + 1);
  }, []);

  const createApplication = useCallback(
    async (data) => {
      const created = await applicationsApi.create(data);
      // New items are the most recently updated, so they appear at the top of page 1.
      setPage(1);
      reload();
      return created;
    },
    [reload],
  );

  const updateApplication = useCallback(
    async (id, data) => {
      const updated = await applicationsApi.update(id, data);
      reload();
      return updated;
    },
    [reload],
  );

  const deleteApplication = useCallback(
    async (id) => {
      await applicationsApi.remove(id);
      reload();
    },
    [reload],
  );

  return {
    items,
    pagination,
    stats,
    status,
    error,
    hasLoaded,
    query,
    activeQuery,
    statusFilter,
    setQuery,
    setStatusFilter,
    setPage,
    clearFilters,
    reload,
    createApplication,
    updateApplication,
    deleteApplication,
  };
}

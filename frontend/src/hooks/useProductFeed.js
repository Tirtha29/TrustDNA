import { useCallback, useEffect, useRef, useState } from 'react';
import productService from '../api/services/productService.js';
import searchService from '../api/services/searchService.js';

const PAGE_LIMIT = 24;

/**
 * Drives the landing-page product grid against the live backend:
 *  - refetches from page 1 whenever filters/search/advancedSearch/sort change
 *  - `loadMore()` appends the next page (infinite scroll)
 *  - `goToPage(n)` replaces the list with a single page (numbered pagination)
 *
 * `advancedSearch`, when set ({ name, brand, category, color, material }),
 * takes priority and hits the dedicated /search/advanced backend endpoint;
 * otherwise falls back to /search (free text) or /products (filters only).
 */
export function useProductFeed({ filters = {}, search = '', advancedSearch = null, sort, order } = {}) {
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: PAGE_LIMIT, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);

  const requestIdRef = useRef(0);
  const filtersKey = JSON.stringify(filters);
  const advancedSearchKey = JSON.stringify(advancedSearch);

  const fetchPage = useCallback(
    async (page, { append }) => {
      const myRequestId = ++requestIdRef.current;
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError(null);

      try {
        const params = { page, limit: PAGE_LIMIT };
        if (sort) params.sort = sort;
        if (order) params.order = order;

        let res;
        if (advancedSearch && Object.keys(advancedSearch).length) {
          res = await searchService.advancedSearch(advancedSearch, params);
        } else if (search && search.trim()) {
          res = await searchService.search(search.trim(), { ...filters, ...params });
        } else {
          res = await productService.getAll({ ...filters, ...params });
        }

        if (myRequestId !== requestIdRef.current) return; // stale response

        setProducts((prev) => (append ? [...prev, ...(res.data || [])] : res.data || []));
        setMeta(res.meta || { total: 0, page: 1, limit: PAGE_LIMIT, totalPages: 1 });
      } catch (err) {
        if (myRequestId !== requestIdRef.current) return;
        setError(err.message || 'Failed to load products');
        if (!append) setProducts([]);
      } finally {
        if (myRequestId === requestIdRef.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filtersKey, search, advancedSearchKey, sort, order]
  );

  // Reset to page 1 whenever the query itself changes.
  useEffect(() => {
    fetchPage(1, { append: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtersKey, search, advancedSearchKey, sort, order]);

  const loadMore = useCallback(() => {
    if (loading || loadingMore) return;
    if (meta.page >= meta.totalPages) return;
    fetchPage(meta.page + 1, { append: true });
  }, [fetchPage, loading, loadingMore, meta.page, meta.totalPages]);

  const goToPage = useCallback(
    (page) => {
      if (loading || loadingMore) return;
      const target = Math.max(1, Math.min(page, meta.totalPages));
      fetchPage(target, { append: false });
    },
    [fetchPage, loading, loadingMore, meta.totalPages]
  );

  const hasMore = meta.page < meta.totalPages;

  return { products, meta, loading, loadingMore, error, loadMore, goToPage, hasMore };
}

export default useProductFeed;

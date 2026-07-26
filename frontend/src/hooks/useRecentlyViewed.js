import { useCallback, useEffect, useState } from 'react';
import productService from '../api/services/productService.js';

const STORAGE_KEY = 'trustdna:recently-viewed';
const MAX_ITEMS = 12;

function readStoredIds() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredIds(ids) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Storage unavailable (private browsing, quota, etc.) - fail silently.
  }
}

/**
 * Tracks the id's of recently viewed products client-side (most-recent
 * first, deduped, capped at MAX_ITEMS) and resolves them to full,
 * current product records via the backend batch endpoint - so prices,
 * trust scores, stock, etc. are always fresh, not cached at view-time.
 */
export function useRecentlyViewed(excludeProductId) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => {
    const ids = readStoredIds().filter((id) => id !== excludeProductId);
    if (ids.length === 0) {
      setItems([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    productService
      .getBatch(ids)
      .then((res) => {
        const byId = new Map((res.data || []).map((p) => [p.product_id, p]));
        // Preserve most-recent-first order from storage; drop any ids
        // the backend no longer recognizes.
        setItems(ids.map((id) => byId.get(id)).filter(Boolean));
      })
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [excludeProductId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  /** Record a product view - call this once a product's detail page has loaded. */
  const recordView = useCallback((productId) => {
    if (!productId) return;
    const current = readStoredIds().filter((id) => id !== productId);
    const next = [productId, ...current].slice(0, MAX_ITEMS);
    writeStoredIds(next);
  }, []);

  return { items, loading, recordView, refresh };
}

export default useRecentlyViewed;

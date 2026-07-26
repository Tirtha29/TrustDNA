import { useEffect, useState } from 'react';
import recommendationService from '../api/services/recommendationService.js';

const FETCHERS = {
  similar: recommendationService.getSimilar,
  frequentlyBoughtTogether: recommendationService.getFrequentlyBoughtTogether,
  customersAlsoBought: recommendationService.getCustomersAlsoBought,
  recommended: recommendationService.getRecommended,
};

/**
 * Generic loader for any of the four backend-driven recommendation
 * widgets (Similar Products, Frequently Bought Together, Customers
 * Also Bought, Recommended Products) - one hook, reused everywhere,
 * always live against the backend API.
 *
 * @param {'similar'|'frequentlyBoughtTogether'|'customersAlsoBought'|'recommended'} kind
 * @param {string} productId
 * @param {Object} [options] - { limit }
 */
export function useRecommendations(kind, productId, { limit } = {}) {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetcher = FETCHERS[kind];
    if (!fetcher || !productId) {
      setItems([]);
      setMeta(null);
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetcher(productId, limit ? { limit } : {})
      .then((res) => {
        if (cancelled) return;
        setItems((res.data || []).map((row) => ({ ...row.product, __rec: row })));
        setMeta(res.meta || null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || `Failed to load ${kind} recommendations`);
        setItems([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [kind, productId, limit]);

  return { items, meta, loading, error };
}

export default useRecommendations;

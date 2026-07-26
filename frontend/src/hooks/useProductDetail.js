import { useCallback, useEffect, useRef, useState } from 'react';
import productService from '../api/services/productService.js';
import trustService from '../api/services/trustService.js';
import deliveryService from '../api/services/deliveryService.js';

const initialState = {
  product: null,
  trust: null,
  delivery: null,
  loading: true,
  error: null,
};

/**
 * Loads everything the Product Details page needs about a single
 * product - core product record, TrustDNA breakdown, and aggregated
 * delivery performance - fetched in parallel from the live backend.
 * Reviews are loaded separately (see useProductReviews) since they're
 * paginated independently.
 */
export function useProductDetail(productId) {
  const [state, setState] = useState(initialState);
  const requestIdRef = useRef(0);

  const load = useCallback(async () => {
    if (!productId) return;
    const myRequestId = ++requestIdRef.current;
    setState((prev) => ({ ...prev, loading: true, error: null }));

    try {
      const [productRes, trustRes, deliveryRes] = await Promise.all([
        productService.getById(productId),
        trustService.getByProductId(productId).catch(() => null),
        deliveryService.getByProductId(productId, { limit: 1 }).catch(() => null),
      ]);

      if (myRequestId !== requestIdRef.current) return; // stale

      if (!productRes?.data) {
        setState({ product: null, trust: null, delivery: null, loading: false, error: 'Product not found' });
        return;
      }

      setState({
        product: productRes.data,
        trust: trustRes?.data || null,
        delivery: deliveryRes?.summary || null,
        loading: false,
        error: null,
      });
    } catch (err) {
      if (myRequestId !== requestIdRef.current) return;
      setState({ product: null, trust: null, delivery: null, loading: false, error: err.message || 'Failed to load product' });
    }
  }, [productId]);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
}

export default useProductDetail;

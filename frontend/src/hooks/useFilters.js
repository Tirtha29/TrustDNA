import { useEffect, useState } from 'react';
import filterService from '../api/services/filterService.js';

/** Loads the dynamic /filters facets (categorical + numeric) once. */
export function useFilterFacets() {
  const [facets, setFacets] = useState({ categorical: {}, numeric: {}, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    filterService
      .getFilters()
      .then((res) => {
        if (!cancelled) setFacets(res.data || { categorical: {}, numeric: {}, total: 0 });
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load filters');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return { facets, loading, error };
}

export default useFilterFacets;

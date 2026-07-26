import { useEffect, useState } from 'react';
import categoryService from '../api/services/categoryService.js';

/** Loads the dynamic category list (with subCategories + counts) once. */
export function useCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    categoryService
      .getAll()
      .then((res) => {
        if (!cancelled) setCategories(res.data || []);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load categories');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return { categories, loading, error };
}

export default useCategories;

import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const ShopContext = createContext(null);

const SORT_OPTIONS = {
  RELEVANCE: { sort: undefined, order: undefined, label: 'Relevance' },
  PRICE_LOW: { sort: 'selling_price', order: 'asc', label: 'Price: Low to High' },
  PRICE_HIGH: { sort: 'selling_price', order: 'desc', label: 'Price: High to Low' },
  DISCOUNT: { sort: 'discount_pct', order: 'desc', label: 'Discount' },
  TRUST: { sort: 'trust_score', order: 'desc', label: 'Trust Score' },
  POPULARITY: { sort: 'popularity_score', order: 'desc', label: 'Popularity' },
  RATING: { sort: 'avg_rating', order: 'desc', label: 'Customer Rating' },
  NEWEST: { sort: 'launch_date', order: 'desc', label: 'Newest First' },
};

const EMPTY_ADVANCED_SEARCH = { name: '', brand: '', category: '', color: '', material: '' };

export function ShopProvider({ children }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilters, setActiveFilters] = useState({}); // { column: value | [values] | {min,max} }
  const [sortKey, setSortKey] = useState('RELEVANCE');
  const [advancedSearch, setAdvancedSearchState] = useState(null); // { name, brand, category, color, material } | null

  const setFilterValue = useCallback((column, value) => {
    setAdvancedSearchState(null);
    setActiveFilters((prev) => {
      const next = { ...prev };
      if (value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0)) {
        delete next[column];
      } else {
        next[column] = value;
      }
      return next;
    });
  }, []);

  const toggleCategoricalValue = useCallback((column, value) => {
    setAdvancedSearchState(null);
    setActiveFilters((prev) => {
      const current = new Set(Array.isArray(prev[column]) ? prev[column] : prev[column] ? [prev[column]] : []);
      if (current.has(value)) current.delete(value);
      else current.add(value);

      const next = { ...prev };
      if (current.size === 0) delete next[column];
      else next[column] = Array.from(current);
      return next;
    });
  }, []);

  const setNumericRange = useCallback((column, range) => {
    setFilterValue(column, range && (range.min !== undefined || range.max !== undefined) ? range : undefined);
  }, [setFilterValue]);

  const clearFilters = useCallback(() => setActiveFilters({}), []);

  // Advanced search: a structured { name, brand, category, color, material }
  // query. Applying it clears the plain search box and sidebar filters so
  // there's a single, unambiguous source of truth for what's on screen;
  // the sidebar filters remain usable afterwards to further narrow results.
  const applyAdvancedSearch = useCallback((fields) => {
    const cleaned = Object.fromEntries(
      Object.entries({ ...EMPTY_ADVANCED_SEARCH, ...fields }).filter(([, v]) => v && String(v).trim())
    );
    setAdvancedSearchState(Object.keys(cleaned).length ? cleaned : null);
    setSearchQuery('');
    setActiveFilters({});
  }, []);

  const clearAdvancedSearch = useCallback(() => setAdvancedSearchState(null), []);

  const selectCategory = useCallback((categoryName) => {
    setAdvancedSearchState(null);
    setActiveFilters((prev) => {
      const next = { ...prev };
      if (!categoryName || prev.category === categoryName) delete next.category;
      else next.category = categoryName;
      return next;
    });
  }, []);

  // Translate activeFilters -> query params the backend understands
  // (min_/max_ prefixes for numeric ranges, comma-joined arrays).
  const queryFilters = useMemo(() => {
    const out = {};
    for (const [column, value] of Object.entries(activeFilters)) {
      if (Array.isArray(value)) {
        out[column] = value.join(',');
      } else if (value && typeof value === 'object') {
        if (value.min !== undefined && value.min !== '') out[`min_${column}`] = value.min;
        if (value.max !== undefined && value.max !== '') out[`max_${column}`] = value.max;
      } else {
        out[column] = value;
      }
    }
    return out;
  }, [activeFilters]);

  const activeFilterCount = Object.keys(activeFilters).length;

  const handleSetSearchQuery = useCallback((val) => {
    if (val) setAdvancedSearchState(null);
    setSearchQuery(val);
  }, []);

  const value = {
    searchQuery,
    setSearchQuery: handleSetSearchQuery,
    activeFilters,
    queryFilters,
    activeFilterCount,
    setFilterValue,
    toggleCategoricalValue,
    setNumericRange,
    clearFilters,
    selectCategory,
    sortKey,
    setSortKey,
    sortConfig: SORT_OPTIONS[sortKey] || SORT_OPTIONS.RELEVANCE,
    SORT_OPTIONS,
    advancedSearch,
    isAdvancedSearchActive: !!advancedSearch,
    applyAdvancedSearch,
    clearAdvancedSearch,
  };

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop() {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error('useShop must be used within a ShopProvider');
  return ctx;
}

export default ShopContext;

import { useMemo } from 'react';
import Navbar from '../components/layout/Navbar.jsx';
import FilterSidebar from '../components/filters/FilterSidebar.jsx';
import ProductGrid from '../components/product/ProductGrid.jsx';
import Pagination from '../components/common/Pagination.jsx';
import { useShop } from '../context/ShopContext.jsx';
import useProductFeed from '../hooks/useProductFeed.js';
import useDebounce from '../hooks/useDebounce.js';
import './LandingPage.css';

export default function LandingPage() {
  const {
    queryFilters,
    activeFilters,
    searchQuery,
    sortKey,
    setSortKey,
    sortConfig,
    SORT_OPTIONS,
    clearFilters,
    advancedSearch,
    isAdvancedSearchActive,
    clearAdvancedSearch,
  } = useShop();

  const debouncedSearch = useDebounce(searchQuery, 350);

  const { products, meta, loading, loadingMore, error, loadMore, goToPage, hasMore } = useProductFeed({
    filters: queryFilters,
    search: debouncedSearch,
    advancedSearch,
    sort: sortConfig.sort,
    order: sortConfig.order,
  });

  const heading = useMemo(() => {
    if (isAdvancedSearchActive) return 'Advanced Search Results';
    if (debouncedSearch) return `Results for "${debouncedSearch}"`;
    if (activeFilters.category) return activeFilters.category;
    return 'All Products';
  }, [isAdvancedSearchActive, debouncedSearch, activeFilters.category]);

  const handlePageChange = (page) => {
    goToPage(page);
    document.getElementById('product-grid-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="landing-page" id="top">
      <Navbar />

      <div className="landing-page__body">
        <div className="landing-page__sidebar">
          <FilterSidebar />
        </div>

        <main className="landing-page__main">
          <div id="product-grid-top" className="landing-page__toolbar">
            <div className="landing-page__heading">
              <h1>{heading}</h1>
              <span className="landing-page__count">
                {loading ? 'Loading…' : `${meta.total.toLocaleString('en-IN')} items`}
              </span>
            </div>

            <div className="landing-page__toolbar-actions">
              {isAdvancedSearchActive ? (
                <button type="button" className="landing-page__reset" onClick={clearAdvancedSearch}>
                  Clear advanced search
                </button>
              ) : activeFilters && Object.keys(activeFilters).length > 0 ? (
                <button type="button" className="landing-page__reset" onClick={clearFilters}>
                  Reset filters
                </button>
              ) : null}

              <label className="landing-page__sort">
                <span>Sort by</span>
                <select value={sortKey} onChange={(e) => setSortKey(e.target.value)}>
                  {Object.entries(SORT_OPTIONS).map(([key, opt]) => (
                    <option key={key} value={key}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <ProductGrid
            products={products}
            loading={loading}
            loadingMore={loadingMore}
            error={error}
            hasMore={hasMore}
            onLoadMore={loadMore}
            total={meta.total}
          />

          <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={handlePageChange} disabled={loading || loadingMore} />
        </main>
      </div>
    </div>
  );
}

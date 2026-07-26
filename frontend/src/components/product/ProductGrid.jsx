import { motion } from 'framer-motion';
import ProductCard from './ProductCard.jsx';
import EmptyState from '../common/EmptyState.jsx';
import ErrorState from '../common/ErrorState.jsx';
import useIntersectionObserver from '../../hooks/useIntersectionObserver.js';
import './ProductGrid.css';

function SearchOffIcon() {
  return (
    <svg viewBox="0 0 64 64" width="60" height="60" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="27" cy="27" r="16" />
      <line x1="38.5" y1="38.5" x2="52" y2="52" />
      <line x1="20" y1="20" x2="34" y2="34" />
      <line x1="34" y1="20" x2="20" y2="34" />
    </svg>
  );
}

function CardSkeleton() {
  return (
    <div className="product-skeleton">
      <div className="product-skeleton__media" />
      <div className="product-skeleton__line product-skeleton__line--wide" />
      <div className="product-skeleton__line" />
      <div className="product-skeleton__line product-skeleton__line--short" />
    </div>
  );
}

const gridVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.035 } },
};

const cardVariants = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.28, ease: 'easeOut' } },
};

export default function ProductGrid({ products, loading, loadingMore, error, hasMore, onLoadMore, total }) {
  const sentinelRef = useIntersectionObserver(onLoadMore, { enabled: hasMore && !loading });

  if (error && !loading && products.length === 0) {
    return <ErrorState title="Couldn't load products" subtitle={error} />;
  }

  if (!loading && !error && products.length === 0) {
    return (
      <EmptyState
        icon={<SearchOffIcon />}
        title="No products match these filters"
        subtitle="Try clearing a filter or searching for something else."
      />
    );
  }

  return (
    <div>
      <motion.div className="product-grid" variants={gridVariants} initial="hidden" animate="visible">
        {loading
          ? Array.from({ length: 12 }).map((_, i) => <CardSkeleton key={`s-${i}`} />)
          : products.map((product) => (
              <motion.div key={product.product_id} variants={cardVariants}>
                <ProductCard product={product} />
              </motion.div>
            ))}

        {loadingMore
          ? Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={`sm-${i}`} />)
          : null}
      </motion.div>

      {error && products.length > 0 ? <p className="product-grid__error">{error}</p> : null}

      {!loading && hasMore ? <div ref={sentinelRef} className="product-grid__sentinel" /> : null}

      {!loading && !hasMore && products.length > 0 ? (
        <p className="product-grid__end">You&rsquo;ve seen all {total.toLocaleString('en-IN')} products for this filter.</p>
      ) : null}
    </div>
  );
}

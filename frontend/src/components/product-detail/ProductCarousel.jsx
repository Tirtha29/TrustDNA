import { useRef } from 'react';
import { motion } from 'framer-motion';
import ProductCard from '../product/ProductCard.jsx';
import './ProductCarousel.css';

function ChevronIcon({ direction }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2">
      <polyline points={direction === 'left' ? '15 18 9 12 15 6' : '9 18 15 12 9 6'} />
    </svg>
  );
}

function CarouselSkeleton({ count = 4 }) {
  return (
    <div className="product-carousel__track product-carousel__track--skeleton">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="product-carousel__skeleton-card" />
      ))}
    </div>
  );
}

/**
 * Reusable horizontal product rail. Used for every recommendation
 * widget on the PDP - Similar Products, Customers Also Bought,
 * Recommended Products, Recently Viewed - always rendering the same
 * <ProductCard /> used across the rest of the app, and always driven
 * by whatever `products` array (already fetched from the backend) is
 * passed in.
 */
export default function ProductCarousel({ title, subtitle, products = [], loading = false, error = null }) {
  const trackRef = useRef(null);

  if (!loading && !error && products.length === 0) return null;

  const scrollBy = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    const amount = el.clientWidth * 0.85 * (dir === 'left' ? -1 : 1);
    el.scrollBy({ left: amount, behavior: 'smooth' });
  };

  return (
    <section className="product-carousel">
      <div className="product-carousel__head">
        <div>
          <h2 className="product-carousel__title">{title}</h2>
          {subtitle ? <p className="product-carousel__subtitle">{subtitle}</p> : null}
        </div>
        {!loading && products.length > 4 ? (
          <div className="product-carousel__nav">
            <motion.button
              type="button"
              aria-label="Scroll left"
              onClick={() => scrollBy('left')}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.9 }}
            >
              <ChevronIcon direction="left" />
            </motion.button>
            <motion.button
              type="button"
              aria-label="Scroll right"
              onClick={() => scrollBy('right')}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.9 }}
            >
              <ChevronIcon direction="right" />
            </motion.button>
          </div>
        ) : null}
      </div>

      {loading ? (
        <CarouselSkeleton />
      ) : error ? (
        <p className="product-carousel__error">{error}</p>
      ) : (
        <div className="product-carousel__track" ref={trackRef}>
          {products.map((product, i) => (
            <motion.div
              className="product-carousel__item"
              key={product.product_id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: Math.min(i, 8) * 0.04, ease: 'easeOut' }}
            >
              <ProductCard product={product} />
            </motion.div>
          ))}
        </div>
      )}
    </section>
  );
}

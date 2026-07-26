import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import TrustBadge from './TrustBadge.jsx';
import DeliveryBadge from './DeliveryBadge.jsx';
import { resolveImageUrl, placeholderImage } from '../../utils/image.js';
import { buildProductTitle, formatPrice } from '../../utils/format.js';
import { notify } from '../../utils/toast.js';
import './ProductCard.css';

function HeartIcon({ filled }) {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8">
      <path d="M12 21s-6.7-4.3-9.3-8.1C1 10.2 1.6 6.6 4.6 5c2.4-1.3 5.1-.4 6.6 1.7l.8 1.1.8-1.1C14.3 4.6 17 3.7 19.4 5c3 1.6 3.6 5.2 1.9 7.9C18.7 16.7 12 21 12 21z" />
    </svg>
  );
}

function StarIcon() {
  return (
    <svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor">
      <path d="M12 2l2.9 6.6 7.1.7-5.4 4.7 1.7 7-6.3-3.8L5.7 21l1.7-7L2 9.3l7.1-.7z" />
    </svg>
  );
}

export default function ProductCard({ product }) {
  const [imgIndex, setImgIndex] = useState(0);
  const [imgErrored, setImgErrored] = useState(false);
  const [wishlisted, setWishlisted] = useState(false);

  const images = product.images && product.images.length ? product.images : [];
  const primaryFile = images[0];
  const hoverFile = images[1] || images[0];

  const title = buildProductTitle(product);
  const rating = Number(product.avg_rating || product.weighted_rating || 0);
  const hasRating = rating > 0;

  const src = imgErrored || !primaryFile ? placeholderImage(product) : resolveImageUrl(primaryFile);
  const hoverSrc = imgErrored || !hoverFile ? placeholderImage(product) : resolveImageUrl(hoverFile);

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
    >
      <Link to={`/products/${product.product_id}`} className="product-card">
        <div className="product-card__media">
          <img
            className="product-card__img product-card__img--base"
            src={src}
            alt={`${product.brand || ''} ${title}`.trim()}
            loading="lazy"
            onError={() => setImgErrored(true)}
          />
          {hoverFile && hoverFile !== primaryFile ? (
            <img className="product-card__img product-card__img--hover" src={hoverSrc} alt="" aria-hidden="true" loading="lazy" />
          ) : null}

          {product.discount_pct ? (
            <motion.span
              className="product-card__discount-tag"
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.25 }}
            >
              {Math.round(product.discount_pct)}% OFF
            </motion.span>
          ) : null}

          <motion.button
            type="button"
            className={'product-card__wishlist' + (wishlisted ? ' product-card__wishlist--active' : '')}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const next = !wishlisted;
              setWishlisted(next);
              notify.success(next ? 'Added to Wishlist' : 'Removed from Wishlist');
            }}
            aria-label="Add to wishlist"
            whileTap={{ scale: 0.8 }}
          >
            <motion.span
              animate={wishlisted ? { scale: [1, 1.3, 1] } : { scale: 1 }}
              transition={{ duration: 0.3 }}
              style={{ display: 'flex' }}
            >
              <HeartIcon filled={wishlisted} />
            </motion.span>
          </motion.button>

          <div className="product-card__overlay-badges">
            <TrustBadge score={product.trust_score} grade={product.trust_grade} />
          </div>
        </div>

        <div className="product-card__body">
          <p className="product-card__brand">{product.brand}</p>
          <p className="product-card__title">{title}</p>

          <div className="product-card__price-row">
            <span className="product-card__price">{formatPrice(product.selling_price)}</span>
            {product.mrp && Number(product.mrp) > Number(product.selling_price) ? (
              <span className="product-card__mrp">{formatPrice(product.mrp)}</span>
            ) : null}
            {product.discount_pct ? <span className="product-card__discount">({Math.round(product.discount_pct)}% OFF)</span> : null}
          </div>

          {hasRating ? (
            <div className="product-card__rating">
              <span className="product-card__rating-pill">
                {rating.toFixed(1)} <StarIcon />
              </span>
              {product.review_count ? <span className="product-card__review-count">{product.review_count} reviews</span> : null}
            </div>
          ) : null}

          <div className="product-card__delivery">
            <DeliveryBadge onTimeRate={product.on_time_rate} avgDeliveryDays={product.avg_delivery_days} />
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

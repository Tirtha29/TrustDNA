import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import Navbar from '../components/layout/Navbar.jsx';
import ImageGallery from '../components/product-detail/ImageGallery.jsx';
import SizeSelector from '../components/product-detail/SizeSelector.jsx';
import TrustDNACard from '../components/product-detail/TrustDNACard.jsx';
import DeliveryReturnsCard from '../components/product-detail/DeliveryReturnsCard.jsx';
import ReviewSummary from '../components/product-detail/ReviewSummary.jsx';
import CustomerReviews from '../components/product-detail/CustomerReviews.jsx';
import ProductCarousel from '../components/product-detail/ProductCarousel.jsx';
import FrequentlyBoughtTogether from '../components/product-detail/FrequentlyBoughtTogether.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import useProductDetail from '../hooks/useProductDetail.js';
import useProductReviews from '../hooks/useProductReviews.js';
import useRecommendations from '../hooks/useRecommendations.js';
import useRecentlyViewed from '../hooks/useRecentlyViewed.js';
import { buildProductTitle, formatPrice } from '../utils/format.js';
import { notify } from '../utils/toast.js';
import './ProductDetailPage.css';

function HeartIcon({ filled }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8">
      <path d="M12 21s-6.7-4.3-9.3-8.1C1 10.2 1.6 6.6 4.6 5c2.4-1.3 5.1-.4 6.6 1.7l.8 1.1.8-1.1C14.3 4.6 17 3.7 19.4 5c3 1.6 3.6 5.2 1.9 7.9C18.7 16.7 12 21 12 21z" />
    </svg>
  );
}

function BagIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M6 8h12l-1 12H7L6 8z" />
      <path d="M9 8V6a3 3 0 0 1 6 0v2" />
    </svg>
  );
}

function PageSkeleton() {
  return (
    <div className="product-detail-page__skeleton">
      <div className="product-detail-page__skeleton-media" />
      <div className="product-detail-page__skeleton-body">
        <div className="product-detail-page__skeleton-line product-detail-page__skeleton-line--wide" />
        <div className="product-detail-page__skeleton-line" />
        <div className="product-detail-page__skeleton-line product-detail-page__skeleton-line--short" />
      </div>
    </div>
  );
}

export default function ProductDetailPage() {
  const { productId } = useParams();
  const { product, trust, delivery, loading, error } = useProductDetail(productId);
  const { reviews, summary, aspects, pros, cons, loading: reviewsLoading, error: reviewsError } = useProductReviews(productId);

  const similar = useRecommendations('similar', productId, { limit: 10 });
  const fbt = useRecommendations('frequentlyBoughtTogether', productId, { limit: 4 });
  const customersAlsoBought = useRecommendations('customersAlsoBought', productId, { limit: 10 });
  const recommended = useRecommendations('recommended', productId, { limit: 10 });
  const { items: recentlyViewed, loading: recentlyViewedLoading, recordView } = useRecentlyViewed(productId);

  useEffect(() => {
    if (product?.product_id) recordView(product.product_id);
  }, [product?.product_id, recordView]);

  const [selectedSize, setSelectedSize] = useState(null);
  const [wishlisted, setWishlisted] = useState(false);
  const [bagState, setBagState] = useState('idle'); // idle | added

  const title = product ? buildProductTitle(product) : '';
  const hasDiscount = product?.mrp && Number(product.mrp) > Number(product.selling_price);

  const handleAddToBag = () => {
    setBagState('added');
    notify.success('Added to Bag');
    window.setTimeout(() => setBagState('idle'), 1800);
  };

  const handleToggleWishlist = () => {
    setWishlisted((w) => {
      const next = !w;
      notify.success(next ? 'Added to Wishlist' : 'Removed from Wishlist');
      return next;
    });
  };

  return (
    <div className="product-detail-page">
      <Navbar />

      <div className="product-detail-page__body">
        {loading ? (
          <PageSkeleton />
        ) : error || !product ? (
          <ErrorState
            title="Product not found"
            subtitle={error || "This product doesn't exist or may have been removed."}
            onRetry={() => window.location.reload()}
          />
        ) : (
          <>
            <div className="product-detail-page__breadcrumb">
              <Link to="/">Home</Link>
              {product.category ? <span> / {product.category}</span> : null}
              {product.sub_category ? <span> / {product.sub_category}</span> : null}
            </div>

            <motion.div
              className="product-detail-page__top"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
            >
              <ImageGallery product={product} />

              <div className="product-detail-page__buy-box">
                <p className="product-detail-page__brand">{product.brand}</p>
                <h1 className="product-detail-page__title">{title}</h1>

                <div className="product-detail-page__price-row">
                  <span className="product-detail-page__price">{formatPrice(product.selling_price)}</span>
                  {hasDiscount ? <span className="product-detail-page__mrp">{formatPrice(product.mrp)}</span> : null}
                  {product.discount_pct ? (
                    <span className="product-detail-page__discount">{Math.round(product.discount_pct)}% OFF</span>
                  ) : null}
                </div>
                <p className="product-detail-page__tax-note">Inclusive of all taxes</p>

                <SizeSelector selectedSize={selectedSize} onSelect={setSelectedSize} />

                <div className="product-detail-page__actions">
                  <motion.button
                    type="button"
                    className="product-detail-page__add-to-bag"
                    onClick={handleAddToBag}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.96 }}
                  >
                    <BagIcon />
                    {bagState === 'added' ? 'Added to Bag' : 'Add to Bag'}
                  </motion.button>
                  <motion.button
                    type="button"
                    className={'product-detail-page__wishlist' + (wishlisted ? ' product-detail-page__wishlist--active' : '')}
                    onClick={handleToggleWishlist}
                    aria-label="Add to wishlist"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.96 }}
                  >
                    <motion.span
                      animate={wishlisted ? { scale: [1, 1.3, 1] } : { scale: 1 }}
                      transition={{ duration: 0.3 }}
                      style={{ display: 'flex' }}
                    >
                      <HeartIcon filled={wishlisted} />
                    </motion.span>
                    {wishlisted ? 'Wishlisted' : 'Wishlist'}
                  </motion.button>
                </div>

                <TrustDNACard product={product} trust={trust} />
              </div>
            </motion.div>

            <motion.div
              className="product-detail-page__lower"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: 'easeOut', delay: 0.05 }}
            >
              <DeliveryReturnsCard product={product} trust={trust} delivery={delivery} />

              <div className="product-detail-page__reviews">
                <ReviewSummary summary={summary} aspects={aspects} pros={pros} cons={cons} loading={reviewsLoading} />
                <CustomerReviews reviews={reviews} loading={reviewsLoading} error={reviewsError} />
              </div>
            </motion.div>

            <div className="product-detail-page__recommendations">
              <ProductCarousel
                title="Similar Products"
                subtitle={
                  similar.meta?.source === 'similarity_best_available_trust'
                    ? 'Similar items - none topped this product\'s trust score, so here are the best available'
                    : 'Similar items with a higher trust score than this product'
                }
                products={similar.items}
                loading={similar.loading}
                error={similar.error}
              />

              <FrequentlyBoughtTogether
                anchorProduct={product}
                companions={fbt.items}
                loading={fbt.loading}
                error={fbt.error}
              />

              <ProductCarousel
                title="Customers Also Bought"
                subtitle="Based on real purchase history"
                products={customersAlsoBought.items}
                loading={customersAlsoBought.loading}
                error={customersAlsoBought.error}
              />

              <ProductCarousel
                title="Recommended For You"
                subtitle="Similarity, trust score and popularity combined"
                products={recommended.items}
                loading={recommended.loading}
                error={recommended.error}
              />

              <ProductCarousel
                title="Recently Viewed"
                products={recentlyViewed}
                loading={recentlyViewedLoading}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { resolveImageUrl, placeholderImage } from '../../utils/image.js';
import { buildProductTitle, formatPrice } from '../../utils/format.js';
import { notify } from '../../utils/toast.js';
import './FrequentlyBoughtTogether.css';

function thumbSrc(product, errored) {
  const file = product.images && product.images.length ? product.images[0] : null;
  return file && !errored ? resolveImageUrl(file) : placeholderImage(product);
}

/** <img> that swaps itself to the generated placeholder swatch on load failure. */
function Thumb({ product, className, alt }) {
  const [errored, setErrored] = useState(false);
  return (
    <img
      src={thumbSrc(product, errored)}
      alt={alt}
      className={className}
      loading="lazy"
      onError={() => setErrored(true)}
    />
  );
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#c9cbd2" strokeWidth="2.4">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

function CarouselSkeleton() {
  return (
    <div className="fbt fbt--skeleton">
      <div className="fbt__skeleton-row">
        <div className="fbt__skeleton-thumb" />
        <PlusIcon />
        <div className="fbt__skeleton-thumb" />
        <PlusIcon />
        <div className="fbt__skeleton-thumb" />
      </div>
    </div>
  );
}

/**
 * "Frequently Bought Together" bundle widget: the anchor product plus
 * its top real-order co-purchase companions (raw/order_items.csv),
 * with per-item checkboxes and a live combined total for whatever's
 * currently selected.
 */
export default function FrequentlyBoughtTogether({ anchorProduct, companions = [], loading = false, error = null }) {
  const [checked, setChecked] = useState(() => new Set(companions.slice(0, 2).map((p) => p.product_id)));

  // Keep the default selection in sync once companions finish loading.
  useMemo(() => {
    if (companions.length && checked.size === 0) {
      setChecked(new Set(companions.slice(0, 2).map((p) => p.product_id)));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companions.length]);

  if (!loading && !error && companions.length === 0) return null;

  const toggle = (productId) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });
  };

  const selectedCompanions = companions.filter((p) => checked.has(p.product_id));
  const total =
    Number(anchorProduct?.selling_price || 0) +
    selectedCompanions.reduce((sum, p) => sum + Number(p.selling_price || 0), 0);
  const itemCount = 1 + selectedCompanions.length;

  return (
    <section className="fbt">
      <h2 className="fbt__title">Frequently Bought Together</h2>

      {loading ? (
        <CarouselSkeleton />
      ) : error ? (
        <p className="fbt__error">{error}</p>
      ) : (
        <div className="fbt__body">
          <div className="fbt__row">
            <Link to={`/products/${anchorProduct.product_id}`} className="fbt__thumb-wrap" title={buildProductTitle(anchorProduct)}>
              <Thumb product={anchorProduct} alt={buildProductTitle(anchorProduct)} className="fbt__thumb" />
              <span className="fbt__thumb-badge">This item</span>
            </Link>

            {companions.map((p) => (
              <span key={p.product_id} className="fbt__pair">
                <PlusIcon />
                <Link to={`/products/${p.product_id}`} className="fbt__thumb-wrap" title={buildProductTitle(p)}>
                  <Thumb product={p} alt={buildProductTitle(p)} className="fbt__thumb" />
                </Link>
              </span>
            ))}
          </div>

          <div className="fbt__list">
            <div className="fbt__list-row fbt__list-row--anchor">
              <input type="checkbox" checked readOnly aria-label="This item (always included)" />
              <span className="fbt__list-title">
                This item: {buildProductTitle(anchorProduct)}
              </span>
              <span className="fbt__list-price">{formatPrice(anchorProduct.selling_price)}</span>
            </div>

            {companions.map((p) => (
              <label className="fbt__list-row" key={p.product_id}>
                <input
                  type="checkbox"
                  checked={checked.has(p.product_id)}
                  onChange={() => toggle(p.product_id)}
                />
                <span className="fbt__list-title">
                  {p.brand ? `${p.brand} - ` : ''}
                  {buildProductTitle(p)}
                </span>
                <span className="fbt__list-price">{formatPrice(p.selling_price)}</span>
              </label>
            ))}
          </div>

          <div className="fbt__summary">
            <div>
              <span className="fbt__summary-label">
                Total for {itemCount} item{itemCount === 1 ? '' : 's'}
              </span>
              <span className="fbt__summary-price">{formatPrice(total)}</span>
            </div>
            <motion.button
              type="button"
              className="fbt__add-btn"
              disabled={itemCount === 0}
              whileHover={itemCount > 0 ? { scale: 1.03 } : {}}
              whileTap={itemCount > 0 ? { scale: 0.96 } : {}}
              onClick={() => notify.success(`Added ${itemCount} item${itemCount === 1 ? '' : 's'} to Bag`)}
            >
              Add {itemCount} to Bag
            </motion.button>
          </div>
        </div>
      )}
    </section>
  );
}

// Formatting helpers shared across the landing page.

const rupeeFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

/** Format a number as Indian Rupees, e.g. 1450 -> "₹1,450". */
export function formatPrice(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '';
  return rupeeFormatter.format(Number(value));
}

/** Round a 0-100 percentage-ish number for display, e.g. 0.834 -> 83. */
export function toPercent(value, { fromFraction = true } = {}) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return null;
  const num = Number(value);
  const pct = fromFraction ? num * 100 : num;
  return Math.max(0, Math.min(100, Math.round(pct)));
}

/** Title-case a raw dataset value like "US Polo" -> "US Polo" (kept as-is if already cased). */
export function titleCase(value) {
  if (!value) return '';
  return String(value)
    .split(' ')
    .map((w) => (w.length <= 3 && w === w.toUpperCase() ? w : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
    .join(' ');
}

/**
 * Build a display title for a product from the categorical fields the
 * ML pipeline actually provides (there is no dedicated "name" column
 * yet, so this is a deterministic, static-for-now stand-in).
 */
export function buildProductTitle(product) {
  if (!product) return '';
  const bits = [product.primary_color, product.pattern, product.fit, product.sub_category]
    .filter(Boolean)
    .slice(0, 3);
  return bits.map(titleCase).join(' ');
}

/** Round a delivery-days estimate into a friendly range string. */
export function formatDeliveryEstimate(days) {
  if (days === null || days === undefined || Number.isNaN(Number(days))) return null;
  const d = Math.max(1, Math.round(Number(days)));
  return `${d}-${d + 1} days`;
}

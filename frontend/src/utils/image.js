// Product image resolution.
//
// product_images.csv only ships filenames (e.g. "P00001_1.jpg") - the
// actual image binaries are produced by a separate ML/media pipeline and
// are not part of this dataset drop. We still resolve a real URL from
// the filename the API returns (so the moment the pipeline starts
// serving files at /images/<filename>, real photos appear with zero
// frontend changes), and fall back to a deterministic, generated swatch
// so the grid always looks intentional in the meantime.

const API_ORIGIN = (import.meta.env.VITE_API_PROXY_TARGET || '').replace(/\/$/, '');

/** Resolve the best-guess real image URL for a given filename. */
export function resolveImageUrl(filename) {
  if (!filename) return null;
  return `${API_ORIGIN}/images/${filename}`;
}

const PALETTE = {
  Red: ['#f43f5e', '#fecdd3'],
  Blue: ['#3b82f6', '#dbeafe'],
  Grey: ['#6b7280', '#e5e7eb'],
  Gray: ['#6b7280', '#e5e7eb'],
  Black: ['#111827', '#9ca3af'],
  White: ['#9ca3af', '#f9fafb'],
  Green: ['#22c55e', '#dcfce7'],
  Yellow: ['#eab308', '#fef9c3'],
  Pink: ['#ec4899', '#fce7f3'],
  Purple: ['#a855f7', '#f3e8ff'],
  Orange: ['#f97316', '#ffedd5'],
  Brown: ['#92400e', '#fde68a'],
  Navy: ['#1e3a8a', '#c7d2fe'],
  Beige: ['#a8a29e', '#fafaf9'],
  Maroon: ['#7f1d1d', '#fecaca'],
};

function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash;
}

/** Escape characters that are unsafe inside SVG/XML text content. */
function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Build a deterministic gradient placeholder (as a data URI) for a
 * product, seeded from its id/color so the same product always renders
 * the same swatch, and different products look visually distinct.
 */
export function placeholderImage(product) {
  const seed = product?.product_id || 'P00000';
  const color = product?.primary_color;
  const [c1, c2] = PALETTE[color] || (() => {
    const hue = hashString(seed) % 360;
    return [`hsl(${hue}, 65%, 55%)`, `hsl(${(hue + 40) % 360}, 70%, 88%)`];
  })();
  const angle = (hashString(seed + 'a') % 90) + 45;
  const initials = escapeXml(
    (product?.brand || product?.category || seed).slice(0, 2).toUpperCase()
  );

  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500" viewBox="0 0 400 500">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%" gradientTransform="rotate(${angle} 0.5 0.5)">
      <stop offset="0%" stop-color="${c1}" />
      <stop offset="100%" stop-color="${c2}" />
    </linearGradient>
  </defs>
  <rect width="400" height="500" fill="url(#g)" />
  <text x="200" y="270" font-family="Helvetica, Arial, sans-serif" font-size="88" font-weight="700"
        fill="rgba(255,255,255,0.85)" text-anchor="middle" dominant-baseline="middle">${initials}</text>
</svg>`.trim();

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

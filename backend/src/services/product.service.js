import csvReaderService from './csvReader.service.js';
import env from '../config/env.js';
import {
  isIdLikeColumn,
  inferColumnTypes,
  textSearch,
  applyFilters,
  sortRows,
  paginateRows,
  groupBy,
  indexBy,
  generateSummaryFromReviews,
} from '../utils/csvUtils.js';

/**
 * product.service.js
 * ---------------------------------------------------------------------
 * Assembles a unified "product" view from whatever the ML pipeline has
 * produced, without hardcoding a fixed schema:
 *
 *  - Core attributes: the richest available processed product dataset
 *    (falls back gracefully through several candidates, then to raw).
 *  - Trust scores: the latest predictions dataset, if present.
 *  - Review summary: aggregated review stats, if present.
 *  - Images: grouped image filenames per product, if present.
 *
 * Every join key ("product_id") is a column that appears in these
 * datasets today; if the pipeline's column names change, only the
 * PRODUCT_ID_COLUMN constant below needs updating, no other logic does.
 * ---------------------------------------------------------------------
 */

const PRODUCT_ID_COLUMN = 'product_id';

// Preference order for the "core" product dataset - most enriched first.
// The loader picks whichever of these actually exists on disk.
const CORE_CANDIDATES = [
  'product_ml_dataset',
  'master_product_features',
  'master_product',
  'product_features',
  'products',
];

const TRUST_CANDIDATES = ['final_product_trust_scores'];
const REVIEW_SUMMARY_CANDIDATES = ['product_review_summary'];
// Narrative review summary: review_summaries.csv (product_id, summary) is
// the primary source; any product missing a row there gets a summary
// generated on the fly from raw/reviews.csv (see loadTextSummaries below).
const TEXT_SUMMARY_CANDIDATES = ['review_summaries'];
const REVIEWS_CANDIDATES = ['reviews'];
const IMAGES_CANDIDATES = ['product_images'];

async function loadCoreProducts() {
  const { rows } = await csvReaderService.readFirstAvailable(CORE_CANDIDATES);
  return rows;
}

async function loadTrustScores() {
  const { rows } = await csvReaderService.readFirstAvailable(TRUST_CANDIDATES);
  return rows;
}

async function loadReviewSummary() {
  const { rows } = await csvReaderService.readFirstAvailable(REVIEW_SUMMARY_CANDIDATES);
  return rows;
}

async function loadTextSummaries() {
  const { rows } = await csvReaderService.readFirstAvailable(TEXT_SUMMARY_CANDIDATES);
  return rows;
}

async function loadReviews() {
  const { rows } = await csvReaderService.readFirstAvailable(REVIEWS_CANDIDATES);
  return rows;
}

async function loadImages() {
  const { rows } = await csvReaderService.readFirstAvailable(IMAGES_CANDIDATES);
  return rows;
}

/**
 * Build the full, enriched product list by joining every available
 * source dataset on product_id. Cheap enough to recompute per call since
 * each underlying dataset read is itself cache/mtime-guarded.
 */
async function getAssembledProducts() {
  const [core, trust, reviewSummary, textSummaries, reviews, images] = await Promise.all([
    loadCoreProducts(),
    loadTrustScores(),
    loadReviewSummary(),
    loadTextSummaries(),
    loadReviews(),
    loadImages(),
  ]);

  if (core.length === 0 || !(PRODUCT_ID_COLUMN in (core[0] || {}))) {
    return core;
  }

  const trustIndex = indexBy(trust, PRODUCT_ID_COLUMN);
  const reviewIndex = indexBy(reviewSummary, PRODUCT_ID_COLUMN);
  const textSummaryIndex = indexBy(textSummaries, PRODUCT_ID_COLUMN);
  const reviewGroups = groupBy(reviews, PRODUCT_ID_COLUMN);
  const imageGroups = groupBy(images, PRODUCT_ID_COLUMN);
  const imageFileColumn = images[0]
    ? Object.keys(images[0]).find((c) => c !== PRODUCT_ID_COLUMN)
    : null;

  return core.map((product) => {
    const productId = product[PRODUCT_ID_COLUMN];
    const trustRow = trustIndex.get(productId);
    const reviewRow = reviewIndex.get(productId);
    const textSummaryRow = textSummaryIndex.get(productId);
    const imageRows = imageGroups.get(productId) || [];

    // review_summaries.csv first; if this product has no row there,
    // generate a summary on the fly from its raw reviews.csv entries.
    const reviewSummaryText =
      textSummaryRow?.summary ||
      generateSummaryFromReviews(reviewGroups.get(productId) || []);

    return {
      ...product,
      ...(trustRow
        ? {
            trust_score: trustRow.trust_score ?? product.trust_score,
            trust_grade: trustRow.trust_grade ?? product.trust_grade,
            cold_start: trustRow.cold_start ?? product.cold_start,
          }
        : {}),
      ...(reviewRow
        ? {
            weighted_rating: reviewRow.weighted_rating ?? product.weighted_rating,
            avg_review_authenticity:
              reviewRow.avg_review_authenticity ?? product.avg_review_authenticity,
            avg_rating: reviewRow.avg_rating ?? product.avg_rating,
            review_count: reviewRow.review_count ?? product.review_count,
          }
        : {}),
      review_summary_text: reviewSummaryText || null,
      images: imageFileColumn
        ? imageRows.map((row) => row[imageFileColumn])
        : [],
    };
  });
}

/** Build a Map<product_id, assembledProduct> for O(1) lookups elsewhere. */
async function getAssembledProductIndex() {
  const products = await getAssembledProducts();
  return indexBy(products, PRODUCT_ID_COLUMN);
}

async function getProductById(productId) {
  const index = await getAssembledProductIndex();
  return index.get(productId) || null;
}

/**
 * Batch-fetch multiple products by id, preserving the requested order
 * and silently skipping ids that don't exist. Used by client-tracked
 * flows like "Recently Viewed" where the id list lives outside the CSVs.
 */
async function getProductsByIds(ids = []) {
  const index = await getAssembledProductIndex();
  return ids.map((id) => index.get(id)).filter(Boolean);
}

/**
 * List products with generic filtering, search, sorting and pagination.
 * @param {Object} options
 * @param {Object} [options.filters] - column -> value | {min,max} | [values]
 * @param {string} [options.search] - free-text query across string columns
 * @param {string} [options.sort] - column to sort by
 * @param {string} [options.order] - 'asc' | 'desc'
 * @param {number} [options.page]
 * @param {number} [options.limit]
 */
async function listProducts({ filters = {}, search, sort, order, page, limit } = {}) {
  let products = await getAssembledProducts();

  products = applyFilters(products, filters);

  if (search) {
    const types = inferColumnTypes(products);
    const textColumns = Object.keys(types).filter(
      (col) => types[col] === 'string' && !isIdLikeColumn(col)
    );
    products = textSearch(products, search, textColumns);
  }

  if (sort) {
    products = sortRows(products, sort, order);
  }

  return paginateRows(products, {
    page,
    limit: limit || env.DEFAULT_PAGE_LIMIT,
    maxLimit: env.MAX_PAGE_LIMIT,
  });
}

async function searchProducts(query, options = {}) {
  return listProducts({ ...options, search: query });
}

// Columns considered when matching the free-text "name" field of an
// advanced search - together these are what buildProductTitle() (frontend)
// composes a display title out of, plus brand/category for good measure.
const NAME_SEARCH_COLUMNS = [
  'brand',
  'category',
  'sub_category',
  'primary_color',
  'secondary_color',
  'pattern',
  'fit',
  'material',
  'occasion',
  'season',
];

/**
 * Structured, multi-field product search - distinct from the generic
 * free-text /search endpoint. Each provided field narrows the result set:
 *  - brand / category / material: exact match (case-insensitive)
 *  - color: matches against EITHER primary_color OR secondary_color
 *  - name: free-text substring match across NAME_SEARCH_COLUMNS
 * Every field is optional and independent; provided fields are ANDed.
 */
async function advancedSearch({
  name,
  brand,
  category,
  color,
  material,
  sort,
  order,
  page,
  limit,
} = {}) {
  let products = await getAssembledProducts();

  const exactFilters = {};
  if (brand) exactFilters.brand = brand;
  if (category) exactFilters.category = category;
  if (material) exactFilters.material = material;
  products = applyFilters(products, exactFilters);

  if (color) {
    const needle = String(color).trim().toLowerCase();
    products = products.filter(
      (p) =>
        String(p.primary_color ?? '').toLowerCase() === needle ||
        String(p.secondary_color ?? '').toLowerCase() === needle
    );
  }

  if (name && String(name).trim()) {
    products = textSearch(products, name, NAME_SEARCH_COLUMNS);
  }

  if (sort) {
    products = sortRows(products, sort, order);
  }

  return paginateRows(products, {
    page,
    limit: limit || env.DEFAULT_PAGE_LIMIT,
    maxLimit: env.MAX_PAGE_LIMIT,
  });
}

export default {
  PRODUCT_ID_COLUMN,
  getAssembledProducts,
  getAssembledProductIndex,
  getProductById,
  getProductsByIds,
  listProducts,
  searchProducts,
  advancedSearch,
};

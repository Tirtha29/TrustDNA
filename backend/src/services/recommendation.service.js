import csvReaderService from './csvReader.service.js';
import productService from './product.service.js';
import env from '../config/env.js';
import { numericRange } from '../utils/csvUtils.js';

/**
 * recommendation.service.js
 * ---------------------------------------------------------------------
 * Every product-relationship widget on the PDP, computed dynamically
 * from the ML pipeline's real datasets - nothing hardcoded:
 *
 *  - Similar Products:        raw/product_similarity.csv (content-based
 *                              similarity model output).
 *  - Frequently Bought
 *    Together:                raw/order_items.csv - products that show
 *                              up in the SAME order as this one.
 *  - Customers Also Bought:   raw/orders.csv + raw/order_items.csv -
 *                              other products bought (in ANY order) by
 *                              customers who bought this one.
 *  - Recommended Products:    a blended re-ranking of the similarity
 *                              candidate pool (+ same-category backfill)
 *                              by similarity, trust_score and
 *                              popularity_score together - distinct
 *                              from the raw similarity ordering above.
 *
 * All four return full, review/trust/image-enriched product objects
 * (via product.service's getAssembledProductIndex) so the frontend can
 * render them with the exact same <ProductCard /> used everywhere else.
 * ---------------------------------------------------------------------
 */

const PRODUCT_ID_COLUMN = 'product_id';
const SIMILARITY_CANDIDATES = ['product_similarity'];
const ORDER_ITEMS_CANDIDATES = ['order_items'];
const ORDERS_CANDIDATES = ['orders'];

async function loadSimilarity() {
  const { rows } = await csvReaderService.readFirstAvailable(SIMILARITY_CANDIDATES);
  return rows;
}

async function loadOrderItems() {
  const { rows } = await csvReaderService.readFirstAvailable(ORDER_ITEMS_CANDIDATES);
  return rows;
}

async function loadOrders() {
  const { rows } = await csvReaderService.readFirstAvailable(ORDERS_CANDIDATES);
  return rows;
}

/** order_id -> Set<product_id> (deduped, so repeat line-items don't inflate co-occurrence). */
function buildOrderProductIndex(orderItems) {
  const map = new Map();
  for (const item of orderItems) {
    const oid = item.order_id;
    const pid = item.product_id;
    if (!oid || !pid) continue;
    if (!map.has(oid)) map.set(oid, new Set());
    map.get(oid).add(pid);
  }
  return map;
}

/** product_id -> Set<order_id>, inverted from orderProductIndex. */
function buildProductOrderIndex(orderProductIndex) {
  const map = new Map();
  for (const [oid, productSet] of orderProductIndex.entries()) {
    for (const pid of productSet) {
      if (!map.has(pid)) map.set(pid, new Set());
      map.get(pid).add(oid);
    }
  }
  return map;
}

/** order_id -> customer_id. */
function buildOrderCustomerIndex(orders) {
  const map = new Map();
  for (const o of orders) {
    if (o.order_id) map.set(o.order_id, o.customer_id);
  }
  return map;
}

/** customer_id -> Set<order_id>, inverted from orderCustomerIndex. */
function buildCustomerOrderIndex(orderCustomerIndex) {
  const map = new Map();
  for (const [oid, cid] of orderCustomerIndex.entries()) {
    if (!cid) continue;
    if (!map.has(cid)) map.set(cid, new Set());
    map.get(cid).add(oid);
  }
  return map;
}

/** Rank a Map<product_id, count> descending and attach the enriched product. */
function rankAndEnrich(countMap, productIndex, limit, extraKey) {
  return Array.from(countMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([productId, count]) => {
      const product = productIndex.get(productId);
      if (!product) return null;
      return { [extraKey]: count, product };
    })
    .filter(Boolean);
}

/**
 * Similar Products - starts from the content-based similarity model in
 * product_similarity.csv (same-category products backfill the pool for
 * cold-start items with few/no similarity rows), then keeps only the
 * candidates whose trust_score is HIGHER than the currently-open
 * product's trust_score, so the rail always steers the shopper toward
 * more trustworthy alternatives. Ranked by trust_score first, similarity
 * as the tiebreaker. If nothing in the pool beats the current product's
 * trust score, falls back to the highest-trust candidates available
 * (still similar/same-category) rather than showing an empty rail.
 */
async function getSimilarProducts(productId, { limit } = {}) {
  const resultLimit = Number(limit) || env.DEFAULT_RECOMMENDATION_LIMIT;

  const [similarity, productIndex] = await Promise.all([
    loadSimilarity(),
    productService.getAssembledProductIndex(),
  ]);

  const sourceProduct = productIndex.get(productId);
  const sourceTrustScore = sourceProduct ? Number(sourceProduct.trust_score) || 0 : null;

  const direct = similarity.filter((row) => row[PRODUCT_ID_COLUMN] === productId);
  const reverse = similarity.filter((row) => row.similar_product_id === productId);

  const combined = [
    ...direct.map((row) => ({
      product_id: row.similar_product_id,
      similarity_basis: row.similarity_basis,
      similarity_score: row.similarity_score,
    })),
    ...reverse.map((row) => ({
      product_id: row[PRODUCT_ID_COLUMN],
      similarity_basis: row.similarity_basis,
      similarity_score: row.similarity_score,
    })),
  ];

  const deduped = new Map();
  for (const item of combined) {
    if (item.product_id === productId) continue;
    if (!deduped.has(item.product_id) || deduped.get(item.product_id).similarity_score < item.similarity_score) {
      deduped.set(item.product_id, item);
    }
  }

  // Backfill with same-category products so there's always a decent pool
  // to rank by trust, even when the similarity model has few rows for
  // this item.
  if (sourceProduct) {
    for (const p of productIndex.values()) {
      if (p.product_id === productId || p.category !== sourceProduct.category) continue;
      if (!deduped.has(p.product_id)) {
        deduped.set(p.product_id, {
          product_id: p.product_id,
          similarity_basis: 'category',
          similarity_score: null,
        });
      }
    }
  }

  const candidates = Array.from(deduped.values())
    .map((c) => {
      const product = productIndex.get(c.product_id);
      if (!product) return null;
      return { ...c, product, trust_score: Number(product.trust_score) || 0 };
    })
    .filter(Boolean);

  const higherTrust = sourceTrustScore === null
    ? candidates
    : candidates.filter((c) => c.trust_score > sourceTrustScore);

  let pool = higherTrust;
  let source = 'similarity_higher_trust';

  if (pool.length === 0) {
    // Nothing beats the current product's trust score - fall back to the
    // best-available similar/same-category candidates instead of an
    // empty rail.
    pool = candidates;
    source = 'similarity_best_available_trust';
  }

  pool.sort((a, b) => {
    if (b.trust_score !== a.trust_score) return b.trust_score - a.trust_score;
    return (Number(b.similarity_score) || 0) - (Number(a.similarity_score) || 0);
  });

  const data = pool.slice(0, resultLimit).map((c) => ({
    similarity_basis: c.similarity_basis,
    similarity_score: c.similarity_score,
    trust_score: c.trust_score,
    product: c.product,
  }));

  return { source_product_id: productId, source_trust_score: sourceTrustScore, source, data };
}

/**
 * Frequently Bought Together - products that appear in the SAME
 * order_id as this product, ranked by co-occurrence count.
 */
async function getFrequentlyBoughtTogether(productId, { limit } = {}) {
  const resultLimit = Number(limit) || env.DEFAULT_RECOMMENDATION_LIMIT;

  const [orderItems, productIndex] = await Promise.all([
    loadOrderItems(),
    productService.getAssembledProductIndex(),
  ]);

  const orderProductIndex = buildOrderProductIndex(orderItems);
  const productOrderIndex = buildProductOrderIndex(orderProductIndex);

  const targetOrders = productOrderIndex.get(productId) || new Set();
  const counts = new Map();

  for (const oid of targetOrders) {
    const productsInOrder = orderProductIndex.get(oid) || new Set();
    for (const pid of productsInOrder) {
      if (pid === productId) continue;
      counts.set(pid, (counts.get(pid) || 0) + 1);
    }
  }

  const data = rankAndEnrich(counts, productIndex, resultLimit, 'co_purchase_count').map((row) => ({
    ...row,
    together_rate: targetOrders.size > 0 ? Number((row.co_purchase_count / targetOrders.size).toFixed(3)) : null,
  }));

  return {
    source_product_id: productId,
    source: 'order_basket_co_occurrence',
    orders_analyzed: targetOrders.size,
    data,
  };
}

/**
 * Customers Also Bought - other products purchased (in any order) by
 * customers who bought this product, ranked by how many of those
 * customers also bought each other product.
 */
async function getCustomersAlsoBought(productId, { limit } = {}) {
  const resultLimit = Number(limit) || env.DEFAULT_RECOMMENDATION_LIMIT;

  const [orderItems, orders, productIndex] = await Promise.all([
    loadOrderItems(),
    loadOrders(),
    productService.getAssembledProductIndex(),
  ]);

  const orderProductIndex = buildOrderProductIndex(orderItems);
  const productOrderIndex = buildProductOrderIndex(orderProductIndex);
  const orderCustomerIndex = buildOrderCustomerIndex(orders);
  const customerOrderIndex = buildCustomerOrderIndex(orderCustomerIndex);

  const targetOrders = productOrderIndex.get(productId) || new Set();
  const customers = new Set();
  for (const oid of targetOrders) {
    const cid = orderCustomerIndex.get(oid);
    if (cid) customers.add(cid);
  }

  const counts = new Map();
  for (const cid of customers) {
    const customerOrders = customerOrderIndex.get(cid) || new Set();
    for (const oid of customerOrders) {
      const productsInOrder = orderProductIndex.get(oid) || new Set();
      for (const pid of productsInOrder) {
        if (pid === productId) continue;
        counts.set(pid, (counts.get(pid) || 0) + 1);
      }
    }
  }

  const data = rankAndEnrich(counts, productIndex, resultLimit, 'customer_overlap_count').map((row) => ({
    ...row,
    customer_overlap_rate:
      customers.size > 0 ? Number((row.customer_overlap_count / customers.size).toFixed(3)) : null,
  }));

  return {
    source_product_id: productId,
    source: 'customer_purchase_overlap',
    customers_analyzed: customers.size,
    data,
  };
}

/**
 * Recommended Products - a blended re-ranking (distinct from raw
 * "Similar Products") that scores the similarity candidate pool +
 * same-category backfill by:
 *   0.5 * similarity_score (0-1)
 * + 0.3 * trust_score/100
 * + 0.2 * normalized popularity_score
 */
async function getRecommendedProducts(productId, { limit } = {}) {
  const resultLimit = Number(limit) || env.DEFAULT_RECOMMENDATION_LIMIT;

  const [similarity, productIndex] = await Promise.all([
    loadSimilarity(),
    productService.getAssembledProductIndex(),
  ]);

  const sourceProduct = productIndex.get(productId);
  if (!sourceProduct) {
    return { source_product_id: productId, source: 'none', data: [] };
  }

  const simMap = new Map();
  for (const row of similarity) {
    if (row[PRODUCT_ID_COLUMN] === productId && row.similar_product_id !== productId) {
      const s = Number(row.similarity_score) || 0;
      if (!simMap.has(row.similar_product_id) || simMap.get(row.similar_product_id) < s) {
        simMap.set(row.similar_product_id, s);
      }
    } else if (row.similar_product_id === productId && row[PRODUCT_ID_COLUMN] !== productId) {
      const s = Number(row.similarity_score) || 0;
      if (!simMap.has(row[PRODUCT_ID_COLUMN]) || simMap.get(row[PRODUCT_ID_COLUMN]) < s) {
        simMap.set(row[PRODUCT_ID_COLUMN], s);
      }
    }
  }

  const allProducts = Array.from(productIndex.values());
  const popRange = numericRange(allProducts, 'popularity_score');

  const candidateIds = new Set(simMap.keys());
  // Backfill with same-category products so there's always a sizeable,
  // rankable pool even when the similarity model has few rows for this item.
  for (const p of allProducts) {
    if (candidateIds.size >= resultLimit * 5) break;
    if (p.product_id !== productId && p.category === sourceProduct.category) {
      candidateIds.add(p.product_id);
    }
  }
  candidateIds.delete(productId);

  const scored = Array.from(candidateIds)
    .map((pid) => {
      const product = productIndex.get(pid);
      if (!product) return null;

      const similarityScore = simMap.get(pid) ?? 0;
      const trustScore = Number(product.trust_score) || 0;
      const popularityRaw = Number(product.popularity_score) || 0;
      const popularityNorm =
        popRange.max !== null && popRange.max > popRange.min
          ? (popularityRaw - popRange.min) / (popRange.max - popRange.min)
          : 0;

      const recommendationScore = similarityScore * 0.5 + (trustScore / 100) * 0.3 + popularityNorm * 0.2;

      return {
        recommendation_score: Number(recommendationScore.toFixed(4)),
        similarity_score: simMap.has(pid) ? similarityScore : null,
        product,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.recommendation_score - a.recommendation_score)
    .slice(0, resultLimit);

  return {
    source_product_id: productId,
    source: 'blended_similarity_trust_popularity',
    data: scored,
  };
}

export default {
  getSimilarProducts,
  getFrequentlyBoughtTogether,
  getCustomersAlsoBought,
  getRecommendedProducts,
};

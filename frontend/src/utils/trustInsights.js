import { toPercent } from './format.js';

/**
 * trustInsights.js
 * ---------------------------------------------------------------------
 * The `/products/:id` and `/trust/:id` responses expose raw ML feature
 * columns (fractions, engineered indices, normalized scores). This
 * module turns those into the human-facing numbers and copy the Product
 * Details page shows on the TrustDNA card, without hardcoding any
 * product-specific values - everything is derived from whatever the
 * pipeline actually returned.
 * ---------------------------------------------------------------------
 */

/** 'high' | 'mid' | 'low' bucket for a 0-100 score, used for badge color. */
export function scoreTier(score) {
  const num = Number(score);
  if (Number.isNaN(num)) return 'mid';
  if (num >= 75) return 'high';
  if (num >= 55) return 'mid';
  return 'low';
}

const TIER_BY_GRADE = { A: 'high', B: 'mid', C: 'low', D: 'low' };

export function tierFromGradeOrScore(grade, score) {
  return TIER_BY_GRADE[grade] || scoreTier(score);
}

/**
 * Build the set of display-ready percentages for the TrustDNA card and
 * the delivery/returns card from the assembled product + trust payload.
 * Falls back gracefully field-by-field since not every product has
 * every signal (cold-start products especially).
 */
export function deriveTrustMetrics(product = {}, trust = {}) {
  const explanation = trust.explanation || {};

  // seller_rating on the ML dataset is already a normalized 0-1 score.
  const sellerReliabilityPct = toPercent(
    product.seller_rating ?? explanation.seller_reliability
  );

  const reviewConfidencePct = toPercent(
    explanation.review_confidence ?? product.avg_review_authenticity / 100
  );

  const deliveryReliabilityPct = toPercent(
    explanation.on_time_rate ?? product.on_time_rate
  );

  // "Product quality" stands in for the absence of a dedicated quality
  // score: the average customer star rating (0-5), rescaled to 0-100.
  const rawRating = Number(product.avg_rating ?? product.weighted_rating);
  const productQualityPct = Number.isFinite(rawRating) && rawRating > 0
    ? toPercent(Math.min(rawRating, 5) / 5)
    : null;

  const returnRatePct = toPercent(product.return_rate ?? explanation.product_return_rate);
  const cancellationRatePct = toPercent(product.cancellation_rate);

  // Delivery probability mirrors on-time delivery reliability - it's the
  // same underlying signal (share of past orders delivered on schedule),
  // surfaced separately in the Delivery & Returns panel.
  const deliveryProbabilityPct = deliveryReliabilityPct;

  return {
    trustScore: trust.trust_score ?? product.trust_score ?? null,
    trustGrade: trust.trust_grade ?? product.trust_grade ?? null,
    sellerReliabilityPct,
    reviewConfidencePct,
    deliveryReliabilityPct,
    productQualityPct,
    returnRatePct,
    cancellationRatePct,
    deliveryProbabilityPct,
  };
}

/**
 * Generate a short, deterministic, rule-based explanation of *why* a
 * product has the trust score it does, from the same signals shown on
 * the card. No ML/LLM call - just plain-language rules over numbers
 * that are already on the page.
 */
export function generateTrustReasons(product = {}, trust = {}) {
  const m = deriveTrustMetrics(product, trust);
  const reasons = [];
  const isColdStart = String(trust.cold_start ?? product.cold_start) === '1';

  if (isColdStart) {
    reasons.push('This is a newer listing, so the score leans on seller and category history while it builds up its own order data.');
  }

  if (m.sellerReliabilityPct !== null) {
    if (m.sellerReliabilityPct >= 80) {
      reasons.push(`Sold by a highly rated, verified seller (${m.sellerReliabilityPct}% seller reliability).`);
    } else if (m.sellerReliabilityPct >= 60) {
      reasons.push(`Sold by a reasonably reliable seller (${m.sellerReliabilityPct}% seller reliability).`);
    } else {
      reasons.push(`Seller reliability is on the lower side (${m.sellerReliabilityPct}%) - worth a closer look before ordering.`);
    }
  }

  if (m.deliveryReliabilityPct !== null) {
    if (m.deliveryReliabilityPct >= 85) {
      reasons.push(`Strong delivery track record - ${m.deliveryReliabilityPct}% of past orders arrived on time.`);
    } else if (m.deliveryReliabilityPct >= 60) {
      reasons.push(`Delivery is generally on schedule (${m.deliveryReliabilityPct}% on-time rate).`);
    } else {
      reasons.push(`Delivery timing has been inconsistent for this product (${m.deliveryReliabilityPct}% on-time).`);
    }
  }

  if (m.returnRatePct !== null) {
    if (m.returnRatePct <= 5) {
      reasons.push(`Very low return rate (${m.returnRatePct}%), suggesting the product matches its listing.`);
    } else if (m.returnRatePct <= 12) {
      reasons.push(`Return rate is moderate (${m.returnRatePct}%).`);
    } else {
      reasons.push(`Return rate is higher than average (${m.returnRatePct}%) - check size/fit details closely.`);
    }
  }

  const reviewCount = Number(product.review_count ?? 0);
  if (reviewCount > 0 && m.reviewConfidencePct !== null) {
    if (m.reviewConfidencePct >= 70) {
      reasons.push(`Reviews for this product show strong authenticity signals across ${reviewCount} review${reviewCount === 1 ? '' : 's'}.`);
    } else {
      reasons.push(`Review authenticity signals are mixed across ${reviewCount} review${reviewCount === 1 ? '' : 's'} - read a few before deciding.`);
    }
  } else {
    reasons.push('Not enough reviews yet to weigh in on review authenticity.');
  }

  return reasons;
}

export default { scoreTier, tierFromGradeOrScore, deriveTrustMetrics, generateTrustReasons };

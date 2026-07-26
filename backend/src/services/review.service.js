import csvReaderService from './csvReader.service.js';
import env from '../config/env.js';
import {
  groupBy,
  indexBy,
  sortRows,
  paginateRows,
  generateSummaryFromReviews,
} from '../utils/csvUtils.js';

/**
 * review.service.js
 * ---------------------------------------------------------------------
 * Reviews for a product, enriched with:
 *  - ML authenticity scoring (predictions/review_authenticity), joined
 *    on review_id.
 *  - Per-review aspect sentiment (raw/review_aspects), grouped by
 *    review_id into an `aspects` array.
 *  - Numeric rating stats (processed/product_review_summary) - the ONE
 *    source of truth for weighted_rating / avg_rating / review_count /
 *    avg_review_authenticity. review_stats.csv is deliberately NOT used
 *    here so there's a single unambiguous stats source per product.
 *  - The narrative review summary, attached as `summary.summary_text`.
 *    Sourced from review_summaries.csv (columns: product_id, summary)
 *    when a row exists for the product. If review_summaries.csv has no
 *    row for this product, a summary is generated on the fly from the
 *    product's actual reviews (raw/reviews.csv) instead.
 * ---------------------------------------------------------------------
 */

const PRODUCT_ID_COLUMN = 'product_id';
const REVIEW_ID_COLUMN = 'review_id';

const REVIEWS_CANDIDATES = ['reviews'];
const AUTHENTICITY_CANDIDATES = ['review_authenticity'];
const ASPECTS_CANDIDATES = ['review_aspects'];
const SUMMARY_CANDIDATES = ['product_review_summary'];
const TEXT_SUMMARY_CANDIDATES = ['review_summaries'];

async function getReviewsForProduct(
  productId,
  { page, limit, sort = 'review_date', order = 'desc' } = {}
) {
  const [
    { rows: allReviews },
    { rows: authenticity },
    { rows: aspects },
    { rows: summaries },
    { rows: textSummaries },
  ] = await Promise.all([
    csvReaderService.readFirstAvailable(REVIEWS_CANDIDATES),
    csvReaderService.readFirstAvailable(AUTHENTICITY_CANDIDATES),
    csvReaderService.readFirstAvailable(ASPECTS_CANDIDATES),
    csvReaderService.readFirstAvailable(SUMMARY_CANDIDATES),
    csvReaderService.readFirstAvailable(TEXT_SUMMARY_CANDIDATES),
  ]);

  const productReviews = allReviews.filter(
    (review) => review[PRODUCT_ID_COLUMN] === productId
  );

  const authenticityIndex = indexBy(authenticity, REVIEW_ID_COLUMN);
  const aspectGroups = groupBy(aspects, REVIEW_ID_COLUMN);

  const enrichedReviews = productReviews.map((review) => {
    const reviewId = review[REVIEW_ID_COLUMN];
    const authenticityRow = authenticityIndex.get(reviewId);
    const reviewAspects = (aspectGroups.get(reviewId) || []).map((a) => ({
      aspect: a.aspect,
      sentiment: a.sentiment,
      aspect_score: a.aspect_score,
    }));

    return {
      ...review,
      ...(authenticityRow
        ? {
            authenticity_score: authenticityRow.authenticity_score,
            review_label: authenticityRow.review_label,
            ml_authenticity: authenticityRow.ml_authenticity,
            duplicate_review: authenticityRow.duplicate_review,
          }
        : {}),
      aspects: reviewAspects,
    };
  });

  const sorted = sortRows(enrichedReviews, sort, order);
  const paginated = paginateRows(sorted, {
    page,
    limit: limit || env.DEFAULT_PAGE_LIMIT,
    maxLimit: env.MAX_PAGE_LIMIT,
  });

  const summaryIndex = indexBy(summaries, PRODUCT_ID_COLUMN);
  const textSummaryIndex = indexBy(textSummaries, PRODUCT_ID_COLUMN);

  const statsRow = summaryIndex.get(productId) || null;
  const textRow = textSummaryIndex.get(productId) || null;

  // Prefer the precomputed review_summaries.csv row; if this product has
  // none, synthesize a short summary from its actual reviews instead.
  const summaryText =
    textRow?.summary || generateSummaryFromReviews(productReviews);

  const summary =
    statsRow || summaryText
      ? {
          ...statsRow,
          product_id: productId,
          summary_text: summaryText || null,
        }
      : null;

  return {
    summary,
    ...paginated,
  };
}

export default { getReviewsForProduct };

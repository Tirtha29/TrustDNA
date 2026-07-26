import csvReaderService from './csvReader.service.js';
import { indexBy } from '../utils/csvUtils.js';

/**
 * trust.service.js
 * ---------------------------------------------------------------------
 * The "TrustDNA" score for a single product: the ML pipeline's latest
 * prediction from predictions/final_product_trust_scores.csv - the
 * single source of truth for trust_score/trust_grade/cold_start - plus
 * whatever explanatory signals are available on the enriched
 * product/ML-feature dataset (popularity, seller reliability, review
 * confidence, etc.) so the API response is self-explanatory without
 * the frontend needing separate calls.
 * ---------------------------------------------------------------------
 */

const PRODUCT_ID_COLUMN = 'product_id';

const TRUST_CANDIDATES = ['final_product_trust_scores'];
const EXPLAIN_CANDIDATES = ['product_ml_dataset', 'master_product_features', 'product_features'];

async function getTrustForProduct(productId) {
  const [{ rows: trustRows }, { rows: explainRows }] = await Promise.all([
    csvReaderService.readFirstAvailable(TRUST_CANDIDATES),
    csvReaderService.readFirstAvailable(EXPLAIN_CANDIDATES),
  ]);

  const trustIndex = indexBy(trustRows, PRODUCT_ID_COLUMN);
  const explainIndex = indexBy(explainRows, PRODUCT_ID_COLUMN);

  const trustRow = trustIndex.get(productId);
  const explainRow = explainIndex.get(productId);

  if (!trustRow && !explainRow) return null;

  const explanationFields = [
    'popularity_score',
    'seller_reliability',
    'review_confidence',
    'discount_ratio',
    'review_density',
    'product_return_rate',
    'on_time_rate',
    'cold_start_confidence',
  ];

  const explanation = {};
  if (explainRow) {
    for (const field of explanationFields) {
      if (field in explainRow) explanation[field] = explainRow[field];
    }
  }

  return {
    product_id: productId,
    trust_score: trustRow?.trust_score ?? explainRow?.trust_score ?? null,
    trust_grade: trustRow?.trust_grade ?? explainRow?.trust_grade ?? null,
    cold_start: trustRow?.cold_start ?? explainRow?.cold_start ?? null,
    seller_id: trustRow?.seller_id ?? explainRow?.seller_id ?? null,
    explanation,
  };
}

export default { getTrustForProduct };

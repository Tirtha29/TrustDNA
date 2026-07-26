import recommendationService from '../services/recommendation.service.js';

function respond(res, result) {
  const { data, source_product_id, ...rest } = result;
  res.status(200).json({
    success: true,
    data,
    meta: { total: data.length, source_product_id, ...rest },
  });
}

/** GET /api/recommendations/:id/similar - content-based similarity model. */
export async function getSimilar(req, res, next) {
  try {
    const { id } = req.params;
    const { limit } = req.query;
    const result = await recommendationService.getSimilarProducts(id, { limit });
    respond(res, result);
  } catch (err) {
    next(err);
  }
}

/** GET /api/recommendations/:id/frequently-bought-together - same-order co-occurrence. */
export async function getFrequentlyBoughtTogether(req, res, next) {
  try {
    const { id } = req.params;
    const { limit } = req.query;
    const result = await recommendationService.getFrequentlyBoughtTogether(id, { limit });
    respond(res, result);
  } catch (err) {
    next(err);
  }
}

/** GET /api/recommendations/:id/customers-also-bought - customer purchase overlap. */
export async function getCustomersAlsoBought(req, res, next) {
  try {
    const { id } = req.params;
    const { limit } = req.query;
    const result = await recommendationService.getCustomersAlsoBought(id, { limit });
    respond(res, result);
  } catch (err) {
    next(err);
  }
}

/** GET /api/recommendations/:id/recommended - blended similarity+trust+popularity. */
export async function getRecommended(req, res, next) {
  try {
    const { id } = req.params;
    const { limit } = req.query;
    const result = await recommendationService.getRecommendedProducts(id, { limit });
    respond(res, result);
  } catch (err) {
    next(err);
  }
}

/** GET /api/recommendations/:id - back-compat default, same as /similar. */
export async function getRecommendations(req, res, next) {
  return getSimilar(req, res, next);
}

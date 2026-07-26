import reviewService from '../services/review.service.js';

export async function getReviews(req, res, next) {
  try {
    const { id } = req.params;
    const { page, limit, sort, order } = req.query;

    const result = await reviewService.getReviewsForProduct(id, {
      page,
      limit,
      sort,
      order,
    });

    if (!result.summary && result.data.length === 0) {
      res.status(200).json({
        success: true,
        data: [],
        meta: { total: 0, page: 1, limit: 0, totalPages: 1 },
        summary: null,
        message: 'No reviews found for this product',
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: result.data,
      meta: result.meta,
      summary: result.summary,
    });
  } catch (err) {
    next(err);
  }
}

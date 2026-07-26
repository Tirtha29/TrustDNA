import deliveryService from '../services/delivery.service.js';

export async function getDelivery(req, res, next) {
  try {
    const { id } = req.params;
    const { page, limit } = req.query;

    const result = await deliveryService.getDeliveryForProduct(id, { page, limit });

    if (!result.summary) {
      res.status(200).json({
        success: true,
        data: [],
        meta: result.meta,
        summary: null,
        message: 'No delivery history found for this product',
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

import trustService from '../services/trust.service.js';

export async function getTrust(req, res, next) {
  try {
    const { id } = req.params;
    const trust = await trustService.getTrustForProduct(id);

    if (!trust) {
      res.status(404).json({ success: false, message: 'Trust data not found for this product' });
      return;
    }

    res.status(200).json({ success: true, data: trust });
  } catch (err) {
    next(err);
  }
}

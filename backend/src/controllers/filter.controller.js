import filterService from '../services/filter.service.js';

export async function getFilters(req, res, next) {
  try {
    const filters = await filterService.getFilters();
    res.status(200).json({ success: true, data: filters });
  } catch (err) {
    next(err);
  }
}

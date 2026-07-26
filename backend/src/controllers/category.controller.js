import categoryService from '../services/category.service.js';

export async function listCategories(req, res, next) {
  try {
    const categories = await categoryService.getAllCategories();
    res.status(200).json({ success: true, data: categories, meta: { total: categories.length } });
  } catch (err) {
    next(err);
  }
}

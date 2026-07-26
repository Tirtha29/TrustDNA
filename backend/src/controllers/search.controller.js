import productService from '../services/product.service.js';
import { parseFiltersFromQuery } from './product.controller.js';

export async function search(req, res, next) {
  try {
    const { q, page, limit, sort, order } = req.query;

    if (!q || !String(q).trim()) {
      res.status(400).json({
        success: false,
        message: 'Query parameter "q" is required',
      });
      return;
    }

    const filters = parseFiltersFromQuery(req.query);
    const { data, meta } = await productService.searchProducts(q, {
      filters,
      page,
      limit,
      sort,
      order,
    });

    res.status(200).json({ success: true, data, meta, query: q });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/search/advanced
 * Structured multi-field search: name, brand, category, color, material.
 * All fields optional but at least one is required; provided fields AND.
 */
export async function advancedSearch(req, res, next) {
  try {
    const { name, brand, category, color, material, page, limit, sort, order } = req.query;

    if (!name && !brand && !category && !color && !material) {
      res.status(400).json({
        success: false,
        message:
          'Provide at least one of: name, brand, category, color, material',
      });
      return;
    }

    const { data, meta } = await productService.advancedSearch({
      name,
      brand,
      category,
      color,
      material,
      page,
      limit,
      sort,
      order,
    });

    res.status(200).json({
      success: true,
      data,
      meta,
      query: { name, brand, category, color, material },
    });
  } catch (err) {
    next(err);
  }
}

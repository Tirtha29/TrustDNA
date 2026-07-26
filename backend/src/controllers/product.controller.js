import productService from '../services/product.service.js';

const RESERVED_QUERY_KEYS = new Set(['page', 'limit', 'sort', 'order', 'search', 'q']);

/**
 * Turn arbitrary query params into a generic filter object understood by
 * csvUtils.applyFilters, without hardcoding which product columns are
 * filterable:
 *   ?category=Kurtas            -> { category: 'Kurtas' }
 *   ?brand=Nike,Adidas          -> { brand: ['Nike', 'Adidas'] }
 *   ?min_selling_price=500      -> { selling_price: { min: 500 } }
 *   ?max_selling_price=2000     -> { selling_price: { max: 2000 } }
 */
function parseFiltersFromQuery(query) {
  const filters = {};

  for (const [key, value] of Object.entries(query)) {
    if (RESERVED_QUERY_KEYS.has(key)) continue;

    if (key.startsWith('min_')) {
      const column = key.slice(4);
      filters[column] = { ...(filters[column] || {}), min: value };
    } else if (key.startsWith('max_')) {
      const column = key.slice(4);
      filters[column] = { ...(filters[column] || {}), max: value };
    } else if (String(value).includes(',')) {
      filters[key] = String(value).split(',').map((v) => v.trim());
    } else {
      filters[key] = value;
    }
  }

  return filters;
}

export async function listProducts(req, res, next) {
  try {
    const { page, limit, sort, order, search } = req.query;
    const filters = parseFiltersFromQuery(req.query);

    const { data, meta } = await productService.listProducts({
      filters,
      search,
      sort,
      order,
      page,
      limit,
    });

    res.status(200).json({ success: true, data, meta });
  } catch (err) {
    next(err);
  }
}

export async function getProduct(req, res, next) {
  try {
    const { id } = req.params;
    const product = await productService.getProductById(id);

    if (!product) {
      res.status(404).json({ success: false, message: 'Product not found' });
      return;
    }

    res.status(200).json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
}

const MAX_BATCH_IDS = 50;

/**
 * GET /api/products/batch?ids=P00001,P00002,...
 * Used by client-tracked flows (e.g. "Recently Viewed") that hold a
 * list of product ids outside the CSVs and need the current, full
 * product record for each - order of `ids` is preserved.
 */
export async function getProductsBatch(req, res, next) {
  try {
    const { ids } = req.query;
    const idList = (ids ? String(ids).split(',') : [])
      .map((id) => id.trim())
      .filter(Boolean)
      .slice(0, MAX_BATCH_IDS);

    if (idList.length === 0) {
      res.status(200).json({ success: true, data: [], meta: { total: 0 } });
      return;
    }

    const products = await productService.getProductsByIds(idList);
    res.status(200).json({ success: true, data: products, meta: { total: products.length } });
  } catch (err) {
    next(err);
  }
}

export { parseFiltersFromQuery };

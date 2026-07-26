import productService from './product.service.js';
import env from '../config/env.js';
import {
  isIdLikeColumn,
  inferColumnTypes,
  distinctValues,
  numericRange,
} from '../utils/csvUtils.js';

/**
 * filter.service.js
 * ---------------------------------------------------------------------
 * Builds /filters facets entirely from the product dataset's actual
 * columns and values - no column list or category value is hardcoded.
 * A string column becomes a categorical facet if its cardinality is low
 * enough to be useful as a UI filter; a numeric column becomes a range
 * facet. ID-like columns (product_id, seller_id, ...) are excluded.
 * ---------------------------------------------------------------------
 */

async function getFilters() {
  const products = await productService.getAssembledProducts();
  if (products.length === 0) {
    return { categorical: {}, numeric: {}, total: 0 };
  }

  const types = inferColumnTypes(products);
  const categorical = {};
  const numeric = {};

  for (const [column, type] of Object.entries(types)) {
    if (isIdLikeColumn(column)) continue;

    if (type === 'string') {
      const values = distinctValues(products, column);
      if (values.length > 1 && values.length <= env.FACET_MAX_CARDINALITY) {
        categorical[column] = values;
      }
    } else if (type === 'number') {
      const range = numericRange(products, column);
      if (range.min !== null && range.max !== null && range.min !== range.max) {
        numeric[column] = range;
      }
    }
  }

  return { categorical, numeric, total: products.length };
}

export default { getFilters };

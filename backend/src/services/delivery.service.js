import csvReaderService from './csvReader.service.js';
import env from '../config/env.js';
import {
  inferColumnTypes,
  average,
  trueRate,
  sortRows,
  paginateRows,
} from '../utils/csvUtils.js';

/**
 * delivery.service.js
 * ---------------------------------------------------------------------
 * Delivery performance for a single product, aggregated from its order
 * history. Rather than hardcoding which columns to average, it inspects
 * whatever numeric/boolean columns actually exist on the delivery
 * dataset and summarizes each one automatically.
 * ---------------------------------------------------------------------
 */

const PRODUCT_ID_COLUMN = 'product_id';
const DELIVERY_CANDIDATES = ['master_delivery', 'orders'];

// Columns that, when present and numeric/boolean, are worth summarizing.
// If absent on a given dataset they're simply skipped - nothing breaks.
const SUMMARY_NUMERIC_FIELDS = [
  'delivery_days',
  'dispatch_days',
  'distance_km',
  'estimated_days',
  'delivery_delay',
];
const SUMMARY_RATE_FIELDS = ['delivered_on_time', 'restock_required', 'low_stock'];

async function getDeliveryForProduct(productId, { page, limit } = {}) {
  const { rows } = await csvReaderService.readFirstAvailable(DELIVERY_CANDIDATES);

  const productOrders = rows.filter((row) => row[PRODUCT_ID_COLUMN] === productId);
  if (productOrders.length === 0) {
    return { summary: null, data: [], meta: { total: 0, page: 1, limit: 0, totalPages: 1 } };
  }

  const types = inferColumnTypes(productOrders);

  const numericSummary = {};
  for (const field of SUMMARY_NUMERIC_FIELDS) {
    if (types[field] === 'number') {
      numericSummary[field] = average(productOrders, field);
    }
  }

  const rateSummary = {};
  for (const field of SUMMARY_RATE_FIELDS) {
    if (field in productOrders[0]) {
      rateSummary[field] = trueRate(productOrders, field);
    }
  }

  const sortColumn = 'order_date' in productOrders[0] ? 'order_date' : null;
  const sorted = sortColumn
    ? sortRows(productOrders, sortColumn, 'desc')
    : productOrders;

  const paginated = paginateRows(sorted, {
    page,
    limit: limit || env.DEFAULT_PAGE_LIMIT,
    maxLimit: env.MAX_PAGE_LIMIT,
  });

  return {
    summary: {
      totalOrders: productOrders.length,
      ...numericSummary,
      ...rateSummary,
    },
    ...paginated,
  };
}

export default { getDeliveryForProduct };

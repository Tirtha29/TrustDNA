import axiosInstance from '../axiosInstance.js';
import { ENDPOINTS } from '../endpoints.js';

const productService = {
  /**
   * Fetch products, filtered/sorted/paginated via query params.
   * @param {Object} params - e.g. { page, limit, sort, order, category, brand, min_selling_price, ... }
   */
  getAll: (params = {}) =>
    axiosInstance.get(ENDPOINTS.PRODUCTS.LIST, { params }),

  /**
   * Fetch a single product by its ID.
   * @param {string} productId
   */
  getById: (productId) =>
    axiosInstance.get(ENDPOINTS.PRODUCTS.DETAIL(productId)),

  /**
   * Batch-fetch full product records by id (order preserved). Used by
   * client-tracked flows like "Recently Viewed".
   * @param {string[]} ids
   */
  getBatch: (ids = []) =>
    axiosInstance.get(ENDPOINTS.PRODUCTS.BATCH, { params: { ids: ids.join(',') } }),
};

export default productService;

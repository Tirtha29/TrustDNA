import axiosInstance from '../axiosInstance.js';
import { ENDPOINTS } from '../endpoints.js';

const searchService = {
  /**
   * Free-text product search, with the same filter/sort/pagination
   * params supported by /products.
   * @param {string} query
   * @param {Object} params
   */
  search: (query, params = {}) =>
    axiosInstance.get(ENDPOINTS.SEARCH, { params: { q: query, ...params } }),

  /**
   * Structured, multi-field advanced search.
   * @param {Object} fields - { name, brand, category, color, material }
   * @param {Object} [params] - page/limit/sort/order
   */
  advancedSearch: (fields = {}, params = {}) =>
    axiosInstance.get(ENDPOINTS.SEARCH_ADVANCED, { params: { ...fields, ...params } }),
};

export default searchService;

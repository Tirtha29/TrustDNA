import axiosInstance from '../axiosInstance.js';
import { ENDPOINTS } from '../endpoints.js';

const reviewService = {
  /**
   * Fetch reviews (+ aspect sentiment, ML authenticity, product-level
   * summary) for a single product.
   * @param {string} productId
   * @param {Object} [params] - { page, limit, sort, order }
   */
  getByProductId: (productId, params = {}) =>
    axiosInstance.get(ENDPOINTS.REVIEWS.DETAIL(productId), { params }),
};

export default reviewService;

import axiosInstance from '../axiosInstance.js';
import { ENDPOINTS } from '../endpoints.js';

const recommendationService = {
  /** Similar Products - raw/product_similarity.csv content-based model. */
  getSimilar: (productId, params = {}) =>
    axiosInstance.get(ENDPOINTS.RECOMMENDATIONS.SIMILAR(productId), { params }),

  /** Frequently Bought Together - same-order co-occurrence (order_items.csv). */
  getFrequentlyBoughtTogether: (productId, params = {}) =>
    axiosInstance.get(ENDPOINTS.RECOMMENDATIONS.FREQUENTLY_BOUGHT_TOGETHER(productId), { params }),

  /** Customers Also Bought - customer purchase overlap (orders + order_items). */
  getCustomersAlsoBought: (productId, params = {}) =>
    axiosInstance.get(ENDPOINTS.RECOMMENDATIONS.CUSTOMERS_ALSO_BOUGHT(productId), { params }),

  /** Recommended Products - blended similarity + trust + popularity ranking. */
  getRecommended: (productId, params = {}) =>
    axiosInstance.get(ENDPOINTS.RECOMMENDATIONS.RECOMMENDED(productId), { params }),
};

export default recommendationService;

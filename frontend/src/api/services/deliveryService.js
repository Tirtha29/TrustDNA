import axiosInstance from '../axiosInstance.js';
import { ENDPOINTS } from '../endpoints.js';

const deliveryService = {
  /** Fetch order-history-derived delivery performance for a product. */
  getByProductId: (productId, params = {}) =>
    axiosInstance.get(ENDPOINTS.DELIVERY.DETAIL(productId), { params }),
};

export default deliveryService;

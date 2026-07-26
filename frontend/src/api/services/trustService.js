import axiosInstance from '../axiosInstance.js';
import { ENDPOINTS } from '../endpoints.js';

const trustService = {
  /** Fetch the detailed trust breakdown for a single product. */
  getByProductId: (productId) =>
    axiosInstance.get(ENDPOINTS.TRUST.DETAIL(productId)),
};

export default trustService;

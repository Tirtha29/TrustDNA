import axiosInstance from '../axiosInstance.js';
import { ENDPOINTS } from '../endpoints.js';

const categoryService = {
  /** Fetch all categories, derived dynamically from the product dataset. */
  getAll: () => axiosInstance.get(ENDPOINTS.CATEGORIES.LIST),
};

export default categoryService;

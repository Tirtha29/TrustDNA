import axiosInstance from '../axiosInstance.js';
import { ENDPOINTS } from '../endpoints.js';

const filterService = {
  /** Fetch the auto-generated categorical + numeric filter facets. */
  getFilters: () => axiosInstance.get(ENDPOINTS.FILTERS),
};

export default filterService;

// Central registry of backend API paths.
// Keep this in sync with backend/src/routes/*.

export const ENDPOINTS = {
  HEALTH: '/health',

  PRODUCTS: {
    LIST: '/products',
    DETAIL: (productId) => `/products/${productId}`,
    BATCH: '/products/batch',
  },

  CATEGORIES: {
    LIST: '/categories',
  },

  FILTERS: '/filters',

  SEARCH: '/search',
  SEARCH_ADVANCED: '/search/advanced',

  TRUST: {
    DETAIL: (productId) => `/trust/${productId}`,
  },

  DELIVERY: {
    DETAIL: (productId) => `/delivery/${productId}`,
  },

  RECOMMENDATIONS: {
    DETAIL: (productId) => `/recommendations/${productId}`,
    SIMILAR: (productId) => `/recommendations/${productId}/similar`,
    FREQUENTLY_BOUGHT_TOGETHER: (productId) => `/recommendations/${productId}/frequently-bought-together`,
    CUSTOMERS_ALSO_BOUGHT: (productId) => `/recommendations/${productId}/customers-also-bought`,
    RECOMMENDED: (productId) => `/recommendations/${productId}/recommended`,
  },

  REVIEWS: {
    DETAIL: (productId) => `/reviews/${productId}`,
  },
};

export default ENDPOINTS;

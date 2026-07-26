import axios from 'axios';

// In dev, Vite proxies "/api" to the backend (see vite.config.js).
// In prod, set VITE_API_BASE_URL to the deployed backend URL.
const baseURL = import.meta.env.VITE_API_BASE_URL || '/api';

const axiosInstance = axios.create({
  baseURL,
  timeout: 25000,
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosInstance.interceptors.request.use(
  (config) => config,
  (error) => Promise.reject(error)
);

axiosInstance.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message =
      error.response?.data?.message || error.message || 'Unexpected API error';

    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.error('[API Error]', message, error.response || error);
    }

    return Promise.reject({
      message,
      status: error.response?.status || 0,
      original: error,
    });
  }
);

export default axiosInstance;

import env from '../config/env.js';
import logger from '../utils/logger.js';

// eslint-disable-next-line no-unused-vars
export default function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode && err.statusCode >= 400 ? err.statusCode : 500;

  logger.error(`${req.method} ${req.originalUrl} ->`, err.message);

  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal server error',
    ...(env.isDevelopment ? { stack: err.stack } : {}),
  });
}

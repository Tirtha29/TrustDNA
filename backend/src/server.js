import app from './app.js';
import env from './config/env.js';
import logger from './utils/logger.js';
import csvReaderService from './services/csvReader.service.js';
import datasetRegistry from './services/datasetRegistry.service.js';
import productService from './services/product.service.js';
import refreshStatusService from './services/refreshStatus.service.js';

async function bootstrap() {
  // Watch every data directory (raw/processed/predictions) up front so
  // changes are picked up even before a dataset's first request.
  csvReaderService.watchAllDataDirs();

  const discovered = datasetRegistry.listAll();
  logger.info(
    `Discovered datasets - raw: ${discovered.raw.length}, processed: ${discovered.processed.length}, predictions: ${discovered.predictions.length}`
  );

  // Initialize refresh status service with watched directories
  const watchedDirs = env.DATASET_DIRS.map(d => d.path);
  refreshStatusService.setWatchedDirs(watchedDirs);
  logger.info(`Watching ${watchedDirs.length} data directories for changes`);

  // Warm the core product dataset so the first request isn't slow.
  try {
    const products = await productService.getAssembledProducts();
    logger.info(`Warmed product cache (${products.length} products)`);
  } catch (err) {
    logger.error('Failed to warm product cache on boot:', err.message);
  }

  // Polling safety-net: periodically re-checks every dataset that has
  // been loaded into cache and reparses it if its file changed on disk.
  csvReaderService.startPollingFallback();
  refreshStatusService.setPollingActive(true);
  logger.info(`Polling fallback started (interval: ${env.CSV_REFRESH_INTERVAL_MS}ms)`);

  app.listen(env.PORT, () => {
    logger.info(`TrustDNA backend listening on http://localhost:${env.PORT}`);
    logger.info(`Data root: ${env.DATA_DIR}`);
    logger.info(`  raw:         ${env.RAW_DIR}`);
    logger.info(`  processed:   ${env.PROCESSED_DIR}`);
    logger.info(`  predictions: ${env.PREDICTIONS_DIR}`);
    logger.info(`Status & refresh monitoring available at:`);
    logger.info(`  GET /api/health - Basic health check`);
    logger.info(`  GET /api/status - Comprehensive status report`);
    logger.info(`  GET /api/status/summary - Lightweight summary`);
    logger.info(`  GET /api/status/datasets - Dataset details`);
    logger.info(`  GET /api/status/warnings - Missing files only`);
    logger.info(`  POST /api/refresh - Manual refresh trigger`);
  });
}

bootstrap();

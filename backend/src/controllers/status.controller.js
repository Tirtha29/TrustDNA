import env from '../config/env.js';
import csvReaderService from '../services/csvReader.service.js';
import datasetRegistry from '../services/datasetRegistry.service.js';
import refreshStatusService from '../services/refreshStatus.service.js';

/**
 * GET /api/status
 * Comprehensive status report including:
 * - Last refresh time
 * - Loaded dataset counts (discovered vs cached)
 * - Missing file warnings
 * - File watching status
 * - Polling status
 */
export function getStatus(req, res, next) {
  try {
    const status = refreshStatusService.getStatus();
    res.status(200).json({
      success: true,
      ...status,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/status/summary
 * Lightweight status summary
 */
export function getStatusSummary(req, res, next) {
  try {
    const discovered = datasetRegistry.listAll();
    const cached = csvReaderService.listCachedDatasets();

    const discoveredCount =
      discovered.raw.length +
      discovered.processed.length +
      discovered.predictions.length;

    res.status(200).json({
      success: true,
      timestamp: new Date().toISOString(),
      datasets: {
        discovered: discoveredCount,
        loaded: cached.length,
      },
      lastRefresh: refreshStatusService.lastRefreshTime,
      uptime: {
        startTime: refreshStatusService.startTime,
        isMonitoring: refreshStatusService.pollingActive,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/status/datasets
 * Detailed dataset information
 */
export function getDatasetStatus(req, res, next) {
  try {
    const discovered = datasetRegistry.listAll();
    const cached = csvReaderService.listCachedDatasets();
    const cachedKeys = new Set(cached.map(c => c.key));

    const response = {
      success: true,
      timestamp: new Date().toISOString(),
      discovered: {
        count: discovered.raw.length + discovered.processed.length + discovered.predictions.length,
        byFolder: discovered,
      },
      loaded: {
        count: cached.length,
        datasets: cached,
      },
      notLoaded: {
        count: refreshStatusService.missingFiles.length,
        datasets: refreshStatusService.missingFiles,
      },
    };

    res.status(200).json(response);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/status/warnings
 * Only missing files and warnings
 */
export function getStatusWarnings(req, res, next) {
  try {
    const warnings = refreshStatusService.missingFiles;

    res.status(200).json({
      success: true,
      timestamp: new Date().toISOString(),
      warningsCount: warnings.length,
      warnings,
    });
  } catch (err) {
    next(err);
  }
}

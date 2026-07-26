import logger from '../utils/logger.js';
import csvReaderService from './csvReader.service.js';
import datasetRegistry from './datasetRegistry.service.js';

/**
 * refreshStatus.service.js
 * ---------------------------------------------------------------
 * Tracks refresh metadata: last refresh time, dataset counts,
 * missing files, and file change detection status.
 * Provides diagnostics for GET /api/status endpoint.
 * ---------------------------------------------------------------
 */

class RefreshStatusService {
  constructor() {
    this.lastRefreshTime = null;
    this.lastRefreshResults = [];
    this.missingFiles = [];
    this.watchedDirs = [];
    this.pollingActive = false;
    this.startTime = new Date().toISOString();
  }

  /**
   * Record a successful refresh operation
   * @param {Array} results - Results from csvReaderService.refreshAll()
   */
  recordRefresh(results) {
    this.lastRefreshTime = new Date().toISOString();
    this.lastRefreshResults = results || [];
    this.updateMissingFiles();
    
    logger.info(
      `Refresh recorded: ${results.length} datasets refreshed at ${this.lastRefreshTime}`
    );
  }

  /**
   * Record a single dataset refresh
   * @param {Object} result - Result from csvReaderService.refreshDataset()
   */
  recordDatasetRefresh(result) {
    this.lastRefreshTime = new Date().toISOString();
    if (result) {
      this.lastRefreshResults = [result];
    }
    this.updateMissingFiles();
    
    logger.info(`Dataset refresh recorded at ${this.lastRefreshTime}`);
  }

  /**
   * Update the list of missing files by comparing discovered vs cached
   */
  updateMissingFiles() {
    const discovered = datasetRegistry.listAll();
    const cached = csvReaderService.listCachedDatasets();
    const cachedKeys = new Set(cached.map(c => c.key));

    this.missingFiles = [];

    // Check raw datasets
    for (const name of discovered.raw) {
      const key = `raw/${name}`;
      if (!cachedKeys.has(key)) {
        this.missingFiles.push({
          key,
          folder: 'raw',
          name,
          status: 'not_loaded',
        });
      }
    }

    // Check processed datasets
    for (const name of discovered.processed) {
      const key = `processed/${name}`;
      if (!cachedKeys.has(key)) {
        this.missingFiles.push({
          key,
          folder: 'processed',
          name,
          status: 'not_loaded',
        });
      }
    }

    // Check predictions datasets
    for (const name of discovered.predictions) {
      const key = `predictions/${name}`;
      if (!cachedKeys.has(key)) {
        this.missingFiles.push({
          key,
          folder: 'predictions',
          name,
          status: 'not_loaded',
        });
      }
    }
  }

  /**
   * Set the list of watched directories
   * @param {Array<string>} dirs - List of watched directory paths
   */
  setWatchedDirs(dirs) {
    this.watchedDirs = dirs || [];
  }

  /**
   * Mark polling as active
   */
  setPollingActive(active) {
    this.pollingActive = active;
  }

  /**
   * Get comprehensive status report
   * @returns {Object} Status object with all metadata
   */
  getStatus() {
    const discovered = datasetRegistry.listAll();
    const cached = csvReaderService.listCachedDatasets();

    const discoveredCount =
      discovered.raw.length +
      discovered.processed.length +
      discovered.predictions.length;
    const cachedCount = cached.length;

    return {
      timestamp: new Date().toISOString(),
      startTime: this.startTime,
      lastRefreshTime: this.lastRefreshTime,
      refreshInterval: {
        pollingActive: this.pollingActive,
        description: 'Automatic polling checks for CSV changes on disk',
      },
      datasets: {
        discovered: discoveredCount,
        loaded: cachedCount,
        discoveredByFolder: discovered,
        loadedDatasets: cached,
      },
      warnings: {
        notLoaded: this.missingFiles.length,
        files: this.missingFiles,
      },
      fileWatching: {
        active: this.watchedDirs.length > 0,
        directories: this.watchedDirs,
      },
      lastRefreshResults: {
        count: this.lastRefreshResults.length,
        details: this.lastRefreshResults,
      },
    };
  }

  /**
   * Get health summary (lighter version)
   * @returns {Object} Health status
   */
  getHealth() {
    const discovered = datasetRegistry.listAll();
    const cached = csvReaderService.listCachedDatasets();

    const discoveredCount =
      discovered.raw.length +
      discovered.processed.length +
      discovered.predictions.length;

    return {
      success: true,
      status: 'ok',
      timestamp: new Date().toISOString(),
      refresh: {
        lastRefreshTime: this.lastRefreshTime,
        lastRefreshCount: this.lastRefreshResults.length,
      },
      datasets: {
        discovered: discoveredCount,
        cached: cached.length,
        discoveredByFolder: discovered,
        cachedDatasets: cached,
      },
      warnings: {
        missingFilesCount: this.missingFiles.length,
        missingFiles: this.missingFiles.slice(0, 10), // Limit to first 10 for health endpoint
      },
    };
  }

  /**
   * Reset all status (useful for testing)
   */
  reset() {
    this.lastRefreshTime = null;
    this.lastRefreshResults = [];
    this.missingFiles = [];
    this.watchedDirs = [];
    this.pollingActive = false;
  }
}

const refreshStatusService = new RefreshStatusService();

export default refreshStatusService;

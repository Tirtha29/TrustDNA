import fs from 'node:fs';
import path from 'node:path';
import csvParser from 'csv-parser';
import env from '../config/env.js';
import cache from '../utils/cache.js';
import logger from '../utils/logger.js';
import { coerceRow } from '../utils/csvUtils.js';
import datasetRegistry from './datasetRegistry.service.js';

/**
 * csvReader.service.js
 * ---------------------------------------------------------------------
 * Reusable, schema-agnostic CSV loader shared by every domain service.
 *
 * Responsibilities:
 *  - Parse any CSV file into JSON rows (headers read dynamically from
 *    the file itself - never assumed).
 *  - Cache parsed rows in memory, keyed by dataset ("folder/name").
 *  - Reload automatically:
 *      1) Proactively via fs.watch on each data directory.
 *      2) Defensively via an mtime check every time a dataset is read,
 *         so even a missed watch event self-heals on next access.
 *      3) Periodically via a polling sweep over currently cached
 *         datasets, for pipelines that replace files via atomic rename
 *         (which some platforms don't reliably report to fs.watch).
 * ---------------------------------------------------------------------
 */

const watchedDirs = new Set();

/** Parse a single CSV file from disk into an array of coerced row objects. */
function parseCsvFile(filePath) {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(filePath)) {
      logger.warn(`CSV file not found: ${filePath}`);
      resolve([]);
      return;
    }

    const rows = [];

    fs.createReadStream(filePath)
      .on('error', (err) => reject(err))
      .pipe(csvParser())
      .on('data', (row) => rows.push(coerceRow(row)))
      .on('end', () => resolve(rows))
      .on('error', (err) => reject(err));
  });
}

/**
 * Read a dataset by its resolved file descriptor from the registry,
 * using an mtime-aware in-memory cache.
 * @param {{ key: string, filePath: string, folder: string, fileName: string }} descriptor
 * @param {Object} [options]
 * @param {boolean} [options.forceRefresh=false]
 */
async function readByDescriptor(descriptor, { forceRefresh = false } = {}) {
  const { key, filePath, folder, fileName } = descriptor;

  let mtimeMs = null;
  try {
    mtimeMs = fs.statSync(filePath).mtimeMs;
  } catch {
    mtimeMs = null;
  }

  const cached = cache.get(key);
  if (
    !forceRefresh &&
    cached &&
    cached.data.mtimeMs === mtimeMs &&
    mtimeMs !== null
  ) {
    return cached.data.rows;
  }

  const rows = await parseCsvFile(filePath);
  cache.set(key, { rows, mtimeMs, filePath });
  ensureWatcher(folder);
  logger.info(`Loaded dataset "${key}" (${rows.length} rows) from ${fileName}`);

  return rows;
}

/**
 * Read a dataset by base name (e.g. "master_product"), resolving it
 * through the dataset registry across raw/processed/predictions.
 * @param {string} name - Base filename without extension.
 * @param {Object} [options]
 * @param {string} [options.folder] - Restrict to a specific folder.
 * @param {string[]} [options.preferredOrder] - Folder preference order.
 * @param {boolean} [options.forceRefresh]
 * @returns {Promise<Array<Object>>}
 */
async function readDataset(name, options = {}) {
  const descriptor = datasetRegistry.resolve(name, {
    folder: options.folder,
    preferredOrder: options.preferredOrder,
  });

  if (!descriptor) {
    logger.warn(`Dataset "${name}" not found in raw/processed/predictions`);
    return [];
  }

  return readByDescriptor(descriptor, { forceRefresh: options.forceRefresh });
}

/**
 * Read the first available dataset among a list of candidate base names,
 * so services can degrade gracefully if the ML pipeline's preferred
 * output isn't present yet.
 * @param {string[]} candidateNames
 * @param {Object} [options]
 */
async function readFirstAvailable(candidateNames, options = {}) {
  const descriptor = datasetRegistry.resolveFirstAvailable(candidateNames, options);
  if (!descriptor) {
    logger.warn(
      `None of the candidate datasets [${candidateNames.join(', ')}] were found`
    );
    return { rows: [], descriptor: null };
  }

  const rows = await readByDescriptor(descriptor, { forceRefresh: options.forceRefresh });
  return { rows, descriptor };
}

/**
 * Legacy-compatible reader for the original flat-file scaffold
 * (backend/src/data/products.csv, categories.csv). Kept so any code
 * still pointing at DATA_DIR-relative filenames keeps working.
 */
async function readCsv(cacheKey, fileName, { forceRefresh = false } = {}) {
  const filePath = path.join(env.DATA_DIR, fileName);
  return readByDescriptor(
    { key: `legacy/${cacheKey}`, filePath, folder: 'legacy', fileName },
    { forceRefresh }
  );
}

/** Attach a filesystem watcher for a data directory (idempotent). */
function ensureWatcher(folder) {
  const dirConfig = env.DATASET_DIRS.find((d) => d.folder === folder);
  if (!dirConfig || watchedDirs.has(dirConfig.path)) return;
  if (!fs.existsSync(dirConfig.path)) return;

  try {
    fs.watch(dirConfig.path, (eventType, changedFileName) => {
      if (!changedFileName || !changedFileName.toLowerCase().endsWith('.csv')) return;

      const key = `${folder}/${changedFileName.replace(/\.csv$/i, '')}`;
      logger.info(`Detected ${eventType} on ${folder}/${changedFileName}, refreshing...`);

      // Small debounce delay to let the ML pipeline finish writing.
      setTimeout(async () => {
        const descriptor = datasetRegistry.resolve(
          changedFileName.replace(/\.csv$/i, ''),
          { folder }
        );
        if (!descriptor) return;

        try {
          const rows = await readByDescriptor(descriptor, { forceRefresh: true });
          logger.info(`Cache refreshed for "${key}" (${rows.length} rows)`);
        } catch (err) {
          logger.error(`Failed to refresh cache for "${key}":`, err.message);
        }
      }, 300);
    });

    watchedDirs.add(dirConfig.path);
    logger.info(`Watching for changes: ${dirConfig.path}`);
  } catch (err) {
    logger.error(`Failed to watch ${dirConfig.path}:`, err.message);
  }
}

/** Watch every configured data directory upfront (call once on boot). */
function watchAllDataDirs() {
  for (const { folder } of env.DATASET_DIRS) {
    ensureWatcher(folder);
  }
}

/**
 * Polling safety-net: periodically re-check every currently cached
 * dataset's mtime and reparse if it changed. Because readByDescriptor
 * already skips reparsing when mtime is unchanged, this is cheap.
 */
function startPollingFallback() {
  setInterval(async () => {
    const keys = cache.keys ? cache.keys() : [];
    for (const key of keys) {
      const cached = cache.get(key);
      if (!cached || !cached.data || !cached.data.filePath) continue;

      const [folder, ...nameParts] = key.split('/');
      const name = nameParts.join('/');
      const descriptor = datasetRegistry.resolve(name, { folder });
      if (!descriptor) continue;

      try {
        await readByDescriptor(descriptor);
      } catch (err) {
        logger.error(`Polling refresh failed for "${key}":`, err.message);
      }
    }
  }, env.CSV_REFRESH_INTERVAL_MS);
}

/** Force-refresh a single dataset by base name (used by POST /refresh). */
async function refreshDataset(name, options = {}) {
  const descriptor = datasetRegistry.resolve(name, options);
  if (!descriptor) return null;

  const rows = await readByDescriptor(descriptor, { forceRefresh: true });
  return { ...descriptor, rowCount: rows.length };
}

/** Force-refresh every currently cached dataset (used by POST /refresh). */
async function refreshAll() {
  const keys = cache.keys ? cache.keys() : [];
  const results = [];

  for (const key of keys) {
    const [folder, ...nameParts] = key.split('/');
    const name = nameParts.join('/');
    if (folder === 'legacy') continue;

    const descriptor = datasetRegistry.resolve(name, { folder });
    if (!descriptor) continue;

    try {
      const rows = await readByDescriptor(descriptor, { forceRefresh: true });
      results.push({ ...descriptor, rowCount: rows.length });
    } catch (err) {
      logger.error(`Failed to refresh "${key}":`, err.message);
      results.push({ ...descriptor, error: err.message });
    }
  }

  return results;
}

/** Diagnostics: every dataset currently sitting in the cache. */
function listCachedDatasets() {
  const keys = cache.keys ? cache.keys() : [];
  return keys.map((key) => {
    const entry = cache.get(key);
    return {
      key,
      rowCount: entry?.data?.rows?.length ?? 0,
      updatedAt: entry?.updatedAt ?? null,
    };
  });
}

export default {
  readCsv,
  readDataset,
  readFirstAvailable,
  watchAllDataDirs,
  startPollingFallback,
  refreshDataset,
  refreshAll,
  listCachedDatasets,
};

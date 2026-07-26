import fs from 'node:fs';
import path from 'node:path';
import env from '../config/env.js';
import logger from '../utils/logger.js';

/**
 * datasetRegistry.service.js
 * ---------------------------------------------------------------------
 * Scans DATA_DIR/raw, DATA_DIR/processed and DATA_DIR/predictions for
 * *.csv files and builds a lookup table of available datasets. Nothing
 * about the ML pipeline's filenames is hardcoded - whatever CSVs exist
 * on disk are what's available through this registry. Re-scanning is
 * cheap (a directory listing), so it's safe to call often.
 * ---------------------------------------------------------------------
 */

function isCsvFile(dirent) {
  return dirent.isFile() && dirent.name.toLowerCase().endsWith('.csv');
}

/**
 * Scan every configured dataset directory and return a flat list of
 * discovered CSV files.
 * @returns {Array<{ key: string, name: string, folder: string, filePath: string }>}
 */
function scan() {
  const discovered = [];

  for (const { folder, path: dirPath } of env.DATASET_DIRS) {
    if (!fs.existsSync(dirPath)) continue;

    let entries;
    try {
      entries = fs.readdirSync(dirPath, { withFileTypes: true });
    } catch (err) {
      logger.warn(`Could not read dataset directory ${dirPath}: ${err.message}`);
      continue;
    }

    for (const entry of entries) {
      if (!isCsvFile(entry)) continue;

      const name = entry.name.replace(/\.csv$/i, '');
      discovered.push({
        key: `${folder}/${name}`,
        name,
        folder,
        fileName: entry.name,
        filePath: path.join(dirPath, entry.name),
      });
    }
  }

  return discovered;
}

/**
 * Resolve a dataset by base name, optionally scoped to a folder.
 * When multiple folders contain a dataset with the same base name,
 * `preferredOrder` decides which one wins (defaults to
 * processed > predictions > raw, the ML pipeline's natural refinement order).
 *
 * @param {string} name - Base filename without extension, e.g. "master_product".
 * @param {Object} [options]
 * @param {string} [options.folder] - Restrict to one folder ('raw'|'processed'|'predictions').
 * @param {string[]} [options.preferredOrder]
 * @returns {{ key: string, name: string, folder: string, filePath: string } | null}
 */
function resolve(name, { folder, preferredOrder = ['processed', 'predictions', 'raw'] } = {}) {
  const all = scan().filter((d) => d.name === name);
  if (all.length === 0) return null;

  if (folder) {
    return all.find((d) => d.folder === folder) || null;
  }

  for (const preferredFolder of preferredOrder) {
    const match = all.find((d) => d.folder === preferredFolder);
    if (match) return match;
  }

  return all[0];
}

/**
 * Resolve the first dataset (by base name) found from a priority list of
 * candidate names. Lets services degrade gracefully if the ML pipeline
 * renames or hasn't yet produced its preferred output file.
 * @param {string[]} candidateNames
 * @param {Object} [options] - same as resolve()
 */
function resolveFirstAvailable(candidateNames, options) {
  for (const name of candidateNames) {
    const match = resolve(name, options);
    if (match) return match;
  }
  return null;
}

/** Full listing of every discovered dataset, grouped by folder. */
function listAll() {
  const datasets = scan();
  return {
    raw: datasets.filter((d) => d.folder === 'raw').map((d) => d.name),
    processed: datasets.filter((d) => d.folder === 'processed').map((d) => d.name),
    predictions: datasets.filter((d) => d.folder === 'predictions').map((d) => d.name),
  };
}

export default {
  scan,
  resolve,
  resolveFirstAvailable,
  listAll,
};

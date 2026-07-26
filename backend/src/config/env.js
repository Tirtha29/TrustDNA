import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// backend/src/config -> backend/src
const SRC_ROOT = path.resolve(__dirname, '..');

const rawDataDir = process.env.DATA_DIR || './src/data';

// Resolve DATA_DIR relative to the backend project root (one level above /src)
// so the same .env value works whether the dir is given as "./src/data"
// or an absolute path.
const BACKEND_ROOT = path.resolve(SRC_ROOT, '..');
const resolvedDataDir = path.isAbsolute(rawDataDir)
  ? rawDataDir
  : path.resolve(BACKEND_ROOT, rawDataDir);

// The ML pipeline drops datasets into three subfolders under DATA_DIR.
// Everything below is DERIVED from DATA_DIR so a single env var still
// controls the whole data root, consistent with the original setup.
const RAW_DIR = path.join(resolvedDataDir, 'raw');
const PROCESSED_DIR = path.join(resolvedDataDir, 'processed');
const PREDICTIONS_DIR = path.join(resolvedDataDir, 'predictions');

const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT) || 5000,

  CORS_ORIGIN: (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),

  // Legacy flat-file data dir (kept for backward compatibility with the
  // original scaffold's sample products.csv / categories.csv).
  DATA_DIR: resolvedDataDir,
  PRODUCTS_CSV: process.env.PRODUCTS_CSV || 'products.csv',
  CATEGORIES_CSV: process.env.CATEGORIES_CSV || 'categories.csv',

  // Real ML-pipeline dataset directories. Every *.csv file under these
  // is discovered dynamically at runtime - no filenames are hardcoded.
  RAW_DIR,
  PROCESSED_DIR,
  PREDICTIONS_DIR,
  DATASET_DIRS: [
    { folder: 'raw', path: RAW_DIR },
    { folder: 'processed', path: PROCESSED_DIR },
    { folder: 'predictions', path: PREDICTIONS_DIR },
  ],

  CSV_REFRESH_INTERVAL_MS: Number(process.env.CSV_REFRESH_INTERVAL_MS) || 60000,

  // Max distinct values a string column can have before it's excluded
  // from auto-generated filter facets (keeps /filters response sane for
  // high-cardinality columns like IDs or free-text fields).
  FACET_MAX_CARDINALITY: Number(process.env.FACET_MAX_CARDINALITY) || 100,

  DEFAULT_PAGE_LIMIT: Number(process.env.DEFAULT_PAGE_LIMIT) || 20,
  MAX_PAGE_LIMIT: Number(process.env.MAX_PAGE_LIMIT) || 100,
  DEFAULT_RECOMMENDATION_LIMIT: Number(process.env.DEFAULT_RECOMMENDATION_LIMIT) || 10,

  isProduction: (process.env.NODE_ENV || 'development') === 'production',
  isDevelopment: (process.env.NODE_ENV || 'development') !== 'production',
};

export default env;

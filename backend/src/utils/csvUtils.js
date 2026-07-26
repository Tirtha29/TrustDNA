/**
 * csvUtils.js
 * ---------------------------------------------------------------------
 * Schema-agnostic helpers for working with parsed CSV rows (plain
 * objects with string keys). Nothing in this file assumes a particular
 * dataset's column names - all of that is discovered at runtime from
 * the rows themselves, so it keeps working as the ML pipeline's CSV
 * schemas evolve.
 * ---------------------------------------------------------------------
 */

const NUMERIC_RE = /^-?\d+(\.\d+)?$/;
const TRUE_VALUES = new Set(['true', 'yes', 'y', '1']);
const FALSE_VALUES = new Set(['false', 'no', 'n', '0']);

/** Heuristic: does this column name look like an identifier/key column? */
export function isIdLikeColumn(column) {
  if (!column) return false;
  const c = column.toLowerCase();
  return c === 'id' || c.endsWith('_id') || c.endsWith('id') && c.length <= 4;
}

/** Attempt to coerce a raw CSV string cell into number/boolean/string. */
export function coerceCell(value) {
  if (value === null || value === undefined) return value;
  const trimmed = String(value).trim();

  if (trimmed === '') return '';

  if (NUMERIC_RE.test(trimmed)) {
    const num = Number(trimmed);
    if (!Number.isNaN(num)) return num;
  }

  const lower = trimmed.toLowerCase();
  if (TRUE_VALUES.has(lower)) return true;
  if (FALSE_VALUES.has(lower)) return false;

  return trimmed;
}

/** Coerce every cell in a row using coerceCell. Returns a new object. */
export function coerceRow(row) {
  const out = {};
  for (const key of Object.keys(row)) {
    out[key] = coerceCell(row[key]);
  }
  return out;
}

/** Column names present in a dataset, taken from the first row. */
export function getColumns(rows) {
  if (!rows || rows.length === 0) return [];
  return Object.keys(rows[0]);
}

/**
 * Infer a simple type ('number' | 'boolean' | 'string') per column by
 * sampling rows. A column is only 'number'/'boolean' if every sampled,
 * non-empty value agrees - otherwise it falls back to 'string'.
 */
export function inferColumnTypes(rows, sampleSize = 200) {
  const columns = getColumns(rows);
  const types = {};
  const sample = rows.slice(0, sampleSize);

  for (const column of columns) {
    let sawNumber = false;
    let sawBoolean = false;
    let sawString = false;

    for (const row of sample) {
      const value = row[column];
      if (value === '' || value === null || value === undefined) continue;

      if (typeof value === 'number') sawNumber = true;
      else if (typeof value === 'boolean') sawBoolean = true;
      else sawString = true;
    }

    if (sawString) types[column] = 'string';
    else if (sawNumber && !sawBoolean) types[column] = 'number';
    else if (sawBoolean && !sawNumber) types[column] = 'boolean';
    else types[column] = 'string';
  }

  return types;
}

/** Distinct values for a column, with counts, sorted by frequency desc. */
export function distinctValues(rows, column, { limit } = {}) {
  const counts = new Map();

  for (const row of rows) {
    const value = row[column];
    if (value === '' || value === null || value === undefined) continue;
    counts.set(value, (counts.get(value) || 0) + 1);
  }

  let entries = Array.from(counts.entries()).map(([value, count]) => ({
    value,
    count,
  }));

  entries.sort((a, b) => b.count - a.count);

  if (limit) entries = entries.slice(0, limit);
  return entries;
}

/** Min/max for a numeric column, ignoring empty/non-numeric values. */
export function numericRange(rows, column) {
  let min = null;
  let max = null;

  for (const row of rows) {
    const value = row[column];
    if (typeof value !== 'number' || Number.isNaN(value)) continue;
    if (min === null || value < min) min = value;
    if (max === null || value > max) max = value;
  }

  return { min, max };
}

/**
 * Case-insensitive substring search across a set of string columns.
 * If `columns` is omitted, every string-typed column is searched.
 */
export function textSearch(rows, query, columns) {
  if (!query || !String(query).trim()) return rows;
  const needle = String(query).trim().toLowerCase();

  const searchColumns = columns && columns.length
    ? columns
    : Object.keys(inferColumnTypes(rows)).filter(
        (col) => inferColumnTypes(rows)[col] === 'string'
      );

  return rows.filter((row) =>
    searchColumns.some((col) => {
      const value = row[col];
      return (
        typeof value === 'string' && value.toLowerCase().includes(needle)
      );
    })
  );
}

/**
 * Apply a set of generic filters to an array of rows.
 * filters: { [column]: value }               -> exact match (string/boolean)
 * filters: { [column]: { min, max } }         -> numeric range match
 * filters: { [column]: [v1, v2, ...] }        -> value in set
 */
export function applyFilters(rows, filters = {}) {
  const activeFilters = Object.entries(filters).filter(
    ([, value]) => value !== undefined && value !== null && value !== ''
  );

  if (activeFilters.length === 0) return rows;

  return rows.filter((row) =>
    activeFilters.every(([column, filterValue]) => {
      const cellValue = row[column];

      if (Array.isArray(filterValue)) {
        return filterValue
          .map((v) => String(v).toLowerCase())
          .includes(String(cellValue).toLowerCase());
      }

      if (
        typeof filterValue === 'object' &&
        ('min' in filterValue || 'max' in filterValue)
      ) {
        const numeric = Number(cellValue);
        if (Number.isNaN(numeric)) return false;
        if (filterValue.min !== undefined && numeric < Number(filterValue.min)) {
          return false;
        }
        if (filterValue.max !== undefined && numeric > Number(filterValue.max)) {
          return false;
        }
        return true;
      }

      if (typeof cellValue === 'boolean') {
        return cellValue === (String(filterValue).toLowerCase() === 'true');
      }

      return String(cellValue).toLowerCase() === String(filterValue).toLowerCase();
    })
  );
}

/** Sort rows by any column, ascending or descending, type-aware. */
export function sortRows(rows, sortBy, order = 'asc') {
  if (!sortBy) return rows;

  const direction = String(order).toLowerCase() === 'desc' ? -1 : 1;
  const sorted = [...rows];

  sorted.sort((a, b) => {
    const av = a[sortBy];
    const bv = b[sortBy];

    if (av === undefined || av === null || av === '') return 1;
    if (bv === undefined || bv === null || bv === '') return -1;

    if (typeof av === 'number' && typeof bv === 'number') {
      return (av - bv) * direction;
    }

    return String(av).localeCompare(String(bv)) * direction;
  });

  return sorted;
}

/** Simple offset pagination with metadata. */
export function paginateRows(rows, { page = 1, limit = 20, maxLimit = 100 } = {}) {
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(maxLimit, Math.max(1, Number(limit) || 20));

  const start = (pageNum - 1) * limitNum;
  const end = start + limitNum;

  return {
    data: rows.slice(start, end),
    meta: {
      total: rows.length,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(rows.length / limitNum) || 1,
    },
  };
}

/** Compute the average of a numeric column, ignoring non-numeric cells. */
export function average(rows, column) {
  const values = rows
    .map((row) => row[column])
    .filter((v) => typeof v === 'number' && !Number.isNaN(v));

  if (values.length === 0) return null;
  const sum = values.reduce((acc, v) => acc + v, 0);
  return sum / values.length;
}

/** Rate (0-1) at which a boolean/truthy-string column is true. */
export function trueRate(rows, column) {
  const relevant = rows.filter(
    (row) => row[column] !== '' && row[column] !== null && row[column] !== undefined
  );
  if (relevant.length === 0) return null;

  const truthy = relevant.filter((row) => {
    const value = row[column];
    if (typeof value === 'boolean') return value;
    return String(value).toLowerCase() === 'yes' || String(value).toLowerCase() === 'true';
  });

  return truthy.length / relevant.length;
}

/** Group rows by a column value into a Map<value, rows[]>. */
export function groupBy(rows, column) {
  const groups = new Map();
  for (const row of rows) {
    const key = row[column];
    if (key === undefined || key === null || key === '') continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  return groups;
}

/** Index rows by a unique key column into a Map<value, row>. Last write wins. */
export function indexBy(rows, column) {
  const index = new Map();
  for (const row of rows) {
    const key = row[column];
    if (key === undefined || key === null || key === '') continue;
    index.set(key, row);
  }
  return index;
}

/**
 * Generate a lightweight extractive summary straight from a product's raw
 * reviews (reviews.csv). Used as a fallback wherever a precomputed
 * review_summaries.csv row is missing for a product - picks a handful of
 * the most helpful, distinct review sentences and joins them into a short
 * narrative, in the same shape as a precomputed `summary` cell.
 */
export function generateSummaryFromReviews(
  reviews,
  { maxSentences = 3, maxLength = 280 } = {}
) {
  if (!reviews || reviews.length === 0) return null;

  // Prefer the most helpful, verified reviews as the basis of the summary.
  const ranked = [...reviews].sort((a, b) => {
    const aHelpful = Number(a.helpful_votes) || 0;
    const bHelpful = Number(b.helpful_votes) || 0;
    if (bHelpful !== aHelpful) return bHelpful - aHelpful;

    const aVerified = a.verified_purchase === true || a.verified_purchase === 'Yes' ? 1 : 0;
    const bVerified = b.verified_purchase === true || b.verified_purchase === 'Yes' ? 1 : 0;
    return bVerified - aVerified;
  });

  const seen = new Set();
  const sentences = [];

  for (const review of ranked) {
    const text = String(review.review_text || '').trim();
    if (!text) continue;

    // Take the first sentence of each review as its most representative bit.
    const firstSentence = text.split(/(?<=[.!?])\s+/)[0]?.trim();
    if (!firstSentence) continue;

    const key = firstSentence.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    sentences.push(firstSentence);
    if (sentences.length >= maxSentences) break;
  }

  if (sentences.length === 0) return null;

  let summary = sentences.join(' ');
  if (summary.length > maxLength) {
    summary = `${summary.slice(0, maxLength - 1).trim()}…`;
  }

  return summary;
}

export default {
  isIdLikeColumn,
  coerceCell,
  coerceRow,
  getColumns,
  inferColumnTypes,
  distinctValues,
  numericRange,
  textSearch,
  applyFilters,
  sortRows,
  paginateRows,
  average,
  trueRate,
  groupBy,
  indexBy,
  generateSummaryFromReviews,
};

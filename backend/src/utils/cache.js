/**
 * Minimal in-memory key-value cache.
 * Used to hold parsed CSV rows so repeated API requests don't
 * re-parse CSV files from disk on every call.
 */
class Cache {
  constructor() {
    this.store = new Map();
  }

  get(key) {
    return this.store.has(key) ? this.store.get(key) : null;
  }

  set(key, value) {
    this.store.set(key, {
      data: value,
      updatedAt: new Date().toISOString(),
    });
    return this.store.get(key);
  }

  has(key) {
    return this.store.has(key);
  }

  keys() {
    return Array.from(this.store.keys());
  }

  delete(key) {
    return this.store.delete(key);
  }

  clear() {
    this.store.clear();
  }
}

// Singleton instance shared across the backend process.
const cache = new Cache();

export default cache;

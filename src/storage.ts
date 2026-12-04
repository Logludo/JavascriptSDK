export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/**
 * Creates a resilient storage adapter backed by `window.localStorage` when available,
 * transparently falling back to an isolated in-memory Map in Node/SSR/sandboxed environments.
 */
export function createSafeStorage(): KeyValueStore {
  const memory = new Map<string, string>();

  let browserStorage: Storage | null = null;
  try {
    if (typeof globalThis !== "undefined" && "localStorage" in globalThis && globalThis.localStorage) {
      const testKey = "__logludo_storage_probe__";
      globalThis.localStorage.setItem(testKey, "1");
      globalThis.localStorage.removeItem(testKey);
      browserStorage = globalThis.localStorage;
    }
  } catch {
    browserStorage = null;
  }

  return {
    getItem(key: string): string | null {
      if (browserStorage) {
        try {
          const val = browserStorage.getItem(key);
          if (val !== null) return val;
        } catch {
          // Fall back to memory
        }
      }
      return memory.has(key) ? memory.get(key)! : null;
    },
    setItem(key: string, value: string): void {
      memory.set(key, value);
      if (browserStorage) {
        try {
          browserStorage.setItem(key, value);
        } catch {
          // Ignore quota or privacy mode errors
        }
      }
    },
    removeItem(key: string): void {
      memory.delete(key);
      if (browserStorage) {
        try {
          browserStorage.removeItem(key);
        } catch {
          // Ignore
        }
      }
    },
  };
}


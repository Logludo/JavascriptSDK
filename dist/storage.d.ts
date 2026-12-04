export interface KeyValueStore {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
}
/**
 * Creates a resilient storage adapter backed by `window.localStorage` when available,
 * transparently falling back to an isolated in-memory Map in Node/SSR/sandboxed environments.
 */
export declare function createSafeStorage(): KeyValueStore;

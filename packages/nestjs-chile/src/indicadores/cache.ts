import type { IndicadorValue } from './types.js';

type MaybePromise<T> = T | Promise<T>;

/**
 * Storage for indicator lookups. `null` records "the source has no value for that date";
 * `undefined` from {@link get} means "not cached". Implement it over Redis, cache-manager,
 * etc. to share values between instances.
 */
export interface IndicadoresCache {
  get(key: string): MaybePromise<IndicadorValue | null | undefined>;
  set(key: string, value: IndicadorValue | null, ttlMs: number): MaybePromise<void>;
}

export interface InMemoryIndicadoresCacheOptions {
  /** Entries kept before the least recently used is evicted. @default 1000 */
  readonly maxEntries?: number;
  /** Clock, for tests. @default Date.now */
  readonly now?: () => number;
}

/** Process-local LRU cache with per-entry expiry. The default cache. */
export class InMemoryIndicadoresCache implements IndicadoresCache {
  private readonly entries = new Map<string, { value: IndicadorValue | null; expiresAt: number }>();
  private readonly maxEntries: number;
  private readonly now: () => number;

  constructor(options: InMemoryIndicadoresCacheOptions = {}) {
    const maxEntries = options.maxEntries ?? 1000;
    if (!Number.isInteger(maxEntries) || maxEntries < 1) {
      throw new RangeError('maxEntries must be a positive integer');
    }
    this.maxEntries = maxEntries;
    this.now = options.now ?? Date.now;
  }

  get size(): number {
    return this.entries.size;
  }

  get(key: string): IndicadorValue | null | undefined {
    const entry = this.entries.get(key);
    if (entry === undefined) return undefined;
    this.entries.delete(key);
    if (entry.expiresAt <= this.now()) return undefined;
    this.entries.set(key, entry); // most recently used goes last
    return entry.value;
  }

  set(key: string, value: IndicadorValue | null, ttlMs: number): void {
    this.entries.delete(key);
    if (ttlMs <= 0) return;
    this.entries.set(key, { value, expiresAt: this.now() + ttlMs });
    if (this.entries.size > this.maxEntries) {
      const oldest = this.entries.keys().next();
      if (oldest.done !== true) this.entries.delete(oldest.value);
    }
  }

  clear(): void {
    this.entries.clear();
  }
}

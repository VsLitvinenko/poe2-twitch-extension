import fs from 'node:fs';
import path from 'node:path';
import { silentLogger, type Logger } from '../logger.js';
import { IconResolver, type IconRequest } from './icon-resolver.js';

/** Result of resolving a single icon request. */
export interface IconOutcome {
  icon: string | null;
  /** False for transient failures (timeouts, rate limits, network errors) which must not be cached. */
  cacheable: boolean;
}

type CacheData = Record<string, string | null>;

/** On-disk cache format (`null` values are negative cache entries). */
interface CacheFile {
  version: number;
  entries: CacheData;
}

export interface CachedIconResolverOptions {
  /** Path to the JSON disk cache (`key → URL | null`). */
  cachePath: string;
  /** When false, no network requests are made (only cached entries are used). */
  enabled?: boolean;
  /**
   * Version of the resolution algorithm stored in the cache file. Entries written by a
   * different version are ignored, so improving the resolver invalidates stale misses.
   * The legacy unversioned format (`key → URL | null`) counts as version 1.
   */
  cacheVersion?: number;
  /** Logger for cache read/write failures; defaults to a silent logger. */
  logger?: Logger;
}

/**
 * Base class for icon resolvers backed by a JSON disk cache
 * (`key → URL | null`, where `null` is a negative cache entry).
 * Subclasses implement `resolvePending` for requests missing from the cache.
 */
export abstract class CachedIconResolver extends IconResolver {
  private readonly cachePath: string;
  private readonly enabled: boolean;
  private readonly cacheVersion: number;

  private cache: CacheData | null = null;
  private writeChain: Promise<void> = Promise.resolve();
  protected readonly logger: Logger;

  constructor(options: CachedIconResolverOptions) {
    super();
    this.cachePath = options.cachePath;
    this.enabled = options.enabled ?? true;
    this.cacheVersion = options.cacheVersion ?? 1;
    this.logger = options.logger ?? silentLogger;
  }

  /** Whether network-backed resolution is enabled. */
  protected get isEnabled(): boolean {
    return this.enabled;
  }

  private loadCache(): CacheData {
    if (this.cache) return this.cache;

    let raw: string;
    try {
      raw = fs.readFileSync(this.cachePath, 'utf8');
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
        this.logger.warn('failed to read icon cache; starting with an empty cache', { err });
      }
      this.cache = {};
      return this.cache;
    }

    try {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const file = parsed as Partial<CacheFile>;
        if (
          typeof file.version === 'number' &&
          file.entries &&
          typeof file.entries === 'object' &&
          !Array.isArray(file.entries)
        ) {
          this.cache = file.version === this.cacheVersion ? { ...file.entries } : {};
        } else {
          // Legacy unversioned format (`key → URL | null`) counts as version 1.
          this.cache = this.cacheVersion === 1 ? { ...(parsed as CacheData) } : {};
        }
      } else {
        this.logger.warn('icon cache file has an unexpected format; starting with an empty cache');
        this.cache = {};
      }
    } catch (err) {
      this.logger.warn('failed to parse icon cache; starting with an empty cache', { err });
      this.cache = {};
    }
    return this.cache;
  }

  private persist(entries: Record<string, string | null>): void {
    const cache = this.loadCache();
    Object.assign(cache, entries);
    const snapshot = JSON.stringify({ version: this.cacheVersion, entries: cache }, null, 2);
    this.writeChain = this.writeChain
      .then(() => {
        fs.mkdirSync(path.dirname(this.cachePath), { recursive: true });
        fs.writeFileSync(this.cachePath, snapshot);
      })
      .catch((err: unknown) => {
        this.logger.warn('failed to persist icon cache', { err });
      });
  }

  /** Waits for pending cache writes (useful in tests and graceful shutdown). */
  override async flush(): Promise<void> {
    await this.writeChain;
  }

  /** Resolves a batch of icons; returns a map key → URL (or null). */
  override async resolveAll(requests: readonly IconRequest[]): Promise<Map<string, string | null>> {
    const cache = this.loadCache();
    const result = new Map<string, string | null>();
    const pending = new Map<string, IconRequest>();

    for (const request of requests) {
      if (Object.prototype.hasOwnProperty.call(cache, request.key)) {
        result.set(request.key, cache[request.key] ?? null);
        continue;
      }
      if (!pending.has(request.key)) pending.set(request.key, request);
    }

    if (pending.size === 0) return result;

    const outcomes = await this.resolvePending([...pending.values()]);
    const fresh: Record<string, string | null> = {};

    for (const [key] of pending) {
      const outcome = outcomes.get(key) ?? { icon: null, cacheable: false };
      result.set(key, outcome.icon);
      if (outcome.cacheable && this.enabled) fresh[key] = outcome.icon;
    }

    if (Object.keys(fresh).length > 0) this.persist(fresh);
    return result;
  }

  /**
   * Resolves requests that are missing from the cache.
   * Implementations may return `cacheable: false` for transient failures so they are retried later.
   */
  protected abstract resolvePending(
    requests: readonly IconRequest[],
  ): Promise<Map<string, IconOutcome>>;
}

import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT } from '../paths.js';

export type IconKind = 'gem' | 'item';

/** Cache key for a gem icon (`gem:<nameSpec>`). */
export function gemIconKey(name: string): string {
  return `gem:${name.trim()}`;
}

/** Cache key for an item icon (`item:<unique name>` or `item:<base type>`). */
export function itemIconKey(name: string): string {
  return `item:${name.trim()}`;
}

/** poe2db slug: apostrophes removed, spaces replaced with underscores. */
export function poe2dbSlug(name: string): string {
  return name.replace(/['’]/g, '').replace(/ /g, '_');
}

export function poe2dbPageUrl(name: string): string {
  return `https://poe2db.tw/us/${encodeURIComponent(poe2dbSlug(name))}`;
}

function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function extractMetaImage(html: string): string | null {
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const tag = match[0];
    if (!/property=["']og:image["']/i.test(tag)) continue;
    const content = /content=["']([^"']+)["']/i.exec(tag)?.[1];
    if (content) return decodeHtmlEntities(content);
  }
  return null;
}

/** Extracts the icon URL of an active/support/lineage gem from a poe2db page. */
export function extractGemIcon(html: string): string | null {
  for (const match of html.matchAll(/<img\b[^>]*>/gi)) {
    const tag = match[0];
    if (!/\bclass=["'][^"']*\bgemSkill\b[^"']*["']/i.test(tag)) continue;
    const src = /\bsrc=["']([^"']+)["']/i.exec(tag)?.[1];
    if (src) return decodeHtmlEntities(src);
  }
  const support = /https:\/\/cdn\.poe2db\.tw\/image\/art\/2dart\/skillicons\/support\/4k\/[^"'\s<>]+/i.exec(html)?.[0];
  if (support) return decodeHtmlEntities(support);
  return extractMetaImage(html);
}

/** Extracts the icon URL of an item from a poe2db page. */
export function extractItemIcon(html: string): string | null {
  const og = extractMetaImage(html);
  if (og && /2DItems/i.test(og)) return og;
  const cdn = /https:\/\/cdn\.poe2db\.tw\/image\/Art\/2DItems\/[^"'\s<>]+/i.exec(html)?.[0];
  if (cdn) return decodeHtmlEntities(cdn);
  return og;
}

export interface IconRequest {
  /** Cache key (see `gemIconKey` / `itemIconKey`). */
  key: string;
  kind: IconKind;
  /** Candidate page names in priority order (e.g. unique name, then base type). */
  queries: string[];
}

export interface IconResolverOptions {
  cachePath?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  maxRetries?: number;
  concurrency?: number;
  /** When false, only cached entries are used (no network requests). */
  enabled?: boolean;
}

interface FetchOutcome {
  icon: string | null;
  /** False for transient failures (timeouts, network errors) which should not be cached. */
  cacheable: boolean;
}

type CacheData = Record<string, string | null>;

/**
 * Resolves item/gem icon URLs from poe2db.tw with a disk cache
 * (`apps/ebs/data/icon-cache.json`, gitignored; `null` values cache misses).
 */
export class IconResolver {
  private readonly cachePath: string;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;
  private readonly maxRetries: number;
  private readonly concurrency: number;
  private readonly enabled: boolean;

  private cache: CacheData | null = null;
  private writeChain: Promise<void> = Promise.resolve();

  constructor(options: IconResolverOptions = {}) {
    this.cachePath = options.cachePath ?? path.join(REPO_ROOT, 'apps', 'ebs', 'data', 'icon-cache.json');
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.timeoutMs = options.timeoutMs ?? 5000;
    this.maxRetries = options.maxRetries ?? 3;
    this.concurrency = Math.max(1, options.concurrency ?? 4);
    this.enabled = options.enabled ?? true;
  }

  private loadCache(): CacheData {
    if (this.cache) return this.cache;
    try {
      const parsed = JSON.parse(fs.readFileSync(this.cachePath, 'utf8')) as unknown;
      this.cache =
        parsed && typeof parsed === 'object' && !Array.isArray(parsed)
          ? (parsed as CacheData)
          : {};
    } catch {
      this.cache = {};
    }
    return this.cache;
  }

  private persist(entries: Record<string, string | null>): void {
    const cache = this.loadCache();
    Object.assign(cache, entries);
    const snapshot = JSON.stringify(cache, null, 2);
    this.writeChain = this.writeChain
      .then(() => {
        fs.mkdirSync(path.dirname(this.cachePath), { recursive: true });
        fs.writeFileSync(this.cachePath, snapshot);
      })
      .catch((err: unknown) => {
        console.warn('[icons] failed to persist icon cache:', err);
      });
  }

  /** Waits for pending cache writes (useful in tests and graceful shutdown). */
  async flush(): Promise<void> {
    await this.writeChain;
  }

  /** Resolves a batch of icons; returns a map key → URL (or null). */
  async resolveAll(requests: readonly IconRequest[]): Promise<Map<string, string | null>> {
    const cache = this.loadCache();
    const result = new Map<string, string | null>();
    const pending = new Map<string, IconRequest>();
    for (const request of requests) {
      if (Object.prototype.hasOwnProperty.call(cache, request.key)) {
        result.set(request.key, cache[request.key] ?? null);
      } else if (!pending.has(request.key)) {
        pending.set(request.key, request);
      }
    }

    if (!this.enabled || pending.size === 0) {
      for (const key of pending.keys()) result.set(key, null);
      return result;
    }

    const queue = [...pending.values()];
    const fresh: Record<string, string | null> = {};
    let cursor = 0;

    const worker = async (): Promise<void> => {
      while (cursor < queue.length) {
        const request = queue[cursor++]!;
        const outcome = await this.fetchIcon(request);
        result.set(request.key, outcome.icon);
        if (outcome.cacheable) fresh[request.key] = outcome.icon;
      }
    };

    await Promise.all(
      Array.from({ length: Math.min(this.concurrency, queue.length) }, () => worker()),
    );

    if (Object.keys(fresh).length > 0) this.persist(fresh);
    return result;
  }

  private async fetchIcon(request: IconRequest): Promise<FetchOutcome> {
    for (const query of request.queries) {
      const trimmed = query.trim();
      if (!trimmed) continue;
      const outcome = await this.fetchPageIcon(trimmed, request.kind);
      if (outcome.icon) return outcome;
      // Definitive miss on this page: try the next candidate (e.g. base type for uniques).
      if (!outcome.cacheable) return outcome;
    }
    return { icon: null, cacheable: true };
  }

  private async fetchPageIcon(name: string, kind: IconKind): Promise<FetchOutcome> {
    const url = poe2dbPageUrl(name);
    let lastOutcome: FetchOutcome = { icon: null, cacheable: false };

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        const res = await this.fetchImpl(url, {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36',
            Accept: 'text/html,application/xhtml+xml',
          },
          signal: AbortSignal.timeout(this.timeoutMs),
        });

        if (res.status === 404) return { icon: null, cacheable: true };
        if (!res.ok) {
          // 429 / 5xx: retry, then give up without caching.
          lastOutcome = { icon: null, cacheable: false };
          if (res.status === 429 || res.status >= 500) {
            await this.backoff(attempt);
            continue;
          }
          return lastOutcome;
        }

        const html = await res.text();
        const icon = kind === 'gem' ? extractGemIcon(html) : extractItemIcon(html);
        return { icon, cacheable: true };
      } catch {
        lastOutcome = { icon: null, cacheable: false };
        await this.backoff(attempt);
      }
    }
    return lastOutcome;
  }

  private backoff(attempt: number): Promise<void> {
    if (attempt >= this.maxRetries) return Promise.resolve();
    const delay = 250 * attempt;
    return new Promise((resolve) => setTimeout(resolve, delay));
  }
}

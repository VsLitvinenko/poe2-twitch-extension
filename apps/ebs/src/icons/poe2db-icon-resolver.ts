import path from 'node:path';
import { silentLogger, type Logger } from '../logger.js';
import { REPO_ROOT } from '../paths.js';
import {
  CachedIconResolver,
  type IconOutcome,
} from './cached-icon-resolver.js';
import {
  normalizeCharacterName,
  type CharacterIconRequest,
  type IconRequest,
} from './icon-resolver.js';

/**
 * Character portrait icons (134×104 webp from poe2db.tw) keyed by class / ascendancy name.
 * The header shows the ascendancy portrait, or the base class portrait when no ascendancy is chosen.
 */

const CHARACTER_ICON_BASE = 'https://cdn.poe2db.tw/image/Art/2DArt/UIImages/Common/';

const ASCENDANCY_ICONS: Readonly<Record<string, string>> = {
  deadeye: 'IconDexFour_Ranger1',
  pathfinder: 'IconDexFour_Ranger3',
  amazon: 'IconDexFourb_Huntress1',
  'spirit walker': 'IconDexFourb_Huntress2',
  ritualist: 'IconDexFourb_Huntress3',
  titan: 'IconStrFourb_Warrior1',
  warbringer: 'IconStrFourb_Warrior2',
  'smith of kitava': 'IconStrFourb_Warrior3',
  'master at arms': 'IconStrDexFour_Duelist1',
  knight: 'IconStrDexFour_Duelist2',
  tactician: 'IconStrDexFourb_Mercenary1',
  witchhunter: 'IconStrDexFourb_Mercenary2',
  'gemling legionnaire': 'IconStrDexFourb_Mercenary3',
  oracle: 'IconStrIntFourb_Druid1',
  shaman: 'IconStrIntFourb_Druid2',
  infernalist: 'IconIntFour_Witch1',
  'blood mage': 'IconIntFour_Witch2',
  lich: 'IconIntFour_Witch3',
  'abyssal lich': 'IconIntFour_Witch3b',
  stormweaver: 'IconIntFourb_Sorceress1',
  chronomancer: 'IconIntFourb_Sorceress2',
  'disciple of varashta': 'IconIntFourb_Sorceress3',
  assassin: 'IconDexIntFour_Shadow1',
  infiltrator: 'IconDexIntFour_Shadow2',
  'martial artist': 'IconDexIntFourb_Monk1',
  invoker: 'IconDexIntFourb_Monk2',
  'acolyte of chayula': 'IconDexIntFourb_Monk3',
};

const CLASS_ICONS: Readonly<Record<string, string>> = {
  ranger: 'IconDexFour',
  huntress: 'IconDexFourb',
  warrior: 'IconStrFourb',
  duelist: 'IconStrDexFour',
  mercenary: 'IconStrDexFourb',
  druid: 'IconStrIntFourb',
  witch: 'IconIntFour',
  sorceress: 'IconIntFourb',
  shadow: 'IconDexIntFour',
  monk: 'IconDexIntFourb',
};

function iconUrl(fileName: string | undefined): string | null {
  return fileName ? `${CHARACTER_ICON_BASE}${fileName}.webp` : null;
}

/**
 * Resolves the portrait URL for a build: the ascendancy icon when an ascendancy is chosen
 * (and known), otherwise the base class icon. Returns `null` when neither is known.
 */
function characterIconUrl(className: string, ascendancy: string): string | null {
  const ascKey = normalizeCharacterName(ascendancy);
  if (ascKey) {
    const ascIcon = ASCENDANCY_ICONS[ascKey];
    if (ascIcon) return iconUrl(ascIcon);
  }
  return iconUrl(CLASS_ICONS[normalizeCharacterName(className)]);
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

const CDN_IMAGE_BASE = 'https://cdn.poe2db.tw/image/';

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Normalizes an icon URL extracted from a poe2db page: relative paths are resolved against
 * the CDN image root (`https://cdn.poe2db.tw/image/`). poe2db `og:image` often points to a
 * `.png` that only exists as `.webp` on the CDN, so when the page body references the same
 * image with another extension, that absolute URL is preferred.
 */
function normalizeCdnImageUrl(raw: string, html: string): string | null {
  const value = decodeHtmlEntities(raw).trim();
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  const relative = value.replace(/^\/+/, '').replace(/^image\//i, '');
  const normalized = `${CDN_IMAGE_BASE}${relative}`;
  const stem = normalized.replace(/\.[a-z0-9]+$/i, '');
  const inPage = new RegExp(`${escapeRegExp(stem)}\\.[a-z0-9]+`, 'i').exec(html)?.[0];
  return inPage ?? normalized;
}

function extractMetaImage(html: string): string | null {
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const tag = match[0];
    if (!/property=["']og:image["']/i.test(tag)) continue;
    const content = /content=["']([^"']+)["']/i.exec(tag)?.[1];
    if (content) return normalizeCdnImageUrl(content, html);
  }
  return null;
}

/** Extracts the icon URL of an active/support/lineage gem from a poe2db page. */
export function extractGemIcon(html: string): string | null {
  for (const match of html.matchAll(/<img\b[^>]*>/gi)) {
    const tag = match[0];
    if (!/\bclass=["'][^"']*\bgemSkill\b[^"']*["']/i.test(tag)) continue;
    const src = /\bsrc=["']([^"']+)["']/i.exec(tag)?.[1];
    if (src) return normalizeCdnImageUrl(src, html);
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

/**
 * Extracts the icon of one variant from a tabbed poe2db item page. PoB has hidden bases
 * like `Energy Blade One Handed` / `Energy Blade Two Handed` that share a single page
 * (`Energy Blade`) with separate tabs labelled by item class (`One Hand Swords` /
 * `Two Hand Swords`). Finds the tab pane whose item properties contain `property` and
 * extracts the icon from it.
 */
export function extractItemIconVariant(html: string, property: string): string | null {
  const wanted = property.trim().toLowerCase();
  if (!wanted) return null;
  const panes = [...html.matchAll(/<div\s+id="[^"]+"\s+class="tab-pane[^"]*">/gi)];
  for (let index = 0; index < panes.length; index++) {
    const start = panes[index]!.index ?? 0;
    const end = index + 1 < panes.length ? (panes[index + 1]!.index ?? html.length) : html.length;
    const pane = html.slice(start, end);
    const properties = [...pane.matchAll(/<div class="property">([^<]*)<\/div>/gi)].map((match) =>
      decodeHtmlEntities(match[1] ?? '').toLowerCase(),
    );
    if (!properties.some((value) => value.includes(wanted))) continue;
    const icon = extractItemIcon(pane);
    if (icon) return icon;
  }
  return null;
}

/**
 * Splits hidden PoB base names like `Energy Blade One Handed` into the shared poe2db page
 * name (`Energy Blade`) and the tab property to match (`One Hand`).
 */
export function splitItemVariantName(name: string): { page: string; property: string } | null {
  const match = /^(.+?) (One|Two) Handed$/i.exec(name.trim());
  if (!match?.[1] || !match[2]) return null;
  return { page: match[1], property: `${match[2]} Hand` };
}

export interface Poe2DbIconResolverOptions {
  cachePath?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  maxRetries?: number;
  concurrency?: number;
  /** When false, only cached entries are used (no network requests). */
  enabled?: boolean;
  /** Logger for cache and network failures; defaults to a silent logger. */
  logger?: Logger;
}

/**
 * Resolves item/gem/character icon URLs from poe2db.tw with a disk cache
 * (`apps/ebs/data/icon-cache.json`, gitignored; `null` values cache misses).
 * Character portraits come from static maps and never hit the network.
 */
export class Poe2DbIconResolver extends CachedIconResolver {
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;
  private readonly maxRetries: number;
  private readonly concurrency: number;

  constructor(options: Poe2DbIconResolverOptions = {}) {
    super({
      cachePath: options.cachePath ?? path.join(REPO_ROOT, 'apps', 'ebs', 'data', 'icon-cache.json'),
      enabled: options.enabled ?? true,
      logger: (options.logger ?? silentLogger).child({ provider: 'poe2db' }),
    });
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.timeoutMs = options.timeoutMs ?? 5000;
    this.maxRetries = options.maxRetries ?? 3;
    this.concurrency = Math.max(1, options.concurrency ?? 4);
  }

  protected override async resolvePending(
    requests: readonly IconRequest[],
  ): Promise<Map<string, IconOutcome>> {
    const outcomes = new Map<string, IconOutcome>();
    const pending = new Map<string, Exclude<IconRequest, CharacterIconRequest>>();

    // Character portraits are static: resolve them regardless of `enabled` (no network needed).
    for (const request of requests) {
      if (request.kind === 'character') {
        outcomes.set(request.key, {
          icon: characterIconUrl(request.className, request.ascendancy),
          cacheable: true,
        });
      } else {
        pending.set(request.key, request);
      }
    }

    if (!this.isEnabled || pending.size === 0) {
      for (const key of pending.keys()) outcomes.set(key, { icon: null, cacheable: false });
      return outcomes;
    }

    const queue = [...pending.values()];
    let cursor = 0;

    const worker = async (): Promise<void> => {
      while (cursor < queue.length) {
        const request = queue[cursor++]!;
        outcomes.set(request.key, await this.fetchIcon(request));
      }
    };

    await Promise.all(
      Array.from({ length: Math.min(this.concurrency, queue.length) }, () => worker()),
    );

    return outcomes;
  }

  private async fetchIcon(
    request: Exclude<IconRequest, CharacterIconRequest>,
  ): Promise<IconOutcome> {
    for (const query of request.queries) {
      const trimmed = query.trim();
      if (!trimmed) continue;
      const outcome = await this.fetchPageIcon(trimmed, request.kind);
      if (outcome.icon) return outcome;
      // Definitive miss on this page: try the next candidate (e.g. base type for uniques).
      if (!outcome.cacheable) return outcome;
      if (request.kind === 'item') {
        // Hidden PoB bases `... One Handed` / `... Two Handed` share the parent page with tabs.
        const variant = splitItemVariantName(trimmed);
        if (variant) {
          const variantOutcome = await this.fetchPageIcon(variant.page, 'item', variant.property);
          if (variantOutcome.icon) return variantOutcome;
          if (!variantOutcome.cacheable) return variantOutcome;
        }
      }
    }
    return { icon: null, cacheable: true };
  }

  private async fetchPageIcon(
    name: string,
    kind: 'gem' | 'item',
    variantProperty?: string,
  ): Promise<IconOutcome> {
    const url = poe2dbPageUrl(name);
    let lastOutcome: IconOutcome = { icon: null, cacheable: false };
    let lastError: unknown = null;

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
          lastError = new Error(`poe2db responded with ${res.status}`);
          if (res.status === 429 || res.status >= 500) {
            await this.backoff(attempt);
            continue;
          }
          break;
        }

        const html = await res.text();
        const icon =
          kind === 'gem'
            ? extractGemIcon(html)
            : variantProperty
              ? extractItemIconVariant(html, variantProperty)
              : extractItemIcon(html);
        return { icon, cacheable: true };
      } catch (err) {
        lastError = err;
        lastOutcome = { icon: null, cacheable: false };
        await this.backoff(attempt);
      }
    }
    if (lastError !== null) {
      this.logger.warn('poe2db page fetch failed', { operation: 'fetch page', err: lastError });
    }
    return lastOutcome;
  }

  private backoff(attempt: number): Promise<void> {
    if (attempt >= this.maxRetries) return Promise.resolve();
    const delay = 250 * attempt;
    return new Promise((resolve) => setTimeout(resolve, delay));
  }
}

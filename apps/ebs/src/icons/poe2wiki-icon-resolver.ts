import crypto from 'node:crypto';
import path from 'node:path';
import { silentLogger, type Logger } from '../logger.js';
import { REPO_ROOT } from '../paths.js';
import { CachedIconResolver, type IconOutcome } from './cached-icon-resolver.js';
import {
  normalizeCharacterName,
  type CharacterIconRequest,
  type IconRequest,
} from './icon-resolver.js';

/**
 * Resolves item/gem/character icon URLs from poe2wiki.net (MediaWiki API).
 * Character portraits come from static maps (MediaWiki md5 file paths) and never hit the network.
 */

const WIKI_API = 'https://www.poe2wiki.net/api.php';
const WIKI_IMAGE_BASE = 'https://www.poe2wiki.net/images/';
const USER_AGENT = 'poe2-twitch-extension/0.1 (icon resolver)';
/** MediaWiki API limit for `titles` parameters. */
const TITLES_PER_BATCH = 50;
/**
 * Cache format version stored in `icon-cache-poe2wiki.json`. Bumped when the resolution
 * algorithm changes, so previously cached `null` misses are resolved again.
 * v2: `inventory_icon` infobox fallback for renamed/reused item base icons.
 * v3: `Runeforged` / `Runemastered` bases fall back to the ordinary base page.
 */
const CACHE_VERSION = 3;

/** Ascendancy name (normalized) → wiki File name (without the `File:` prefix and `.png` extension). */
const ASCENDANCY_PORTRAITS: Readonly<Record<string, string>> = {
  deadeye: 'Deadeye portrait',
  pathfinder: 'Pathfinder portrait',
  amazon: 'Amazon portrait',
  'spirit walker': 'Spirit Walker portrait',
  ritualist: 'Ritualist portrait',
  titan: 'Titan portrait',
  warbringer: 'Warbringer portrait',
  'smith of kitava': 'Smith of Kitava portrait',
  'master at arms': 'Master-at-Arms portrait',
  knight: 'Knight portrait',
  tactician: 'Tactician portrait',
  witchhunter: 'Witchhunter portrait',
  'gemling legionnaire': 'Gemling Legionnaire portrait',
  oracle: 'Oracle portrait',
  shaman: 'Shaman portrait',
  infernalist: 'Infernalist portrait',
  'blood mage': 'Blood Mage portrait',
  lich: 'Lich portrait',
  'abyssal lich': 'Abyssal Lich portrait',
  stormweaver: 'Stormweaver portrait',
  chronomancer: 'Chronomancer portrait',
  'disciple of varashta': 'Disciple of Varashta portrait',
  assassin: 'Assassin portrait',
  infiltrator: 'Infiltrator portrait',
  'martial artist': 'Martial Artist portrait',
  invoker: 'Invoker portrait',
  'acolyte of chayula': 'Acolyte of Chayula portrait',
};

/** Base class name (normalized) → wiki File name (without the `File:` prefix and `.png` extension). */
const CLASS_PORTRAITS: Readonly<Record<string, string>> = {
  ranger: 'Ranger portrait',
  huntress: 'Huntress portrait',
  warrior: 'Warrior portrait',
  duelist: 'Duelist portrait',
  mercenary: 'Mercenary portrait',
  druid: 'Druid portrait',
  witch: 'Witch portrait',
  sorceress: 'Sorceress portrait',
  shadow: 'Shadow portrait',
  monk: 'Monk portrait',
};

/**
 * Builds the direct URL of a file uploaded to poe2wiki.net using the MediaWiki md5 path
 * layout: `images/<h[0]>/<h[0..1]>/<FileName with underscores>` where `h = md5(fileName)`.
 */
export function poe2wikiFileUrl(fileName: string): string {
  const name = fileName.replace(/ /g, '_');
  const hash = crypto.createHash('md5').update(name).digest('hex');
  // Encode like MediaWiki does in `imageinfo` URLs (apostrophes and parentheses too).
  const encoded = encodeURIComponent(name)
    .replace(/'/g, '%27')
    .replace(/\(/g, '%28')
    .replace(/\)/g, '%29');
  return `${WIKI_IMAGE_BASE}${hash[0]}/${hash.slice(0, 2)}/${encoded}`;
}

function characterPortraitFile(className: string, ascendancy: string): string | null {
  const ascKey = normalizeCharacterName(ascendancy);
  if (ascKey) {
    const ascFile = ASCENDANCY_PORTRAITS[ascKey];
    if (ascFile) return `${ascFile}.png`;
  }
  const classFile = CLASS_PORTRAITS[normalizeCharacterName(className)];
  return classFile ? `${classFile}.png` : null;
}

/** Strips the `File:` prefix from a wiki title. */
function fileTitleToName(title: string): string {
  return title.replace(/^File:/i, '');
}

/**
 * Picks the best icon file for an item from the files listed on its wiki page:
 * exact `<Name> inventory icon.png` (case-insensitive).
 */
export function selectItemIconFile(name: string, files: readonly string[]): string | null {
  const wanted = `${name} inventory icon.png`.toLowerCase();
  return files.find((file) => file.toLowerCase() === wanted) ?? null;
}

/**
 * Picks the best icon file for a gem from the files listed on its wiki page:
 * exact `<Name> skill icon.png`, then `<Name> inventory icon.png`, then disambiguated
 * `<Name> (<...>) inventory icon.png`, then variant `<Name> <variant> skill icon.png`,
 * then the tier fallback `<Base> I inventory icon.png` for `<Base> II|III|IV|V`.
 */
export function selectGemIconFile(name: string, files: readonly string[]): string | null {
  const lower = files.map((file) => file.toLowerCase());
  const findExact = (wanted: string): string | null => {
    const index = lower.indexOf(wanted.toLowerCase());
    return index >= 0 ? files[index]! : null;
  };

  const exactSkill = findExact(`${name} skill icon.png`);
  if (exactSkill) return exactSkill;
  const exactInventory = findExact(`${name} inventory icon.png`);
  if (exactInventory) return exactInventory;

  const prefix = `${name.toLowerCase()} (`;
  const disambiguated = files.find(
    (file, index) => lower[index]!.startsWith(prefix) && lower[index]!.endsWith(' inventory icon.png'),
  );
  if (disambiguated) return disambiguated;

  const variant = files.find(
    (file, index) => lower[index]!.startsWith(`${name.toLowerCase()} `) && lower[index]!.endsWith(' skill icon.png'),
  );
  if (variant) return variant;

  const tier = /^(.*) (?:II|III|IV|V)$/.exec(name);
  if (tier) {
    const base = `${tier[1]} I inventory icon.png`;
    const tierFile = findExact(base);
    if (tierFile) return tierFile;
  }

  return null;
}

/**
 * Extracts the support gem family name from a wiki `metadata_id`
 * (`Metadata/Items/Gems/SupportGemBrutalityThree` → `Brutality`).
 * Used as a fallback when a gem page only lists the tier-I icon (e.g. `Pure Brutality`).
 */
export function extractSupportGemBase(metadataId: string): string | null {
  const match = /\/SupportGem([A-Za-z]+?)(?:One|Two|Three|Four|Five)?$/.exec(metadataId.trim());
  return match?.[1] ?? null;
}

/** Picks the icon for a support gem known only by its `metadata_id` base (e.g. `Brutality` → `Brutality I inventory icon.png`). */
export function selectSupportBaseIconFile(base: string, files: readonly string[]): string | null {
  const lower = files.map((file) => file.toLowerCase());
  for (const candidate of [`${base} I inventory icon.png`, `${base} inventory icon.png`]) {
    const index = lower.indexOf(candidate.toLowerCase());
    if (index >= 0) return files[index]!;
  }
  return null;
}

/**
 * Extracts the `inventory_icon` value from an `{{Item}}` infobox
 * (`|inventory_icon = Ancestor Tower Shield`). The wiki renders it as
 * `File:<value> inventory icon.png`; renamed/reused base icons keep the original file name,
 * so the icon file is not always named after the page.
 */
export function extractInventoryIcon(wikitext: string): string | null {
  const text = wikitext.replace(/<!--[\s\S]*?-->/g, '');
  const raw = /^\|\s*inventory_icon\s*=\s*(.*?)\s*$/m.exec(text)?.[1]?.trim();
  if (!raw) return null;
  const name = raw
    .replace(/^File:/i, '')
    .replace(/\.png$/i, '')
    .replace(/\s+inventory icon$/i, '')
    .trim();
  return name || null;
}

/** Picks `<inventory_icon> inventory icon.png` from a page's file list (case-insensitive). */
export function selectInventoryIconFile(iconName: string, files: readonly string[]): string | null {
  const wanted = `${iconName} inventory icon.png`.toLowerCase();
  return files.find((file) => file.toLowerCase() === wanted) ?? null;
}

interface WikiPage {
  title?: string;
  missing?: boolean;
  images?: { title?: string }[];
  revisions?: { slots?: { main?: { content?: string } } }[];
  imageinfo?: { url?: string }[];
}

interface WikiResponse {
  continue?: Record<string, string>;
  query?: {
    normalized?: { from: string; to: string }[];
    redirects?: { from: string; to: string }[];
    pages?: WikiPage[];
  };
}

export interface Poe2WikiIconResolverOptions {
  cachePath?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  maxRetries?: number;
  /** Pause between consecutive API requests (poe2wiki sits behind Cloudflare rate limiting). */
  requestIntervalMs?: number;
  /** When false, only cached entries are used (no network requests). */
  enabled?: boolean;
  /** Logger for cache and network failures; defaults to a silent logger. */
  logger?: Logger;
}

/**
 * Resolves item/gem/character icon URLs from poe2wiki.net with a disk cache
 * (`apps/ebs/data/icon-cache-poe2wiki.json`, gitignored; `null` values cache misses).
 */
export class Poe2WikiIconResolver extends CachedIconResolver {
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;
  private readonly maxRetries: number;
  private readonly requestIntervalMs: number;
  private lastRequestAt = 0;

  constructor(options: Poe2WikiIconResolverOptions = {}) {
    super({
      cachePath:
        options.cachePath ?? path.join(REPO_ROOT, 'apps', 'ebs', 'data', 'icon-cache-poe2wiki.json'),
      enabled: options.enabled ?? true,
      cacheVersion: CACHE_VERSION,
      logger: (options.logger ?? silentLogger).child({ provider: 'poe2wiki' }),
    });
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.timeoutMs = options.timeoutMs ?? 10000;
    this.maxRetries = options.maxRetries ?? 3;
    this.requestIntervalMs = Math.max(0, options.requestIntervalMs ?? 1000);
  }

  protected override async resolvePending(
    requests: readonly IconRequest[],
  ): Promise<Map<string, IconOutcome>> {
    const outcomes = new Map<string, IconOutcome>();
    const pending: Exclude<IconRequest, CharacterIconRequest>[] = [];

    // Character portraits are static: resolve them regardless of `enabled` (no network needed).
    for (const request of requests) {
      if (request.kind === 'character') {
        const file = characterPortraitFile(request.className, request.ascendancy);
        outcomes.set(request.key, {
          icon: file ? poe2wikiFileUrl(file) : null,
          cacheable: true,
        });
      } else {
        pending.push(request);
      }
    }

    if (!this.isEnabled || pending.length === 0) {
      for (const request of pending) outcomes.set(request.key, { icon: null, cacheable: false });
      return outcomes;
    }

    await this.resolveNetwork(pending, outcomes);
    return outcomes;
  }

  private async resolveNetwork(
    pending: readonly Exclude<IconRequest, CharacterIconRequest>[],
    outcomes: Map<string, IconOutcome>,
  ): Promise<void> {
    // Unique candidate page names across the whole batch.
    const pageNames = new Set<string>();
    for (const request of pending) {
      for (const query of request.queries) {
        const trimmed = query.trim();
        if (trimmed) pageNames.add(trimmed);
      }
    }

    // Step 1: list files on each candidate page.
    const pageFiles = new Map<string, string[]>();
    const missingPages = new Set<string>();
    let pagesFailed = false;
    try {
      const chunks = chunk([...pageNames], TITLES_PER_BATCH);
      for (const chunkNames of chunks) {
        const response = await this.queryApi({
          action: 'query',
          titles: chunkNames.join('|'),
          prop: 'images',
          imlimit: 'max',
          redirects: '1',
        });
        this.collectPageFiles(response, pageFiles, missingPages);
      }
    } catch (err) {
      pagesFailed = true;
      this.logger.warn('poe2wiki page query failed', { operation: 'images', err });
    }

    // Step 2: choose an icon file per request.
    const chosen = new Map<string, string>(); // request key → File title
    const unresolved: Exclude<IconRequest, CharacterIconRequest>[] = [];
    if (pagesFailed) {
      for (const request of pending) outcomes.set(request.key, { icon: null, cacheable: false });
      return;
    }

    for (const request of pending) {
      let picked: string | null = null;
      let allMissing = true;
      for (const query of request.queries) {
        const name = query.trim();
        if (!name) continue;
        if (!missingPages.has(name)) allMissing = false;
        const files = pageFiles.get(name);
        if (!files) continue;
        picked =
          request.kind === 'gem' ? selectGemIconFile(name, files) : selectItemIconFile(name, files);
        if (picked) break;
      }
      if (picked) {
        chosen.set(request.key, picked);
      } else if (allMissing) {
        // Every candidate page does not exist on the wiki: definitive miss.
        outcomes.set(request.key, { icon: null, cacheable: true });
      } else {
        unresolved.push(request);
      }
    }

    // Step 3: pages whose icon file is not named after the page (renamed or reused icons):
    // read the `{{Item}}` infobox `inventory_icon` field from the page wikitext and fall back
    // to `<inventory_icon> inventory icon.png`. Gems additionally fall back to their
    // `metadata_id` support family (e.g. `SupportGemBrutalityThree` → `Brutality I`).
    if (unresolved.length > 0) {
      const candidateNames = new Set<string>();
      for (const request of unresolved) {
        for (const query of request.queries) {
          const name = query.trim();
          if (name && !missingPages.has(name)) candidateNames.add(name);
        }
      }

      const wikitext = new Map<string, string>();
      let wikitextFailed = false;
      try {
        for (const chunkNames of chunk([...candidateNames], TITLES_PER_BATCH)) {
          const response = await this.queryApi({
            action: 'query',
            titles: chunkNames.join('|'),
            prop: 'revisions',
            rvprop: 'content',
            rvslots: 'main',
            redirects: '1',
          });
          this.collectWikitext(response, wikitext);
        }
      } catch (err) {
        wikitextFailed = true;
        this.logger.warn('poe2wiki wikitext query failed', { operation: 'wikitext', err });
      }

      for (const request of unresolved) {
        let picked: string | null = null;
        if (!wikitextFailed) {
          for (const query of request.queries) {
            const name = query.trim();
            const text = wikitext.get(name);
            const files = pageFiles.get(name);
            if (!text || !files) continue;

            const inventoryIcon = extractInventoryIcon(text);
            if (inventoryIcon) {
              picked = selectInventoryIconFile(inventoryIcon, files);
              if (picked) break;
            }

            if (request.kind === 'gem') {
              const metadataId = /metadata_id\s*=\s*(.+)/.exec(text)?.[1]?.trim();
              const base = metadataId ? extractSupportGemBase(metadataId) : null;
              if (base) {
                picked = selectSupportBaseIconFile(base, files);
                if (picked) break;
              }
            }
          }
        }
        if (picked) {
          chosen.set(request.key, picked);
        } else {
          outcomes.set(request.key, { icon: null, cacheable: !wikitextFailed });
        }
      }
    }

    // Step 4: resolve direct URLs for the chosen files.
    const chosenTitles = new Set<string>();
    for (const title of chosen.values()) chosenTitles.add(title);
    let resolvedUrls = new Map<string, string | null>();
    let urlsFailed = false;
    try {
      resolvedUrls = await this.resolveFileUrls([...chosenTitles]);
    } catch (err) {
      urlsFailed = true;
      this.logger.warn('poe2wiki imageinfo query failed', { operation: 'imageinfo', err });
    }

    for (const [key, title] of chosen) {
      if (urlsFailed) {
        outcomes.set(key, { icon: null, cacheable: false });
        continue;
      }
      const url = resolvedUrls.get(title) ?? null;
      outcomes.set(key, { icon: url, cacheable: true });
    }
  }

  private collectPageFiles(
    response: WikiResponse,
    pageFiles: Map<string, string[]>,
    missingPages: Set<string>,
  ): void {
    const pages = response.query?.pages ?? [];
    const byTitle = new Map<string, WikiPage>();
    for (const page of pages) if (page.title) byTitle.set(page.title, page);

    const alias = buildAliases(response);

    const record = (requested: string, page: WikiPage | undefined): void => {
      if (!page) return;
      if (page.missing) {
        missingPages.add(requested);
        return;
      }
      const files = (page.images ?? [])
        .map((image) => image.title)
        .filter((title): title is string => !!title);
      pageFiles.set(requested, files.map(fileTitleToName));
    };

    for (const [requested, finalTitle] of alias) record(requested, byTitle.get(finalTitle));
    for (const page of pages) {
      if (!page.title || pageFiles.has(page.title)) continue;
      record(page.title, page);
    }
  }

  private collectWikitext(response: WikiResponse, wikitext: Map<string, string>): void {
    const byTitle = new Map<string, string>();
    for (const page of response.query?.pages ?? []) {
      if (!page.title || page.missing) continue;
      const content = page.revisions?.[0]?.slots?.main?.content;
      if (content) byTitle.set(page.title, content);
    }
    for (const [title, content] of byTitle) wikitext.set(title, content);
    // Follow `normalized` / `redirects` back to the requested titles.
    for (const [requested, finalTitle] of buildAliases(response)) {
      const content = byTitle.get(finalTitle);
      if (content) wikitext.set(requested, content);
    }
  }

  private async resolveFileUrls(fileNames: readonly string[]): Promise<Map<string, string | null>> {
    const urls = new Map<string, string | null>();
    for (const names of chunk([...fileNames], TITLES_PER_BATCH)) {
      const response = await this.queryApi({
        action: 'query',
        titles: names.map((name) => `File:${name}`).join('|'),
        prop: 'imageinfo',
        iiprop: 'url',
        redirects: '1',
      });
      this.collectFileUrls(response, urls);
    }
    return urls;
  }

  private collectFileUrls(response: WikiResponse, urls: Map<string, string | null>): void {
    const pages = response.query?.pages ?? [];
    const urlByTitle = new Map<string, string | null>();
    for (const page of pages) {
      if (!page.title) continue;
      urlByTitle.set(page.title, page.missing ? null : (page.imageinfo?.[0]?.url ?? null));
    }
    for (const [requested, finalTitle] of buildAliases(response)) {
      const url = urlByTitle.get(finalTitle);
      if (url) urls.set(fileTitleToName(requested), url);
    }
    for (const [title, url] of urlByTitle) urls.set(fileTitleToName(title), url);
  }

  private async queryApi(params: Record<string, string>): Promise<WikiResponse> {
    const url = `${WIKI_API}?${new URLSearchParams({ format: 'json', formatversion: '2', ...params }).toString()}`;
    let lastError: unknown = null;

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      await this.throttle();
      try {
        const res = await this.fetchImpl(url, {
          headers: {
            'User-Agent': USER_AGENT,
            Accept: 'application/json',
          },
          signal: AbortSignal.timeout(this.timeoutMs),
        });

        if (res.ok) {
          const text = await res.text();
          try {
            return JSON.parse(text) as WikiResponse;
          } catch {
            // Cloudflare challenge / HTML error page: retry without caching.
            lastError = new Error('poe2wiki returned a non-JSON response');
            if (attempt < this.maxRetries) await this.backoff(attempt, res.headers.get('retry-after'));
            continue;
          }
        }

        lastError = new Error(`poe2wiki API responded with ${res.status}`);
        if (res.status === 429 || res.status === 403 || res.status >= 500) {
          if (attempt < this.maxRetries) await this.backoff(attempt, res.headers.get('retry-after'));
          continue;
        }
        throw lastError;
      } catch (err) {
        lastError = err;
        if (attempt < this.maxRetries) await this.backoff(attempt, null);
      }
    }
    throw lastError instanceof Error ? lastError : new Error('poe2wiki API request failed');
  }

  private async throttle(): Promise<void> {
    const elapsed = Date.now() - this.lastRequestAt;
    const wait = this.requestIntervalMs - elapsed;
    if (wait > 0) await sleep(wait);
    this.lastRequestAt = Date.now();
  }

  private backoff(attempt: number, retryAfter: string | null): Promise<void> {
    if (attempt >= this.maxRetries) return Promise.resolve();
    const parsed = retryAfter ? Number(retryAfter) : NaN;
    const delay = Number.isFinite(parsed) && parsed > 0 ? parsed * 1000 : Math.max(this.requestIntervalMs, 1000) * attempt;
    return sleep(delay);
  }
}

/** Maps requested titles to final page titles through MediaWiki `normalized` and `redirects`. */
function buildAliases(response: WikiResponse): Map<string, string> {
  const alias = new Map<string, string>();
  const resolve = (title: string): string => {
    let current = title;
    for (let i = 0; i < 10 && alias.has(current); i++) current = alias.get(current)!;
    return current;
  };
  for (const entry of response.query?.normalized ?? []) alias.set(entry.from, resolve(entry.to));
  for (const entry of response.query?.redirects ?? []) alias.set(entry.from, resolve(entry.to));
  // Propagate chains so every requested title points to the final page.
  for (const key of [...alias.keys()]) alias.set(key, resolve(key));
  return alias;
}

function chunk<T>(items: readonly T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) chunks.push(items.slice(i, i + size));
  return chunks;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { silentLogger, type Logger } from '../../apps/ebs/src/logger.js';
import { REPO_ROOT } from '../../apps/ebs/src/paths.js';
import {
  ICON_MANIFEST_VERSION,
  defaultIconBaseDir,
  iconEntryFileName,
  iconFileName,
  readIconManifest,
  type IconManifest,
} from '../../apps/ebs/src/icons/icon-base.js';
import type { IconKind, IconRequest } from '../../apps/ebs/src/icons/icon-resolver.js';
import { Poe2DbIconResolver } from '../../apps/ebs/src/icons/poe2db-icon-resolver.js';
import {
  collectIconBaseRequests,
  parsePobGeneratedUniques,
  parsePobGems,
  parsePobUniqueBlocks,
  parseTreeClasses,
  type IconBaseSources,
  type PobGem,
  type PobUnique,
  type TreeClass,
} from './icon-base-sources.js';

/**
 * Core of `scripts/build-icon-base.mts`: resolves the icon requests that EBS makes at
 * runtime through the poe2db resolver, downloads the icon files and writes the local
 * icon base (`data/icons/manifest.json` + `data/icons/files/<id>.<ext>`).
 */

export const POB_DATA_BASE_URL =
  'https://raw.githubusercontent.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/dev/src/Data';

/** PoB unique item files (`src/Data/Uniques/<slot>.lua`). */
export const POB_UNIQUE_FILES = [
  'amulet',
  'axe',
  'belt',
  'body',
  'boots',
  'bow',
  'buckler',
  'claw',
  'coin',
  'crestshield',
  'crossbow',
  'dagger',
  'fishing',
  'flail',
  'flask',
  'focus',
  'gloves',
  'helmet',
  'incursionlimb',
  'jewel',
  'mace',
  'quarterstaff',
  'quiver',
  'ring',
  'sceptre',
  'soulcore',
  'spear',
  'staff',
  'sword',
  'talisman',
  'targe',
  'tincture',
  'towershield',
  'traptool',
  'wand',
] as const;

/** PoB unique files under `Uniques/Special/` (generated and upcoming uniques). */
export const POB_SPECIAL_UNIQUE_FILES = ['Generated', 'New', 'race'] as const;

export const ALL_ICON_KINDS: readonly IconKind[] = ['gem', 'item', 'character'];

export interface BuildIconBaseOptions {
  /** Kinds to rebuild; omitted/empty means all kinds. Existing entries of other kinds are kept. */
  only?: readonly IconKind[] | null;
  /** Parallel page requests and file downloads. Defaults to 4. */
  concurrency?: number;
  /** Ignore the resolver disk cache (re-fetch every poe2db page). */
  refresh?: boolean;
  /** Resolve and report without downloading files or writing the manifest. */
  dryRun?: boolean;
  /** Local icon base directory (defaults to `<repo>/data/icons`). */
  baseDir?: string;
  /** Manifest path override (defaults to `<baseDir>/manifest.json`). */
  manifestPath?: string;
  /** Icon files directory override (defaults to `<baseDir>/files`). */
  filesDir?: string;
  /** Resolver disk cache path (defaults to `apps/ebs/data/icon-cache.json`). */
  cachePath?: string;
  /** Path of the passive tree JSON used for classes/ascendancies. */
  treePath?: string;
  /** Path of the item base-name list. */
  itemBasesPath?: string;
  /** Raw GitHub base URL for PoB data files. */
  pobBaseUrl?: string;
  fetchImpl?: typeof fetch;
  logger?: Logger;
}

export interface BuildIconBaseSummary {
  /** Icon requests processed in this run. */
  requests: number;
  /** Requests whose page yielded an icon URL. */
  found: number;
  /** Requests with no icon URL (page missing / no icon). */
  misses: number;
  /** Icon files newly downloaded. */
  downloaded: number;
  /** Icon files already present on disk (not downloaded again). */
  cached: number;
  /** Icon files that failed to download. */
  errors: number;
  /** Files that would be downloaded (`dryRun` only). */
  wouldDownload: number;
  /** Total entries in the resulting manifest. */
  entries: number;
  /** Unreferenced files removed from the files directory. */
  removedFiles: number;
}

interface FetchTextResult {
  ok: boolean;
  status: number;
  text: string;
}

const FETCH_ATTEMPTS = 3;
const FETCH_TIMEOUT_MS = 30_000;
const DOWNLOAD_TIMEOUT_MS = 20_000;

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36',
} as const;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** GET a text resource with retries on transient failures (network errors, 429, 5xx). */
async function fetchText(
  url: string,
  fetchImpl: typeof fetch,
  logger: Logger,
): Promise<FetchTextResult> {
  let lastError: unknown = null;
  let last: FetchTextResult = { ok: false, status: 0, text: '' };
  for (let attempt = 1; attempt <= FETCH_ATTEMPTS; attempt++) {
    try {
      const res = await fetchImpl(url, {
        headers: { ...BROWSER_HEADERS, Accept: 'text/plain,*/*' },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      const text = res.ok ? await res.text() : '';
      last = { ok: res.ok, status: res.status, text };
      if (res.ok || res.status === 404 || (res.status !== 429 && res.status < 500)) return last;
      lastError = new Error(`HTTP ${res.status}`);
    } catch (err) {
      lastError = err;
      last = { ok: false, status: 0, text: '' };
    }
    if (attempt < FETCH_ATTEMPTS) await sleep(250 * attempt);
  }
  logger.warn('failed to download text resource', { url, err: lastError });
  return last;
}

interface LoadSourcesOptions {
  kinds: ReadonlySet<IconKind>;
  treePath: string;
  itemBasesPath: string;
  pobBaseUrl: string;
  fetchImpl: typeof fetch;
  logger: Logger;
}

async function loadSources(options: LoadSourcesOptions): Promise<IconBaseSources> {
  const { kinds, fetchImpl, logger } = options;

  const classes: TreeClass[] = [];
  if (kinds.has('character')) {
    const tree = JSON.parse(fs.readFileSync(options.treePath, 'utf8')) as unknown;
    classes.push(...parseTreeClasses(tree));
    logger.info('loaded passive tree classes', { treePath: options.treePath, classes: classes.length });
  }

  const itemBases: string[] = [];
  const uniques: PobUnique[] = [];
  if (kinds.has('item')) {
    const parsed = JSON.parse(fs.readFileSync(options.itemBasesPath, 'utf8')) as unknown;
    if (Array.isArray(parsed)) {
      itemBases.push(...parsed.filter((name): name is string => typeof name === 'string'));
    }
    const files = await Promise.all(
      POB_UNIQUE_FILES.map(async (file) => ({
        file,
        result: await fetchText(
          `${options.pobBaseUrl}/Uniques/${file}.lua`,
          fetchImpl,
          logger,
        ),
      })),
    );
    for (const { file, result } of files) {
      if (!result.ok) {
        if (result.status === 404) {
          logger.warn('PoB unique file is missing; skipped', { file });
          continue;
        }
        throw new Error(`Failed to download PoB Uniques/${file}.lua (HTTP ${result.status})`);
      }
      uniques.push(...parsePobUniqueBlocks(result.text));
    }
    // `Uniques/Special/Generated.lua` builds its uniques in Lua code (not `[[ ... ]]` blocks);
    // `New.lua` / `race.lua` are regular block files that may be empty.
    const specialFiles = await Promise.all(
      POB_SPECIAL_UNIQUE_FILES.map(async (file) => ({
        file,
        result: await fetchText(
          `${options.pobBaseUrl}/Uniques/Special/${file}.lua`,
          fetchImpl,
          logger,
        ),
      })),
    );
    for (const { file, result } of specialFiles) {
      if (!result.ok) {
        if (result.status === 404) {
          logger.warn('PoB special unique file is missing; skipped', { file });
          continue;
        }
        throw new Error(`Failed to download PoB Uniques/Special/${file}.lua (HTTP ${result.status})`);
      }
      uniques.push(
        ...(file === 'Generated'
          ? parsePobGeneratedUniques(result.text)
          : parsePobUniqueBlocks(result.text)),
      );
    }
    logger.info('loaded item sources', { itemBases: itemBases.length, uniques: uniques.length });
  }

  const gems: PobGem[] = [];
  if (kinds.has('gem')) {
    const result = await fetchText(`${options.pobBaseUrl}/Gems.lua`, fetchImpl, logger);
    if (!result.ok) {
      throw new Error(`Failed to download PoB Gems.lua (HTTP ${result.status})`);
    }
    gems.push(...parsePobGems(result.text));
    logger.info('loaded gem sources', { gems: gems.length });
  }

  return { classes, itemBases, uniques, gems };
}

/** Checks the magic bytes of the common icon formats (webp/png/jpeg/gif). */
export function looksLikeImage(bytes: Uint8Array): boolean {
  if (bytes.length < 4) return false;
  const [b0, b1, b2, b3] = [bytes[0], bytes[1], bytes[2], bytes[3]];
  if (b0 === 0x89 && b1 === 0x50 && b2 === 0x4e && b3 === 0x47) return true; // PNG
  if (b0 === 0xff && b1 === 0xd8 && b2 === 0xff) return true; // JPEG
  if (b0 === 0x47 && b1 === 0x49 && b2 === 0x46 && b3 === 0x38) return true; // GIF
  if (bytes.length >= 12) {
    const riff = String.fromCharCode(b0!, b1!, b2!, b3!);
    const webp = String.fromCharCode(bytes[8]!, bytes[9]!, bytes[10]!, bytes[11]!);
    if (riff === 'RIFF' && webp === 'WEBP') return true;
  }
  return false;
}

/** Downloads one icon file (atomic write, retries on transient failures). */
async function downloadIconFile(
  url: string,
  destPath: string,
  fetchImpl: typeof fetch,
  logger: Logger,
): Promise<boolean> {
  let lastError: unknown = null;
  for (let attempt = 1; attempt <= FETCH_ATTEMPTS; attempt++) {
    try {
      const res = await fetchImpl(url, {
        headers: { ...BROWSER_HEADERS, Accept: 'image/avif,image/webp,image/png,image/*,*/*;q=0.8' },
        signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
      });
      if (res.status === 404) {
        logger.warn('icon file is missing on the CDN', { url });
        return false;
      }
      if (!res.ok) {
        lastError = new Error(`HTTP ${res.status}`);
        if (res.status === 429 || res.status >= 500) {
          if (attempt < FETCH_ATTEMPTS) await sleep(250 * attempt);
          continue;
        }
        break;
      }
      const contentType = (res.headers.get('content-type') ?? '').toLowerCase();
      const bytes = new Uint8Array(await res.arrayBuffer());
      if (bytes.byteLength === 0) {
        lastError = new Error('empty response body');
        if (attempt < FETCH_ATTEMPTS) await sleep(250 * attempt);
        continue;
      }
      const declaredNonImage = contentType !== '' && !contentType.startsWith('image/');
      if (declaredNonImage && !looksLikeImage(bytes)) {
        logger.warn('icon URL did not return an image; skipped', { url, contentType });
        return false;
      }
      const tmpPath = `${destPath}.tmp-${process.pid}-${attempt}`;
      fs.writeFileSync(tmpPath, bytes);
      fs.renameSync(tmpPath, destPath);
      return true;
    } catch (err) {
      lastError = err;
      if (attempt < FETCH_ATTEMPTS) await sleep(250 * attempt);
    }
  }
  logger.warn('icon download failed', { url, err: lastError });
  return false;
}

function fileExistsNonEmpty(filePath: string): boolean {
  try {
    return fs.statSync(filePath).size > 0;
  } catch {
    return false;
  }
}

/**
 * Builds the local icon base: resolves icon URLs for all requests, downloads missing files
 * and writes the manifest. Idempotent: existing files are reused, entries for kinds that
 * were not rebuilt are preserved, and unreferenced files are removed.
 */
export async function buildIconBase(
  options: BuildIconBaseOptions = {},
): Promise<BuildIconBaseSummary> {
  const logger = (options.logger ?? silentLogger).child({ script: 'build-icon-base' });
  const fetchImpl = options.fetchImpl ?? fetch;
  const baseDir = options.baseDir ?? defaultIconBaseDir();
  const manifestPath = options.manifestPath ?? path.join(baseDir, 'manifest.json');
  const filesDir = options.filesDir ?? path.join(baseDir, 'files');
  const concurrency = Math.max(1, Math.floor(options.concurrency ?? 4));
  const dryRun = options.dryRun ?? false;
  const only = options.only && options.only.length > 0 ? [...new Set(options.only)] : null;
  const kinds = new Set<IconKind>(only ?? ALL_ICON_KINDS);

  const sources = await loadSources({
    kinds,
    treePath: options.treePath ?? path.join(REPO_ROOT, 'data', 'tree', '1_0.json'),
    itemBasesPath: options.itemBasesPath ?? path.join(REPO_ROOT, 'data', 'item-bases.json'),
    pobBaseUrl: options.pobBaseUrl ?? POB_DATA_BASE_URL,
    fetchImpl,
    logger,
  });

  const allRequests = collectIconBaseRequests(sources);
  const requests: IconRequest[] = only
    ? allRequests.filter((request) => kinds.has(request.kind))
    : allRequests;
  logger.info('collected icon requests', { requests: requests.length });

  // `--refresh` bypasses the shared cache with a throwaway one (removed afterwards).
  const tempCachePath = options.refresh
    ? path.join(os.tmpdir(), `poe2-icon-cache-refresh-${process.pid}-${Date.now()}.json`)
    : null;
  if (tempCachePath) fs.rmSync(tempCachePath, { force: true });
  const cachePath =
    tempCachePath ??
    options.cachePath ??
    path.join(REPO_ROOT, 'apps', 'ebs', 'data', 'icon-cache.json');

  const resolver = new Poe2DbIconResolver({
    cachePath,
    fetchImpl,
    concurrency,
    logger: logger.child({ component: 'poe2db' }),
  });

  let resolved: Map<string, string | null>;
  try {
    resolved = await resolver.resolveAll(requests);
  } finally {
    await resolver.flush();
    if (tempCachePath) fs.rmSync(tempCachePath, { force: true });
  }

  const previous = readIconManifest(manifestPath, logger);
  const entries: Record<string, string> = { ...previous };

  const hasFile = (entry: string | undefined): boolean => {
    if (!entry) return false;
    const fileName = iconEntryFileName(entry);
    return fileName !== null && fileExistsNonEmpty(path.join(filesDir, fileName));
  };
  // A request that failed this run keeps its previous entry while the file is still valid.
  const keepPreviousOrDelete = (key: string): void => {
    if (!hasFile(entries[key])) delete entries[key];
  };

  const summary: BuildIconBaseSummary = {
    requests: requests.length,
    found: 0,
    misses: 0,
    downloaded: 0,
    cached: 0,
    errors: 0,
    wouldDownload: 0,
    entries: 0,
    removedFiles: 0,
  };

  /** Request key → file name, and file name → source URL (one download per unique file). */
  const tasks: { key: string; fileName: string }[] = [];
  const fileUrls = new Map<string, string>();
  for (const request of requests) {
    const url = resolved.get(request.key) ?? null;
    if (!url) {
      logger.warn('no icon URL resolved; request skipped', { key: request.key });
      summary.misses++;
      keepPreviousOrDelete(request.key);
      continue;
    }
    if (!/^https?:\/\//i.test(url)) {
      logger.warn('resolved icon URL is not absolute; skipped', { key: request.key, url });
      summary.errors++;
      keepPreviousOrDelete(request.key);
      continue;
    }
    summary.found++;
    const fileName = iconFileName(url);
    tasks.push({ key: request.key, fileName });
    if (!fileUrls.has(fileName)) fileUrls.set(fileName, url);
  }

  if (!dryRun) fs.mkdirSync(filesDir, { recursive: true });

  const downloadedFiles = new Set<string>();
  const failedFiles = new Set<string>();
  const pendingFiles = [...fileUrls.entries()].filter(([fileName]) => {
    if (fileExistsNonEmpty(path.join(filesDir, fileName))) {
      summary.cached++;
      return false;
    }
    return true;
  });

  if (dryRun) {
    summary.wouldDownload = pendingFiles.length;
  } else {
    let cursor = 0;
    const worker = async (): Promise<void> => {
      while (cursor < pendingFiles.length) {
        const [fileName, url] = pendingFiles[cursor++]!;
        const ok = await downloadIconFile(url, path.join(filesDir, fileName), fetchImpl, logger);
        if (ok) {
          summary.downloaded++;
          downloadedFiles.add(fileName);
        } else {
          summary.errors++;
          failedFiles.add(fileName);
        }
      }
    };
    await Promise.all(
      Array.from({ length: Math.min(concurrency, Math.max(pendingFiles.length, 1)) }, () => worker()),
    );
  }

  for (const task of tasks) {
    const entry = `files/${task.fileName}`;
    if (dryRun) {
      // In dry-run mode the manifest is not written: report the planned state only.
      if (!failedFiles.has(task.fileName)) entries[task.key] = entry;
      continue;
    }
    if (failedFiles.has(task.fileName)) {
      keepPreviousOrDelete(task.key);
    } else if (downloadedFiles.has(task.fileName) || hasFile(entry)) {
      entries[task.key] = entry;
    } else {
      keepPreviousOrDelete(task.key);
    }
  }

  if (!dryRun) {
    const referenced = new Set<string>();
    for (const entry of Object.values(entries)) {
      const fileName = iconEntryFileName(entry);
      if (fileName) referenced.add(fileName);
    }
    let existing: string[] = [];
    try {
      existing = fs.readdirSync(filesDir);
    } catch {
      existing = [];
    }
    for (const file of existing) {
      if (referenced.has(file)) continue;
      fs.rmSync(path.join(filesDir, file), { force: true });
      summary.removedFiles++;
    }

    const manifest: IconManifest = {
      version: ICON_MANIFEST_VERSION,
      generatedAt: new Date().toISOString(),
      entries: Object.fromEntries(
        Object.entries(entries).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
      ),
    };
    const tmpManifest = `${manifestPath}.tmp-${process.pid}`;
    fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
    fs.writeFileSync(tmpManifest, `${JSON.stringify(manifest, null, 2)}\n`);
    fs.renameSync(tmpManifest, manifestPath);
  }

  summary.entries = Object.keys(entries).length;
  return summary;
}

export interface ParsedCliArgs {
  help: boolean;
  concurrency: number;
  refresh: boolean;
  dryRun: boolean;
  only: IconKind[] | null;
}

function parseKindList(raw: string): IconKind[] {
  const kinds: IconKind[] = [];
  for (const part of raw.split(',')) {
    const value = part.trim().toLowerCase();
    if (!value) continue;
    if (!(ALL_ICON_KINDS as readonly string[]).includes(value)) {
      throw new Error(
        `Invalid --only value "${part}" (expected a comma-separated list of: ${ALL_ICON_KINDS.join(', ')})`,
      );
    }
    kinds.push(value as IconKind);
  }
  if (kinds.length === 0) throw new Error('--only requires at least one kind');
  return [...new Set(kinds)];
}

/** Parses CLI arguments of `scripts/build-icon-base.mts`. */
export function parseIconBaseArgs(argv: readonly string[]): ParsedCliArgs {
  const result: ParsedCliArgs = {
    help: false,
    concurrency: 4,
    refresh: false,
    dryRun: false,
    only: null,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    const eq = arg.indexOf('=');
    const name = eq >= 0 ? arg.slice(0, eq) : arg;
    const inlineValue = eq >= 0 ? arg.slice(eq + 1) : null;
    const nextValue = (): string => {
      if (inlineValue !== null) return inlineValue;
      const value = argv[++i];
      if (value === undefined) throw new Error(`${name} requires a value`);
      return value;
    };

    switch (name) {
      case '-h':
      case '--help':
        result.help = true;
        break;
      case '--refresh':
        result.refresh = true;
        break;
      case '--dry-run':
        result.dryRun = true;
        break;
      case '--concurrency': {
        const raw = nextValue();
        const value = Number(raw);
        if (!Number.isInteger(value) || value < 1) {
          throw new Error(`Invalid --concurrency value "${raw}" (expected a positive integer)`);
        }
        result.concurrency = value;
        break;
      }
      case '--only':
        result.only = parseKindList(nextValue());
        break;
      default:
        throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return result;
}

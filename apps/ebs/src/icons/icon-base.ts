import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { silentLogger, type Logger } from '../logger.js';
import { REPO_ROOT } from '../paths.js';

/**
 * Shared format of the local icon base (`data/icons/`):
 * - `manifest.json`: `{ version, generatedAt?, entries: { <iconKey>: "files/<id>.<ext>" } }`
 * - `files/<id>.<ext>`: icons downloaded from the poe2db CDN, `<id>` is the first 16 hex
 *   digits of SHA-256 of the source URL (content-addressed, URL-safe, immutable).
 */

export const ICON_MANIFEST_VERSION = 1;
export const ICON_FILES_DIR_NAME = 'files';
/** Manifest entry value format (`files/<16 hex>.<ext>`). */
export const ICON_ENTRY_RE = /^files\/([a-f0-9]{16}\.(?:webp|png|jpe?g|gif))$/;
/** File name format served by `GET /api/icons/:file`. */
export const ICON_FILE_NAME_RE = /^[a-f0-9]{16}\.(?:webp|png|jpe?g|gif)$/;

const ICON_EXTENSIONS = new Set(['webp', 'png', 'jpg', 'jpeg', 'gif']);

export interface IconManifest {
  version: number;
  generatedAt?: string;
  entries: Record<string, string>;
}

export function defaultIconBaseDir(): string {
  return path.join(REPO_ROOT, 'data', 'icons');
}

export function defaultIconManifestPath(): string {
  return path.join(defaultIconBaseDir(), 'manifest.json');
}

export function defaultIconFilesDir(): string {
  return path.join(defaultIconBaseDir(), ICON_FILES_DIR_NAME);
}

/** Stable file id for a source icon URL (first 16 hex digits of SHA-256). */
export function iconFileId(url: string): string {
  return crypto.createHash('sha256').update(url).digest('hex').slice(0, 16);
}

/** File extension derived from the source URL path (falls back to `webp`). */
export function iconFileExtension(url: string): string {
  try {
    const ext = path.extname(new URL(url).pathname).slice(1).toLowerCase();
    return ICON_EXTENSIONS.has(ext) ? ext : 'webp';
  } catch {
    return 'webp';
  }
}

/** File name (without the `files/` prefix) for a source icon URL. */
export function iconFileName(url: string): string {
  return `${iconFileId(url)}.${iconFileExtension(url)}`;
}

/** Extracts the file name from a manifest entry value, or `null` when it is malformed. */
export function iconEntryFileName(entry: string): string | null {
  const match = ICON_ENTRY_RE.exec(entry);
  return match ? match[1]! : null;
}

/**
 * Reads and validates the icon manifest. Missing or broken manifests produce an empty
 * map (broken ones are logged as a warning).
 */
export function readIconManifest(
  manifestPath: string = defaultIconManifestPath(),
  logger: Logger = silentLogger,
): Record<string, string> {
  let raw: string;
  try {
    raw = fs.readFileSync(manifestPath, 'utf8');
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
      logger.warn('failed to read icon manifest; local icons are unavailable', { err, manifestPath });
    }
    return {};
  }

  try {
    const parsed = JSON.parse(raw) as Partial<IconManifest> | null;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.version !== ICON_MANIFEST_VERSION ||
      !parsed.entries ||
      typeof parsed.entries !== 'object' ||
      Array.isArray(parsed.entries)
    ) {
      logger.warn('icon manifest has an unexpected format; local icons are unavailable', {
        manifestPath,
      });
      return {};
    }
    const entries: Record<string, string> = {};
    for (const [key, value] of Object.entries(parsed.entries)) {
      if (typeof value === 'string' && ICON_ENTRY_RE.test(value)) entries[key] = value;
    }
    return entries;
  } catch (err) {
    logger.warn('failed to parse icon manifest; local icons are unavailable', { err, manifestPath });
    return {};
  }
}

/** Builds the public URL of a manifest entry (`<baseUrl>/api/icons/<file>`). */
export function iconPublicUrl(baseUrl: string, entry: string): string {
  const fileName = iconEntryFileName(entry);
  if (!fileName) return '';
  const prefix = baseUrl.replace(/\/+$/, '');
  return `${prefix}/api/icons/${fileName}`;
}

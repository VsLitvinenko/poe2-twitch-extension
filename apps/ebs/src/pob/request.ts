import { ERROR_CODES, type ImportBuildRequest } from '@poe2-twitch/shared';
import { PobError } from './errors.js';

/** Validated and normalized body of `POST /api/build/parse`. */
export interface NormalizedImportRequest extends ImportBuildRequest {
  code: string;
}

/** Validates `poeNinjaUrl`: must be an http(s) URL on `poe.ninja` (or a subdomain). */
export function validatePoeNinjaUrl(raw: string): string {
  const trimmed = raw.trim();
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new PobError(ERROR_CODES.INVALID_POE_NINJA_URL, 'poeNinjaUrl must be a valid URL.');
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new PobError(ERROR_CODES.INVALID_POE_NINJA_URL, 'poeNinjaUrl must use http or https.');
  }
  const host = url.hostname.toLowerCase();
  if (host !== 'poe.ninja' && !host.endsWith('.poe.ninja')) {
    throw new PobError(ERROR_CODES.INVALID_POE_NINJA_URL, 'poeNinjaUrl must point to poe.ninja.');
  }
  return url.toString();
}

export function normalizeImportRequest(body: unknown): NormalizedImportRequest {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new PobError(ERROR_CODES.INVALID_POB_CODE, 'Request body must be a JSON object.');
  }
  const record = body as Record<string, unknown>;

  const code = record['code'];
  if (typeof code !== 'string' || !code.trim()) {
    throw new PobError(ERROR_CODES.INVALID_POB_CODE, 'Field "code" is required and must be a non-empty string.');
  }

  const normalized: NormalizedImportRequest = { code };

  const characterName = record['characterName'];
  if (characterName !== undefined && characterName !== null) {
    if (typeof characterName !== 'string') {
      throw new PobError(ERROR_CODES.INVALID_POB_CODE, 'Field "characterName" must be a string.');
    }
    const trimmed = characterName.trim();
    if (trimmed) normalized.characterName = trimmed;
  }

  const poeNinjaUrl = record['poeNinjaUrl'];
  if (poeNinjaUrl !== undefined && poeNinjaUrl !== null && poeNinjaUrl !== '') {
    if (typeof poeNinjaUrl !== 'string') {
      throw new PobError(ERROR_CODES.INVALID_POE_NINJA_URL, 'Field "poeNinjaUrl" must be a string.');
    }
    if (poeNinjaUrl.trim()) {
      normalized.poeNinjaUrl = validatePoeNinjaUrl(poeNinjaUrl);
    }
  }

  return normalized;
}

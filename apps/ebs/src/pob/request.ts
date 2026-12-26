import { ERROR_CODES, type ImportBuildRequest } from '@poe2-twitch/shared';
import { PobError } from './errors.js';

/** Validated and normalized body of `POST /api/build/parse`. */
export interface NormalizedImportRequest extends ImportBuildRequest {
  code: string;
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

  return normalized;
}

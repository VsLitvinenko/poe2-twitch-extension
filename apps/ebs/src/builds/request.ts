import {
  MAX_CHARACTER_NAME_LENGTH,
  MAX_NOTE_LENGTH,
} from '@poe2-twitch/shared';
import { validatePoeNinjaUrl } from '../pob/request.js';
import { BuildInputError } from './errors.js';

/** Validated and normalized body of `POST/PUT /api/channel/:channelId/builds...`. */
export interface NormalizedSaveBuildRequest {
  code: string;
  characterName?: string;
  poeNinjaUrl?: string;
  note?: string;
  showNote: boolean;
}

/**
 * Validates `SaveBuildRequest`. Missing or empty optional fields are cleared (PUT is a full replacement),
 * `showNote` defaults to `false`. Throws `BuildInputError` (400) or `PobError` for an invalid poe.ninja URL (422).
 */
export function normalizeSaveBuildRequest(body: unknown): NormalizedSaveBuildRequest {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new BuildInputError('Request body must be a JSON object.');
  }
  const record = body as Record<string, unknown>;

  const code = record['code'];
  if (typeof code !== 'string' || !code.trim()) {
    throw new BuildInputError('Field "code" is required and must be a non-empty string.');
  }

  const normalized: NormalizedSaveBuildRequest = { code, showNote: false };

  const characterName = record['characterName'];
  if (characterName !== undefined && characterName !== null) {
    if (typeof characterName !== 'string') {
      throw new BuildInputError('Field "characterName" must be a string.');
    }
    const trimmed = characterName.trim();
    if (trimmed.length > MAX_CHARACTER_NAME_LENGTH) {
      throw new BuildInputError(
        `Field "characterName" must be at most ${MAX_CHARACTER_NAME_LENGTH} characters.`,
      );
    }
    if (trimmed) normalized.characterName = trimmed;
  }

  const poeNinjaUrl = record['poeNinjaUrl'];
  if (poeNinjaUrl !== undefined && poeNinjaUrl !== null && poeNinjaUrl !== '') {
    if (typeof poeNinjaUrl !== 'string') {
      throw new BuildInputError('Field "poeNinjaUrl" must be a string.');
    }
    if (poeNinjaUrl.trim()) {
      normalized.poeNinjaUrl = validatePoeNinjaUrl(poeNinjaUrl);
    }
  }

  const note = record['note'];
  if (note !== undefined && note !== null) {
    if (typeof note !== 'string') {
      throw new BuildInputError('Field "note" must be a string.');
    }
    const trimmed = note.replace(/\r\n?/g, '\n').trim();
    if (trimmed.length > MAX_NOTE_LENGTH) {
      throw new BuildInputError(`Field "note" must be at most ${MAX_NOTE_LENGTH} characters.`);
    }
    if (trimmed) normalized.note = trimmed;
  }

  const showNote = record['showNote'];
  if (showNote !== undefined && showNote !== null) {
    if (typeof showNote !== 'boolean') {
      throw new BuildInputError('Field "showNote" must be a boolean.');
    }
    normalized.showNote = showNote;
  }

  return normalized;
}

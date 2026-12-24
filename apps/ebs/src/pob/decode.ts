import zlib from 'node:zlib';
import { ERROR_CODES, MAX_POB_CODE_BYTES } from '@poe2-twitch/shared';
import { PobError } from './errors.js';

/** Maximum decompressed XML size (protection against zip bombs). */
export const MAX_XML_BYTES = 5 * 1024 * 1024;

const BASE64URL_RE = /^[A-Za-z0-9_-]+={0,2}$/;

/**
 * Decodes a raw Path of Building 2 export code (`base64url` + zlib deflate) into XML text.
 * Throws `PobError` with a machine-readable code.
 */
export function decodePobCode(code: string): string {
  const trimmed = code.trim();
  if (!trimmed) {
    throw new PobError(ERROR_CODES.INVALID_POB_CODE, 'PoB code is empty.');
  }
  if (Buffer.byteLength(trimmed, 'utf8') > MAX_POB_CODE_BYTES) {
    throw new PobError(
      ERROR_CODES.POB_TOO_LARGE,
      `PoB code exceeds the ${MAX_POB_CODE_BYTES} byte limit.`,
    );
  }
  // PoB may wrap long codes into lines; the base64url payload itself never contains whitespace.
  const compact = trimmed.replace(/\s+/g, '');
  if (!BASE64URL_RE.test(compact)) {
    throw new PobError(ERROR_CODES.INVALID_POB_CODE, 'PoB code is not valid base64url.');
  }

  let inflated: Buffer;
  try {
    inflated = zlib.inflateSync(Buffer.from(compact, 'base64url'), {
      maxOutputLength: MAX_XML_BYTES,
    });
  } catch (err) {
    if (err instanceof RangeError || (err as { code?: string }).code === 'ERR_BUFFER_TOO_LARGE') {
      throw new PobError(ERROR_CODES.POB_TOO_LARGE, 'Decoded PoB XML is too large.');
    }
    throw new PobError(ERROR_CODES.INVALID_POB_CODE, 'PoB code could not be inflated.');
  }

  const xml = inflated.toString('utf8');
  if (!/<PathOfBuilding2[\s>]/.test(xml)) {
    throw new PobError(
      ERROR_CODES.INVALID_POB_CODE,
      'Decoded data is not a Path of Building 2 build.',
    );
  }
  return xml;
}

/** Encodes XML back into a PoB export code (used by tests and tooling). */
export function encodePobCode(xml: string): string {
  return zlib.deflateSync(Buffer.from(xml, 'utf8')).toString('base64url');
}

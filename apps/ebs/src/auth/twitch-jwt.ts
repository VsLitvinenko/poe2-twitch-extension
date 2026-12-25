import crypto from 'node:crypto';

/** Payload of a Twitch Extension JWT (only the fields used by the EBS). */
export interface TwitchJwtPayload {
  exp?: number;
  channel_id?: string;
  role?: string;
  user_id?: string;
  opaque_user_id?: string;
  [key: string]: unknown;
}

export interface TwitchAuthOptions {
  /** Base64-encoded Twitch extension secret. When absent, no token can be verified. */
  secret: string | null;
  /** Allow requests to channel `dev` without a token (non-production only). */
  allowDevBypass: boolean;
}

/**
 * Verifies a Twitch Extension JWT (HS256) and returns its payload.
 * Returns `null` for a malformed token, a bad signature, an unsupported algorithm or an expired token.
 */
export function verifyTwitchJwt(
  token: string,
  secretBase64: string | null,
  nowMs: number = Date.now(),
): TwitchJwtPayload | null {
  if (!secretBase64) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerPart, payloadPart, signaturePart] = parts;
  if (!headerPart || !payloadPart || !signaturePart) return null;

  let header: unknown;
  let payload: unknown;
  try {
    header = JSON.parse(Buffer.from(headerPart, 'base64url').toString('utf8'));
    payload = JSON.parse(Buffer.from(payloadPart, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  if (!header || typeof header !== 'object' || (header as { alg?: unknown }).alg !== 'HS256') {
    return null;
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;

  const key = Buffer.from(secretBase64, 'base64');
  if (key.length === 0) return null;

  const expected = crypto.createHmac('sha256', key).update(`${headerPart}.${payloadPart}`).digest();
  let actual: Buffer;
  try {
    actual = Buffer.from(signaturePart, 'base64url');
  } catch {
    return null;
  }
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) {
    return null;
  }

  const record = payload as TwitchJwtPayload;
  if (typeof record.exp !== 'number' || record.exp * 1000 <= nowMs) {
    return null;
  }
  return record;
}

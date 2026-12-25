import type { NextFunction, Request, Response } from 'express';
import { ERROR_CODES } from '@poe2-twitch/shared';
import { sendError } from '../http.js';
import { verifyTwitchJwt, type TwitchAuthOptions, type TwitchJwtPayload } from './twitch-jwt.js';

export const JWT_HEADER = 'x-extension-jwt';

function channelIdFromRequest(req: Request): string {
  const param = req.params.channelId;
  return typeof param === 'string' ? param : (param?.[0] ?? '');
}

function readToken(req: Request): string | null {
  const value = req.header(JWT_HEADER);
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

type AuthOutcome =
  | { ok: true; payload: TwitchJwtPayload | null }
  | { ok: false; status: number; code: string; message: string };

function authorize(
  req: Request,
  auth: TwitchAuthOptions,
  requireBroadcaster: boolean,
): AuthOutcome {
  const channelId = channelIdFromRequest(req);
  if (auth.allowDevBypass && channelId === 'dev') {
    return { ok: true, payload: null };
  }

  const token = readToken(req);
  if (!token) {
    return {
      ok: false,
      status: 401,
      code: ERROR_CODES.UNAUTHORIZED,
      message: `Missing ${JWT_HEADER} header.`,
    };
  }
  const payload = verifyTwitchJwt(token, auth.secret);
  if (!payload) {
    return {
      ok: false,
      status: 401,
      code: ERROR_CODES.UNAUTHORIZED,
      message: 'Invalid or expired extension token.',
    };
  }
  if (payload.channel_id !== channelId) {
    return {
      ok: false,
      status: 403,
      code: ERROR_CODES.FORBIDDEN,
      message: 'Token does not belong to this channel.',
    };
  }
  if (requireBroadcaster && payload.role !== 'broadcaster') {
    return {
      ok: false,
      status: 403,
      code: ERROR_CODES.FORBIDDEN,
      message: 'Broadcaster role is required.',
    };
  }
  return { ok: true, payload };
}

function createMiddleware(requireBroadcaster: boolean, auth: TwitchAuthOptions) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const outcome = authorize(req, auth, requireBroadcaster);
    if (!outcome.ok) {
      sendError(res, outcome.status, outcome.code, outcome.message);
      return;
    }
    res.locals['twitchAuth'] = outcome.payload;
    next();
  };
}

/** Allows only the broadcaster of the `:channelId` channel (or `dev` without a token outside production). */
export function requireBroadcaster(auth: TwitchAuthOptions) {
  return createMiddleware(true, auth);
}

/** Allows any valid extension token for the `:channelId` channel (viewer or broadcaster). */
export function requireChannelAccess(auth: TwitchAuthOptions) {
  return createMiddleware(false, auth);
}

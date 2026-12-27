import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import type { Logger, LogFields } from './logger.js';

export const REQUEST_ID_HEADER = 'x-request-id';
const SAFE_REQUEST_ID = /^[A-Za-z0-9_-]{8,64}$/;

/** Reuses a safe inbound `x-request-id` or generates a new UUID. */
export function resolveRequestId(header: string | string[] | undefined): string {
  const raw = Array.isArray(header) ? header[0] : header;
  const trimmed = raw?.trim();
  return trimmed && SAFE_REQUEST_ID.test(trimmed) ? trimmed : crypto.randomUUID();
}

/** Request path without the query string (queries may carry sensitive data). */
export function requestPath(req: Request): string {
  const url = req.originalUrl || req.url || '';
  const queryIndex = url.indexOf('?');
  return queryIndex >= 0 ? url.slice(0, queryIndex) : url;
}

function logFields(req: Request, res: Response, startedAt: bigint, aborted: boolean): LogFields {
  const status = aborted && !res.headersSent ? 0 : res.statusCode;
  const fields: LogFields = {
    method: req.method,
    path: requestPath(req),
    status,
    durationMs: Math.round((Number(process.hrtime.bigint() - startedAt) / 1e6) * 10) / 10,
  };

  const contentLengthHeader = res.getHeader('content-length');
  const contentLength =
    typeof contentLengthHeader === 'number'
      ? contentLengthHeader
      : typeof contentLengthHeader === 'string'
        ? Number(contentLengthHeader)
        : NaN;
  if (Number.isFinite(contentLength)) fields['contentLength'] = contentLength;
  if (aborted) fields['aborted'] = true;
  return fields;
}

/**
 * Logs one `request completed` record per HTTP request and exposes a request-scoped
 * child logger (`res.locals.logger`) plus the `X-Request-Id` response header.
 * Levels: 5xx → error, 4xx (and aborted requests) → warn, everything else → info.
 */
export function requestLogging(logger: Logger) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const requestId = resolveRequestId(req.headers[REQUEST_ID_HEADER]);
    const requestLogger = logger.child({ requestId });
    res.locals['logger'] = requestLogger;
    res.locals['requestId'] = requestId;
    res.setHeader('X-Request-Id', requestId);

    const startedAt = process.hrtime.bigint();
    let logged = false;

    const complete = (aborted: boolean): void => {
      if (logged) return;
      logged = true;
      const fields = logFields(req, res, startedAt, aborted);
      const status = fields['status'] as number;
      if (status >= 500) {
        requestLogger.error('request completed', fields);
      } else if (status >= 400 || aborted) {
        requestLogger.warn('request completed', fields);
      } else {
        requestLogger.info('request completed', fields);
      }
    };

    res.once('finish', () => complete(false));
    res.once('close', () => {
      if (!res.writableEnded) complete(true);
    });

    next();
  };
}

import compression from 'compression';
import cors from 'cors';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { ERROR_CODES } from '@poe2-twitch/shared';
import { JWT_HEADER } from './auth/middleware.js';
import type { TwitchAuthOptions } from './auth/twitch-jwt.js';
import { BuildInputError, BuildNotFoundError, NoBuildError } from './builds/errors.js';
import { BuildService } from './builds/service.js';
import type { BuildRepository } from './db/build-repository.js';
import { InMemoryBuildRepository } from './db/in-memory-build-repository.js';
import { sendError } from './http.js';
import { requestLogging, requestPath } from './http-logging.js';
import { IconResolver } from './icons/icon-resolver.js';
import { createIconResolver } from './icons/create-icon-resolver.js';
import { silentLogger, type Logger } from './logger.js';
import { PobError, pobErrorStatus } from './pob/errors.js';
import { parseBuild } from './pob/parse.js';
import { normalizeImportRequest } from './pob/request.js';
import { getTreeEtag, getTreeRawJson, isSupportedTreeVersion } from './pob/tree-data.js';
import { createBuildsRouter } from './routes/builds.js';
import { createIconsRouter } from './routes/icons.js';
import { createUserscriptRouter } from './routes/userscript.js';

export interface CreateAppOptions {
  /** Icon resolver used by build parsing routes. Defaults to a disk-cached poe2wiki resolver. */
  icons?: IconResolver;
  /** Public API base URL for the default icon resolver when it is `local`. */
  iconsBaseUrl?: string;
  /** Directory with local icon files (defaults to `data/icons/files`). */
  iconFilesDir?: string;
  /** Channel build storage. Defaults to an in-memory repository (tests / local runs without Mongo). */
  repository?: BuildRepository;
  /** Twitch extension JWT verification settings. */
  auth?: TwitchAuthOptions;
  /** Structured logger; defaults to a silent logger (tests / library use). */
  logger?: Logger;
}

export function createApp(options: CreateAppOptions = {}) {
  const app = express();
  const logger = options.logger ?? silentLogger;
  const httpLogger = logger.child({ component: 'http' });
  const icons =
    options.icons ??
    createIconResolver(undefined, logger.child({ component: 'icons' }), {
      iconsBaseUrl: options.iconsBaseUrl,
    });
  const repository = options.repository ?? new InMemoryBuildRepository();
  const auth: TwitchAuthOptions = options.auth ?? { secret: null, allowDevBypass: true };
  const builds = new BuildService({
    repository,
    icons,
    logger: logger.child({ component: 'builds' }),
  });

  app.disable('x-powered-by');
  app.use(requestLogging(httpLogger));
  app.use(
    cors({
      allowedHeaders: ['content-type', JWT_HEADER],
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    }),
  );
  app.use(compression());
  app.use(express.json({ limit: '1mb' }));

  app.get('/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'poe2-twitch-ebs',
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/build/parse', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const request = normalizeImportRequest(req.body);
      const build = await parseBuild(request, { icons });
      res.json(build);
    } catch (err) {
      if (err instanceof PobError) {
        sendError(res, pobErrorStatus(err.code), err.code, err.message);
        return;
      }
      next(err);
    }
  });

  app.get('/api/tree/:version', (req: Request, res: Response) => {
    const versionParam = req.params.version;
    const version = typeof versionParam === 'string' ? versionParam : (versionParam?.[0] ?? '');
    if (!isSupportedTreeVersion(version)) {
      sendError(
        res,
        404,
        ERROR_CODES.UNSUPPORTED_TREE_VERSION,
        `Passive tree version "${version}" is not supported.`,
      );
      return;
    }
    let raw: string | null;
    try {
      raw = getTreeRawJson(version);
    } catch (err) {
      const requestLogger = (res.locals['logger'] as Logger | undefined) ?? httpLogger;
      requestLogger.error('failed to load tree asset', { version, err });
      sendError(res, 500, ERROR_CODES.INTERNAL_ERROR, 'Tree asset is unavailable.');
      return;
    }
    if (raw === null) {
      sendError(res, 404, ERROR_CODES.NOT_FOUND, `Passive tree version "${version}" was not found.`);
      return;
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.setHeader('ETag', getTreeEtag(version) ?? `"tree-${version}"`);
    // Freshness (If-None-Match) is evaluated by Express' `res.send` → 304 with no body.
    res.send(raw);
  });

  app.use('/api/userscript', createUserscriptRouter());
  app.use('/api/icons', createIconsRouter({ filesDir: options.iconFilesDir }));

  app.use('/api/channel/:channelId', createBuildsRouter({ service: builds, auth }));

  app.use((_req: Request, res: Response) => {
    sendError(res, 404, ERROR_CODES.NOT_FOUND, 'Not found');
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof PobError) {
      sendError(res, pobErrorStatus(err.code), err.code, err.message);
      return;
    }
    if (err instanceof BuildInputError) {
      sendError(res, 400, err.code, err.message);
      return;
    }
    if (err instanceof BuildNotFoundError) {
      sendError(res, 404, err.code, err.message);
      return;
    }
    if (err instanceof NoBuildError) {
      sendError(res, 404, err.code, err.message);
      return;
    }
    // Body-parser errors (malformed JSON, payload too large) carry a `status`/`type`.
    const bodyErr = err as { status?: number; type?: string; message?: string };
    if (bodyErr?.type === 'entity.too.large' || bodyErr?.status === 413) {
      sendError(res, 413, ERROR_CODES.POB_TOO_LARGE, 'Request body is too large.');
      return;
    }
    if (bodyErr?.type === 'entity.parse.failed' || bodyErr?.status === 400) {
      sendError(res, 400, ERROR_CODES.INVALID_POB_CODE, 'Request body is not valid JSON.');
      return;
    }
    const requestLogger = (res.locals['logger'] as Logger | undefined) ?? httpLogger;
    requestLogger.error('unhandled request error', {
      method: _req.method,
      path: requestPath(_req),
      err,
    });
    sendError(res, 500, ERROR_CODES.INTERNAL_ERROR, 'Internal server error');
  });

  return app;
}

import { Router } from 'express';
import type { Request, Response } from 'express';
import { requireBroadcaster, requireChannelAccess } from '../auth/middleware.js';
import type { TwitchAuthOptions } from '../auth/twitch-jwt.js';
import { normalizeSaveBuildRequest } from '../builds/request.js';
import type { BuildService } from '../builds/service.js';

export interface BuildsRouterOptions {
  service: BuildService;
  auth: TwitchAuthOptions;
}

function routeParam(req: Request, name: string): string {
  const value = req.params[name];
  if (typeof value === 'string') return value;
  return Array.isArray(value) ? (value[0] ?? '') : '';
}

/** Channel build routes, mounted at `/api/channel/:channelId`. */
export function createBuildsRouter(options: BuildsRouterOptions): Router {
  const { service, auth } = options;
  const router = Router({ mergeParams: true });

  router.get('/builds', requireBroadcaster(auth), async (req: Request, res: Response) => {
    res.json(await service.list(routeParam(req, 'channelId')));
  });

  router.post('/builds', requireBroadcaster(auth), async (req: Request, res: Response) => {
    const channelId = routeParam(req, 'channelId');
    const request = normalizeSaveBuildRequest(req.body);
    res.status(201).json(await service.create(channelId, request));
  });

  router.put('/builds/:buildId', requireBroadcaster(auth), async (req: Request, res: Response) => {
    const channelId = routeParam(req, 'channelId');
    const buildId = routeParam(req, 'buildId');
    const request = normalizeSaveBuildRequest(req.body);
    res.json(await service.update(channelId, buildId, request));
  });

  router.delete('/builds/:buildId', requireBroadcaster(auth), async (req: Request, res: Response) => {
    const channelId = routeParam(req, 'channelId');
    const buildId = routeParam(req, 'buildId');
    await service.remove(channelId, buildId);
    res.status(204).end();
  });

  router.put(
    '/builds/:buildId/active',
    requireBroadcaster(auth),
    async (req: Request, res: Response) => {
      const channelId = routeParam(req, 'channelId');
      const buildId = routeParam(req, 'buildId');
      res.json(await service.activate(channelId, buildId));
    },
  );

  router.get('/build', requireChannelAccess(auth), async (req: Request, res: Response) => {
    res.json(await service.getActiveBuild(routeParam(req, 'channelId')));
  });

  router.get('/build/code', requireChannelAccess(auth), async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(await service.getActiveBuildCode(routeParam(req, 'channelId')));
  });

  return router;
}

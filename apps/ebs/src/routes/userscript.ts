import { readFile } from 'node:fs/promises';
import { Router } from 'express';
import type { NextFunction, Request, Response } from 'express';

const USERSCRIPT_PATH = new URL('../../../../scripts/poe-ninja-sync.user.js', import.meta.url);

/** Serves the Violentmonkey userscript used by the poe.ninja build sync. */
export function createUserscriptRouter(): Router {
  const router = Router();

  router.get(
    '/poe-ninja-sync.user.js',
    async (_req: Request, res: Response, next: NextFunction) => {
      try {
        const script = await readFile(USERSCRIPT_PATH, 'utf8');
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(script);
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}

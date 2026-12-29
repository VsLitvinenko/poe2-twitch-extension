import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import type { Request, Response } from 'express';
import { ERROR_CODES } from '@poe2-twitch/shared';
import { sendError } from '../http.js';
import { defaultIconFilesDir, ICON_FILE_NAME_RE } from '../icons/icon-base.js';

export interface IconsRouterOptions {
  /** Directory with icon files (`data/icons/files` by default). */
  filesDir?: string;
}

/** Serves the prebuilt local icon base (`GET /api/icons/<id>.<ext>`). */
export function createIconsRouter(options: IconsRouterOptions = {}): Router {
  const filesDir = options.filesDir ?? defaultIconFilesDir();
  const router = Router();

  router.get('/:file', (req: Request, res: Response) => {
    const file = req.params.file;
    if (typeof file !== 'string' || !ICON_FILE_NAME_RE.test(file)) {
      sendError(res, 404, ERROR_CODES.NOT_FOUND, 'Icon not found');
      return;
    }
    const filePath = path.join(filesDir, file);
    if (!fs.existsSync(filePath)) {
      sendError(res, 404, ERROR_CODES.NOT_FOUND, 'Icon not found');
      return;
    }
    // File names are content-addressed (hash of the source URL): cache forever.
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(filePath, (err) => {
      if (err && !res.headersSent) {
        sendError(res, 404, ERROR_CODES.NOT_FOUND, 'Icon not found');
      }
    });
  });

  return router;
}

import type { Response } from 'express';
import type { ApiErrorDto } from '@poe2-twitch/shared';

export function sendError(res: Response, status: number, code: string, message: string): void {
  const body: ApiErrorDto = { error: code, message };
  res.status(status).json(body);
}

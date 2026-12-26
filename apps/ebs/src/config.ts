import 'dotenv/config';

const port = Number(process.env.PORT ?? 3000);

if (!Number.isInteger(port) || port <= 0) {
  throw new Error(`Invalid PORT value: ${process.env.PORT}`);
}

const nodeEnv = process.env.NODE_ENV ?? 'development';
const isProduction = nodeEnv === 'production';
const mongodbUri = process.env.MONGODB_URI?.trim() || null;
const twitchExtensionSecret = process.env.TWITCH_EXTENSION_SECRET?.trim() || null;
const rawIconResolver = process.env.ICON_RESOLVER?.trim() || 'poe2wiki';
if (rawIconResolver !== 'poe2wiki' && rawIconResolver !== 'poe2db' && rawIconResolver !== 'none') {
  throw new Error(
    `Invalid ICON_RESOLVER value: ${process.env.ICON_RESOLVER} (expected "poe2wiki", "poe2db" or "none")`,
  );
}
const iconResolver: 'poe2wiki' | 'poe2db' | 'none' = rawIconResolver;

if (isProduction) {
  if (!mongodbUri) {
    throw new Error('MONGODB_URI is required when NODE_ENV=production.');
  }
  if (!twitchExtensionSecret) {
    throw new Error('TWITCH_EXTENSION_SECRET is required when NODE_ENV=production.');
  }
}

export const config = {
  port,
  nodeEnv,
  isProduction,
  mongodbUri,
  twitchExtensionSecret,
  /** Icon resolver strategy selected by `ICON_RESOLVER` (`poe2wiki` by default, `poe2db`, or `none`). */
  iconResolver,
  /** Requests to channel `dev` may skip the extension JWT outside production. */
  allowDevBypass: !isProduction,
} as const;

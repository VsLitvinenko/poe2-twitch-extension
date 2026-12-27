import 'dotenv/config';
import { parseIconResolverKind, type IconResolverKind } from './icons/create-icon-resolver.js';
import { parseLogLevel, type LogLevel } from './logger.js';

export interface EbsConfig {
  readonly port: number;
  readonly nodeEnv: string;
  readonly isProduction: boolean;
  readonly mongodbUri: string | null;
  readonly twitchExtensionSecret: string | null;
  /** Icon resolver strategy selected by `ICON_RESOLVER` (`poe2wiki` by default, `poe2db`, or `none`). */
  readonly iconResolver: IconResolverKind;
  /** Minimum log level selected by `LOG_LEVEL` (`info` by default). */
  readonly logLevel: LogLevel;
  /** Requests to channel `dev` may skip the extension JWT outside production. */
  readonly allowDevBypass: boolean;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): EbsConfig {
  const port = Number(env.PORT ?? 3000);
  if (!Number.isInteger(port) || port <= 0) {
    throw new Error(`Invalid PORT value: ${env.PORT}`);
  }

  const nodeEnv = env.NODE_ENV ?? 'development';
  const isProduction = nodeEnv === 'production';
  const mongodbUri = env.MONGODB_URI?.trim() || null;
  const twitchExtensionSecret = env.TWITCH_EXTENSION_SECRET?.trim() || null;
  const iconResolver = parseIconResolverKind(env.ICON_RESOLVER);
  const logLevel = parseLogLevel(env.LOG_LEVEL);

  if (isProduction) {
    if (!mongodbUri) {
      throw new Error('MONGODB_URI is required when NODE_ENV=production.');
    }
    if (!twitchExtensionSecret) {
      throw new Error('TWITCH_EXTENSION_SECRET is required when NODE_ENV=production.');
    }
  }

  return {
    port,
    nodeEnv,
    isProduction,
    mongodbUri,
    twitchExtensionSecret,
    iconResolver,
    logLevel,
    allowDevBypass: !isProduction,
  };
}

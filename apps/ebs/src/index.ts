import type { Server } from 'node:http';
import mongoose from 'mongoose';
import { createApp } from './app.js';
import { loadConfig, type EbsConfig } from './config.js';
import type { BuildRepository } from './db/build-repository.js';
import { InMemoryBuildRepository } from './db/in-memory-build-repository.js';
import { MongoBuildRepository } from './db/mongo-build-repository.js';
import { createIconResolver } from './icons/create-icon-resolver.js';
import type { IconResolver } from './icons/icon-resolver.js';
import { createLogger, parseLogLevel, type Logger, type LogLevel } from './logger.js';

const SHUTDOWN_TIMEOUT_MS = 10_000;

function bootLogLevel(): LogLevel {
  try {
    return parseLogLevel(process.env.LOG_LEVEL);
  } catch {
    return 'info';
  }
}

let logger: Logger = createLogger({ level: bootLogLevel() });

process.on('uncaughtException', (err) => {
  logger.error('fatal: uncaught exception', { err });
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  logger.error('fatal: unhandled rejection', { err: reason });
  process.exit(1);
});

interface RepositoryRuntime {
  repository: BuildRepository;
  mongoConnection: mongoose.Connection | null;
}

async function createRepository(config: EbsConfig, log: Logger): Promise<RepositoryRuntime> {
  if (!config.mongodbUri) {
    log.warn('MONGODB_URI is not set: using the in-memory build repository (data is lost on restart)');
    return { repository: new InMemoryBuildRepository(), mongoConnection: null };
  }

  const connection = await mongoose.createConnection(config.mongodbUri).asPromise();
  log.info('mongo connected', { database: connection.name });
  connection.on('disconnected', () => log.warn('mongo disconnected'));
  connection.on('reconnected', () => log.info('mongo reconnected'));
  connection.on('error', (err: unknown) => log.error('mongo connection error', { err }));
  return { repository: new MongoBuildRepository(connection), mongoConnection: connection };
}

interface ShutdownContext {
  server: Server;
  icons: IconResolver;
  mongoConnection: mongoose.Connection | null;
}

function installShutdownHandlers(context: ShutdownContext): void {
  let shuttingDown = false;

  const shutdown = async (signal: NodeJS.Signals): Promise<void> => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info('shutdown signal received', { signal });

    const forceTimer = setTimeout(() => {
      logger.error('fatal: graceful shutdown timed out', { timeoutMs: SHUTDOWN_TIMEOUT_MS });
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);
    forceTimer.unref();

    try {
      await new Promise<void>((resolve, reject) => {
        context.server.close((err) => (err ? reject(err) : resolve()));
      });

      let failed = false;
      try {
        await context.icons.flush();
      } catch (err) {
        failed = true;
        logger.error('failed to flush icon cache during shutdown', { err });
      }

      if (context.mongoConnection) {
        try {
          await context.mongoConnection.close();
        } catch (err) {
          failed = true;
          logger.error('failed to close mongo connection during shutdown', { err });
        }
      }

      clearTimeout(forceTimer);
      if (failed) {
        logger.error('EBS stopped with errors');
        process.exitCode = 1;
      } else {
        logger.info('EBS stopped');
      }
    } catch (err) {
      clearTimeout(forceTimer);
      logger.error('fatal: graceful shutdown failed', { err });
      process.exit(1);
    }
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

async function main(): Promise<void> {
  const config = loadConfig();
  logger = createLogger({ level: config.logLevel });

  const runtime = await createRepository(config, logger.child({ component: 'db' }));
  const icons = createIconResolver(config.iconResolver, logger.child({ component: 'icons' }), {
    iconsBaseUrl: config.iconsBaseUrl,
  });
  const app = createApp({
    repository: runtime.repository,
    icons,
    logger,
    auth: {
      secret: config.twitchExtensionSecret,
      allowDevBypass: config.allowDevBypass,
    },
  });

  const server = app.listen(config.port);
  server.on('error', (err) => {
    logger.error('fatal: HTTP server error', { err });
    process.exit(1);
  });
  await new Promise<void>((resolve) => server.once('listening', resolve));

  logger.info('EBS started', {
    port: config.port,
    nodeEnv: config.nodeEnv,
    iconResolver: config.iconResolver,
    repository: runtime.mongoConnection ? 'mongo' : 'memory',
    logLevel: config.logLevel,
    pid: process.pid,
  });

  installShutdownHandlers({ server, icons, mongoConnection: runtime.mongoConnection });
}

main().catch((err: unknown) => {
  logger.error('fatal: EBS failed to start', { err });
  process.exit(1);
});

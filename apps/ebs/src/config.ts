import 'dotenv/config';

const port = Number(process.env.PORT ?? 3000);

if (!Number.isInteger(port) || port <= 0) {
  throw new Error(`Invalid PORT value: ${process.env.PORT}`);
}

export const config = {
  port,
  nodeEnv: process.env.NODE_ENV ?? 'development',
} as const;

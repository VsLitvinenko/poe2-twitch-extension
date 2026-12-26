import mongoose from 'mongoose';
import { createApp } from './app.js';
import { config } from './config.js';
import type { BuildRepository } from './db/build-repository.js';
import { InMemoryBuildRepository } from './db/in-memory-build-repository.js';
import { createIconResolver } from './icons/create-icon-resolver.js';
import { MongoBuildRepository } from './db/mongo-build-repository.js';

async function createRepository(): Promise<BuildRepository> {
  if (!config.mongodbUri) {
    console.warn(
      'MONGODB_URI is not set: using the in-memory build repository (data is lost on restart).',
    );
    return new InMemoryBuildRepository();
  }
  const connection = await mongoose.createConnection(config.mongodbUri).asPromise();
  return new MongoBuildRepository(connection);
}

const repository = await createRepository();
const app = createApp({
  repository,
  icons: createIconResolver(config.iconResolver),
  auth: {
    secret: config.twitchExtensionSecret,
    allowDevBypass: config.allowDevBypass,
  },
});

app.listen(config.port, () => {
  console.log(`EBS listening on http://localhost:${config.port} (${config.nodeEnv})`);
});

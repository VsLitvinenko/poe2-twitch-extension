import { createApp } from './app.js';
import { config } from './config.js';

const app = createApp();

app.listen(config.port, () => {
  console.log(`EBS listening on http://localhost:${config.port} (${config.nodeEnv})`);
});

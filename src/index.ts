import { serve } from '@hono/node-server';
import { app } from './app.js';
import { getConfig } from './config.js';

const config = getConfig();

if (config.PORT === -1 || config.MAX_PAYLOAD_BYTES === -1) {
  console.error('Invalid configuration detected. Ensure PORT and MAX_PAYLOAD_BYTES are positive integers.');
  process.exit(1);
}

console.log(`Server is running on port ${config.PORT}`);

serve({
  fetch: app.fetch,
  port: config.PORT,
});

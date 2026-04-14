import { Hono } from 'hono';
import { createHermesWebhookRoute, type HermesWebhookRouteOptions } from './routes/hermesWebhook.js';

function createApp(options: HermesWebhookRouteOptions = {}): Hono {
  const app = new Hono();

  app.route('/', createHermesWebhookRoute(options));

  return app;
}

const app = createApp();

export { app, createApp };

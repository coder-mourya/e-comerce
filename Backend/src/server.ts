import 'dotenv/config';
import { buildApp } from './app.js';
import { env } from './config/env.js';

async function start() {
  const app = await buildApp();

  try {
    await app.listen({ port: env.PORT, host: '0.0.0.0' });
    app.log.info(`Server listening on ${env.APP_URL}`);
    app.log.info(`API docs available at ${env.APP_URL}/docs`);
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
}

start();

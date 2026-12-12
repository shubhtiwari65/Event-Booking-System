import { createApp } from './app';
import { env } from './config/env';
import { migrate } from './db/migrate';

/** Entry point: apply pending migrations, then start listening. */
async function main() {
  await migrate();
  createApp().listen(env.port, () => {
    console.log(`API listening on http://localhost:${env.port}`);
  });
}

main().catch((error) => {
  console.error('Failed to start server', error);
  process.exit(1);
});

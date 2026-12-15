import { buildApp } from './app.js';
import { readConfig } from './config.js';
import { createDatabase } from './db.js';

const config = readConfig();
const database = createDatabase(config.databaseUrl);
const app = await buildApp(config, database);

try {
  await app.listen({ host: '0.0.0.0', port: config.port });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}

import 'dotenv/config';
import { buildApp } from './app.js';

const port = Number(process.env.PORT ?? 4000);
const host = process.env.HOST ?? '127.0.0.1';

if (!Number.isFinite(port) || port <= 0) {
  throw new Error('Invalid PORT. Provide a positive number in .env');
}

const app = buildApp();

await app.listen({ port, host });


import { createApp } from './app.js';
import { env } from './config/env.js';
import { prisma } from './lib/prisma.js';
import { startCrmRetries } from './modules/crm/crm.service.js';

const server = createApp().listen(env.API_PORT, () => console.info(`API listening on port ${env.API_PORT}`));
const stopCrmRetries = startCrmRetries();
async function shutdown(signal: string) {
  console.info(`${signal} received; shutting down`);
  stopCrmRetries();
  server.close(async () => { await prisma.$disconnect(); process.exit(0); });
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

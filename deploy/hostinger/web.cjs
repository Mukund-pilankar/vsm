// Hostinger entry for the website (new.vsmedu.com).
// Hostinger runs one Node.js app per site from the repository root, so this starts
// the already-built Next.js app in apps/web on the port Hostinger assigns.
process.env.NODE_ENV = 'production';

const { createServer } = require('node:http');
const path = require('node:path');
const next = require('next');
const { createApiProxy } = require('./api-proxy.cjs');

const port = Number(process.env.PORT) || 3000;
const app = next({ dev: false, dir: path.join(__dirname, '../../apps/web') });
const handle = app.getRequestHandler();
const proxy = createApiProxy(process.env.API_BASE_URL);

app.prepare().then(() => {
  createServer((req, res) => proxy(req, res) || handle(req, res)).listen(port, () => console.info(`Web listening on port ${port}`));
}).catch((error) => {
  console.error('Web failed to start', error);
  process.exit(1);
});

// Hostinger entry for the API (api.vsmedu.com).
// Hostinger passes the port to listen on as PORT; the API reads API_PORT.
if (process.env.PORT) process.env.API_PORT = process.env.PORT;
process.env.NODE_ENV ??= 'production';

const { applyDatabasePassword } = await import('./database-url.mjs');
applyDatabasePassword();

await import('../../apps/api/dist/server.js');

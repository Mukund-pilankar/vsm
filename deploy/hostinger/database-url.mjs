// Lets the Hostinger sites set the database connection from plain variables:
//   DB_PASSWORD (as-is; URL-encoded here), and optionally DB_HOST, DB_PORT, DB_USER, DB_NAME.
// Each one that is set replaces that part of DATABASE_URL, so special characters need
// no manual conversion. The password is never printed.
export function applyDatabasePassword(env = process.env) {
  if (!env.DATABASE_URL && !env.DB_PASSWORD) return;
  const url = new URL((env.DATABASE_URL || 'mysql://user@localhost:3306/db').trim());
  if (env.DB_USER) url.username = encodeURIComponent(env.DB_USER.trim());
  if (env.DB_PASSWORD) url.password = encodeURIComponent(env.DB_PASSWORD);
  if (env.DB_HOST) url.hostname = env.DB_HOST.trim();
  if (env.DB_PORT) url.port = env.DB_PORT.trim();
  if (env.DB_NAME) url.pathname = `/${encodeURIComponent(env.DB_NAME.trim())}`;
  env.DATABASE_URL = url.toString();
}

/** Connection target without the password, for logs. */
export function describeDatabase(env = process.env) {
  try {
    const url = new URL(env.DATABASE_URL);
    return `${decodeURIComponent(url.username)}@${url.hostname}:${url.port || 3306}${url.pathname}`;
  } catch {
    return 'an unreadable DATABASE_URL';
  }
}

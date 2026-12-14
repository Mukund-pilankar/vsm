// Lets the Hostinger sites take the database password as a plain DB_PASSWORD variable.
// When DB_PASSWORD is set, it replaces the password inside DATABASE_URL and is
// URL-encoded here, so characters such as | * @ # need no manual conversion.
// User, host and database name still come from DATABASE_URL. Nothing is printed.
export function applyDatabasePassword(env = process.env) {
  if (!env.DB_PASSWORD || !env.DATABASE_URL) return;
  const url = new URL(env.DATABASE_URL.trim());
  url.password = encodeURIComponent(env.DB_PASSWORD);
  env.DATABASE_URL = url.toString();
}

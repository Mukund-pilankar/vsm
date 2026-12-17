// One-time database setup for the Hostinger API (api.vsmedu.com), run at the end of `build:api`.
//
// Safe to run on every build:
// - Imports database/vsmedu-content.sql ONLY when the database has no tables at all.
//   A database that already has tables is never changed by the import step.
// - Creates the crm_leads table (CRM delivery status) when it is missing; no other table is changed.
// - Creates the first admin user from SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD ONLY when
//   there are no admin users yet. Existing admins are never changed.
// Credentials come from the site's environment variables; nothing is printed.
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import argon2 from 'argon2';
import { PrismaClient } from '@prisma/client';
import { applyDatabasePassword, describeDatabase } from './database-url.mjs';

applyDatabasePassword();

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

if (!process.env.DATABASE_URL) {
  console.info('[db-bootstrap] DATABASE_URL is not set; skipping.');
  process.exit(0);
}

// One connection, so session settings such as FOREIGN_KEY_CHECKS apply to every statement.
const url = new URL(process.env.DATABASE_URL);
url.searchParams.set('connection_limit', '1');
const prisma = new PrismaClient({ datasources: { db: { url: url.toString() } } });

async function importSnapshotIfEmpty() {
  const [{ tables }] = await prisma.$queryRawUnsafe('SELECT COUNT(*) AS tables FROM information_schema.tables WHERE table_schema = DATABASE()');
  if (Number(tables) > 0) {
    console.info(`[db-bootstrap] Database already has ${tables} tables; import skipped.`);
    return;
  }
  const sql = await readFile(resolve(root, 'database/vsmedu-content.sql'), 'utf8');
  // mysqldump writes one statement per line group ending in ";" + newline, and escapes
  // newlines inside values, so splitting on that boundary is exact.
  const statements = sql.split(/;\r?\n/).map((part) => part.replace(/^(--[^\n]*\n|\s)+/g, '').trim()).filter(Boolean);
  console.info(`[db-bootstrap] Empty database; importing ${statements.length} statements from database/vsmedu-content.sql ...`);
  for (const statement of statements) await prisma.$executeRawUnsafe(statement);
  await prisma.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS=1');
  const [{ settings }] = await prisma.$queryRawUnsafe('SELECT COUNT(*) AS settings FROM website_settings');
  console.info(`[db-bootstrap] Import finished: ${settings} website settings.`);
}

/** Hostinger builds do not run Prisma migrations, so this additive one is applied here. */
async function createCrmLeadsTable() {
  const sql = await readFile(resolve(root, 'prisma/migrations/20261217000000_crm_leads/migration.sql'), 'utf8');
  await prisma.$executeRawUnsafe(sql.replace(/^--.*$/gm, '').trim().replace(/;$/, ''));
  console.info('[db-bootstrap] crm_leads table is ready.');
}

async function createFirstAdminIfNone() {
  if (await prisma.adminUser.count() > 0) {
    console.info('[db-bootstrap] Admin users already exist; admin step skipped.');
    return;
  }
  const email = (process.env.SEED_ADMIN_EMAIL ?? '').trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD ?? '';
  if (!email || password.length < 12) {
    console.warn('[db-bootstrap] No admin created: set SEED_ADMIN_EMAIL and a SEED_ADMIN_PASSWORD of 12+ characters.');
    return;
  }
  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
  const admin = await prisma.adminUser.create({ data: { email, name: 'VS Medu Administrator', passwordHash } });
  const role = await prisma.role.findUnique({ where: { code: 'super_admin' } });
  if (role) await prisma.userRole.create({ data: { userId: admin.id, roleId: role.id } });
  console.info(`[db-bootstrap] Created first admin ${email}${role ? ' (super admin)' : ''}.`);
}

try {
  await importSnapshotIfEmpty();
  await createCrmLeadsTable();
  await createFirstAdminIfNone();
} catch (error) {
  console.error(`[db-bootstrap] Failed (connecting as ${describeDatabase()}):`, error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}

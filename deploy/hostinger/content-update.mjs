// Applies database/content-update.json and database/blog-posts-add.json to the Hostinger database, run during `build:api`.
//
// Safe to run on every build:
// - a section is replaced only while it is still the imported version (same updatedAt as
//   baseUpdatedAt); anything edited in the Hostinger admin since then is left alone;
// - sections without a baseUpdatedAt are added only when they do not exist yet;
// - a blog post is added once: never over an existing post, and not again after it is deleted
//   in the admin (the import is recorded in audit_logs);
// - the previous rows are first copied to the table website_settings_backup;
// - all changes happen in one transaction.
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PrismaClient } from '@prisma/client';
import { applyDatabasePassword, describeDatabase } from './database-url.mjs';

applyDatabasePassword();

if (!process.env.DATABASE_URL) {
  console.info('[content-update] DATABASE_URL is not set; skipping.');
  process.exit(0);
}

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const { media, settings } = JSON.parse(await readFile(resolve(root, 'database/content-update.json'), 'utf8'));
const blogPosts = JSON.parse(await readFile(resolve(root, 'database/blog-posts-add.json'), 'utf8'));
const prisma = new PrismaClient();

try {
  // DDL commits implicitly in MySQL, so the backup table is created before the transaction.
  await prisma.$executeRawUnsafe('CREATE TABLE IF NOT EXISTS website_settings_backup (backupId INT AUTO_INCREMENT PRIMARY KEY, backedUpAt DATETIME(3) NOT NULL, `key` VARCHAR(120) NOT NULL, value LONGTEXT NOT NULL, isPublic TINYINT(1) NOT NULL, updatedAt DATETIME(3) NOT NULL) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci');

  const results = await prisma.$transaction(async (tx) => {
    const log = [];
    for (const item of media) {
      const added = await tx.$executeRawUnsafe(
        'INSERT INTO media_assets (storageKey, originalName, mimeType, byteSize, scanStatus, createdAt) SELECT ?, ?, ?, ?, ?, ? FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM media_assets WHERE storageKey = ?)',
        item.storageKey, item.originalName, item.mimeType, item.byteSize, item.scanStatus, item.createdAt, item.storageKey,
      );
      log.push(`media ${item.originalName}: ${added ? 'added' : 'already present'}`);
    }
    for (const item of settings) {
      const value = JSON.stringify(item.value);
      const [current] = await tx.$queryRawUnsafe('SELECT CAST(updatedAt AS CHAR) AS updatedAt FROM website_settings WHERE `key` = ? FOR UPDATE', item.key);
      if (!current && !item.baseUpdatedAt) {
        await tx.$executeRawUnsafe('INSERT INTO website_settings (`key`, value, isPublic, updatedAt) VALUES (?, ?, ?, ?)', item.key, value, item.isPublic, item.updatedAt);
        log.push(`${item.key}: added`);
      } else if (current && current.updatedAt === item.updatedAt) {
        log.push(`${item.key}: already up to date`);
      } else if (current && current.updatedAt === item.baseUpdatedAt) {
        await tx.$executeRawUnsafe('INSERT INTO website_settings_backup (backedUpAt, `key`, value, isPublic, updatedAt) SELECT NOW(3), `key`, value, isPublic, updatedAt FROM website_settings WHERE `key` = ?', item.key);
        await tx.$executeRawUnsafe('UPDATE website_settings SET value = ?, isPublic = ?, updatedAt = ? WHERE `key` = ?', value, item.isPublic, item.updatedAt, item.key);
        log.push(`${item.key}: updated (previous version backed up)`);
      } else {
        log.push(`${item.key}: SKIPPED, changed on this server since the import`);
      }
    }
    for (const { legacyId, seoTitle, seoDescription, canonicalUrl, ogImageUrl, ...post } of blogPosts) {
      const existing = await tx.blogPost.findFirst({ where: legacyId ? { OR: [{ slug: post.slug }, { legacyId }] } : { slug: post.slug }, select: { id: true } });
      const imported = await tx.auditLog.findFirst({ where: { action: 'blog_post.import', requestId: post.slug }, select: { id: true } });
      if (existing || imported) {
        log.push(`blog ${post.slug}: ${existing ? 'already present' : 'SKIPPED, deleted on this server since the import'}`);
        continue;
      }
      const created = await tx.blogPost.create({
        data: {
          ...post,
          legacyId,
          publishedAt: new Date(post.publishedAt),
          seo: { create: { title: seoTitle, description: seoDescription, canonicalUrl, ogImageUrl: ogImageUrl || null } },
        },
        select: { id: true },
      });
      await tx.auditLog.create({ data: { action: 'blog_post.import', entityType: 'blog_post', entityId: String(created.id), requestId: post.slug } });
      log.push(`blog ${post.slug}: added`);
    }
    return log;
  }, { timeout: 60_000 });
  for (const line of results) console.info(`[content-update] ${line}`);
} catch (error) {
  console.error(`[content-update] Failed (connecting as ${describeDatabase()}); nothing was changed:`, error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}

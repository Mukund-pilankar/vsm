// Media import for the Hostinger API (api.vsmedu.com), run at the end of `build:api`.
//
// If an archive named vsm-media-import.tar.gz has been uploaded to the site's public_html,
// its files are unpacked into MEDIA_ROOT (the persistent CMS uploads folder):
// - only files that are missing are added; existing files are never overwritten;
// - the archive is deleted afterwards, so it is not left publicly reachable.
// Without an archive this does nothing.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ARCHIVE = 'vsm-media-import.tar.gz';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const mediaRoot = process.env.MEDIA_ROOT;

// The build runs in <domain>/hbuilds/source/repository; uploads land in <domain>/public_html.
const candidates = [
  resolve(root, '../../../public_html', ARCHIVE),
  process.env.HOME ? resolve(process.env.HOME, 'domains/api.vsmedu.com/public_html', ARCHIVE) : '',
].filter(Boolean);
const archive = candidates.find((path) => existsSync(path));

if (!mediaRoot) {
  console.info('[media-bootstrap] MEDIA_ROOT is not set; skipping.');
} else if (!archive) {
  console.info('[media-bootstrap] No media archive uploaded; nothing to import.');
} else {
  mkdirSync(mediaRoot, { recursive: true });
  const before = countFiles(mediaRoot);
  execFileSync('tar', ['-xzf', archive, '-C', mediaRoot, '--skip-old-files'], { stdio: 'inherit' });
  const after = countFiles(mediaRoot);
  rmSync(archive, { force: true });
  console.info(`[media-bootstrap] Added ${after - before} media files (${after} in total); archive removed.`);
}

function countFiles(dir) {
  let count = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    count += entry.isDirectory() ? countFiles(resolve(dir, entry.name)) : 1;
  }
  return count;
}

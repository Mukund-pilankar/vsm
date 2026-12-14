# Website content database snapshot

`vsmedu-content.sql` is a snapshot of the **production** website database, exported read-only on 2026-12-14.

**What it contains**
- The full structure of all 30 tables.
- Rows from the website-content tables only: `website_settings` (CMS), `blog_posts`, `media_assets`, `seo_metadata`, `programmes`, `programme_categories`, `specialisations`, `roles`, `permissions`, `role_permissions` and `_prisma_migrations`.

**What it deliberately leaves out:** no rows from `admin_users`, `applications`, `application_education`, `application_exam_scores`, `enquiries`, `sessions`, `user_roles` or `audit_logs`. Those tables hold personal data and password hashes, which must never be committed.

The media files themselves (`uploads/`) are not in Git.

## Using it

Import it into a **new, empty** database, never over an existing one, and never on production:

```powershell
D:\xampp\mysql\bin\mysql.exe -uroot --host=127.0.0.1 -e "CREATE DATABASE vsmedu_snapshot CHARACTER SET utf8mb4"
D:\xampp\mysql\bin\mysql.exe -uroot --host=127.0.0.1 vsmedu_snapshot -e "source D:/innovins/react/vsm/database/vsmedu-content.sql"
```

You then need to create an admin user locally, because none are included.

## Refreshing it

Re-export from production in the same way, then commit. The export omits dump dates and puts one row per line, so Git diffs show the content changes.

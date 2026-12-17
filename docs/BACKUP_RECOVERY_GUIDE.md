# CHC-BASIC — Backup & Disaster Recovery Guide

## 1. Automated Backup Script

Run the retention-aware backup script:
```bash
npm run db:backup:retention
```

### How It Works (`scripts/backup-retention.ts`)
1. Uses SQLite's online `VACUUM INTO` command to create a transactionally consistent snapshot of `chc.db` without stopping the application or corrupting WAL state.
2. Copies uploaded media from `CHC_UPLOAD_DIR` (default `public/uploads`) into the timestamped backup directory.
3. Categorizes snapshots into `daily`, `weekly` (Sundays), and `monthly` (1st of month) tiers.
4. Prunes older snapshots according to configurable retention:
   - `CHC_BACKUP_DAILY_RETENTION=7`
   - `CHC_BACKUP_WEEKLY_RETENTION=4`
   - `CHC_BACKUP_MONTHLY_RETENTION=3`
5. Logs any failures to `logs/backup-failures.log` and exits non-zero so monitoring/cron alerts trigger.

---

## 2. Off-Site Encrypted Storage

Sync `/var/lib/chc-basic/backups` to an encrypted off-site destination (e.g., Cloudflare R2 / AWS S3 / Backblaze B2 via `rclone crypt` or `restic`) after each daily backup so single-VPS disk failure does not cause data loss.

---

## 3. Restoration Procedure (Isolated Verification First)

**Never overwrite the live production database before verifying the backup in an isolated copy.**

1. Copy the target snapshot into a temporary file:
   ```bash
   cp /var/lib/chc-basic/backups/daily/backup-<timestamp>/chc.db /tmp/restore-verify.db
   ```
2. Run SQLite integrity check:
   ```bash
   sqlite3 /tmp/restore-verify.db "PRAGMA integrity_check;"
   ```
   Expected output: `ok`.
3. Verify record counts (`Service`, `HomepageSection`, `Enquiry`, `AdminUser`, `WebsiteSetting`).
4. To restore into production:
   ```bash
   sudo systemctl stop chc-basic
   cp /var/lib/chc-basic/db/chc.db /var/lib/chc-basic/db/chc.db.pre-restore
   cp /tmp/restore-verify.db /var/lib/chc-basic/db/chc.db
   rm -f /var/lib/chc-basic/db/chc.db-wal /var/lib/chc-basic/db/chc.db-shm
   chown chc:chc /var/lib/chc-basic/db/chc.db
   chmod 600 /var/lib/chc-basic/db/chc.db
   # Restore media uploads if needed:
   rsync -a /var/lib/chc-basic/backups/daily/backup-<timestamp>/uploads/ /var/lib/chc-basic/uploads/
   sudo systemctl start chc-basic
   ```
5. Verify `GET /api/health` returns `200 OK` and check `/admin` and `/`.

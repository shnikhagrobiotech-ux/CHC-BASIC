# CHC-BASIC Phase 1 — Backup, Restoration & Recovery Procedures

## 1. Persistent Storage Paths
- **Relational SQLite Database:** `prisma/chc.db` (configured via `DATABASE_URL="file:./chc.db"` in `.env`).
- **Uploaded Media Assets:** `public/uploads/` (gitignored except `.gitkeep`).
- **Pre-Phase-1 Workspace Snapshot:** `C:\Users\INDIA\.gemini\antigravity\scratch\paisabazaar-clone-backup`.

## 2. Database & Media Backup
Run the built-in backup script before any schema update or deployment:
```bash
npm run db:backup
```
This creates a timestamped snapshot inside `backups/backup-<timestamp>/` containing `chc.db` and all files from `public/uploads/`.

## 3. Database & Media Restoration
Stop the Node.js application process first to release SQLite file locks, then restore from a snapshot:
```bash
npx tsx scripts/restore-db.ts backups/backup-<timestamp>
```
Restart the application after restoration completes.

## 4. JSON-to-SQLite Migration & Rollback
- **Migration:** Run `npm run db:migrate:json`. Before importing, the script snapshots `prisma/chc.db` and `data/paisabazaar-db.json` into `backups/migration-<timestamp>/`.
- **Rollback:** Stop the server and restore `chc.db` from `backups/migration-<timestamp>/chc.db` using `scripts/restore-db.ts`.

## 5. Administrator Account & MFA Recovery
1. **Using Recovery Codes:** Administrators with TOTP MFA enabled receive 8 single-use recovery codes (`XXXX-XXXX`) upon enrollment. On `/admin/login`, click **"Use recovery code"** when prompted for MFA.
2. **Locked / Lost Authenticator Recovery (Server Shell Access):**
   - Connect to the persistent server shell.
   - Use Prisma Client or SQLite CLI to unlock the account (`failedLoginAttempts = 0`, `lockedUntil = NULL`, `mfaLockedUntil = NULL`) or reset `mfaEnabled = false` and clear `mfaSecretEncrypted` for the verified `AdminUser.email`.
   - Re-enroll TOTP MFA immediately after signing in.

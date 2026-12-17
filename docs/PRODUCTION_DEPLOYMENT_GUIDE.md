# CHC-BASIC — Production Deployment Guide (Single Linux VPS)

**Target Stack:** Ubuntu 24.04 LTS · Node.js 20+ LTS · Next.js 16 (production build) · SQLite + Prisma (WAL mode) · Nginx reverse proxy · `systemd` · Let's Encrypt HTTPS · UFW firewall.

Deployment templates are provided in `deploy/`:
- `deploy/install-ubuntu-24.04.sh` — Initial server provisioning (non-root user `chc`, Node.js, Nginx, Certbot, UFW, persistent `/var/lib/chc-basic` storage).
- `deploy/chc-basic.service` — `systemd` service definition running Next.js on `127.0.0.1:3000`.
- `deploy/nginx-chc-basic.conf` — Nginx reverse proxy with TLS, static asset caching, and strict blocking of `.db`, `.env`, `backups`, and dotfiles.
- `deploy/deploy-release.sh` — Zero-downtime-style release update, Prisma migration, build, and `GET /api/health` verification.

---

## 1. Persistent Directory Layout (Outside Release Directory)

Keep database files, media uploads, logs, and backups outside the application code directory so code deployments never overwrite business data:

```text
/opt/chc-basic/app              # Git checkout / built Next.js application
/var/lib/chc-basic/db/chc.db    # Persistent SQLite database (chmod 600, owned by chc:chc)
/var/lib/chc-basic/uploads      # Persistent uploaded media (symlinked or mounted)
/var/lib/chc-basic/backups      # Local staging before off-site encrypted sync
/var/log/chc-basic              # Application & backup failure logs
/etc/chc-basic/.env             # Production environment file (chmod 600, root/chc read-only)
```

---

## 2. Initial Server Provisioning

1. **SSH into the VPS using SSH keys** (disable password SSH authentication in `/etc/ssh/sshd_config`).
2. **Run the installation script** as root or via `sudo`:
   ```bash
   sudo bash deploy/install-ubuntu-24.04.sh
   ```
   This configures:
   - Non-root system user `chc`
   - UFW firewall allowing only `OpenSSH` (22), `80/tcp`, and `443/tcp` (Next.js port `3000` remains bound to `127.0.0.1` only)
   - Persistent `/var/lib/chc-basic/{db,uploads,backups}` directories with restricted permissions (`700`)

---

## 3. Configure Environment & Database

1. Copy `.env.example` to `/etc/chc-basic/.env` and populate all production values (see [ENVIRONMENT_CONFIGURATION.md](./ENVIRONMENT_CONFIGURATION.md)).
2. Ensure `CHC_ENABLE_DEMO_MODE="false"` and `CHC_TEST_EMAIL_ADAPTER="false"`.
3. Install dependencies, generate Prisma client, and push/migrate schema:
   ```bash
   cd /opt/chc-basic/app
   npm ci
   npx prisma generate
   npx prisma migrate deploy   # or prisma db push on initial bootstrap
   npm run build
   ```
4. **One-time Super Admin setup:**
   - Start the service (`sudo systemctl enable --now chc-basic`).
   - Open `https://your-domain.in/admin/login` (or `POST /api/admin/auth/setup`) to create the initial Super Admin account.
   - Immediately enroll TOTP MFA and store the 8 single-use recovery codes in a password manager.
   - Once an `AdminUser` exists, `/api/admin/auth/setup` automatically disables itself (`403` / `needsSetup: false`).

---

## 4. Nginx & HTTPS (Let's Encrypt)

1. Copy `deploy/nginx-chc-basic.conf` to `/etc/nginx/sites-available/chc-basic.conf` and replace `example.com` with your production domain.
2. Enable the site and test configuration:
   ```bash
   sudo ln -s /etc/nginx/sites-available/chc-basic.conf /etc/nginx/sites-enabled/
   sudo nginx -t && sudo systemctl reload nginx
   ```
3. Obtain TLS certificate with Certbot:
   ```bash
   sudo certbot --nginx -d your-domain.in -d www.your-domain.in
   ```
4. Verify `GET https://your-domain.in/api/health` returns `200 OK` (`{"status":true,"response":{"ok":true,"db":"ok"}}`).

---

## 5. Ongoing Deployments & Rollback

### Release Deployment
```bash
sudo -u chc bash deploy/deploy-release.sh
```
The script pulls the approved branch/tag, runs `npm ci`, `npx prisma migrate deploy`, `npm run build`, restarts `chc-basic.service`, and checks `http://127.0.0.1:3000/api/health`.

### Rollback Procedure
1. Create a pre-rollback backup: `npm run db:backup:retention`
2. Checkout previous known-good Git commit: `git checkout <previous-commit-sha>`
3. Rebuild and restart: `npm ci && npm run build && sudo systemctl restart chc-basic`
4. If schema changed destructively, restore SQLite from the pre-deploy backup (see [BACKUP_RECOVERY_GUIDE.md](./BACKUP_RECOVERY_GUIDE.md)).

---

## 6. Scheduled Automated Backups

Add a root/chc cron job or `systemd` timer to run daily at 02:30 IST:
```cron
30 2 * * * cd /opt/chc-basic/app && /usr/bin/npm run db:backup:retention >> /var/log/chc-basic/backup.log 2>&1
```
Sync `/var/lib/chc-basic/backups` to encrypted off-site object storage (e.g., `rclone` with client-side encryption or `restic`).

#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/opt/chc-basic/current"
cd "$APP_DIR"

echo "1. Backing up SQLite database & uploads..."
sudo -u chc npm run db:backup:retention

echo "2. Installing production dependencies & building..."
sudo -u chc npm ci
sudo -u chc npx prisma generate
sudo -u chc npx prisma db push --skip-generate
sudo -u chc npm run build

echo "3. Restarting systemd service..."
systemctl restart chc-basic.service
sleep 3

echo "4. Checking health endpoint..."
curl -fsS http://127.0.0.1:3010/api/health
echo ""
echo "Deployment verified."

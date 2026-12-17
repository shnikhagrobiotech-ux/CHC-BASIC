#!/usr/bin/env bash
set -euo pipefail

# CHC-BASIC Ubuntu 24.04 LTS Server Setup Script
# Run as root or with sudo on a fresh VPS.

apt-get update && apt-get upgrade -y
apt-get install -y curl git nginx certbot python3-certbot-nginx ufw sqlite3

# Install Node.js 22 LTS
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt-get install -y nodejs

# Non-root application user
id -u chc &>/dev/null || useradd --system --create-home --shell /usr/sbin/nologin chc

# Persistent directories outside release directory
mkdir -p /opt/chc-basic /var/lib/chc-basic/db /var/lib/chc-basic/uploads /var/lib/chc-basic/backups /etc/chc-basic
chown -R chc:chc /opt/chc-basic /var/lib/chc-basic
chmod 750 /var/lib/chc-basic /var/lib/chc-basic/db /etc/chc-basic

# UFW firewall: SSH, HTTP, HTTPS only
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw --force enable

echo "Base VPS setup complete. Next: configure /etc/chc-basic/.env, deploy code to /opt/chc-basic/current, enable chc-basic.service, and run certbot --nginx."

#!/usr/bin/env bash
#
# Deploy the current branch to this server.
#
#   cd /var/www/humansduty && ./deploy/deploy.sh
#
# Safe to re-run. Each step must succeed before the next begins, so a failed
# build leaves the previous version serving rather than a half-updated one.

set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$APP_DIR"

info() { printf '\n\033[1;32m▸ %s\033[0m\n' "$1"; }
fail() { printf '\n\033[1;31m✗ %s\033[0m\n' "$1" >&2; exit 1; }

[ -f .env ] || fail "No .env file in $APP_DIR. Copy .env.example and fill it in first."

# SITE_URL has to be present for the build, not just at runtime: canonical
# tags, robots.txt and the sitemap are generated during `next build`.
grep -q '^SITE_URL=' .env || fail "SITE_URL is not set in .env. The sitemap and canonical tags would point at localhost."

info "Fetching latest code"
git fetch --all --prune
git reset --hard "@{u}"

info "Installing dependencies"
# `npm ci` installs exactly what package-lock.json specifies and removes
# anything else, so the server cannot drift from what was tested.
npm ci --omit=dev --include=dev

info "Applying the database schema"
# `db push` without --accept-data-loss refuses rather than dropping a column,
# so an unexpected schema change stops the deploy instead of destroying data.
npx prisma generate
npx prisma db push --skip-generate

info "Building"
npm run build

info "Reloading the application"
if pm2 describe humansduty > /dev/null 2>&1; then
  pm2 reload humansduty --update-env
else
  pm2 start deploy/ecosystem.config.js
  pm2 save
fi

info "Checking the site responds"
sleep 4
for attempt in 1 2 3 4 5; do
  if curl -fsS --max-time 5 http://127.0.0.1:3000/api/health > /dev/null; then
    info "Deployed. Health check passed."
    exit 0
  fi
  sleep 3
done

fail "The app is not responding on port 3000. Check: pm2 logs humansduty --lines 50"

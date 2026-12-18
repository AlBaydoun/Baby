#!/usr/bin/env bash
# Build the web app and publish it to the gh-pages branch, which GitHub Pages
# serves at https://albaydoun.github.io/Baby/.
#
# The site is the single-file build plus the small set of files that make it
# installable on a phone: manifest, icons and the offline service worker.
# Run from anywhere inside the repo:  selene/scripts/deploy-pages.sh
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
selene="$(dirname "$here")"
repo="$(git -C "$selene" rev-parse --show-toplevel)"

(cd "$selene/apps/web" && npm run build)

site="$(mktemp -d)"
trap 'rm -rf "$site"' EXIT
cp "$selene/apps/web/dist/"{index.html,manifest.webmanifest,sw.js,icon-192.png,icon-512.png,apple-touch-icon.png} "$site/"
# Serve files as-is; Jekyll processing would only slow the deploy down.
touch "$site/.nojekyll"

source_rev="$(git -C "$repo" rev-parse --short HEAD)"
git -C "$site" init -q -b gh-pages
git -C "$site" add -A
git -C "$site" -c user.name="$(git -C "$repo" config user.name || echo deploy)" \
  -c user.email="$(git -C "$repo" config user.email || echo deploy@localhost)" \
  commit -q -m "Deploy Marina web app from ${source_rev}"
remote="$(git -C "$repo" remote get-url origin)"
# The gh-pages branch only ever holds the latest build, so it is replaced
# wholesale rather than accumulating a history of minified bundles.
git -C "$site" push -q --force "$remote" gh-pages:gh-pages
echo "Deployed ${source_rev} to gh-pages."

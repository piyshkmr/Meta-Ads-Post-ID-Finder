#!/usr/bin/env bash
# Builds the minimal Chrome Web Store upload zip (only runtime extension files).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [ ! -f manifest.json ]; then
  echo "manifest.json not found in $ROOT" >&2
  exit 1
fi

VERSION="$(node -e "const m=require('./manifest.json'); if(!m.version){process.exit(1)}; process.stdout.write(m.version)")"
OUT="$ROOT/dist/meta-ads-post-id-finder-v$VERSION.zip"
mkdir -p "$ROOT/dist"
rm -f "$OUT"

# Runtime files only. Keep out tests, docs, raw captures, site, scripts, promo art.
zip -q -r "$OUT" \
  manifest.json \
  background.js \
  core.js \
  inject.js \
  content.js \
  styles.css \
  popup.html \
  popup.js \
  icons

echo "Created: $OUT"
unzip -l "$OUT"

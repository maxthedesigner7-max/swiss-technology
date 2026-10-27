#!/usr/bin/env bash
# Builds the upload bundle for the cPanel host: a standalone Next.js server
# for Node 22, built against PostgreSQL, from the committed HEAD.
#
#   deploy/cpanel/build.sh https://new.swisstechnology.ae
#   → dist/swisstech-<commit>.tar.gz
#
# The bundle needs no `npm install` on the server. It contains:
#   app.js / server.js     startup file + standalone server
#   public/, .next/static  assets
#   prisma/schema.sql      CREATE statements for a fresh database
#   prisma/seed.mjs        first-run catalogue + owner account
set -euo pipefail

SITE_URL="${1:?usage: build.sh <public site URL>}"
ROOT="$(git rev-parse --show-toplevel)"
SHA="$(git -C "$ROOT" rev-parse --short HEAD)"
OUT="$ROOT/dist"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

if ! git -C "$ROOT" diff --quiet HEAD; then
  echo "Uncommitted changes are not included — the bundle is built from HEAD ($SHA)." >&2
fi

git -C "$ROOT" archive HEAD | tar -x -C "$WORK"

docker run --rm -v "$WORK:/app" -w /app \
  -e NEXT_OUTPUT=standalone \
  -e NEXT_PUBLIC_SITE_URL="$SITE_URL" \
  -e NEXT_TELEMETRY_DISABLED=1 \
  node:22-bookworm bash -euc '
    sed -i "s/^\([[:space:]]*provider[[:space:]]*=[[:space:]]*\)\"sqlite\"/\1\"postgresql\"/" prisma/schema.prisma
    grep -q "provider = \"postgresql\"" prisma/schema.prisma
    npm ci --no-audit --no-fund
    npx prisma generate
    npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script > schema.sql
    npm run build
    B=.next/standalone
    cp -r public "$B/"
    mkdir -p "$B/.next" "$B/prisma"
    cp -r .next/static "$B/.next/"
    cp prisma/seed.mjs prisma/catalog.json prisma/ar-catalog.json schema.sql "$B/prisma/"
    cp deploy/cpanel/app.js "$B/"
    chown -R '"$(id -u):$(id -g)"' /app
  '

mkdir -p "$OUT"
tar -C "$WORK/.next/standalone" -czf "$OUT/swisstech-$SHA.tar.gz" .
echo "$OUT/swisstech-$SHA.tar.gz"

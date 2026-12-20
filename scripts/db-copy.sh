#!/usr/bin/env bash
set -euo pipefail

target="${1:-}"
backup="${2:-}"
config="workers/db-proxy/wrangler.jsonc"

if [ -z "$backup" ] || [ ! -f "$backup" ]; then
  echo "Usage: npm run db:copy:$target -- ~/chorale-backups/fichier.sql"
  exit 1
fi

workdir="$(mktemp -d)"
trap 'rm -rf "$workdir"' EXIT
grep -v "_cf_KV" "$backup" > "$workdir/copy.sql"

case "$target" in
  local)
    rm -rf workers/db-proxy/.wrangler/state/v3/d1
    npx wrangler d1 execute chorale-db --local --config "$config" --file "$workdir/copy.sql"
    ;;
  preview)
    npx wrangler d1 execute chorale-db-preview --remote --env preview --config "$config" --file "$workdir/copy.sql"
    ;;
  *)
    echo "Cible inconnue : $target (local ou preview)"
    exit 1
    ;;
esac

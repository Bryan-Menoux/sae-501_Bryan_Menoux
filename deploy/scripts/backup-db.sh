#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="/home/deploy/sae501-backups"
PASSWORD_FILE="/home/deploy/sae501-secrets/pg_password"
KEEP_BACKUPS=3

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

STAMP="$(date +%Y%m%d-%H%M%S)"
OUTPUT="$BACKUP_DIR/sae501-$STAMP.sql.gz"
trap 'rm -f "$OUTPUT.tmp"' ERR

PGPASSWORD="$(cat "$PASSWORD_FILE")" pg_dump \
  --host=127.0.0.1 --port=5432 --username=sae501_app --dbname=sae501 \
  --no-owner --clean --if-exists \
  | gzip > "$OUTPUT.tmp"
mv "$OUTPUT.tmp" "$OUTPUT"

ls -1t "$BACKUP_DIR"/sae501-*.sql.gz | tail -n +$((KEEP_BACKUPS + 1)) | xargs -r rm -f
echo "sauvegarde ok : $OUTPUT"

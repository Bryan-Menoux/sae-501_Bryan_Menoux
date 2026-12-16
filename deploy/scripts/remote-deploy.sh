#!/usr/bin/env bash
set -euo pipefail

RELEASE_DIR="${1:?usage: remote-deploy.sh <release-dir>}"
APP_ROOT="/home/deploy/sae501"
ENV_FILE="/home/deploy/sae501-secrets/api.env"
KEEP_RELEASES=5

log() {
  printf '[deploy] %s\n' "$*"
}

install_api() {
  log "API: dependances et client Prisma"
  (cd "$RELEASE_DIR/apps/api" && npm ci && npx prisma generate)
}

install_web() {
  log "Web: dependances de production"
  (cd "$RELEASE_DIR/apps/web" && npm ci --omit=dev)
}

migrate_database() {
  log "Migrations Prisma"
  (
    cd "$RELEASE_DIR/apps/api"
    set -a
    . "$ENV_FILE"
    set +a
    npx prisma migrate deploy
  )
}

switch_current() {
  log "Bascule de la version active"
  ln -sfn "$RELEASE_DIR" "$APP_ROOT/current.tmp"
  mv -Tf "$APP_ROOT/current.tmp" "$APP_ROOT/current"
}

restart_services() {
  log "Redemarrage des services"
  sudo /usr/bin/systemctl restart sae501-api
  sudo /usr/bin/systemctl restart sae501-web
  sudo /usr/bin/systemctl restart sae501-studio
}

wait_for_url() {
  local url="$1"
  for _ in $(seq 1 30); do
    if curl -fsS -o /dev/null "$url"; then
      return 0
    fi
    sleep 1
  done
  log "Echec : $url ne repond pas"
  return 1
}

check_health() {
  wait_for_url "http://127.0.0.1:3000/health"
  wait_for_url "http://127.0.0.1:4321/"
  log "Services en ligne"
}

prune_releases() {
  find "$APP_ROOT/releases" -mindepth 1 -maxdepth 1 -type d -printf '%T@ %p\n' \
    | sort -rn \
    | tail -n +"$((KEEP_RELEASES + 1))" \
    | cut -d' ' -f2- \
    | xargs -r rm -rf
}

main() {
  install_api
  install_web
  migrate_database
  switch_current
  restart_services
  check_health
  prune_releases
  log "Deploiement termine : $RELEASE_DIR"
}

main

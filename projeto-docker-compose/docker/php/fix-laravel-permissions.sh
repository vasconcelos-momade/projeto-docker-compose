#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${1:-/var/www/html}"

if [ ! -d "$APP_DIR" ]; then
  echo "[fix-laravel-permissions] Directório $APP_DIR não encontrado."
  exit 0
fi

# Garante que os directórios graváveis do Laravel existem
mkdir -p \
  "$APP_DIR/storage/app/public" \
  "$APP_DIR/storage/framework/cache/data" \
  "$APP_DIR/storage/framework/sessions" \
  "$APP_DIR/storage/framework/views" \
  "$APP_DIR/storage/logs" \
  "$APP_DIR/bootstrap/cache"

# Aplica propriedade ao utilizador www-data (utilizado pelo PHP-FPM e Nginx)
if id www-data >/dev/null 2>&1; then
  chown -R www-data:www-data "$APP_DIR/storage" "$APP_DIR/bootstrap/cache" 2>/dev/null || true
fi

# Permissões de escrita para storage e bootstrap/cache
chmod -R ug+rwx "$APP_DIR/storage" "$APP_DIR/bootstrap/cache" 2>/dev/null || true
chmod 664 "$APP_DIR/storage/logs/"*.log 2>/dev/null || true

# Caso exista .env, restringe leitura ao proprietário e grupo
if [ -f "$APP_DIR/.env" ]; then
  chmod 640 "$APP_DIR/.env" 2>/dev/null || true
fi

echo "[fix-laravel-permissions] Permissões aplicadas com sucesso em $APP_DIR."

#!/usr/bin/env bash
# ============================================================================
# ALMANAK - Script de Backup (Dump SQL) do Banco PostgreSQL
# Issues: #51 / #56
#
# Uso:
#   ./src/database/scripts/backup.sh [caminho_saida.sql]
#
# Variáveis de ambiente opcionais:
#   CONTAINER_NAME     Nome do container Docker (padrão: almanak-db)
#   POSTGRES_USER      Usuário do Postgres (padrão: admin)
#   POSTGRES_PASSWORD  Senha do Postgres (padrão: password123)
#   POSTGRES_DB        Nome do banco (padrão: almanak)
#   POSTGRES_HOST      Host para uso sem Docker (padrão: 127.0.0.1)
#   POSTGRES_PORT      Porta para uso sem Docker (padrão: 5432)
#   DATABASE_URL       URL completa de conexão (usada quando sem Docker)
#   BACKUP_DIR         Diretório padrão de saída (padrão: src/database/backups)
# ============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEFAULT_BACKUP_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)/backups"

CONTAINER_NAME="${CONTAINER_NAME:-almanak-db}"
POSTGRES_USER="${POSTGRES_USER:-admin}"
POSTGRES_PASSWORD="${POSTGRES_PASSWORD:-password123}"
POSTGRES_DB="${POSTGRES_DB:-almanak}"
POSTGRES_HOST="${POSTGRES_HOST:-127.0.0.1}"
POSTGRES_PORT="${POSTGRES_PORT:-5432}"
BACKUP_DIR="${BACKUP_DIR:-${DEFAULT_BACKUP_DIR}}"

TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
OUTPUT_FILE="${1:-${BACKUP_DIR}/almanak_${TIMESTAMP}.sql}"

mkdir -p "$(dirname "${OUTPUT_FILE}")"

TMP_FILE="${OUTPUT_FILE}.tmp"
cleanup() {
  rm -f "${TMP_FILE}"
}
trap cleanup EXIT

docker_container_running() {
  command -v docker >/dev/null 2>&1 && \
    docker ps --format '{{.Names}}' | grep -Fxq "${CONTAINER_NAME}"
}

echo "[backup] Iniciando dump do banco '${POSTGRES_DB}'..."

if docker_container_running; then
  echo "[backup] Container Docker '${CONTAINER_NAME}' detectado. Executando pg_dump via docker exec..."
  docker exec -e PGPASSWORD="${POSTGRES_PASSWORD}" "${CONTAINER_NAME}" \
    pg_dump \
      -U "${POSTGRES_USER}" \
      -d "${POSTGRES_DB}" \
      --clean \
      --if-exists \
      --no-owner \
      --no-privileges \
      --format=plain \
      > "${TMP_FILE}"
elif command -v pg_dump >/dev/null 2>&1; then
  echo "[backup] Executando pg_dump local..."
  if [[ -n "${DATABASE_URL:-}" ]]; then
    pg_dump "${DATABASE_URL}" \
      --clean \
      --if-exists \
      --no-owner \
      --no-privileges \
      --format=plain \
      > "${TMP_FILE}"
  else
    PGPASSWORD="${POSTGRES_PASSWORD}" pg_dump \
      -h "${POSTGRES_HOST}" \
      -p "${POSTGRES_PORT}" \
      -U "${POSTGRES_USER}" \
      -d "${POSTGRES_DB}" \
      --clean \
      --if-exists \
      --no-owner \
      --no-privileges \
      --format=plain \
      > "${TMP_FILE}"
  fi
else
  echo "[backup] Erro: container '${CONTAINER_NAME}' não está rodando e 'pg_dump' não foi encontrado no PATH." >&2
  exit 1
fi

if [[ ! -s "${TMP_FILE}" ]]; then
  echo "[backup] Erro: o arquivo gerado está vazio." >&2
  exit 1
fi

mv "${TMP_FILE}" "${OUTPUT_FILE}"
trap - EXIT

echo "[backup] Backup concluído com sucesso: ${OUTPUT_FILE}"

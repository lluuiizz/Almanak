#!/usr/bin/env bash
# ============================================================================
# ALMANAK - Script de Restore (.sql) do Banco PostgreSQL
# Issues: #51 / #56
#
# Uso:
#   ./src/database/scripts/restore.sh <arquivo_backup.sql> [--yes]
#
# Variáveis de ambiente opcionais:
#   CONTAINER_NAME     Nome do container Docker (padrão: almanak-db)
#   POSTGRES_USER      Usuário do Postgres (padrão: admin)
#   POSTGRES_PASSWORD  Senha do Postgres (padrão: password123)
#   POSTGRES_DB        Nome do banco (padrão: almanak)
#   POSTGRES_HOST      Host para uso sem Docker (padrão: 127.0.0.1)
#   POSTGRES_PORT      Porta para uso sem Docker (padrão: 5432)
#   DATABASE_URL       URL completa de conexão (usada quando sem Docker)
# ============================================================================

set -euo pipefail

if [[ $# -lt 1 ]]; then
  echo "Uso: $0 <arquivo_backup.sql> [--yes]" >&2
  exit 1
fi

BACKUP_FILE="$1"
AUTO_CONFIRM="${2:-}"

if [[ ! -f "${BACKUP_FILE}" ]]; then
  echo "[restore] Erro: arquivo não encontrado: ${BACKUP_FILE}" >&2
  exit 1
fi

if [[ ! -s "${BACKUP_FILE}" ]]; then
  echo "[restore] Erro: o arquivo de backup está vazio: ${BACKUP_FILE}" >&2
  exit 1
fi

CONTAINER_NAME="${CONTAINER_NAME:-almanak-db}"
POSTGRES_USER="${POSTGRES_USER:-admin}"
POSTGRES_PASSWORD="${POSTGRES_PASSWORD:-password123}"
POSTGRES_DB="${POSTGRES_DB:-almanak}"
POSTGRES_HOST="${POSTGRES_HOST:-127.0.0.1}"
POSTGRES_PORT="${POSTGRES_PORT:-5432}"

if [[ "${AUTO_CONFIRM}" != "--yes" && "${AUTO_CONFIRM}" != "-y" ]]; then
  read -r -p "[restore] Isso sobrescreverá os dados em '${POSTGRES_DB}' usando '${BACKUP_FILE}'. Continuar? [s/N] " RESPOSTA
  if [[ ! "${RESPOSTA}" =~ ^[sSyY]$ ]]; then
    echo "[restore] Operação cancelada."
    exit 0
  fi
fi

docker_container_running() {
  command -v docker >/dev/null 2>&1 && \
    docker ps --format '{{.Names}}' | grep -Fxq "${CONTAINER_NAME}"
}

echo "[restore] Restaurando '${BACKUP_FILE}' em '${POSTGRES_DB}'..."

if docker_container_running; then
  echo "[restore] Container Docker '${CONTAINER_NAME}' detectado. Executando psql via docker exec..."
  docker exec -i -e PGPASSWORD="${POSTGRES_PASSWORD}" "${CONTAINER_NAME}" \
    psql \
      -v ON_ERROR_STOP=1 \
      -U "${POSTGRES_USER}" \
      -d "${POSTGRES_DB}" \
      < "${BACKUP_FILE}"
elif command -v psql >/dev/null 2>&1; then
  echo "[restore] Executando psql local..."
  if [[ -n "${DATABASE_URL:-}" ]]; then
    psql "${DATABASE_URL}" -v ON_ERROR_STOP=1 -f "${BACKUP_FILE}"
  else
    PGPASSWORD="${POSTGRES_PASSWORD}" psql \
      -h "${POSTGRES_HOST}" \
      -p "${POSTGRES_PORT}" \
      -U "${POSTGRES_USER}" \
      -d "${POSTGRES_DB}" \
      -v ON_ERROR_STOP=1 \
      -f "${BACKUP_FILE}"
  fi
else
  echo "[restore] Erro: container '${CONTAINER_NAME}' não está rodando e 'psql' não foi encontrado no PATH." >&2
  exit 1
fi

echo "[restore] Restore concluído com sucesso."

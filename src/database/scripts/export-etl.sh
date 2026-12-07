#!/usr/bin/env bash
# ============================================================================
# ALMANAK - Script de Exportação de Tabelas em CSV (Base para ETL)
# Issues: #51 / #56
#
# Uso:
#   ./src/database/scripts/export-etl.sh [diretorio_saida]
# ============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEFAULT_BASE_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)/backups"

CONTAINER_NAME="${CONTAINER_NAME:-almanak-db}"
POSTGRES_USER="${POSTGRES_USER:-admin}"
POSTGRES_PASSWORD="${POSTGRES_PASSWORD:-password123}"
POSTGRES_DB="${POSTGRES_DB:-almanak}"
POSTGRES_HOST="${POSTGRES_HOST:-127.0.0.1}"
POSTGRES_PORT="${POSTGRES_PORT:-5432}"

TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
EXPORT_DIR="${1:-${DEFAULT_BASE_DIR}/etl_${TIMESTAMP}}"
TABLES=(talentos jogadores fases progresso_fases tentativas execucoes)

mkdir -p "${EXPORT_DIR}"

docker_container_running() {
  command -v docker >/dev/null 2>&1 && \
    docker ps --format '{{.Names}}' | grep -Fxq "${CONTAINER_NAME}"
}

export_table() {
  local table="$1"
  local out_file="${EXPORT_DIR}/${table}.csv"
  local query="COPY (SELECT * FROM ${table}) TO STDOUT WITH (FORMAT csv, HEADER true, ENCODING 'UTF8')"

  if docker_container_running; then
    docker exec -e PGPASSWORD="${POSTGRES_PASSWORD}" "${CONTAINER_NAME}" \
      psql -v ON_ERROR_STOP=1 -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" -c "${query}" \
      > "${out_file}"
  elif command -v psql >/dev/null 2>&1; then
    if [[ -n "${DATABASE_URL:-}" ]]; then
      psql "${DATABASE_URL}" -v ON_ERROR_STOP=1 -c "${query}" > "${out_file}"
    else
      PGPASSWORD="${POSTGRES_PASSWORD}" psql \
        -h "${POSTGRES_HOST}" \
        -p "${POSTGRES_PORT}" \
        -U "${POSTGRES_USER}" \
        -d "${POSTGRES_DB}" \
        -v ON_ERROR_STOP=1 \
        -c "${query}" > "${out_file}"
    fi
  else
    echo "[export-etl] Erro: container '${CONTAINER_NAME}' não está rodando e 'psql' não foi encontrado no PATH." >&2
    exit 1
  fi
}

echo "[export-etl] Exportando tabelas do banco '${POSTGRES_DB}' para '${EXPORT_DIR}'..."

for table in "${TABLES[@]}"; do
  export_table "${table}"
  echo "[export-etl]   -> ${table}.csv"
done

echo "[export-etl] Exportação concluída com sucesso em: ${EXPORT_DIR}"

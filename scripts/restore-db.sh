#!/bin/bash
# ─────────────────────────────────────────────────────────────────────────────
# scripts/restore-db.sh
#
# PostgreSQL 데이터베이스 복원 스크립트 (Docker Compose 환경)
#
# 사용법:
#   ./scripts/restore-db.sh <backup_file.sql.gz>
#   ./scripts/restore-db.sh backups/crm_2026-03-01_03-00-00.sql.gz
#
# ⚠️  주의: 기존 DB 데이터가 모두 교체됩니다. 복원 전 현재 상태 백업 권장.
# ─────────────────────────────────────────────────────────────────────────────

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

COMPOSE_FILE="${COMPOSE_FILE:-$PROJECT_DIR/docker-compose.prod.yml}"
ENV_FILE="${ENV_FILE:-$PROJECT_DIR/.env.prod}"
BACKUP_FILE="${1:-}"

# ── 인자 확인 ────────────────────────────────────────────────────────────────
if [ -z "$BACKUP_FILE" ]; then
  echo "사용법: $0 <backup_file.sql.gz>"
  echo ""
  echo "사용 가능한 백업 파일:"
  BACKUP_DIR="$PROJECT_DIR/backups"
  if ls "$BACKUP_DIR"/crm_*.sql.gz &>/dev/null; then
    ls -lht "$BACKUP_DIR"/crm_*.sql.gz | awk '{print "  " $5 "\t" $9}' | head -10
  else
    echo "  (백업 파일 없음 — scripts/backup-db.sh를 먼저 실행하세요)"
  fi
  exit 1
fi

if [ ! -f "$BACKUP_FILE" ]; then
  echo "❌ 파일을 찾을 수 없습니다: $BACKUP_FILE"
  exit 1
fi

# ── 환경변수 로드 ────────────────────────────────────────────────────────────
if [ -f "$ENV_FILE" ]; then
  set -a
  # shellcheck source=/dev/null
  source "$ENV_FILE"
  set +a
fi

POSTGRES_USER="${POSTGRES_USER:-postgres}"
POSTGRES_DB="${POSTGRES_DB:-crm_prod}"

# ── DB 컨테이너 확인 ─────────────────────────────────────────────────────────
CONTAINER=$(docker compose -f "$COMPOSE_FILE" ps -q db 2>/dev/null || true)

if [ -z "$CONTAINER" ]; then
  echo "❌ DB 컨테이너가 실행 중이지 않습니다."
  exit 1
fi

# ── 경고 및 확인 ─────────────────────────────────────────────────────────────
BACKUP_SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  ⚠️  데이터베이스 복원"
echo ""
echo "  대상 DB  : $POSTGRES_DB"
echo "  백업 파일: $(basename "$BACKUP_FILE") (${BACKUP_SIZE})"
echo ""
echo "  경고: 기존 '$POSTGRES_DB' 데이터베이스의 모든 데이터가"
echo "  백업 파일의 내용으로 교체됩니다."
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
read -rp "계속하려면 'yes'를 입력하세요: " confirm

if [ "$confirm" != "yes" ]; then
  echo "취소됨"
  exit 0
fi

# ── 현재 상태 자동 백업 ───────────────────────────────────────────────────────
echo ""
echo "▶ 1/2  복원 전 현재 상태 자동 백업 중..."
PRE_BACKUP_FILE="$PROJECT_DIR/backups/crm_pre-restore_$(date +%Y-%m-%d_%H-%M-%S).sql.gz"
mkdir -p "$PROJECT_DIR/backups"
if docker exec "$CONTAINER" pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB" | gzip > "$PRE_BACKUP_FILE"; then
  echo "       ✓ 사전 백업 완료: $(basename "$PRE_BACKUP_FILE")"
else
  echo "       ⚠️  사전 백업 실패 (복원 계속 진행)"
  rm -f "$PRE_BACKUP_FILE"
fi

# ── 복원 실행 ────────────────────────────────────────────────────────────────
echo ""
echo "▶ 2/2  복원 중: $(basename "$BACKUP_FILE") → $POSTGRES_DB"

# 기존 연결 종료 후 DB 재생성
docker exec "$CONTAINER" psql -U "$POSTGRES_USER" -d postgres -c \
  "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname='$POSTGRES_DB' AND pid <> pg_backend_pid();" \
  > /dev/null 2>&1 || true

docker exec "$CONTAINER" dropdb -U "$POSTGRES_USER" --if-exists "$POSTGRES_DB"
docker exec "$CONTAINER" createdb -U "$POSTGRES_USER" "$POSTGRES_DB"

# 덤프 적용
gunzip -c "$BACKUP_FILE" | docker exec -i "$CONTAINER" psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -q

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  ✅ 복원 완료"
echo ""
echo "  문제 발생 시 사전 백업으로 롤백:"
echo "    $0 $(basename "$PRE_BACKUP_FILE")"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

#!/bin/bash
# ─────────────────────────────────────────────────────────────────────────────
# scripts/backup-db.sh
#
# PostgreSQL 데이터베이스 백업 스크립트 (Docker Compose 환경)
#
# 기능:
#   - pg_dump으로 전체 DB 덤프 (gzip 압축)
#   - ./backups/ 디렉토리에 타임스탬프 파일명으로 저장
#   - KEEP_DAYS일 초과 오래된 백업 자동 삭제
#
# 사용법:
#   ./scripts/backup-db.sh                     # 기본 실행
#   KEEP_DAYS=7 ./scripts/backup-db.sh         # 7일 보관
#   BACKUP_DIR=/mnt/backup ./scripts/backup-db.sh  # 다른 경로
#
# 크론 설정 (crontab -e):
#   # 매일 새벽 3시 백업, 로그는 /var/log/crm-backup.log에 저장
#   0 3 * * * /path/to/crm-system/scripts/backup-db.sh >> /var/log/crm-backup.log 2>&1
# ─────────────────────────────────────────────────────────────────────────────

set -euo pipefail

# ── 설정 (환경변수로 재정의 가능) ────────────────────────────────────────────
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

COMPOSE_FILE="${COMPOSE_FILE:-$PROJECT_DIR/docker-compose.prod.yml}"
ENV_FILE="${ENV_FILE:-$PROJECT_DIR/.env.prod}"
BACKUP_DIR="${BACKUP_DIR:-$PROJECT_DIR/backups}"
KEEP_DAYS="${KEEP_DAYS:-30}"   # 30일 초과 백업 자동 삭제 (0 = 삭제 안 함)

# ── 환경변수 로드 ────────────────────────────────────────────────────────────
if [ -f "$ENV_FILE" ]; then
  set -a
  # shellcheck source=/dev/null
  source "$ENV_FILE"
  set +a
fi

POSTGRES_USER="${POSTGRES_USER:-postgres}"
POSTGRES_DB="${POSTGRES_DB:-crm_prod}"

# ── 백업 디렉토리 생성 ───────────────────────────────────────────────────────
mkdir -p "$BACKUP_DIR"

# ── DB 컨테이너 확인 ─────────────────────────────────────────────────────────
CONTAINER=$(docker compose -f "$COMPOSE_FILE" ps -q db 2>/dev/null || true)

if [ -z "$CONTAINER" ]; then
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] ❌ DB 컨테이너가 실행 중이지 않습니다."
  echo "   docker compose -f $COMPOSE_FILE up -d db 로 먼저 시작하세요."
  exit 1
fi

# ── pg_dump 실행 ─────────────────────────────────────────────────────────────
TIMESTAMP=$(date +%Y-%m-%d_%H-%M-%S)
BACKUP_FILE="$BACKUP_DIR/crm_${TIMESTAMP}.sql.gz"

echo "[$(date '+%Y-%m-%d %H:%M:%S')] ▶ 백업 시작: $POSTGRES_DB → $(basename "$BACKUP_FILE")"

if docker exec "$CONTAINER" pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB" | gzip > "$BACKUP_FILE"; then
  SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] ✅ 백업 완료 (${SIZE}): $BACKUP_FILE"
else
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] ❌ 백업 실패"
  rm -f "$BACKUP_FILE"
  exit 1
fi

# ── 오래된 백업 정리 ─────────────────────────────────────────────────────────
if [ "$KEEP_DAYS" -gt 0 ]; then
  DELETED_COUNT=0
  while IFS= read -r old_file; do
    rm -f "$old_file"
    DELETED_COUNT=$((DELETED_COUNT + 1))
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] 🗑  삭제: $(basename "$old_file")"
  done < <(find "$BACKUP_DIR" -name "crm_*.sql.gz" -mtime +"$KEEP_DAYS" 2>/dev/null)

  [ "$DELETED_COUNT" -gt 0 ] && \
    echo "[$(date '+%Y-%m-%d %H:%M:%S')]    총 ${DELETED_COUNT}개 삭제 (${KEEP_DAYS}일 초과)"
fi

# ── 현재 백업 목록 요약 ───────────────────────────────────────────────────────
BACKUP_COUNT=$(find "$BACKUP_DIR" -name "crm_*.sql.gz" 2>/dev/null | wc -l | tr -d ' ')
TOTAL_SIZE=$(du -sh "$BACKUP_DIR" 2>/dev/null | cut -f1)
echo "[$(date '+%Y-%m-%d %H:%M:%S')]    보관 중: ${BACKUP_COUNT}개 / 합계 ${TOTAL_SIZE}"

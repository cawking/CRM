#!/bin/bash
# ─────────────────────────────────────────────────────────────────────────────
# scripts/init-letsencrypt.sh
#
# Let's Encrypt 인증서 최초 발급 스크립트.
# docker-compose.prod.ssl.yml 로 HTTPS 모드를 시작하기 전에 1회 실행.
#
# 사용법:
#   cd /your/project
#   ./scripts/init-letsencrypt.sh
#
# 전제 조건:
#   - .env.prod 파일에 DOMAIN, LETSENCRYPT_EMAIL이 설정되어 있어야 함
#   - 도메인의 A 레코드가 이 서버의 공인 IP를 가리켜야 함
#   - 포트 80이 외부에서 접근 가능해야 함 (certbot standalone 방식)
# ─────────────────────────────────────────────────────────────────────────────

set -euo pipefail

COMPOSE_FILE="docker-compose.prod.ssl.yml"
ENV_FILE=".env.prod"

# ── 환경변수 로드 ────────────────────────────────────────────────────────────
if [ -f "$ENV_FILE" ]; then
  set -a
  # shellcheck source=/dev/null
  source "$ENV_FILE"
  set +a
else
  echo "⚠️  $ENV_FILE 파일이 없습니다."
  echo "   cp .env.example .env.prod 후 DOMAIN, LETSENCRYPT_EMAIL을 설정하세요."
  exit 1
fi

DOMAIN="${DOMAIN:?'.env.prod에 DOMAIN을 설정하세요 (예: DOMAIN=example.com)'}"
EMAIL="${LETSENCRYPT_EMAIL:?'.env.prod에 LETSENCRYPT_EMAIL을 설정하세요 (예: LETSENCRYPT_EMAIL=admin@example.com)'}"

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Let's Encrypt 인증서 발급"
echo "  도메인: $DOMAIN"
echo "  이메일: $EMAIL"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# ── 1단계: 기존 서비스 중지 (포트 80 확보) ──────────────────────────────────
echo "▶ 1/4  기존 컨테이너 중지 중 (포트 80 확보)..."
docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" down 2>/dev/null || true

# ── 2단계: certbot standalone으로 인증서 발급 ────────────────────────────────
echo "▶ 2/4  Let's Encrypt 인증서 발급 중..."
echo "       (도메인 인증을 위해 certbot이 포트 80에서 임시 HTTP 서버를 실행합니다)"
echo ""

docker run --rm \
  -p 80:80 \
  -v "$(pwd)/certbot_data/conf:/etc/letsencrypt" \
  -v "$(pwd)/certbot_data/www:/var/www/certbot" \
  certbot/certbot certonly \
    --standalone \
    --agree-tos \
    --no-eff-email \
    --email "$EMAIL" \
    -d "$DOMAIN"

# ── 3단계: options-ssl-nginx.conf 및 ssl-dhparams.pem 준비 ──────────────────
echo ""
echo "▶ 3/4  TLS 권장 설정 파일 준비 중..."

CONF_DIR="./certbot_data/conf"

# options-ssl-nginx.conf (certbot 공식 권장 cipher 설정)
if [ ! -f "$CONF_DIR/options-ssl-nginx.conf" ]; then
  curl -sS \
    "https://raw.githubusercontent.com/certbot/certbot/master/certbot-nginx/certbot_nginx/_internal/tls_configs/options-ssl-nginx.conf" \
    -o "$CONF_DIR/options-ssl-nginx.conf"
  echo "   ✓ options-ssl-nginx.conf 다운로드 완료"
fi

# ssl-dhparams.pem (DH 키 교환 파라미터 — openssl로 생성)
if [ ! -f "$CONF_DIR/ssl-dhparams.pem" ]; then
  echo "   DH 파라미터 생성 중 (약 30초 소요)..."
  openssl dhparam -out "$CONF_DIR/ssl-dhparams.pem" 2048 2>/dev/null
  echo "   ✓ ssl-dhparams.pem 생성 완료"
fi

# ── 4단계: docker-compose.prod.ssl.yml 볼륨 경로 안내 ───────────────────────
echo ""
echo "▶ 4/4  볼륨 설정 확인..."

# docker-compose.prod.ssl.yml은 named volume을 사용하므로
# certbot_data/를 named volume에 복사해야 함
echo "   certbot_data/ 디렉토리를 Docker named volume으로 복사 중..."

# 임시 컨테이너를 통해 데이터 복사
docker run --rm \
  -v "$(pwd)/certbot_data/conf:/src:ro" \
  -v "$(basename "$(pwd)")_certbot_conf:/dst" \
  alpine sh -c "cp -a /src/. /dst/"

echo "   ✓ certbot_conf 볼륨 준비 완료"

# ── 완료 ────────────────────────────────────────────────────────────────────
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  ✅ 인증서 발급 완료!"
echo ""
echo "  다음 명령으로 HTTPS 모드를 시작하세요:"
echo ""
echo "    docker compose -f docker-compose.prod.ssl.yml \\"
echo "      --env-file .env.prod up -d --build"
echo ""
echo "  ⚠️  .env.prod에서 NEXTAUTH_URL을 https로 변경했는지 확인:"
echo "    NEXTAUTH_URL=https://$DOMAIN"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

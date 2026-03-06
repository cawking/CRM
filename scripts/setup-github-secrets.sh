#!/bin/bash
# ─────────────────────────────────────────────────────────────────────────────
# scripts/setup-github-secrets.sh
#
# GitHub Actions Secrets 일괄 등록 스크립트.
# gh CLI(GitHub CLI)가 설치되어 있어야 하며, 인증 완료 상태여야 합니다.
#
# 사전 준비:
#   brew install gh        # macOS
#   gh auth login          # GitHub 인증
#
# 사용법:
#   cd /your/project
#   ./scripts/setup-github-secrets.sh
# ─────────────────────────────────────────────────────────────────────────────

set -euo pipefail

# ── gh CLI 확인 ──────────────────────────────────────────────────────────────
if ! command -v gh &>/dev/null; then
  echo "❌ gh CLI가 설치되어 있지 않습니다."
  echo "   macOS: brew install gh"
  echo "   Linux: https://cli.github.com/manual/installation"
  exit 1
fi

if ! gh auth status &>/dev/null; then
  echo "❌ GitHub 인증이 필요합니다."
  echo "   gh auth login"
  exit 1
fi

# ── 레포지토리 자동 감지 ─────────────────────────────────────────────────────
REPO="${GITHUB_REPO:-$(gh repo view --json nameWithOwner -q .nameWithOwner 2>/dev/null || echo '')}"

if [ -z "$REPO" ]; then
  echo "❌ GitHub 레포지토리를 감지할 수 없습니다."
  read -rp "  레포지토리 입력 (예: username/crm-system): " REPO
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  GitHub Secrets 등록"
echo "  레포지토리: $REPO"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

set_secret() {
  local name="$1"
  local value="$2"
  gh secret set "$name" --body "$value" --repo "$REPO"
  echo "  ✓ $name 등록 완료"
}

prompt_secret() {
  local name="$1"
  local desc="$2"
  local hint="${3:-}"
  echo "▶ $name"
  echo "  $desc"
  [ -n "$hint" ] && echo "  힌트: $hint"
  read -rsp "  값 입력: " value
  echo ""
  if [ -z "$value" ]; then
    echo "  ⚠️  건너뜀 (빈 값)"
    return
  fi
  set_secret "$name" "$value"
  echo ""
}

# ── 1. 필수 시크릿 ───────────────────────────────────────────────────────────
echo "[ 1/3 ] 필수 시크릿"
echo "────────────────────────────────────────────────"
echo ""

# NEXTAUTH_SECRET — 자동 생성 옵션
echo "▶ NEXTAUTH_SECRET"
echo "  JWT 서명 키 (32자 이상 랜덤 문자열)"
AUTO_SECRET=$(openssl rand -base64 32)
echo "  자동 생성값: $AUTO_SECRET"
read -rsp "  값 입력 (Enter = 자동 생성): " value
echo ""
if [ -z "$value" ]; then value="$AUTO_SECRET"; fi
set_secret "NEXTAUTH_SECRET" "$value"
echo ""

# LINKCELL_WEBHOOK_SECRET
prompt_secret \
  "LINKCELL_WEBHOOK_SECRET" \
  "Linkcell 대시보드 → 웹훅 설정에서 발급한 시크릿" \
  "영숫자 또는 UUID 형식"

# ── 2. Stripe 시크릿 ─────────────────────────────────────────────────────────
echo ""
echo "[ 2/3 ] Stripe 시크릿"
echo "────────────────────────────────────────────────"
echo "  Stripe 대시보드 → 개발자 → API 키 / 웹훅에서 확인"
echo ""

prompt_secret \
  "STRIPE_SECRET_KEY" \
  "Stripe API 비밀키" \
  "sk_live_... (프로덕션) 또는 sk_test_... (테스트)"

prompt_secret \
  "STRIPE_WEBHOOK_SECRET" \
  "Stripe 웹훅 서명 시크릿 (웹훅 엔드포인트 등록 후 발급)" \
  "whsec_..."

prompt_secret \
  "STRIPE_PRICE_ID" \
  "멤버십 상품 Price ID (Stripe 대시보드 → 제품)" \
  "price_..."

# ── 3. 자동 배포(CD) 시크릿 — 선택 ─────────────────────────────────────────
echo ""
echo "[ 3/3 ] 자동 배포(CD) 시크릿 [선택 사항]"
echo "────────────────────────────────────────────────"
echo "  ci.yml의 deploy 작업을 활성화할 경우 필요합니다."
echo ""
read -rp "  자동 배포 시크릿을 등록하시겠습니까? (y/N): " yn
echo ""

if [[ "$yn" =~ ^[Yy]$ ]]; then
  prompt_secret \
    "SERVER_HOST" \
    "프로덕션 서버 IP 또는 도메인" \
    "192.168.1.100 또는 example.com"

  prompt_secret \
    "SERVER_USER" \
    "SSH 접속 사용자명" \
    "ubuntu, ec2-user, root 등"

  echo "▶ SSH_PRIVATE_KEY"
  echo "  SSH 개인키 파일 경로를 입력하세요."
  read -rp "  키 파일 경로 (예: ~/.ssh/id_rsa): " keyfile
  keyfile="${keyfile/#\~/$HOME}"
  if [ -f "$keyfile" ]; then
    gh secret set SSH_PRIVATE_KEY --body "$(cat "$keyfile")" --repo "$REPO"
    echo "  ✓ SSH_PRIVATE_KEY 등록 완료"
  else
    echo "  ⚠️  파일을 찾을 수 없습니다: $keyfile (건너뜀)"
  fi
  echo ""

  prompt_secret \
    "SERVER_APP_PATH" \
    "서버의 프로젝트 절대 경로" \
    "/home/ubuntu/crm-system"

  echo "  ✓ CD 시크릿 등록 완료"
  echo "  ci.yml의 deploy job 주석을 제거하여 자동 배포를 활성화하세요."
fi

# ── 완료 ────────────────────────────────────────────────────────────────────
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  ✅ GitHub Secrets 등록 완료!"
echo ""
echo "  등록된 시크릿 확인:"
echo "    gh secret list --repo $REPO"
echo ""
echo "  CI 워크플로우 실행 확인:"
echo "    gh run list --repo $REPO"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

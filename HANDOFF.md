# 🤝 CRM 시스템 — 작업 핸드오프 문서

> **🔑 시스템 관리자(Admin) 접속 정보**
> - **아이디 (이메일)**: `admin@google.com`
> - **비밀번호**: `Admin1234!` (개발 기본값)
> - *운영 환경의 경우 `.env.prod` 파일의 `ADMIN_SEED_EMAIL` / `ADMIN_SEED_PASSWORD` 참조*
> - *최초 로그인 시 보안을 위해 비밀번호 변경 페이지로 강제 리다이렉트됩니다.*

> **마지막 정리일**: 2026-04-01 (보안 강화 + 성능 최적화 + CRUD 관통 테스트 + 테스트 데이터 정리)
> **프로젝트 경로**: `/Users/MACPRO/chatbot/crm-system`
> **스택**: Next.js 16 (App Router) · PostgreSQL 16 · Prisma 7 · NextAuth v4 · Tailwind CSS 4 · TypeScript 5

## 🎨 최근 주요 변경사항 (v2.8.0)

### 보안 강화
- **check-user API 보안**: 패스워드 해시 노출 제거
- **Rate Limiter**: 인메모리 슬라이딩 윈도우 (auth 5/분, webhook 30/분, API 60/분) + 메모리 자동 정리
- **인증 가드 통일**: 모든 API에 requireAdmin()/requireAuth() 적용
- **CSP 강화**: unsafe-eval 제거
- **환경변수 검증**: validateEnv() 시작 시 필수 변수 체크
- **에러 응답 표준화**: apiError() 헬퍼로 내부 정보 미노출
- **memo-history IDOR 수정**: requireConsultantOwnership 적용
- **API 레이트 리밋 확대**: customers POST/PATCH/DELETE, consultants POST 추가
- **relatedTarget null 방어**: 크래시 방지

### 성능 최적화
- **DB 인덱스**: Customer 테이블에 7개 인덱스 추가
- **쿼리 최적화**: Settlement/logs에 select 적용
- **CSV 스트리밍**: cursor 기반 배치 처리
- **컴포넌트 분할**: ConsultantList(1148줄→4개), CustomerDetailTabs(1026줄→5개) + dynamic import
- **검색 쿼리 13→5개 필드**: 핵심 필드로 축소
- **CustomerRow React.memo**: 불필요한 리렌더링 방지
- **미사용 CSS 2,018줄 삭제**: 번들 크기 최적화

### 테스트
- Vitest **278개 + CRUD 관통 24개 + 교차 로그인 7개**, Playwright E2E 150+개

### 테스트 데이터
- 조교 12명, 고객 50명(3글자 동명이인 없음), 90% 배정, 정산 17건

### 이전 변경사항
- **Aurora Dark Theme**: Glassmorphic 효과와 세련된 다크 테마
- **GAS CRM UI**: 2×4 그리드 통계 카드, 드롭다운 필터
- **4탭 고객 상세 모달**: 기존 5탭에서 4탭으로 재구성
- **상단 수평 네비게이션**: 좌측 사이드바 제거 → 상단 탭 바
- **전체 글자크기 15px 통일**
- **다국어 지원**: 한국어/영어 (next-intl)

---

## 기술 스택 요약

| 영역 | 기술 | 버전 |
|------|------|------|
| 프레임워크 | Next.js (App Router) | 16.1.6 |
| 언어 | TypeScript | 5.x |
| DB | PostgreSQL | 16 |
| ORM | Prisma | 7.4.1 |
| 인증 | NextAuth.js (Credentials + JWT) | 4.24.12 |
| CSS | Tailwind CSS | 4.x |
| 다국어 | next-intl (쿠키 기반) | 4.8.3 |
| 결제 | Stripe | 18.x |
| 테스트 (단위) | Vitest | 4.x |
| 테스트 (E2E) | Playwright | 1.58.2 |
| 컨테이너 | Docker + Docker Compose | - |
| 리버스 프록시 | nginx | 1.27 |
| CI/CD | GitHub Actions | - |
| 런타임 | Node.js (Alpine) | 20 |

---

## 현재 아키텍처 (소스 구조)

```
crm-system/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/[...nextauth]/       # NextAuth 엔드포인트
│   │   │   ├── audit-logs/               # 감사 로그 API (ADMIN)
│   │   │   ├── consultants/              # 조교 CRUD
│   │   │   │   └── [id]/route.ts         # PATCH (수정/토글)
│   │   │   ├── customers/                # 고객 API + 배정 + 로그
│   │   │   │   ├── route.ts              # GET (목록) / POST (수동 등록)
│   │   │   │   ├── [id]/route.ts         # GET/PATCH/DELETE
│   │   │   │   ├── [id]/assign/route.ts  # POST (배정)
│   │   │   │   └── [id]/logs/route.ts    # GET/POST (상담 로그)
│   │   │   ├── health/                   # 헬스체크
│   │   │   ├── me/password/              # 비밀번호 변경
│   │   │   ├── ref/[code]/checkout/      # Stripe Checkout (레퍼럴)
│   │   │   ├── referrals/mine/           # 내 레퍼럴 조회
│   │   │   ├── settlements/              # 정산 CRUD (ADMIN)
│   │   │   │   ├── [id]/route.ts         # PATCH (상태 변경)
│   │   │   │   ├── confirm-eligible/     # 정산 확정 배치
│   │   │   │   └── mine/route.ts         # 내 정산 조회
│   │   │   ├── webhooks/linkcell/        # Linkcell 웹훅 수신
│   │   │   └── webhooks/stripe/          # Stripe 웹훅 수신
│   │   ├── dashboard/
│   │   │   ├── page.tsx                  # 어드민 대시보드 (통계 5종)
│   │   │   ├── layout.tsx                # 사이드바 레이아웃
│   │   │   ├── audit/page.tsx            # 감사 로그 페이지 (ADMIN)
│   │   │   ├── consultants/page.tsx      # 조교 관리
│   │   │   ├── customers/page.tsx        # 고객 목록 (상태 필터)
│   │   │   ├── customers/[id]/page.tsx   # 고객 상세 + 타임라인
│   │   │   ├── referral/page.tsx         # 레퍼럴 링크 관리
│   │   │   ├── settings/page.tsx         # 비밀번호 변경
│   │   │   └── settlements/              # 정산 관리 (ADMIN + 내 정산)
│   │   ├── login/page.tsx                # 로그인 페이지
│   │   ├── payment/success/page.tsx      # 결제 완료 페이지
│   │   ├── ref/[code]/page.tsx           # 레퍼럴 랜딩 페이지
│   │   ├── layout.tsx                    # 루트 레이아웃
│   │   └── page.tsx                      # → /login 리다이렉트
│   ├── components/
│   │   ├── AddCustomerModal.tsx           # 수동 고객 등록 모달 (ADMIN)
│   │   ├── BulkConfirmButton.tsx          # 정산 일괄 확정 버튼
│   │   ├── ConsultantList.tsx             # 조교 카드 + 생성 폼
│   │   ├── ConsultantPagination.tsx       # 조교 목록 페이지네이션
│   │   ├── ConsultationForm.tsx           # 상담 메모 입력
│   │   ├── CustomerStatusSelect.tsx       # 고객 상태 드롭다운
│   │   ├── DashboardPoller.tsx            # 30초 자동 갱신
│   │   ├── DeleteCustomerButton.tsx       # 고객 삭제 (ADMIN)
│   │   ├── LocaleSwitcher.tsx             # 한국어/EN 전환
│   │   ├── LogoutButton.tsx               # 로그아웃
│   │   ├── ReferralCheckoutButton.tsx     # 레퍼럴 결제 버튼
│   │   ├── ReferralCopyButton.tsx         # 레퍼럴 링크 복사
│   │   ├── SessionProvider.tsx            # NextAuth 세션
│   │   └── SettlementActions.tsx          # 정산 상태 변경 버튼
│   ├── i18n/request.ts                    # next-intl 쿠키 기반 로케일
│   ├── lib/
│   │   ├── assignment.ts                  # Round-Robin 배정 로직
│   │   ├── auth.ts                        # NextAuth 설정
│   │   ├── audit.ts                       # logAudit() 헬퍼
│   │   ├── auth-guard.ts                  # RBAC 미들웨어
│   │   └── prisma.ts                      # Prisma 클라이언트
│   └── __tests__/                         # 단위 테스트
│       ├── audit-log.test.ts              # 감사 로그 (5개)
│       ├── consultation-logs.test.ts      # 상담 로그 (8개)
│       ├── settlement.test.ts             # 정산 테스트
│       └── example.test.ts                # 기본 테스트
├── e2e/                                   # Playwright E2E 테스트
│   ├── auth.spec.ts                       # 인증 테스트
│   ├── customers.spec.ts                  # 고객 관리
│   ├── consultation-logs.spec.ts          # 상담 로그
│   ├── consultants.spec.ts                # 조교 관리 UI
│   ├── consultants-api.spec.ts            # 조교 API
│   ├── audit-log.spec.ts                  # 감사 로그
│   ├── settlement.spec.ts                 # 정산
│   └── webhook.spec.ts                    # 웹훅
├── prisma/
│   ├── schema.prisma                      # DB 스키마 (9 모델, 8 enum)
│   ├── migrations/
│   │   ├── 20260302094041_init/           # 기본 테이블
│   │   ├── 20260306021806_add_audit_log/  # 감사 로그
│   │   └── 20260306040028_add_settlement_system/ # 정산 시스템
│   ├── seed.js / seed.ts                  # DB 초기 데이터
├── messages/
│   ├── ko.json                            # 한국어 번역
│   └── en.json                            # 영어 번역
├── nginx/
│   ├── nginx.conf                         # HTTP 전용 (개발/HTTP 배포)
│   └── nginx.ssl.conf.template            # HTTPS 템플릿 (Let's Encrypt)
├── scripts/
│   └── init-letsencrypt.sh               # 인증서 최초 발급 스크립트
├── middleware.ts                           # 인증 + 비밀번호 변경 강제
├── docker-compose.yml                     # 개발용
├── docker-compose.prod.yml                # HTTP 프로덕션 (nginx+app+db)
├── docker-compose.prod.ssl.yml            # HTTPS 프로덕션 (certbot 포함)
├── Dockerfile                             # Node 20 Alpine, standalone
├── entrypoint.sh                          # 컨테이너 시작
└── .github/workflows/ci.yml              # CI/CD 파이프라인
```

---

## 기능별 분류

### 🟢 핵심 CRM 기능 (완성)

| 기능 | 파일 | 상태 |
|------|------|------|
| 로그인/로그아웃 | `auth.ts`, `login/page.tsx` | ✅ |
| 대시보드 (통계 5종 + 30초 자동 갱신) | `dashboard/page.tsx`, `DashboardPoller.tsx` | ✅ |
| 고객 관리 (목록/상세/삭제/상태필터) | `customers/`, `DeleteCustomerButton.tsx` | ✅ |
| **수동 고객 등록** (ADMIN 모달 폼) | `customers/route.ts POST`, `AddCustomerModal.tsx` | ✅ |
| 고객 상태 변경 (ADMIN) | `CustomerStatusSelect.tsx` | ✅ |
| 상담 타임라인 (append-only) | `customers/[id]/logs/`, `ConsultationForm.tsx` | ✅ |
| 조교 관리 (CRUD/토글/페이지네이션) | `consultants/`, `ConsultantList.tsx` | ✅ |
| Round-Robin 자동 배정 | `assignment.ts`, `customers/[id]/assign/` | ✅ |
| Linkcell 웹훅 (HMAC + 중복 방지) | `webhooks/linkcell/route.ts` | ✅ |
| 감사 로그 | `audit.ts`, `audit-logs/`, `dashboard/audit/` | ✅ |
| 비밀번호 변경 (mustChangePassword) | `me/password/`, `settings/page.tsx`, `middleware.ts` | ✅ |
| 다국어 (한/영) | `messages/`, `LocaleSwitcher.tsx`, `i18n/request.ts` | ✅ |
| RBAC (ADMIN/CONSULTANT) | `auth-guard.ts`, `middleware.ts` | ✅ |

### 🟢 정산/레퍼럴/결제 (완성 — 단위 10개 + E2E 7개 통과)

| 기능 | 파일 | 상태 |
|------|------|------|
| Stripe Checkout 세션 생성 | `ref/[code]/checkout/route.ts` | ✅ |
| Stripe 웹훅 수신 (서명 검증) | `webhooks/stripe/route.ts` | ✅ |
| 레퍼럴 링크 대시보드 (조교) | `referrals/mine/`, `dashboard/referral/page.tsx` | ✅ |
| 정산 관리 ADMIN 페이지 | `settlements/`, `dashboard/settlements/page.tsx` | ✅ |
| 내 정산 내역 (조교) | `settlements/mine/`, `dashboard/settlements/mine/page.tsx` | ✅ |
| 레퍼럴 랜딩 + 결제 완료 | `ref/[code]/page.tsx`, `payment/success/page.tsx` | ✅ |
| 정산 유틸리티 (M+2 계산) | `src/lib/settlement.ts` | ✅ |

---

## API 전체 목록

### CRM 핵심 API
| API | 메서드 | 기능 | 권한 |
|-----|--------|------|------|
| `/api/auth/[...nextauth]` | * | 로그인/로그아웃 | 공개 |
| `/api/customers` | GET | 고객 목록 (페이지네이션, 상태 필터) | 인증됨 |
| `/api/customers/[id]` | GET/PATCH/DELETE | 고객 상세/상태변경/삭제 | PATCH·DELETE=ADMIN |
| `/api/customers/[id]/assign` | POST | 고객 배정 (자동/수동) | ADMIN |
| `/api/customers/[id]/logs` | GET/POST | 상담 로그 조회/추가 | 인증됨 |
| `/api/consultants` | GET/POST | 조교 목록/생성 | ADMIN |
| `/api/consultants/[id]` | PATCH | 조교 수정 (이름/활성/배정 토글) | ADMIN |
| `/api/audit-logs` | GET | 감사 로그 목록 (페이지네이션) | ADMIN |
| `/api/me/password` | PATCH | 비밀번호 변경 | 인증됨 |
| `/api/webhooks/linkcell` | POST | Linkcell 웹훅 수신 (HMAC 검증) | HMAC |
| `/api/health` | GET | 헬스체크 | 공개 |

### 정산/레퍼럴 API (추가)
| API | 메서드 | 기능 | 권한 |
|-----|--------|------|------|
| `/api/ref/[code]/checkout` | POST | Stripe Checkout 세션 생성 | 공개 |
| `/api/referrals/mine` | GET | 내 레퍼럴 조회 | 인증됨 |
| `/api/settlements` | GET | 정산 목록 (ADMIN) | ADMIN |
| `/api/settlements/[id]` | PATCH | 정산 상태 변경 | ADMIN |
| `/api/settlements/confirm-eligible` | POST | 정산 일괄 확정 | ADMIN |
| `/api/settlements/mine` | GET | 내 정산 내역 | 인증됨 |
| `/api/webhooks/stripe` | POST | Stripe 웹훅 수신 | Stripe |

---

## DB 스키마 (Prisma — 9 모델, 8 enum)

| 모델 | 핵심 |
|------|------|
| `User` | `mustChangePassword` → 최초 로그인 시 비밀번호 변경 강제 |
| `Customer` | `deletedAt` 소프트 삭제, `(provider, externalCustomerId)` 유니크 |
| `Assignment` | `activeTo IS NULL` 부분 인덱스 → 고객당 1개 활성 배정 보장 |
| `ConsultationLog` | DB 트리거로 UPDATE/DELETE 차단 (append-only) |
| `WebhookEvent` | `(provider, eventId)` 유니크로 중복 이벤트 방지 |
| `AuditLog` | `actorId→User`, `AuditAction` enum, `createdAt` desc 인덱스 |
| `Referral` | 조교별 유니크 추천 코드, 1:N Payment 관계 |
| `Payment` | Stripe 결제 정보, `membershipMonth`, `settleAt` 정산 예정일 |
| `Settlement` | 정산 내역, `PENDING→CONFIRMED→PAID` 상태 전이 |

---

## 로컬 개발 환경 실행 방법

### 사전 요구사항
- **Node.js 20** 이상
- **PostgreSQL 16** (Homebrew: `brew install postgresql@16`)

### 빠른 시작 (프로덕션 빌드 — 권장)

> ⚠️ `npm run dev`는 Turbopack 초기 컴파일이 매우 느립니다(최대 30초+). 프로덕션 빌드를 권장합니다.

```bash
cd /Users/MACPRO/chatbot/crm-system

# 1. PostgreSQL 서비스 시작
brew services start postgresql@16

# 2. DB 생성 (최초 1회)
createdb crm_dev

# 3. 환경변수 로드 + 마이그레이션 + 시드
set -a; source .env.local; set +a
npx prisma migrate deploy
node prisma/seed.js

# 4. 프로덕션 빌드 + 실행
npm run build
npm start           # → http://localhost:3000
```

### 개발 모드 (코드 수정 시 자동 반영)

```bash
set -a; source .env.local; set +a
npm run dev   # → http://localhost:3000 (첫 페이지 로드 시 30초+ 소요)
```

### 테스트 실행

```bash
npx vitest run                  # 단위 테스트 (24/24)
npx playwright test             # E2E 테스트 72/72 전체 통과 (~3분)
```

> ✅ **2026-03-12 확인**: E2E 72개 전체 통과
> - `auth.spec.ts` → 15/15
> - `customers.spec.ts` → 17/17
> - `consultation-logs.spec.ts` → 8/8
> - `webhook.spec.ts` → 7/7
> - `consultants.spec.ts` → 14/14
> - `consultants-api.spec.ts` → 11/11

> ⚠️ **E2E 실행 전 주의**: 새 파일 추가 후 기존 dev 서버가 캐시를 갖고 있으면 404가 날 수 있음.
> 서버 재시작 후 실행: `lsof -ti:3000 | xargs kill -9 && npx playwright test`

> ⚠️ **포트 충돌 주의**: 챗봇 서버(`/chatbot/server.py`)도 포트 3000 사용. 동시 실행 시: `PORT=3001 npm start`

---

## 다른 PC/서버로 이관 방법

### 방법 1: Docker Compose (권장)

```bash
# 대상 서버에 Docker와 Git이 설치되어 있어야 합니다.

# 1. 소스 코드 가져오기 (Git Clone)
git clone <저장소_주소> crm-system
cd crm-system

# 2. 프로덕션 환경변수 생성 및 설정
cp .env.example .env.prod
# (필수) .env.prod 파일을 열어 DATABASE_URL, NEXTAUTH_SECRET 등 실운영 값을 설정하세요.

# 3. Docker Compose 실행 (빌드 및 데몬 모드)
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
# → nginx(80) → app(3000) → db(5432) 자동 구성 완료
```

### 방법 2: 직접 설치

```bash
# Node.js 20 + PostgreSQL 16 필요
npm install
cp .env.example .env.local   # 환경변수 설정
npx prisma migrate deploy
node prisma/seed.js
npm run build && npm start
```

### 복사 시 제외할 폴더
| 제외 대상 | 이유 |
|-----------|------|
| `node_modules/` | `npm install`로 재생성 |
| `.next/` | `npm run build`로 재생성 |
| `.env.local` | 환경별로 다르게 설정 |
| `test-results/`, `playwright-report/` | 테스트 결과물 |

---

## HTTPS 배포 방법 (완성)

```bash
# 1. .env.prod에 추가
# DOMAIN=example.com
# LETSENCRYPT_EMAIL=admin@example.com
# NEXTAUTH_URL=https://example.com

# 2. 최초 인증서 발급 (1회)
./scripts/init-letsencrypt.sh

# 3. HTTPS 모드 시작
docker compose -f docker-compose.prod.ssl.yml --env-file .env.prod up -d --build
```

---

## GitHub Secrets 등록 방법 (완성)

```bash
# gh CLI 인증 후 실행
./scripts/setup-github-secrets.sh
```

| Secret | 설명 | 비고 |
|--------|------|------|
| `NEXTAUTH_SECRET` | JWT 서명 키 | 자동 생성 옵션 있음 |
| `LINKCELL_WEBHOOK_SECRET` | Linkcell HMAC 시크릿 | |
| `STRIPE_SECRET_KEY` | Stripe API 키 | 미등록 시 CI 기본값 사용 |
| `STRIPE_WEBHOOK_SECRET` | Stripe 웹훅 시크릿 | 미등록 시 CI 기본값 사용 |
| `STRIPE_PRICE_ID` | Stripe Price ID | 미등록 시 CI 기본값 사용 |
| `SERVER_HOST` | 배포 서버 IP (CD) | CD 활성화 시 필요 |
| `SERVER_USER` | SSH 사용자 (CD) | CD 활성화 시 필요 |
| `SSH_PRIVATE_KEY` | SSH 개인키 (CD) | CD 활성화 시 필요 |
| `SERVER_APP_PATH` | 서버 프로젝트 경로 (CD) | CD 활성화 시 필요 |

CI는 Secrets 미등록 시에도 기본값으로 통과. CD 활성화: `ci.yml`의 `deploy` job 주석 제거.

---

## DB 백업/복원 (완성)

### 백업 (Docker 환경)

```bash
# 1회 실행
./scripts/backup-db.sh

# 프로덕션 환경변수 사용
ENV_FILE=.env.prod ./scripts/backup-db.sh

# 보관 일수 변경 (기본 30일)
KEEP_DAYS=7 ./scripts/backup-db.sh
```

### cron 설정 (매일 새벽 3시)

```bash
crontab -e
# 아래 한 줄 추가:
0 3 * * * /path/to/crm-system/scripts/backup-db.sh >> /var/log/crm-backup.log 2>&1
```

### 복원

```bash
# 백업 목록 확인
./scripts/restore-db.sh

# 특정 백업 복원 (복원 전 현재 상태 자동 백업됨)
./scripts/restore-db.sh backups/crm_2026-03-06_03-00-00.sql.gz
```

> ⚠️ 복원 시 기존 DB 데이터가 모두 교체됩니다. `yes` 입력 확인 후 진행.

### 관련 파일
| 파일 | 설명 |
|------|------|
| `scripts/backup-db.sh` | pg_dump + gzip 압축 + 30일 로테이션 (88줄) |
| `scripts/restore-db.sh` | 복원 전 자동 백업 + DB 재생성 + 덤프 적용 (114줄) |
| `backups/` | 백업 파일 저장 디렉토리 (.gitignore에 포함) |

---

## 추후 작업 (TODO)

### 🔐 보안 하드닝 (2026-03-13 보안 검토 결과)

| # | 항목 | 우선순위 | 설명 |
|---|------|---------|------|
| 1 | **레이트 리미팅** | 🟡 중 | 로그인(5회/15분), 웹훅(100회/시간), `/api/ref/[code]/checkout`(공개 엔드포인트) 대상. DB 기반(`rate_limit` 테이블) 또는 Redis 기반. 멀티 인스턴스 배포 시 인메모리 방식은 무력화되므로 인프라에 맞게 선택. |
| 2 | **비밀번호 복잡도 강화** | 🟢 낮 | 현재 최소 8자만 검증. 대소문자+숫자+특수문자 규칙 추가 고려. 정책 확정 후 `src/app/api/me/password/route.ts`, `src/app/api/consultants/route.ts`, `src/app/api/consultants/[id]/route.ts` 3곳 동시 적용 필요. |
| 3 | **계정 잠금 (Account Lockout)** | 🟢 낮 | 로그인 실패 횟수 추적 + 지연(backoff) 또는 일정 횟수 초과 시 임시 잠금. 레이트 리미팅과 함께 구현 권장. |
| 4 | ~~공백 이메일 sanitize~~ | ✅ 완료 | `PATCH /api/customers/[id]`에서 공백만 있는 이메일을 `null`로 치환하도록 수정 완료. (2026-03-13) |

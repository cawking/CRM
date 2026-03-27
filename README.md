# 🚀 CRM System - Enterprise Customer Management Solution

고급 상담사(Consultant) 배정 및 고객 상담 이력 관리를 위한 엔터프라이즈 CRM 시스템입니다.
Next.js 16 (App Router), PostgreSQL, Prisma ORM으로 구축된 모던 풀스택 애플리케이션입니다.

## 🎨 디자인 시스템
- **Aurora Dark Theme**: 세련된 다크 테마와 glassmorphic 효과
- **GAS CRM UI**: Google Apps Script CRM의 친숙한 인터페이스 패턴
- **Bootstrap 스타일 컴포넌트**: 2×4 그리드 통계 카드, 드롭다운 필터
- **한국어 최적화 타이포그래피**: SUIT & Pretendard 가변 폰트 시스템
- **다국어 지원**: 한국어/영어 번역 시스템 (next-intl)

---

## 🔑 초기 관리자(Admin) 접속 정보
- **이메일**: `admin@google.com` (`.env.local`의 `ADMIN_SEED_EMAIL`)
- **비밀번호**: `Admin1234!` (`.env.local`의 `ADMIN_SEED_PASSWORD`)
- *관리자는 초기 패스워드 변경 요구를 건너뛸 수 있습니다 (v2.5.0 변경사항)*

## 👥 조교(Consultant) 계정 관리
- **초기 패스워드**: `whry1234!` (자동 설정)
- **신규 조교 생성 시**: 초기 패스워드가 자동으로 입력됨
- **패스워드 초기화 시**: 초기 패스워드로 리셋되며 재로그인 시 변경 필수
- **초기 로그인**: 패스워드 변경 전까지 다른 기능 사용 불가

---

## 주요 기능

| 기능 | 설명 |
|------|------|
| 인증 | NextAuth.js 기반 자격증명 로그인 + 초기 패스워드 강제 변경 |
| 비밀번호 정책 | 대소문자, 숫자, 특수문자 포함 8자 이상 + 실시간 검증 UI |
| RBAC | ADMIN / CONSULTANT 역할 분리 |
| 고객 관리 | 고객 목록 조회 (페이지네이션, 상태 필터, 다국어 통계 카드), 최신순 기본 정렬 |
| 고객 상세 | 5개 탭 (기본정보/상담정보/준비사항/특이사항/메모), 권한별 필드 접근 제한 |
| 조교 관리 | 개별 필드 수정, 휴대전화/은행정보 관리, 초기 패스워드 자동 설정, 2열 그리드 레이아웃 |
| 권한 차별화 | 조교: 담당 고객만 조회, 관리자메모 읽기전용 / 관리자: 전체 접근 |
| 배정 | Round-Robin 자동 배정 + 관리자 수동 재배정 |
| 상담 히스토리 | Append-only 상담 로그 (DB 트리거로 수정/삭제 차단) |
| 웹훅 | Linkcell HMAC-SHA256 서명 검증 + 중복 방지(inbox 패턴) |
| 다국어 | next-intl 기반 한국어/영어 지원 |

---

## 로컬 개발 환경

### 필요 조건

- Node.js 20+
- PostgreSQL 16+ (또는 Docker)

### 설치 및 실행

```bash
# 의존성 설치
npm install

# 환경변수 설정
cp .env.example .env.local
# .env.local 에서 DATABASE_URL, NEXTAUTH_SECRET 등 수정

# DB 마이그레이션 + 시드
npx prisma migrate dev
node prisma/seed.js

# 개발 서버 시작
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000) 접속.  
(초기 관리자 계정 정보는 문서 최상단을 참조하세요)

---

## 📝 최근 업데이트 (v2.5.0 - 2026-03-27)

### 고객 상담 기능 개선
- **통화상태 옵션 확장**
  - "세미나 안내 문자 발송" 옵션 추가
  - 고객 상담 추적을 위한 세분화된 상태 관리

### 관리자 권한 개선
- **초기 패스워드 정책 차별화**
  - ADMIN 역할: 초기 패스워드 변경 요구 스킵 가능
  - CONSULTANT/USER 역할: 기존대로 초기 패스워드 변경 필수
  - middleware.ts에 역할별 분기 로직 구현

### 기술적 개선
- **Turbopack 안정화**
  - Next.js 16.1.6 Turbopack 폰트 모듈 에러 해결
  - 개발 서버 안정성 향상

### 이전 업데이트 (v2.4.x)
- **조교 관리 페이지 개선**: 2열 그리드, 휴대전화/은행정보 필드 추가
- **비밀번호 정책 강화**: 실시간 복잡도 검증 UI, 한글 오류 메시지
- **권한 시스템 강화**: 필드별 상세 권한 관리, 관리자 전용 필드 보호

### 레이아웃 개선
- **사이드바 하단 고정**: 사용자 정보, 언어 전환, 로그아웃을 사이드바 하단에 고정 배치
- **역할 배지 이동**: CRM 관리 역할 표시를 사이드바로 이동
- **뷰포트 하단 고정**: 사용자 패널이 스크롤과 관계없이 항상 하단에 표시

---

## 테스트

```bash
# 단위 테스트 (vitest)
npx vitest run

# E2E 테스트 (Playwright) — 로컬 서버가 먼저 실행되어야 함
npx playwright test
```

---

## CI/CD (GitHub Actions)

### GitHub Secrets 등록

GitHub 레포지토리에 다음 Secrets를 등록해야 CI가 정상 동작합니다.

```bash
# gh CLI 설치 후 아래 스크립트 실행
chmod +x scripts/setup-github-secrets.sh
./scripts/setup-github-secrets.sh
```

또는 GitHub 웹 UI에서 직접 등록 (Settings → Secrets and variables → Actions):

| Secret | 설명 | 필수 |
|--------|------|------|
| `NEXTAUTH_SECRET` | JWT 서명 키 (`openssl rand -base64 32`) | ✅ |
| `LINKCELL_WEBHOOK_SECRET` | Linkcell 웹훅 HMAC 시크릿 | ✅ |
| `STRIPE_SECRET_KEY` | Stripe API 비밀키 (`sk_live_...`) | Stripe 연동 시 |
| `STRIPE_WEBHOOK_SECRET` | Stripe 웹훅 서명 시크릿 (`whsec_...`) | Stripe 연동 시 |
| `STRIPE_PRICE_ID` | 멤버십 상품 Price ID | Stripe 연동 시 |

> **CI 기본값**: Secrets 미등록 시 테스트용 가짜 값으로 대체되어 CI는 통과합니다. 실제 Stripe 연동은 프로덕션 Secrets 등록 후 동작합니다.

### 자동 배포(CD) 활성화

1. 서버 관련 Secrets 추가 등록 (`SERVER_HOST`, `SERVER_USER`, `SSH_PRIVATE_KEY`, `SERVER_APP_PATH`)
2. `.github/workflows/ci.yml`의 `deploy` job 주석 제거

---

## Docker Compose 배포

### 개발 환경 (docker-compose.yml)

```bash
cp .env.example .env
# .env 값 수정 후

docker compose up -d --build
```

앱: http://localhost:3000

---

### 프로덕션 환경 (docker-compose.prod.yml)

구성: **nginx (80) → app (3000) → db (내부 네트워크)**

DB는 외부 포트를 바인딩하지 않으며 `internal` 네트워크로 격리됩니다.

#### 1단계: 소스코드 내려받기 및 환경변수 파일 준비

```bash
# 1. 서버에 소스 코드 가져오기
git clone <저장소_주소> crm-system
cd crm-system

# 2. 프로덕션 환경설정 복사
cp .env.example .env.prod
```

`.env.prod` 필수 항목:

```env
# DB 연결 (app 서비스 내 db 호스트명 사용)
DATABASE_URL=postgresql://postgres:<PASSWORD>@db:5432/crm_prod?schema=public
POSTGRES_USER=postgres
POSTGRES_PASSWORD=<강력한_패스워드>
POSTGRES_DB=crm_prod

# NextAuth
NEXTAUTH_SECRET=<openssl rand -base64 32 으로 생성>
NEXTAUTH_URL=http://<서버_IP_또는_도메인>

# 관리자 초기 계정
ADMIN_SEED_EMAIL=admin@admin.com
ADMIN_SEED_PASSWORD=<초기_패스워드>

# Linkcell 웹훅 시크릿
LINKCELL_WEBHOOK_SECRET=<웹훅_시크릿>
```

#### 2단계: 빌드 및 실행

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
```

#### 3단계: 상태 확인

```bash
# 컨테이너 상태 확인
docker compose -f docker-compose.prod.yml ps

# 앱 로그 확인
docker compose -f docker-compose.prod.yml logs -f app

# 헬스체크
curl http://localhost/api/health
```

#### 4단계: 업데이트 배포

```bash
# 이미지 재빌드 + 재시작 (DB 데이터 보존)
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build --no-deps app
```

#### 5단계: 종료 및 볼륨 정리

```bash
# 서비스 종료 (볼륨 유지)
docker compose -f docker-compose.prod.yml down

# 볼륨 포함 완전 삭제 (주의: DB 데이터 삭제됨)
docker compose -f docker-compose.prod.yml down -v
```

---

### 아키텍처 다이어그램

```
인터넷
  │
  ▼
[nginx:80]  ── frontend network ──▶ [app:3000]
                                         │
                                    backend network
                                         │
                                         ▼
                                    [db:5432]  ← internal (외부 접근 차단)
```

---

### HTTPS 배포 (Let's Encrypt)

> **전제 조건**: 도메인 A 레코드가 서버 공인 IP를 가리키고, 포트 80/443이 외부에서 접근 가능해야 합니다.

#### 1단계: .env.prod 추가 항목 설정

```env
DOMAIN=example.com                       # 실제 도메인
LETSENCRYPT_EMAIL=admin@example.com      # Let's Encrypt 알림 수신 이메일
NEXTAUTH_URL=https://example.com         # ← https:// 로 변경 필수
```

#### 2단계: 인증서 최초 발급

```bash
chmod +x scripts/init-letsencrypt.sh
./scripts/init-letsencrypt.sh
```

스크립트가 하는 일:
1. certbot standalone 모드로 Let's Encrypt 인증서 발급
2. TLS 권장 설정 파일(`options-ssl-nginx.conf`, `ssl-dhparams.pem`) 생성
3. Docker named volume(`certbot_conf`)에 인증서 복사

#### 3단계: HTTPS 모드로 시작

```bash
docker compose -f docker-compose.prod.ssl.yml --env-file .env.prod up -d --build
```

#### 자동 갱신

`certbot` 컨테이너가 12시간마다 자동으로 갱신을 시도합니다 (만료 30일 전 자동 갱신).
nginx는 갱신된 인증서를 적용하기 위해 가끔 재시작이 필요합니다:

```bash
# 갱신 후 nginx 재시작 (월 1회 크론 권장)
docker compose -f docker-compose.prod.ssl.yml --env-file .env.prod restart nginx
```

#### HTTPS 아키텍처

```
인터넷
  │
  ▼ 80 (ACME 챌린지 허용 + HTTP→HTTPS 리다이렉트)
[nginx]
  │ 443 (TLS 종료)
  ▼
[app:3000]  ── frontend network ──▶  [certbot] (인증서 갱신)
                │
           backend network
                │
                ▼
           [db:5432]  ← internal
```

---

## 환경변수 참조

| 변수 | 필수 | 설명 |
|------|------|------|
| `DATABASE_URL` | ✅ | PostgreSQL 연결 문자열 |
| `POSTGRES_USER` | ✅ | PostgreSQL 사용자 |
| `POSTGRES_PASSWORD` | ✅ | PostgreSQL 패스워드 |
| `POSTGRES_DB` | ✅ | PostgreSQL 데이터베이스 이름 |
| `NEXTAUTH_SECRET` | ✅ | JWT 서명 키 (32바이트 이상) |
| `NEXTAUTH_URL` | ✅ | 앱 공개 URL (예: http://example.com) |
| `ADMIN_SEED_EMAIL` | ✅ | 초기 관리자 이메일 |
| `ADMIN_SEED_PASSWORD` | ✅ | 초기 관리자 패스워드 |
| `LINKCELL_WEBHOOK_SECRET` | ✅ | Linkcell 웹훅 HMAC 시크릿 |
| `DOMAIN` | HTTPS 전용 | 서버 도메인 (예: `example.com`) |
| `LETSENCRYPT_EMAIL` | HTTPS 전용 | Let's Encrypt 알림 이메일 |

---

## 📊 데이터베이스 스키마 주요 변경사항

### User (조교/관리자) 테이블 확장
```prisma
model User {
  // 기존 필드
  id                 String
  email              String
  name               String
  password           String
  role               Role
  isActive           Boolean
  isAssignable       Boolean
  mustChangePassword Boolean

  // 신규 추가 필드 (v2.5.0)
  phone              String?  // 휴대전화번호
  bankName           String?  // 은행명
  bankAccount        String?  // 계좌번호
}
```

### AuditLog 액션 추가
```prisma
enum AuditAction {
  // 기존 액션들...

  // 신규 추가 (v2.5.0)
  CONSULTANT_PHONE_CHANGED  // 조교 휴대전화 변경
  CONSULTANT_BANK_CHANGED   // 조교 은행정보 변경
}
```
